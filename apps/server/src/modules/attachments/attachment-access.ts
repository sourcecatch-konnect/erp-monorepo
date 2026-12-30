import type { Request } from "express";
import { db } from "../../../prisma/prisma.js";
import { assertBranchAccess } from "../../auth/branch-scope.js";
import { NotFoundError } from "../../lib/error.js";

type EntityScope = { branchId: string } | { userId: string };

async function resolveEntityScope(
  entityType: string,
  entityId: string,
): Promise<EntityScope> {
  switch (entityType) {
    case "workflow-case": {
      const row = await db.workflowCase.findUnique({
        where: { id: entityId },
        select: { branchId: true },
      });
      if (row?.branchId) return { branchId: row.branchId };
      break;
    }
    case "Order": {
      const row = await db.order.findUnique({
        where: { id: entityId },
        select: { fromBranchId: true },
      });
      if (row) return { branchId: row.fromBranchId };
      break;
    }
    case "lr-delivery": {
      const row = await db.lRDelivery.findUnique({
        where: { id: entityId },
        select: {
          lr: { select: { group: { select: { originBranchId: true } } } },
        },
      });
      if (row?.lr) return { branchId: row.lr.group.originBranchId };
      break;
    }
    case "lr-acknowledgement": {
      const row = await db.lRAcknowledgement.findUnique({
        where: { id: entityId },
        select: {
          lr: { select: { group: { select: { originBranchId: true } } } },
        },
      });
      if (row?.lr) return { branchId: row.lr.group.originBranchId };
      break;
    }
    case "claim": {
      const row = await db.claim.findUnique({
        where: { id: entityId },
        select: { branchId: true },
      });
      if (row) return { branchId: row.branchId };
      break;
    }
    case "agreement": {
      const row = await db.agreement.findUnique({
        where: { id: entityId },
        select: { leadGeneratedByBranchId: true },
      });
      if (row) return { branchId: row.leadGeneratedByBranchId };
      break;
    }
    case "GRN_DAMAGE": {
      const row = await db.gRN.findUnique({
        where: { id: entityId },
        select: {
          lorryReceipt: {
            select: { group: { select: { originBranchId: true } } },
          },
        },
      });
      if (row?.lorryReceipt) {
        return { branchId: row.lorryReceipt.group.originBranchId };
      }
      break;
    }
    case "RAIL_BRANCH_GRN_DAMAGE": {
      const row = await db.railBranchGRN.findUnique({
        where: { id: entityId },
        select: { railRake: { select: { fromBranchId: true } } },
      });
      if (row?.railRake) return { branchId: row.railRake.fromBranchId };
      break;
    }
    case "User":
      return { userId: entityId };
  }
  throw new NotFoundError("Attachment host record not found");
}

export async function assertAttachmentEntityAccess(
  req: Request,
  entityType: string,
  entityId: string,
) {
  const actorId = req.ctx?.userId;
  if (!actorId) throw new NotFoundError("Attachment host record not found");
  const scope = await resolveEntityScope(entityType, entityId);
  if ("userId" in scope) {
    if (scope.userId !== actorId)
      throw new NotFoundError("Attachment host record not found");
    return { branchId: null };
  }
  assertBranchAccess(req, scope.branchId);
  const [actor, branch] = await Promise.all([
    db.user.findUnique({ where: { id: actorId }, select: { companyId: true } }),
    db.branch.findUnique({
      where: { id: scope.branchId },
      select: { companyId: true },
    }),
  ]);
  if (!actor || !branch || actor.companyId !== branch.companyId) {
    throw new NotFoundError("Attachment host record not found");
  }
  return { branchId: scope.branchId };
}
