"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  IconArrowUpRight,
  IconCalendar,
  IconCircleCheck,
  IconPlus,
  IconRefresh,
  IconSearch,
} from "@tabler/icons-react";
import { Button } from "@skerp/ui/components/button";
import { AttachmentPanel } from "@skerp/attachments-web";
import { useCan } from "@/features/auth";
import { PERMS } from "@skerp/types";
import { formatPaise } from "@/lib/money";
import { api } from "@/lib/api";
import { attachmentApi } from "@/features/attachments/attachment.client";
import {
  workflowCaseApi,
  type DailyBookingReport,
  type WorkflowCase,
  type WorkflowModule,
  type WorkflowStatus,
} from "./workflow-case.service";

type TaskTemplate = {
  key: string;
  label: string;
  group: string;
  summary: string;
  href?: string;
};
type MasterOption = { id: string; name: string; branchCode?: string };

const customerCareTasks: TaskTemplate[] = [
  {
    key: "cc.daily-bookings",
    label: "Daily booking review and score",
    group: "Bookings",
    summary:
      "Review new bookings, missing fields and amounts; record the daily score and exceptions.",
  },
  {
    key: "cc.booking-report",
    label: "Review and distribute booking report",
    group: "Bookings",
    summary:
      "Prepare today and month-to-date booking totals, review them, then record the approved recipient and distribution outcome.",
  },
  {
    key: "cc.stock-movement",
    label: "Stock movement update",
    group: "Client updates",
    summary:
      "Confirm stock movement with Operations and record the update or outstanding question.",
  },
  {
    key: "cc.rake-location",
    label: "Daily rake location update",
    group: "Client updates",
    summary:
      "Record confirmed rake location and time, source, client update and follow-up due date.",
  },
  {
    key: "cc.client-call",
    label: "Client call and status follow-up",
    group: "Client updates",
    summary:
      "Log call outcome, confirmed LR or rake status, next action and due date.",
  },
  {
    key: "cc.ewaybill-validity",
    label: "E-way bill validity follow-up",
    group: "Client updates",
    summary:
      "Review expiring or expired e-way bills, route the extension or correction to an authorized user, and retain the outcome.",
    href: "/ewaybills",
  },
  {
    key: "cc.train-schedule",
    label: "Monthly train schedule confirmation",
    group: "Client updates",
    summary:
      "Record schedule version, client confirmation, changes and open questions.",
    href: "/vp-management/vp-schedule",
  },
  {
    key: "cc.lr-paper-receipt",
    label: "LR hard-copy acknowledgement",
    group: "LR documents",
    summary:
      "Log original LR receipt, count, condition, receiving branch and acknowledgement evidence.",
    href: "/lorry-receipts/deliveries",
  },
  {
    key: "cc.lr-courier-handoff",
    label: "Original LR handover or courier",
    group: "LR documents",
    summary:
      "Record recipient, courier reference, dispatched originals, handoff date and delivery follow-up.",
  },
  {
    key: "cc.branch-pod-scan",
    label: "Branch POD scan and filing",
    group: "LR documents",
    summary:
      "Record scan completion, document reference and link the proof to the source LR.",
    href: "/lorry-receipts/deliveries",
  },
  {
    key: "cc.pending-originals",
    label: "Pending original LR follow-up",
    group: "LR documents",
    summary:
      "Review pending originals, assign branch or courier follow-up, and log each response.",
  },
  {
    key: "cc.rake-expense-match",
    label: "Rake expense sheet reconciliation",
    group: "Reconciliation",
    summary:
      "Compare the submitted expense sheet with LR, rake and charge records; log unmatched lines and resolution.",
  },
  {
    key: "cc.client-mis",
    label: "Client shipment MIS",
    group: "Reports and rates",
    summary:
      "Prepare client scoped shipment, transit, agreement and delay measures; record data period and review outcome.",
  },
  {
    key: "cc.rate-matrix-review",
    label: "Client rate matrix review",
    group: "Reports and rates",
    summary:
      "Review effective client rates against approved agreements and note missing or expired rate coverage.",
    href: "/masters/rate-matrix",
  },
  {
    key: "cc.lr-freight-change",
    label: "LR freight correction request",
    group: "Reports and rates",
    summary:
      "Record requested LR freight change, reason, evidence, approval and resulting LR or bill reference.",
  },
];

const financeTasks: TaskTemplate[] = [
  {
    key: "finance.daily-bank-position",
    label: "Daily bank balance and cash plan",
    group: "Cash and banking",
    summary:
      "Record opening and available balances, expected receipts, committed payments and cash plan review.",
    href: "/cash-planning",
  },
  {
    key: "finance.payment-review",
    label: "Payment request verification",
    group: "Cash and banking",
    summary:
      "Verify payee, invoice, service proof, amount, allocation and approval; hold exceptions with a reason.",
    href: "/accounts/vendor-payments",
  },
  {
    key: "finance.bank-payment",
    label: "Bank payment release and reference",
    group: "Cash and banking",
    summary:
      "Record approved payment reference, value date, allocation and payable update after disbursement.",
  },
  {
    key: "finance.bank-reconciliation",
    label: "Bank and cash reconciliation",
    group: "Cash and banking",
    summary:
      "Record statement period, unmatched receipts and payments, adjustments, reviewer and reconciliation evidence.",
  },
  {
    key: "finance.cash-credit-monitor",
    label: "Cash credit account monitoring",
    group: "Cash and banking",
    summary:
      "Record limit, utilization, drawing power, statement date and any bank follow-up.",
  },
  {
    key: "finance.cash-credit-renewal",
    label: "Cash credit renewal and bank charges",
    group: "Cash and banking",
    summary:
      "Track renewal dates, required documents, covenants and bank charge verification.",
  },
  {
    key: "finance.tds",
    label: "TDS working and return",
    group: "Statutory",
    summary:
      "Track the configurable tax period, working, reviewer, payment, return acknowledgement and exceptions.",
  },
  {
    key: "finance.pf-esic-pt",
    label: "PF, ESIC and professional tax",
    group: "Statutory",
    summary:
      "Track each configured statutory obligation, period, owner, review, filing evidence and acknowledgement.",
  },
  {
    key: "finance.gst",
    label: "GST reconciliation and filing",
    group: "Statutory",
    summary:
      "Reconcile sales, purchases, tax ledgers and input credit; record approved working and filing acknowledgement.",
  },
  {
    key: "finance.income-tax",
    label: "Income tax and notices",
    group: "Statutory",
    summary:
      "Track notice or assessment, response owner, evidence, due date and approval.",
  },
  {
    key: "finance.fci-work-verification",
    label: "Contract work and proof verification",
    group: "Contract billing",
    summary:
      "Verify contract work, movement, rate source, supporting proof and exceptions before bill preparation.",
  },
  {
    key: "finance.fci-bill-submission",
    label: "Contract bill submission and reconciliation",
    group: "Contract billing",
    summary:
      "Track bill pack, submission reference, acknowledgement, deductions, receivable and settlement.",
  },
  {
    key: "finance.rail-trip-verification",
    label: "Rail trip and expense verification",
    group: "Contract billing",
    summary:
      "Reconcile trips, movement records, freight and expenses to supporting proof.",
  },
  {
    key: "finance.rail-bill",
    label: "Rail or rake bill and settlement",
    group: "Contract billing",
    summary:
      "Prepare a supported bill, record submission and reconcile accepted amount, deductions and payment.",
  },
  {
    key: "finance.receivables",
    label: "Client receivable collection",
    group: "Receivables and vendors",
    summary:
      "Record due amount, contact outcome, promised date, dispute and collection follow-up.",
    href: "/accounts/receipts",
  },
  {
    key: "finance.ndc",
    label: "No Dues Certificate request",
    group: "Receivables and vendors",
    summary:
      "Review ledger and open transactions, route exceptions, record approval and issued certificate reference.",
  },
  {
    key: "finance.vendor-bill",
    label: "Vendor bill verification and payment follow-up",
    group: "Receivables and vendors",
    summary:
      "Verify source bill and linked operations, duplicate checks, allocation, approval and payment status.",
    href: "/accounts/vendor-payments",
  },
  {
    key: "finance.internal-audit",
    label: "Internal audit and exception resolution",
    group: "Controls and close",
    summary:
      "Record audit period, finding, evidence, owner, corrective action and independent closure review.",
  },
  {
    key: "finance.period-close",
    label: "Period close checklist",
    group: "Controls and close",
    summary:
      "Track reconciliations, open items, ledger balances, approvals and close evidence for a selected company and period.",
  },
  {
    key: "finance.financial-statements",
    label: "Statements and audit close pack",
    group: "Controls and close",
    summary:
      "Track trial balance, P&L, balance sheet, cash flow, supporting schedules and review sign-offs.",
  },
  {
    key: "finance.records-retention",
    label: "Finance records and access review",
    group: "Controls and close",
    summary:
      "Record filing location, retention category, access review and retrieval evidence.",
  },
  {
    key: "finance.team-review",
    label: "Finance team and SOP review",
    group: "Controls and close",
    summary:
      "Record task allocation, review outcomes, SOP updates and unresolved coaching or control items.",
  },
];

const statuses: { value: WorkflowStatus | "ALL"; label: string }[] = [
  { value: "ALL", label: "All work" },
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "PENDING_REVIEW", label: "Pending review" },
  { value: "ON_HOLD", label: "On hold" },
  { value: "COMPLETED", label: "Completed" },
];

const statusLabels: Record<WorkflowStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  PENDING_REVIEW: "Pending review",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export default function WorkflowWorkbench({
  module,
}: {
  module: WorkflowModule;
}) {
  const queryClient = useQueryClient();
  const canManage = useCan(
    module === "finance"
      ? PERMS.FINANCE_WORKFLOW.MANAGE
      : PERMS.CUSTOMER_CARE.MANAGE,
  );
  const canApprove = useCan(PERMS.FINANCE_WORKFLOW.APPROVE);
  const canViewAttachments = useCan(PERMS.ATTACHMENTS.VIEW);
  const templates = module === "finance" ? financeTasks : customerCareTasks;
  const title =
    module === "finance"
      ? "Finance Manager Workbench"
      : "Customer Care Workbench";
  const [status, setStatus] = React.useState<WorkflowStatus | "ALL">("ALL");
  const [search, setSearch] = React.useState("");
  const [templateKey, setTemplateKey] = React.useState(templates[0]?.key ?? "");
  const [dueAt, setDueAt] = React.useState("");
  const [reportDate, setReportDate] = React.useState(() =>
    new Date().toLocaleDateString("en-CA"),
  );
  const [periodStart, setPeriodStart] = React.useState("");
  const [periodEnd, setPeriodEnd] = React.useState("");
  const [branchId, setBranchId] = React.useState("");
  const [customerId, setCustomerId] = React.useState("");
  const [assignedToId, setAssignedToId] = React.useState("");
  const [sourceType, setSourceType] = React.useState("");
  const [sourceId, setSourceId] = React.useState("");
  const [workDetails, setWorkDetails] = React.useState("");
  const [priority, setPriority] =
    React.useState<WorkflowCase["priority"]>("NORMAL");
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  const selectedTemplate =
    templates.find((item) => item.key === templateKey) ?? templates[0];

  const query = useQuery({
    queryKey: ["workflow-cases", module, status],
    queryFn: () => workflowCaseApi.list(module, status),
  });
  const dailyReport = useQuery({
    queryKey: ["customer-care", "daily-bookings", reportDate],
    queryFn: () => workflowCaseApi.dailyBookings(reportDate),
    enabled: module === "customer-care",
  });
  const branchOptions = useQuery({
    queryKey: ["workflow-cases", "branch-options"],
    queryFn: async () =>
      (
        await api.get<{ ok: true; data: MasterOption[] }>("/branches", {
          params: { page: 0, size: 500 },
        })
      ).data.data,
  });
  const customerOptions = useQuery({
    queryKey: ["workflow-cases", "customer-options"],
    queryFn: async () =>
      (
        await api.get<{ ok: true; data: MasterOption[] }>("/customers", {
          params: { page: 0, size: 500 },
        })
      ).data.data,
  });
  const assigneeOptions = useQuery({
    queryKey: ["workflow-cases", "assignees", module],
    queryFn: () => workflowCaseApi.assignees(module),
    enabled: canManage,
  });
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["workflow-cases", module] });
  const createMutation = useMutation({
    mutationFn: () => {
      if (!selectedTemplate) throw new Error("Select a workflow type");
      return workflowCaseApi.create({
        module,
        workflowKey: selectedTemplate.key,
        title: selectedTemplate.label,
        description: selectedTemplate.summary,
        priority,
        dueAt: dueAt ? new Date(`${dueAt}T12:00:00`).toISOString() : null,
        periodStart: periodStart
          ? new Date(`${periodStart}T12:00:00`).toISOString()
          : null,
        periodEnd: periodEnd
          ? new Date(`${periodEnd}T12:00:00`).toISOString()
          : null,
        ...(branchId ? { branchId } : {}),
        ...(customerId ? { customerId } : {}),
        ...(assignedToId ? { assignedToId } : {}),
        ...(sourceType.trim() ? { sourceType: sourceType.trim() } : {}),
        ...(sourceId.trim() ? { sourceId: sourceId.trim() } : {}),
        ...(workDetails.trim()
          ? { payload: { details: workDetails.trim() } }
          : {}),
      });
    },
    onSuccess: () => {
      toast.success("Work item opened");
      setDueAt("");
      setPeriodStart("");
      setPeriodEnd("");
      refresh();
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Could not open work item",
      ),
  });
  const updateMutation = useMutation({
    mutationFn: ({
      item,
      next,
      message,
      ownerId,
      details,
    }: {
      item: WorkflowCase;
      next?: WorkflowStatus;
      message: string;
      ownerId?: string | null;
      details?: string;
    }) =>
      workflowCaseApi.update(item.id, {
        version: item.version,
        ...(next ? { status: next } : {}),
        ...(ownerId !== undefined ? { assignedToId: ownerId } : {}),
        ...(message ? { note: message } : {}),
        ...(details !== undefined
          ? { payload: { ...(item.payload ?? {}), details } }
          : {}),
      }),
    onSuccess: () => {
      setNote("");
      refresh();
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Could not update work item",
      ),
  });
  const approveMutation = useMutation({
    mutationFn: (item: WorkflowCase) =>
      workflowCaseApi.approve(item.id, item.version, note.trim()),
    onSuccess: () => {
      setNote("");
      toast.success("Review recorded");
      refresh();
    },
    onError: (error) =>
      toast.error(
        error instanceof Error ? error.message : "Could not approve work item",
      ),
  });

  const items = (query.data ?? []).filter((item) => {
    const needle = search.trim().toLowerCase();
    return (
      !needle ||
      [
        item.title,
        item.description,
        item.customer?.name,
        item.branch?.name,
        item.sourceId,
      ].some((value) => value?.toLowerCase().includes(needle))
    );
  });
  const selected = items.find((item) => item.id === selectedId) ?? null;
  const openCount = (query.data ?? []).filter(
    (item) => !["COMPLETED", "CANCELLED"].includes(item.status),
  ).length;
  const overdueCount = (query.data ?? []).filter(
    (item) =>
      item.dueAt &&
      new Date(item.dueAt) < new Date() &&
      !["COMPLETED", "CANCELLED"].includes(item.status),
  ).length;

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-4 md:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Operations / {module === "finance" ? "Finance" : "Customer Care"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold">{title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            Track owners, periods, due dates, exceptions and approvals against
            existing ERP records.
          </p>
        </div>
        <Button variant="outline" onClick={() => void query.refetch()}>
          <IconRefresh size={16} className="mr-2" />
          Refresh
        </Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryCard label="Open items" value={openCount} />
        <SummaryCard
          label="Overdue follow-ups"
          value={overdueCount}
          alert={overdueCount > 0}
        />
        <SummaryCard label="Workflow types" value={templates.length} />
      </div>

      {module === "customer-care" && (
        <section className="space-y-4 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                Daily booking and LR report
              </h2>
              <p className="text-sm text-muted-foreground">
                Branch scoped from the active user, with month to date totals
                and LR level exceptions.
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="date"
                value={reportDate}
                onChange={(event) => setReportDate(event.target.value)}
                className="h-9 rounded-md border bg-background px-3 text-sm"
              />
              <Button
                variant="outline"
                disabled={!dailyReport.data}
                onClick={() =>
                  downloadBookingCsv(dailyReport.data!.rows, reportDate)
                }
              >
                Export CSV
              </Button>
            </div>
          </div>
          {dailyReport.isLoading ? (
            <p className="py-4 text-sm text-muted-foreground">
              Loading booking totals…
            </p>
          ) : dailyReport.isError ? (
            <p className="py-4 text-sm text-destructive">
              Could not load booking report. Check Customer Care and LR access.
            </p>
          ) : (
            dailyReport.data && (
              <>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                  {[
                    ["Bookings today", dailyReport.data.totals.bookingsToday],
                    ["LRs today", dailyReport.data.totals.lrsToday],
                    [
                      "Bookings MTD",
                      dailyReport.data.totals.bookingsMonthToDate,
                    ],
                    [
                      "Rail bookings MTD",
                      dailyReport.data.totals.railBookingsMonthToDate,
                    ],
                    [
                      "Road bookings MTD",
                      dailyReport.data.totals.roadBookingsMonthToDate,
                    ],
                    ["LRs MTD", dailyReport.data.totals.lrsMonthToDate],
                    [
                      "Delivered MTD",
                      dailyReport.data.totals.deliveredMonthToDate,
                    ],
                    [
                      "POD pending MTD",
                      dailyReport.data.totals.pendingPodMonthToDate,
                    ],
                    [
                      "Billed value MTD",
                      formatPaise(
                        dailyReport.data.totals.billedValueMonthToDate,
                      ),
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="rounded-lg bg-muted/40 p-3"
                    >
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="mt-1 font-semibold">{value}</p>
                    </div>
                  ))}
                </div>
                <div className="overflow-x-auto rounded-lg border">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                      <tr>
                        <th className="px-3 py-2">Booking</th>
                        <th className="px-3 py-2">Branch / mode</th>
                        <th className="px-3 py-2">Customer</th>
                        <th className="px-3 py-2">LRs</th>
                        <th className="px-3 py-2">Freight</th>
                        <th className="px-3 py-2">Exceptions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dailyReport.data.rows.map((row) => (
                        <tr key={row.id} className="border-t align-top">
                          <td className="px-3 py-2">
                            <a
                              className="font-medium text-primary hover:underline"
                              href={`/lorry-receipts?search=${encodeURIComponent(row.groupNumber)}`}
                            >
                              {row.groupNumber}
                            </a>
                            <span className="block text-xs text-muted-foreground">
                              {new Date(row.bookedAt).toLocaleTimeString()}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {row.branch.name}
                            <span className="block text-xs text-muted-foreground">
                              {row.mode}
                            </span>
                          </td>
                          <td className="px-3 py-2">{row.customer.name}</td>
                          <td className="px-3 py-2">
                            {row.lrs.length}
                            <span className="block max-w-44 truncate text-xs text-muted-foreground">
                              {row.lrs.map((lr) => lr.lrNumber).join(", ")}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {row.freightAmount
                              ? formatPaise(row.freightAmount)
                              : "—"}
                          </td>
                          <td className="px-3 py-2">
                            {row.missingBookingAmount.length > 0 && (
                              <span className="mr-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-900">
                                Amount missing:{" "}
                                {row.missingBookingAmount.join(", ")}
                              </span>
                            )}
                            {row.pendingPod.length > 0 && (
                              <span className="inline-block rounded bg-muted px-1.5 py-0.5 text-xs">
                                POD pending: {row.pendingPod.join(", ")}
                              </span>
                            )}
                            {!row.missingBookingAmount.length &&
                              !row.pendingPod.length && (
                                <span className="text-xs text-muted-foreground">
                                  No open document flags
                                </span>
                              )}
                          </td>
                        </tr>
                      ))}
                      {dailyReport.data.rows.length === 0 && (
                        <tr>
                          <td
                            colSpan={6}
                            className="px-4 py-8 text-center text-muted-foreground"
                          >
                            No bookings on this date.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )
          )}
        </section>
      )}

      <section className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
        <div className="space-y-4 rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Work queue</h2>
            <div className="flex gap-2">
              <label className="relative">
                <IconSearch
                  size={16}
                  className="absolute left-2.5 top-2.5 text-muted-foreground"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search work"
                  className="h-9 rounded-md border bg-background pl-8 pr-3 text-sm"
                />
              </label>
              <select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as WorkflowStatus | "ALL")
                }
                className="h-9 rounded-md border bg-background px-2 text-sm"
              >
                {statuses.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {query.isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Loading work queue…
            </p>
          ) : query.isError ? (
            <p className="py-8 text-center text-sm text-destructive">
              Could not load work queue. Refresh or check your access.
            </p>
          ) : items.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8 text-center">
              <p className="font-medium">No matching work items</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Open an item from the workflow list to track it here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setSelectedId(item.id);
                    setNote("");
                    setWorkDetails(String(item.payload?.details ?? ""));
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted/50 ${selectedId === item.id ? "border-primary bg-muted/50" : ""}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{item.title}</span>
                    <StatusPill status={item.status} />
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                    {item.description}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span>{item.branch?.name ?? "No branch"}</span>
                    {item.customer && <span>{item.customer.name}</span>}
                    {item.dueAt && (
                      <span
                        className={
                          new Date(item.dueAt) < new Date() &&
                          item.status !== "COMPLETED"
                            ? "font-semibold text-destructive"
                            : ""
                        }
                      >
                        Due {new Date(item.dueAt).toLocaleDateString()}
                      </span>
                    )}
                    <span>
                      {item.assignedTo
                        ? `Owner: ${item.assignedTo.firstName} ${item.assignedTo.lastName}`
                        : "Unassigned"}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4 rounded-xl border bg-card p-4">
          <h2 className="text-lg font-semibold">Open workflow item</h2>
          {canManage ? (
            <>
              <label className="grid gap-1.5 text-sm font-medium">
                Workflow
                <select
                  value={templateKey}
                  onChange={(event) => setTemplateKey(event.target.value)}
                  className="h-10 rounded-md border bg-background px-3 font-normal"
                >
                  {grouped(templates).map(([group, rows]) => (
                    <optgroup key={group} label={group}>
                      {rows.map((task) => (
                        <option key={task.key} value={task.key}>
                          {task.label}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              {selectedTemplate && (
                <div className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
                  {selectedTemplate.summary}
                  {selectedTemplate.href && (
                    <a
                      className="mt-2 inline-flex items-center gap-1 font-medium text-primary"
                      href={selectedTemplate.href}
                    >
                      Open linked ERP area <IconArrowUpRight size={14} />
                    </a>
                  )}
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm">
                  Branch
                  <select
                    value={branchId}
                    onChange={(event) => setBranchId(event.target.value)}
                    className="h-10 rounded-md border bg-background px-3"
                  >
                    <option value="">My branch</option>
                    {(branchOptions.data ?? []).map((branch) => (
                      <option key={branch.id} value={branch.id}>
                        {branch.name}
                        {branch.branchCode ? ` (${branch.branchCode})` : ""}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1 text-sm">
                  Customer (optional)
                  <select
                    value={customerId}
                    onChange={(event) => setCustomerId(event.target.value)}
                    className="h-10 rounded-md border bg-background px-3"
                  >
                    <option value="">Not linked</option>
                    {(customerOptions.data ?? []).map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="grid gap-1 text-sm">
                Owner (optional)
                <select
                  value={assignedToId}
                  onChange={(event) => setAssignedToId(event.target.value)}
                  className="h-10 rounded-md border bg-background px-3"
                >
                  <option value="">Unassigned</option>
                  {(assigneeOptions.data ?? []).map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm">
                  Source record type
                  <input
                    value={sourceType}
                    onChange={(event) => setSourceType(event.target.value)}
                    placeholder="LR, bill, trip, filing…"
                    className="h-10 rounded-md border bg-background px-3"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Source record ID
                  <input
                    value={sourceId}
                    onChange={(event) => setSourceId(event.target.value)}
                    placeholder="ERP record number or ID"
                    className="h-10 rounded-md border bg-background px-3"
                  />
                </label>
              </div>
              <label className="grid gap-1 text-sm">
                Work details and evidence references
                <textarea
                  value={workDetails}
                  onChange={(event) => setWorkDetails(event.target.value)}
                  placeholder="Enter verified values, call outcome, document references, reconciliation differences, reviewer or next action."
                  className="min-h-24 rounded-md border bg-background p-3"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm">
                  Due date
                  <input
                    type="date"
                    value={dueAt}
                    onChange={(event) => setDueAt(event.target.value)}
                    className="h-10 rounded-md border bg-background px-3"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Priority
                  <select
                    value={priority}
                    onChange={(event) =>
                      setPriority(
                        event.target.value as WorkflowCase["priority"],
                      )
                    }
                    className="h-10 rounded-md border bg-background px-3"
                  >
                    <option value="LOW">Low</option>
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1 text-sm">
                  Period start{module === "finance" ? " (required)" : ""}
                  <input
                    type="date"
                    value={periodStart}
                    onChange={(event) => setPeriodStart(event.target.value)}
                    className="h-10 rounded-md border bg-background px-3"
                    required={module === "finance"}
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  Period end
                  <input
                    type="date"
                    value={periodEnd}
                    onChange={(event) => setPeriodEnd(event.target.value)}
                    min={periodStart || undefined}
                    className="h-10 rounded-md border bg-background px-3"
                  />
                </label>
              </div>
              <p className="text-xs text-muted-foreground">
                Branch, company, customer, source record, evidence and follow-up
                details can be attached as the work is recorded. Use the source
                module for actual bills, receipts, payments, LR changes and
                filings.
              </p>
              <Button
                disabled={
                  !selectedTemplate ||
                  createMutation.isPending ||
                  (module === "finance" && !periodStart)
                }
                onClick={() => createMutation.mutate()}
              >
                <IconPlus size={16} className="mr-2" />
                Open work item
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              You have read access to the work queue. A manager permission is
              needed to open or update items.
            </p>
          )}

          {selected && (
            <div className="mt-3 border-t pt-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">Work item details</h3>
                <span className="text-xs text-muted-foreground">
                  Updated {new Date(selected.updatedAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-2 text-sm">{selected.description}</p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                <span>Key: {selected.workflowKey}</span>
                {selected.sourceType && (
                  <span>
                    Source: {selected.sourceType} {selected.sourceId}
                  </span>
                )}
                {selected.periodStart && (
                  <span>
                    Period:{" "}
                    {new Date(selected.periodStart).toLocaleDateString()} –{" "}
                    {selected.periodEnd
                      ? new Date(selected.periodEnd).toLocaleDateString()
                      : "open"}
                  </span>
                )}
              </div>
              {typeof selected.payload?.details === "string" &&
                selected.payload.details && (
                  <div className="mt-3 whitespace-pre-wrap rounded-md bg-muted/40 p-3 text-sm">
                    <p className="mb-1 text-xs font-semibold uppercase text-muted-foreground">
                      Recorded work details
                    </p>
                    {selected.payload.details}
                  </div>
                )}
              {canManage &&
                selected.status !== "COMPLETED" &&
                selected.status !== "CANCELLED" && (
                  <div className="mt-3 space-y-2">
                    <label className="grid gap-1 text-sm">
                      Assigned owner
                      <select
                        value={selected.assignedToId ?? ""}
                        onChange={(event) =>
                          updateMutation.mutate({
                            item: selected,
                            message: "",
                            ownerId: event.target.value || null,
                          })
                        }
                        className="h-9 rounded-md border bg-background px-2"
                      >
                        <option value="">Unassigned</option>
                        {(assigneeOptions.data ?? []).map((user) => (
                          <option key={user.id} value={user.id}>
                            {user.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <textarea
                      value={workDetails}
                      onChange={(event) => setWorkDetails(event.target.value)}
                      placeholder="Update verified values, evidence references or next action"
                      className="min-h-24 w-full rounded-md border bg-background p-2 text-sm"
                    />
                    <textarea
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      placeholder="Reason for status change, response or handoff"
                      className="min-h-20 w-full rounded-md border bg-background p-2 text-sm"
                    />
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={
                          (!note.trim() &&
                            workDetails ===
                              String(selected.payload?.details ?? "")) ||
                          updateMutation.isPending
                        }
                        onClick={() =>
                          updateMutation.mutate({
                            item: selected,
                            message: note.trim(),
                            details: workDetails,
                          })
                        }
                      >
                        Save update
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            item: selected,
                            next: "IN_PROGRESS",
                            message: note.trim(),
                            details: workDetails,
                          })
                        }
                      >
                        Start / add note
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!note.trim() || updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            item: selected,
                            next: "ON_HOLD",
                            message: note.trim(),
                            details: workDetails,
                          })
                        }
                      >
                        Hold with reason
                      </Button>
                      <Button
                        size="sm"
                        disabled={!note.trim() || updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutate({
                            item: selected,
                            next: "PENDING_REVIEW",
                            message: note.trim(),
                            details: workDetails,
                          })
                        }
                      >
                        Send for review
                      </Button>
                      {module === "finance" && canApprove && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={!note.trim() || approveMutation.isPending}
                          onClick={() => approveMutation.mutate(selected)}
                        >
                          <IconCircleCheck size={15} className="mr-1" />
                          Approve
                        </Button>
                      )}
                      {module === "customer-care" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={!note.trim() || updateMutation.isPending}
                          onClick={() =>
                            updateMutation.mutate({
                              item: selected,
                              next: "COMPLETED",
                              message: note.trim(),
                              details: workDetails,
                            })
                          }
                        >
                          Complete
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              <div className="mt-4">
                <p className="mb-2 text-sm font-semibold">Audit history</p>
                {selected.events?.length ? (
                  <ol className="space-y-2">
                    {selected.events.map((event) => (
                      <li key={event.id} className="flex gap-2 text-xs">
                        <IconCalendar
                          size={14}
                          className="mt-0.5 shrink-0 text-muted-foreground"
                        />
                        <span>
                          <strong>{event.action.replaceAll("_", " ")}</strong>
                          {event.note ? ` · ${event.note}` : ""}
                          <span className="block text-muted-foreground">
                            {new Date(event.createdAt).toLocaleString()}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No history recorded.
                  </p>
                )}
              </div>
              {canViewAttachments && (
                <div className="mt-4 border-t pt-4">
                  <p className="mb-2 text-sm font-semibold">
                    Supporting documents
                  </p>
                  <AttachmentPanel
                    api={attachmentApi}
                    entityType="workflow-case"
                    entityId={selected.id}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      <section className="rounded-xl border bg-card p-4">
        <h2 className="text-lg font-semibold">Connected ERP areas</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Complete transactions in their source modules; this workbench records
          follow-up, evidence and review status.
        </p>
        <div className="flex flex-wrap gap-2">
          {(module === "finance" ? financeTasks : customerCareTasks)
            .filter((task) => task.href)
            .map((task) => (
              <a
                key={task.key}
                href={task.href}
                className="inline-flex items-center gap-1 rounded-md border px-3 py-2 text-sm hover:bg-muted"
              >
                {task.label}
                <IconArrowUpRight size={14} />
              </a>
            ))}
        </div>
      </section>
    </main>
  );
}

function SummaryCard({
  label,
  value,
  alert,
}: {
  label: string;
  value: number;
  alert?: boolean;
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold ${alert ? "text-destructive" : ""}`}
      >
        {value}
      </p>
    </div>
  );
}
function StatusPill({ status }: { status: WorkflowStatus }) {
  return (
    <span className="rounded-full border bg-muted/50 px-2 py-0.5 text-xs">
      {statusLabels[status]}
    </span>
  );
}
function grouped(tasks: TaskTemplate[]) {
  const map = new Map<string, TaskTemplate[]>();
  for (const item of tasks)
    map.set(item.group, [...(map.get(item.group) ?? []), item]);
  return [...map.entries()];
}

function downloadBookingCsv(rows: DailyBookingReport["rows"], date: string) {
  const fields = [
    "groupNumber",
    "bookedAt",
    "branch",
    "mode",
    "customer",
    "LR numbers",
    "missing amounts",
    "pending POD",
    "freight minor units",
  ];
  const quote = (value: unknown) => {
    const text = String(value ?? "");
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
  };
  const body = [
    fields.map(quote).join(","),
    ...rows.map((row) =>
      [
        row.groupNumber,
        row.bookedAt,
        row.branch.name,
        row.mode,
        row.customer.name,
        row.lrs.map((lr) => lr.lrNumber).join("; "),
        row.missingBookingAmount.join("; "),
        row.pendingPod.join("; "),
        row.freightAmount,
      ]
        .map(quote)
        .join(","),
    ),
  ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([body], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `customer-care-bookings-${date}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
