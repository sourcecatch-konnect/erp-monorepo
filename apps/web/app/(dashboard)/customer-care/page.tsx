import { ProtectedRoute } from "@/features/auth";
import { WorkflowWorkbench } from "@/features/workflow-cases";
import { PERMS } from "@skerp/types";

export default function Page() {
  return <ProtectedRoute permission={PERMS.CUSTOMER_CARE.VIEW}><WorkflowWorkbench module="customer-care" /></ProtectedRoute>;
}
