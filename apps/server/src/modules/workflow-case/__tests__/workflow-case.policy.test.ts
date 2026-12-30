import { describe, expect, it } from "vitest";
import {
  canApproveWorkflow,
  validateWorkflowUpdatePolicy,
} from "../workflow-case.policy.js";

describe("workflow write policy", () => {
  it("does not allow Finance managers to complete cases directly", () => {
    expect(
      validateWorkflowUpdatePolicy({
        module: "finance",
        currentStatus: "PENDING_REVIEW",
        nextStatus: "COMPLETED",
        note: "reviewed",
      }),
    ).toEqual({
      ok: false,
      reason: "Finance work must be completed through the approval action",
    });
  });

  it("requires a reason to hold or cancel a work item", () => {
    expect(
      validateWorkflowUpdatePolicy({
        module: "customer-care",
        currentStatus: "OPEN",
        nextStatus: "ON_HOLD",
      }).ok,
    ).toBe(false);
    expect(
      validateWorkflowUpdatePolicy({
        module: "customer-care",
        currentStatus: "OPEN",
        nextStatus: "CANCELLED",
        note: "duplicate",
      }).ok,
    ).toBe(true);
  });

  it("keeps terminal work items closed", () => {
    expect(
      validateWorkflowUpdatePolicy({
        module: "customer-care",
        currentStatus: "COMPLETED",
        nextStatus: "IN_PROGRESS",
      }).ok,
    ).toBe(false);
    expect(
      validateWorkflowUpdatePolicy({
        module: "finance",
        currentStatus: "CANCELLED",
        nextStatus: "OPEN",
      }).ok,
    ).toBe(false);
  });

  it("only allows non-creators to approve submitted Finance work", () => {
    expect(
      canApproveWorkflow({
        status: "OPEN",
        createdById: "creator",
        actorId: "reviewer",
      }).ok,
    ).toBe(false);
    expect(
      canApproveWorkflow({
        status: "PENDING_REVIEW",
        createdById: "creator",
        actorId: "creator",
      }).ok,
    ).toBe(false);
    expect(
      canApproveWorkflow({
        status: "PENDING_REVIEW",
        createdById: "creator",
        actorId: "reviewer",
      }),
    ).toEqual({ ok: true });
  });
});
