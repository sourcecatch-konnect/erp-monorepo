BEGIN;

CREATE TYPE "WorkflowCaseStatus" AS ENUM (
  'OPEN', 'IN_PROGRESS', 'PENDING_REVIEW', 'ON_HOLD', 'COMPLETED', 'CANCELLED'
);

CREATE TABLE "WorkflowCase" (
  "id" TEXT NOT NULL,
  "workflowKey" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" "WorkflowCaseStatus" NOT NULL DEFAULT 'OPEN',
  "priority" TEXT NOT NULL DEFAULT 'NORMAL',
  "companyId" TEXT NOT NULL,
  "branchId" TEXT NOT NULL,
  "customerId" TEXT,
  "sourceType" TEXT,
  "sourceId" TEXT,
  "assignedToId" TEXT,
  "dueAt" TIMESTAMP(3),
  "periodStart" DATE,
  "periodEnd" DATE,
  "payload" JSONB,
  "createdById" TEXT NOT NULL,
  "approvedById" TEXT,
  "approvedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "deletedAt" TIMESTAMP(3),
  CONSTRAINT "WorkflowCase_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "WorkflowCase_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "WorkflowCase_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "WorkflowCase_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "WorkflowCase_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "WorkflowCase_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "WorkflowCase_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "WorkflowCaseEvent" (
  "id" TEXT NOT NULL,
  "caseId" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "fromStatus" "WorkflowCaseStatus",
  "toStatus" "WorkflowCaseStatus",
  "note" TEXT,
  "payload" JSONB,
  "actorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "WorkflowCaseEvent_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "WorkflowCaseEvent_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "WorkflowCase"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "WorkflowCaseEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE FUNCTION "reject_workflow_case_event_mutation"() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'WorkflowCaseEvent is append-only';
END;
$$;

CREATE TRIGGER "WorkflowCaseEvent_append_only"
BEFORE UPDATE OR DELETE ON "WorkflowCaseEvent"
FOR EACH ROW EXECUTE FUNCTION "reject_workflow_case_event_mutation"();

CREATE INDEX "WorkflowCase_workflowKey_status_dueAt_idx" ON "WorkflowCase"("workflowKey", "status", "dueAt");
CREATE INDEX "WorkflowCase_companyId_periodStart_periodEnd_idx" ON "WorkflowCase"("companyId", "periodStart", "periodEnd");
CREATE INDEX "WorkflowCase_branchId_status_idx" ON "WorkflowCase"("branchId", "status");
CREATE INDEX "WorkflowCase_customerId_workflowKey_idx" ON "WorkflowCase"("customerId", "workflowKey");
CREATE INDEX "WorkflowCase_sourceType_sourceId_idx" ON "WorkflowCase"("sourceType", "sourceId");
CREATE INDEX "WorkflowCase_assignedToId_status_idx" ON "WorkflowCase"("assignedToId", "status");
CREATE INDEX "WorkflowCase_deletedAt_idx" ON "WorkflowCase"("deletedAt");
CREATE INDEX "WorkflowCaseEvent_caseId_createdAt_idx" ON "WorkflowCaseEvent"("caseId", "createdAt");
CREATE INDEX "WorkflowCaseEvent_actorId_createdAt_idx" ON "WorkflowCaseEvent"("actorId", "createdAt");

COMMIT;
