import { ProtectedRoute } from "@/features/auth";
import { WorkflowWorkbench } from "@/features/workflow-cases";
import { PERMS } from "@skerp/types";

export default function Page() {
  return <ProtectedRoute permission={PERMS.FINANCE_WORKFLOW.VIEW}><WorkflowWorkbench module="finance" /></ProtectedRoute>;
}
