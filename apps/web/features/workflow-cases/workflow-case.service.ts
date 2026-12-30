import { api } from "@/lib/api";

export type WorkflowModule = "customer-care" | "finance";
export type WorkflowStatus = "OPEN" | "IN_PROGRESS" | "PENDING_REVIEW" | "ON_HOLD" | "COMPLETED" | "CANCELLED";
export type WorkflowEvent = {
  id: string;
  action: string;
  fromStatus: WorkflowStatus | null;
  toStatus: WorkflowStatus | null;
  note: string | null;
  createdAt: string;
  actorId: string | null;
};
export type WorkflowCase = {
  id: string;
  workflowKey: string;
  title: string;
  description: string | null;
  status: WorkflowStatus;
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  companyId: string | null;
  branchId: string | null;
  customerId: string | null;
  sourceType: string | null;
  sourceId: string | null;
  assignedToId: string | null;
  dueAt: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  payload: Record<string, unknown> | null;
  createdById: string;
  approvedById: string | null;
  approvedAt: string | null;
  completedAt: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  events: WorkflowEvent[];
  customer?: { id: string; name: string } | null;
  branch?: { id: string; name: string; branchCode: string } | null;
  assignedTo?: { id: string; firstName: string; lastName: string } | null;
  createdBy?: { id: string; firstName: string; lastName: string } | null;
  approvedBy?: { id: string; firstName: string; lastName: string } | null;
};
export type DailyBookingReport = {
  date: string;
  totals: {
    bookingsToday: number;
    lrsToday: number;
    bookingsMonthToDate: number;
    lrsMonthToDate: number;
    railBookingsMonthToDate: number;
    roadBookingsMonthToDate: number;
    billedValueMonthToDate: string;
    pendingPodMonthToDate: number;
    deliveredMonthToDate: number;
  };
  rows: Array<{
    id: string;
    groupNumber: string;
    bookedAt: string;
    mode: string;
    branch: { id: string; name: string; branchCode: string };
    customer: { id: string; name: string };
    consignee: { id: string; name: string };
    freightAmount: string | null;
    lrs: Array<{ id: string; lrNumber: string; status: string; billingStatus: string; invoiceAmount: string | null; invoiceNumber: string | null; delivery: { id: string } | null; acknowledgement: { id: string; receivedAt: string } | null }>;
    missingBookingAmount: string[];
    pendingPod: string[];
  }>;
};

type ApiResponse<T> = { ok: true; data: T };
const data = <T,>(response: { data: ApiResponse<T> }): T => response.data.data;

export const workflowCaseApi = {
  assignees: async (module: WorkflowModule) =>
    data(await api.get<ApiResponse<Array<{ id: string; name: string }>>>(`/workflow-cases/assignees?module=${module}`)),
  dailyBookings: async (date: string) =>
    data(await api.get<ApiResponse<DailyBookingReport>>(`/workflow-cases/customer-care/daily-bookings?date=${date}`)),
  list: async (module: WorkflowModule, status?: WorkflowStatus | "ALL") =>
    data(await api.get<ApiResponse<WorkflowCase[]>>(`/workflow-cases/cases?module=${module}${status && status !== "ALL" ? `&status=${status}` : ""}`)),
  create: async (body: {
    module: WorkflowModule;
    workflowKey: string;
    title: string;
    description?: string;
    priority: WorkflowCase["priority"];
    dueAt?: string | null;
    assignedToId?: string | null;
    periodStart?: string | null;
    periodEnd?: string | null;
    sourceType?: string;
    sourceId?: string;
    payload?: Record<string, unknown>;
  }) => data(await api.post<ApiResponse<WorkflowCase>>("/workflow-cases/cases", body)),
  update: async (id: string, body: {
    version: number;
    status?: WorkflowStatus;
    assignedToId?: string | null;
    dueAt?: string | null;
    priority?: WorkflowCase["priority"];
    note?: string;
    payload?: Record<string, unknown>;
  }) => data(await api.patch<ApiResponse<WorkflowCase>>(`/workflow-cases/cases/${id}`, body)),
  approve: async (id: string, version: number, note: string) =>
    data(await api.post<ApiResponse<WorkflowCase>>(`/workflow-cases/cases/${id}/approve`, { version, note })),
};
