export type WorkflowModule = "customer-care" | "finance";
export type WorkflowStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "PENDING_REVIEW"
  | "ON_HOLD"
  | "COMPLETED"
  | "CANCELLED";

export type WorkflowPolicyResult = { ok: true } | { ok: false; reason: string };

/** Shared write-path policy. Approval of Finance is handled only by /approve. */
export function validateWorkflowUpdatePolicy(input: {
  module: WorkflowModule;
  currentStatus: WorkflowStatus;
  nextStatus?: WorkflowStatus;
  note?: string;
}): WorkflowPolicyResult {
  const { module, currentStatus, nextStatus, note } = input;
  if (!nextStatus) return { ok: true };
  if (module === "finance" && nextStatus === "COMPLETED") {
    return {
      ok: false,
      reason: "Finance work must be completed through the approval action",
    };
  }
  if (currentStatus === "COMPLETED" || currentStatus === "CANCELLED") {
    return {
      ok: false,
      reason: "Completed or cancelled work cannot be changed",
    };
  }
  if (
    ["ON_HOLD", "CANCELLED", "COMPLETED"].includes(nextStatus) &&
    !note?.trim()
  ) {
    return {
      ok: false,
      reason: "A reason is required for hold, cancellation, or completion",
    };
  }
  return { ok: true };
}

export function canApproveWorkflow(input: {
  status: WorkflowStatus;
  createdById: string;
  actorId: string;
}): WorkflowPolicyResult {
  if (input.createdById === input.actorId) {
    return {
      ok: false,
      reason: "The creator cannot approve their own work item",
    };
  }
  if (input.status !== "PENDING_REVIEW") {
    return {
      ok: false,
      reason: "Only work submitted for review can be approved",
    };
  }
  return { ok: true };
}
