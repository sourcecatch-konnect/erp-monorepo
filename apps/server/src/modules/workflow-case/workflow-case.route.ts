import { Router } from "express";
import { z } from "zod";
import { PERMS } from "@skerp/types";
import { Prisma } from "../../../generated/prisma/index.js";

import { db } from "../../../prisma/prisma.js";
import { authMiddleware } from "../../middlewares/auth.middlware.js";
import { can, canAny } from "../../auth/can.middleware.js";
import { assertBranchAccess, branchFilter } from "../../auth/branch-scope.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../lib/error.js";
import { sendOk } from "../_shared/response.js";
import { getParamId } from "../_shared/param.js";
import {
  canApproveWorkflow,
  validateWorkflowUpdatePolicy,
} from "./workflow-case.policy.js";

const router: Router = Router();
router.use(authMiddleware);

const statusSchema = z.enum([
  "OPEN",
  "IN_PROGRESS",
  "PENDING_REVIEW",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
]);
const moduleSchema = z.enum(["customer-care", "finance"]);
const include = {
  customer: { select: { id: true, name: true } },
  branch: { select: { id: true, name: true, branchCode: true } },
  assignedTo: { select: { id: true, firstName: true, lastName: true } },
  createdBy: { select: { id: true, firstName: true, lastName: true } },
  approvedBy: { select: { id: true, firstName: true, lastName: true } },
  events: { orderBy: { createdAt: "desc" as const }, take: 30 },
} as const;

const casePermission = (
  module: z.infer<typeof moduleSchema>,
  action: "view" | "manage",
) =>
  module === "customer-care"
    ? action === "view"
      ? PERMS.CUSTOMER_CARE.VIEW
      : PERMS.CUSTOMER_CARE.MANAGE
    : action === "view"
      ? PERMS.FINANCE_WORKFLOW.VIEW
      : PERMS.FINANCE_WORKFLOW.MANAGE;

router.get(
  "/customer-care/daily-bookings",
  can(PERMS.CUSTOMER_CARE.VIEW),
  async (req, res) => {
    const rawDate =
      typeof req.query.date === "string"
        ? req.query.date
        : new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate))
      throw new BadRequestError("date must use YYYY-MM-DD");
    const date = new Date(`${rawDate}T00:00:00.000Z`);
    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== rawDate
    )
      throw new BadRequestError("Invalid date");
    const dayEnd = new Date(date.getTime() + 86_400_000);
    const monthStart = new Date(
      Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1),
    );
    const actor = await db.user.findUnique({
      where: { id: req.ctx!.userId },
      select: { companyId: true },
    });
    if (!actor) throw new NotFoundError("User not found");
    const baseWhere = {
      deletedAt: null,
      status: { not: "CANCELLED" as const },
      originBranch: { companyId: actor.companyId },
      ...branchFilter(req, "originBranchId"),
    };
    const include = {
      originBranch: { select: { id: true, name: true, branchCode: true } },
      consignor: { select: { id: true, name: true } },
      consignee: { select: { id: true, name: true } },
      lorryReceipts: {
        where: { deletedAt: null },
        select: {
          id: true,
          lrNumber: true,
          status: true,
          billingStatus: true,
          invoiceAmount: true,
          invoiceNumber: true,
          delivery: { select: { id: true } },
          acknowledgement: { select: { id: true, receivedAt: true } },
        },
      },
    } as const;
    const [dayRows, monthRows] = await Promise.all([
      db.lRGroup.findMany({
        where: { ...baseWhere, createdAt: { gte: date, lt: dayEnd } },
        include,
        orderBy: { createdAt: "asc" },
      }),
      db.lRGroup.findMany({
        where: { ...baseWhere, createdAt: { gte: monthStart, lt: dayEnd } },
        select: {
          id: true,
          transportType: true,
          lorryReceipts: {
            where: { deletedAt: null },
            select: {
              id: true,
              invoiceAmount: true,
              delivery: { select: { id: true } },
              acknowledgement: { select: { id: true } },
            },
          },
        },
      }),
    ]);
    const rows = dayRows.map((group) => ({
      id: group.id,
      groupNumber: group.groupNumber,
      bookedAt: group.createdAt,
      mode: group.transportType,
      branch: group.originBranch,
      customer: group.consignor,
      consignee: group.consignee,
      freightAmount: group.baseFreightAmount,
      lrs: group.lorryReceipts,
      missingBookingAmount: group.lorryReceipts
        .filter((lr) => lr.invoiceAmount === null)
        .map((lr) => lr.lrNumber),
      pendingPod: group.lorryReceipts
        .filter((lr) => !lr.acknowledgement)
        .map((lr) => lr.lrNumber),
    }));
    const monthLrs = monthRows.flatMap((group) => group.lorryReceipts);
    const totals = {
      bookingsToday: dayRows.length,
      lrsToday: dayRows.reduce(
        (sum, group) => sum + group.lorryReceipts.length,
        0,
      ),
      bookingsMonthToDate: monthRows.length,
      lrsMonthToDate: monthLrs.length,
      railBookingsMonthToDate: monthRows.filter(
        (group) => group.transportType === "Rail",
      ).length,
      roadBookingsMonthToDate: monthRows.filter(
        (group) => group.transportType === "Road",
      ).length,
      billedValueMonthToDate: monthLrs.reduce(
        (sum, lr) => sum + (lr.invoiceAmount ?? 0n),
        0n,
      ),
      pendingPodMonthToDate: monthLrs.filter((lr) => !lr.acknowledgement)
        .length,
      deliveredMonthToDate: monthLrs.filter((lr) => !!lr.delivery).length,
    };
    return sendOk(res, { date: rawDate, totals, rows });
  },
);

router.get(
  "/assignees",
  canAny(PERMS.CUSTOMER_CARE.MANAGE, PERMS.FINANCE_WORKFLOW.MANAGE),
  async (req, res) => {
    const parsed = moduleSchema.safeParse(req.query.module);
    if (!parsed.success)
      throw new BadRequestError("module must be customer-care or finance");
    if (!req.ctx!.permissions.has(casePermission(parsed.data, "manage")))
      throw new ForbiddenError();
    const actor = await db.user.findUnique({
      where: { id: req.ctx!.userId },
      select: { companyId: true },
    });
    if (!actor) throw new NotFoundError("User not found");
    const users = await db.user.findMany({
      where: {
        companyId: actor.companyId,
        status: true,
        ...branchFilter(req),
      },
      select: { id: true, firstName: true, lastName: true },
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
      take: 500,
    });
    return sendOk(
      res,
      users.map((user) => ({
        id: user.id,
        name: `${user.firstName} ${user.lastName}`.trim(),
      })),
    );
  },
);

router.get(
  "/cases",
  canAny(PERMS.CUSTOMER_CARE.VIEW, PERMS.FINANCE_WORKFLOW.VIEW),
  async (req, res) => {
    const parsed = moduleSchema.safeParse(req.query.module);
    if (!parsed.success)
      throw new BadRequestError("module must be customer-care or finance");
    const module = parsed.data;
    if (!req.ctx!.permissions.has(casePermission(module, "view"))) {
      throw new ForbiddenError(
        "You do not have permission to view this work queue",
      );
    }
    const actor = await db.user.findUnique({
      where: { id: req.ctx!.userId },
      select: { companyId: true },
    });
    if (!actor) throw new NotFoundError("User not found");
    const status = req.query.status
      ? statusSchema.safeParse(req.query.status)
      : null;
    if (status && !status.success)
      throw new BadRequestError("Invalid workflow status");
    const rows = await db.workflowCase.findMany({
      where: {
        workflowKey: {
          startsWith: module === "customer-care" ? "cc." : "finance.",
        },
        companyId: actor.companyId,
        deletedAt: null,
        ...(status?.success ? { status: status.data } : {}),
        ...branchFilter(req),
      },
      include,
      orderBy: [{ dueAt: "asc" }, { updatedAt: "desc" }],
      take: 500,
    });
    return sendOk(res, rows);
  },
);

router.post(
  "/cases",
  canAny(PERMS.CUSTOMER_CARE.MANAGE, PERMS.FINANCE_WORKFLOW.MANAGE),
  async (req, res) => {
    const bodySchema = z.object({
      module: moduleSchema,
      workflowKey: z.string().min(3).max(100),
      title: z.string().trim().min(2).max(180),
      description: z.string().max(4000).optional().nullable(),
      priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
      companyId: z.string().optional().nullable(),
      branchId: z.string().optional().nullable(),
      customerId: z.string().optional().nullable(),
      sourceType: z.string().max(80).optional().nullable(),
      sourceId: z.string().max(100).optional().nullable(),
      assignedToId: z.string().optional().nullable(),
      dueAt: z.coerce.date().optional().nullable(),
      periodStart: z.coerce.date().optional().nullable(),
      periodEnd: z.coerce.date().optional().nullable(),
      payload: z.record(z.string(), z.unknown()).optional(),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success)
      throw new BadRequestError(
        "Invalid workflow case",
        "VALIDATION_ERROR",
        parsed.error.flatten(),
      );
    const data = parsed.data;
    const prefix = data.module === "customer-care" ? "cc." : "finance.";
    if (!data.workflowKey.startsWith(prefix))
      throw new BadRequestError(`workflowKey must start with ${prefix}`);
    if (data.module === "finance" && !data.periodStart) {
      throw new BadRequestError("A financial period start date is required");
    }
    if (
      data.periodStart &&
      data.periodEnd &&
      data.periodEnd < data.periodStart
    ) {
      throw new BadRequestError("Period end must be on or after period start");
    }
    if (!req.ctx!.permissions.has(casePermission(data.module, "manage"))) {
      throw new ForbiddenError(
        "You do not have permission to create work in this queue",
      );
    }
    const actor = await db.user.findUnique({
      where: { id: req.ctx!.userId },
      select: { companyId: true, branchId: true },
    });
    if (!actor) throw new NotFoundError("User not found");
    if (data.companyId && data.companyId !== actor.companyId)
      throw new ForbiddenError("Work must stay within your company");
    const branchId = data.branchId ?? actor.branchId;
    assertBranchAccess(req, branchId);
    const branch = await db.branch.findFirst({
      where: { id: branchId, companyId: actor.companyId },
      select: { id: true },
    });
    if (!branch)
      throw new BadRequestError(
        "Selected branch does not belong to your company",
      );
    if (data.customerId) {
      const customer = await db.customer.findUnique({
        where: { id: data.customerId },
        select: { id: true },
      });
      if (!customer)
        throw new BadRequestError("Selected customer was not found");
    }
    if (data.assignedToId) {
      const assignee = await db.user.findFirst({
        where: {
          id: data.assignedToId,
          companyId: actor.companyId,
          status: true,
          ...branchFilter(req),
        },
        select: { id: true },
      });
      if (!assignee)
        throw new BadRequestError(
          "Selected owner is not an active user in your company",
        );
    }
    const row = await db.$transaction(async (tx) => {
      const created = await tx.workflowCase.create({
        data: {
          workflowKey: data.workflowKey,
          title: data.title,
          description: data.description,
          priority: data.priority,
          companyId: actor.companyId,
          branchId,
          customerId: data.customerId,
          sourceType: data.sourceType,
          sourceId: data.sourceId,
          assignedToId: data.assignedToId,
          dueAt: data.dueAt,
          periodStart: data.periodStart,
          periodEnd: data.periodEnd,
          ...(data.payload
            ? { payload: data.payload as Prisma.InputJsonValue }
            : {}),
          createdById: req.ctx!.userId,
        },
      });
      await tx.workflowCaseEvent.create({
        data: {
          caseId: created.id,
          action: "CREATED",
          toStatus: "OPEN",
          actorId: req.ctx!.userId,
        },
      });
      return created;
    });
    return sendOk(
      res,
      await db.workflowCase.findUnique({ where: { id: row.id }, include }),
      undefined,
      201,
    );
  },
);

router.patch(
  "/cases/:id",
  canAny(PERMS.CUSTOMER_CARE.MANAGE, PERMS.FINANCE_WORKFLOW.MANAGE),
  async (req, res) => {
    const parsed = z
      .object({
        status: statusSchema.optional(),
        assignedToId: z.string().nullable().optional(),
        dueAt: z.coerce.date().nullable().optional(),
        priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
        note: z.string().trim().min(1).max(4000).optional(),
        payload: z.record(z.string(), z.unknown()).optional(),
        version: z.number().int().positive(),
      })
      .safeParse(req.body);
    if (!parsed.success)
      throw new BadRequestError(
        "Invalid workflow update",
        "VALIDATION_ERROR",
        parsed.error.flatten(),
      );
    const actor = await db.user.findUnique({
      where: { id: req.ctx!.userId },
      select: { companyId: true },
    });
    if (!actor) throw new NotFoundError("User not found");
    const current = await db.workflowCase.findFirst({
      where: {
        id: getParamId(req),
        companyId: actor.companyId,
        deletedAt: null,
        ...branchFilter(req),
      },
    });
    if (!current) throw new NotFoundError("Workflow case not found");
    const module = current.workflowKey.startsWith("cc.")
      ? "customer-care"
      : "finance";
    if (!req.ctx!.permissions.has(casePermission(module, "manage")))
      throw new ForbiddenError();
    if (parsed.data.assignedToId) {
      const assignee = await db.user.findFirst({
        where: {
          id: parsed.data.assignedToId,
          companyId: actor.companyId,
          status: true,
          ...branchFilter(req),
        },
        select: { id: true },
      });
      if (!assignee)
        throw new BadRequestError(
          "Selected owner is not an active user in your company",
        );
    }
    if (current.version !== parsed.data.version)
      throw new ConflictError(
        "This work item changed. Refresh it and try again.",
      );
    const { status, assignedToId, dueAt, priority, note, payload, version } =
      parsed.data;
    // Finance completion is approval-only. The manage permission may prepare,
    // hold, or return work for correction, but cannot approve its outcome.
    const transition = validateWorkflowUpdatePolicy({
      module,
      currentStatus: current.status,
      nextStatus: status,
      note,
    });
    if (!transition.ok) {
      if (transition.reason.includes("Finance work"))
        throw new ForbiddenError(transition.reason);
      if (transition.reason.includes("cannot be changed"))
        throw new ConflictError(transition.reason);
      throw new BadRequestError(transition.reason);
    }
    const mutationPayload = {
      ...(assignedToId !== undefined ? { assignedToId } : {}),
      ...(dueAt !== undefined ? { dueAt: dueAt?.toISOString() ?? null } : {}),
      ...(priority !== undefined ? { priority } : {}),
      ...(payload !== undefined ? { detailsUpdated: true } : {}),
    };
    const changedFields = Object.keys(mutationPayload);
    await db.$transaction(async (tx) => {
      const update = await tx.workflowCase.updateMany({
        where: {
          id: current.id,
          version,
          companyId: actor.companyId,
          branchId: current.branchId,
        },
        data: {
          ...(status ? { status } : {}),
          ...(assignedToId !== undefined ? { assignedToId } : {}),
          ...(dueAt !== undefined ? { dueAt } : {}),
          ...(priority ? { priority } : {}),
          ...(payload ? { payload: payload as Prisma.InputJsonValue } : {}),
          ...(status === "COMPLETED" ? { completedAt: new Date() } : {}),
          version: { increment: 1 },
        } as Prisma.WorkflowCaseUncheckedUpdateManyInput,
      });
      if (!update.count)
        throw new ConflictError(
          "This work item changed. Refresh it and try again.",
        );
      if (status || note || changedFields.length) {
        await tx.workflowCaseEvent.create({
          data: {
            caseId: current.id,
            action: status
              ? "STATUS_CHANGED"
              : assignedToId !== undefined
                ? "REASSIGNED"
                : payload !== undefined
                  ? "DETAILS_UPDATED"
                  : dueAt !== undefined || priority !== undefined
                    ? "SCHEDULE_UPDATED"
                    : "NOTE_ADDED",
            fromStatus: status ? current.status : undefined,
            toStatus: status,
            note,
            actorId: req.ctx!.userId,
            payload: changedFields.length ? mutationPayload : undefined,
          },
        });
      }
    });
    return sendOk(
      res,
      await db.workflowCase.findUnique({ where: { id: current.id }, include }),
    );
  },
);

router.post(
  "/cases/:id/approve",
  can(PERMS.FINANCE_WORKFLOW.APPROVE),
  async (req, res) => {
    const parsed = z
      .object({
        note: z.string().trim().min(1).max(4000),
        version: z.number().int().positive(),
      })
      .safeParse(req.body);
    if (!parsed.success)
      throw new BadRequestError(
        "Approval reason and current version are required",
        "VALIDATION_ERROR",
      );
    const actor = await db.user.findUnique({
      where: { id: req.ctx!.userId },
      select: { companyId: true },
    });
    if (!actor) throw new NotFoundError("User not found");
    const current = await db.workflowCase.findFirst({
      where: {
        id: getParamId(req),
        companyId: actor.companyId,
        deletedAt: null,
        workflowKey: { startsWith: "finance." },
        ...branchFilter(req),
      },
    });
    if (!current) throw new NotFoundError("Finance work item not found");
    if (current.version !== parsed.data.version)
      throw new ConflictError(
        "This work item changed. Refresh it and try again.",
      );
    const approval = canApproveWorkflow({
      status: current.status,
      createdById: current.createdById,
      actorId: req.ctx!.userId,
    });
    if (!approval.ok) {
      if (approval.reason.startsWith("The creator"))
        throw new BadRequestError(approval.reason);
      throw new ConflictError(approval.reason);
    }
    await db.$transaction(async (tx) => {
      const changed = await tx.workflowCase.updateMany({
        where: {
          id: current.id,
          version: parsed.data.version,
          companyId: actor.companyId,
          branchId: current.branchId,
        },
        data: {
          approvedById: req.ctx!.userId,
          approvedAt: new Date(),
          status: "COMPLETED",
          completedAt: new Date(),
          version: { increment: 1 },
        },
      });
      if (!changed.count)
        throw new ConflictError(
          "This work item changed. Refresh it and try again.",
        );
      await tx.workflowCaseEvent.create({
        data: {
          caseId: current.id,
          action: "APPROVED",
          fromStatus: current.status,
          toStatus: "COMPLETED",
          note: parsed.data.note,
          actorId: req.ctx!.userId,
        },
      });
    });
    return sendOk(
      res,
      await db.workflowCase.findUnique({ where: { id: current.id }, include }),
    );
  },
);

export default router;
