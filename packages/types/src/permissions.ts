/**
 * RBAC permission registry — single source of truth for every gated action.
 *
 * Convention: lowercase `resource.action` strings, dot-separated.
 *   - Masters: `masters.<slug>.<action>` (slug matches the master registry).
 *   - Non-master resources: `<resource>.<action>`.
 *   - Non-CRUD verbs: `.approve`, `.cancel`, `.close`, `.bulk_import`,
 *     `.export`, `.generate_invoice`.
 *
 * Add new keys here, then re-run the seed script so they appear in the
 * `Permission` catalog table. Never hard-code a string at a call site.
 */

type CrudAction = "view" | "create" | "update" | "delete";

export type MasterSlug =
  | "state"
  | "city"
  | "area"
  | "transport"
  | "vehicle"
  | "spare-category"
  | "spare-part"
  | "spare-part-supplier"
  | "customer"
  | "company"
  | "branch"
  | "route"
  | "warehouse"
  | "driver"
  | "labour"
  | "goods"
  | "unit-of-measure"
  | "pump"
  | "wagon"
  | "railway-freight"
  | "agreement"
  | "rate-matrix"
  | "vehicle-type"
  | "creditor"
  | "cash-account"
  | "detention-slab";

type MasterPermissionKey =
  | `masters.${MasterSlug}.${CrudAction}`
  | `masters.${MasterSlug}.bulk_import`
  | `masters.${MasterSlug}.export`;

type LorryReceiptPermissionKey =
  | `lorry_receipt.${CrudAction}`
  | "lorry_receipt.approve"
  | "lorry_receipt.cancel"
  | "lorry_receipt.generate_invoice"
  | "lorry_receipt.deliver"
  | "lorry_receipt.acknowledge";

type TripPermissionKey =
  | `trip.${CrudAction}`
  | "trip.close"
  | "trip.cancel"
  | "trip.correct_closed"
  | "trip.correct_in_transit";

type VehicleJourneyPermissionKey =
  | "vehicle_journey.view"
  | "vehicle_journey.create"
  | "vehicle_journey.update"
  | "vehicle_journey.close"
  | "vehicle_journey.cancel"
  | "vehicle_journey.reopen_settlement"
  | "vehicle_journey.override_chain";

type TripExpensePermissionKey =
  | "trip_expense.view"
  | "trip_expense.create"
  | "trip_expense.update"
  | "trip_expense.approve"
  | "trip_expense.reverse";

type TripAdvancePermissionKey =
  | "trip_advance.view"
  | "trip_advance.create"
  | "trip_advance.reverse";

type LogSlipPermissionKey =
  | "logslip.view"
  | "logslip.generate"
  | "logslip.post_accounts"
  | "logslip.reopen"
  | "logslip.print";

type VPSchedulePermissionKey =
  | `vp_schedule.${CrudAction}`
  | "vp_schedule.confirm"
  | "vp_schedule.cancel";

type MRRRPermissionKey = `mrrr.${CrudAction}` | "mrrr.submit" | "mrrr.cancel";

type GRNPermissionKey = `grn.${CrudAction}` | "grn.submit" | "grn.cancel";
type RailBranchGRNPermissionKey =
  | `rail_branch_grn.${CrudAction}`
  | "rail_branch_grn.submit";
type DeliveryChallanPermissionKey =
  | `delivery_challan.${CrudAction}`
  | "delivery_challan.issue"
  | "delivery_challan.cancel"
  // Filing an acknowledgement and ruling on one are separate capabilities —
  // see the note on PERMS.DELIVERY_CHALLAN.
  | "delivery_challan.ack.broker"
  | "delivery_challan.approve";
type RailRakeOperationPermissionKey =
  | `rail_rake_operation.${CrudAction}`
  | "rail_rake_operation.submit";
type RakeAtRailHeadPermissionKey =
  | `rake_at_rail_head.${CrudAction}`
  | "rake_at_rail_head.submit";
type RakeAtBranchPermissionKey =
  | `rake_at_branch.${CrudAction}`
  | "rake_at_branch.submit";
type VPLoadingPermissionKey =
  | `vp_loading.${CrudAction}`
  | "vp_loading.mark_loaded"
  | "vp_loading.cancel"
  | "vp_loading.complete"
  | "vp_loading.verify"
  | "vp_loading.capacity_override"
  | "vp_loading.assign_tracker"
  | "vp_loading.replace_tracker"
  | "vp_loading.release_tracker";

type OrderPermissionKey =
  | `order.${CrudAction}`
  | "order.approve"
  | "order.reject"
  | "order.cancel";

type EwaybillPermissionKey =
  | `ewaybill.${CrudAction}`
  | "ewaybill.extend"
  | "ewaybill.cancel";

type TrackingPermissionKey = "tracking.view";
type CustomerCarePermissionKey = "customer_care.view" | "customer_care.manage";
type FinanceWorkflowPermissionKey =
  | "finance_workflow.view"
  | "finance_workflow.manage"
  | "finance_workflow.approve";

type CashPlanningPermissionKey =
  | "cashplanning.view"
  | "cashplanning.enter"
  | "cashplanning.approve"
  | "cashplanning.close";

type BillingPermissionKey =
  | "billing.view"
  | "billing.create"
  | "billing.update"
  | "billing.approve"
  | "billing.finalise"
  | "billing.cancel"
  | "billing.print"
  | "billing.charge_approve"
  | "billing.tax_rule_manage"
  | "billing.credit_note_create";

type ReceiptPermissionKey =
  | "receipt.view"
  | "receipt.create"
  | "receipt.approve"
  | "receipt.cancel";

type AccountsPaymentPermissionKey =
  | "accounts.payment.view"
  | "accounts.payment.create"
  | "accounts.payment.approve"
  | "accounts.payment.disburse"
  | "accounts.payment.cancel";

type DriverFinancePermissionKey =
  | "driver_finance.salary_view"
  | "driver_finance.salary_manage"
  | "driver_finance.salary_approve"
  | "driver_finance.advance_manage"
  | "driver_finance.pay";

type ClaimPermissionKey =
  | "claim.view"
  | "claim.create"
  | "claim.update"
  | "claim.settle"
  | "claim.recovery"
  | "claim.approve";

type LedgerPermissionKey =
  | "ledger.view"
  | "ledger.voucher_view"
  | "ledger.manage"
  | "ledger.journal_create";

type WorkshopPermissionKey =
  | "workshop.po.view"
  | "workshop.po.manage"
  | "workshop.po.approve"
  | "workshop.inward.view"
  | "workshop.inward.manage"
  | "workshop.jobcard.view"
  | "workshop.jobcard.manage"
  | "workshop.jobcard.finalise"
  | "workshop.jobcard.return_approve"
  | "workshop.servicebill.view"
  | "workshop.servicebill.manage"
  | "workshop.servicebill.pay"
  | "workshop.replacement.view"
  | "workshop.replacement.manage";

type AdminPermissionKey =
  | "admin.rbac.manage"
  | "admin.audit_log.view"
  | "admin.training.manage";

/**
 * In-app feedback — testing phase only (Jira label `remove-before-prod`).
 * Kept as its own type + PERMS group so removing the feature is a clean revert.
 */
type FeedbackPermissionKey = "feedback.view" | "feedback.manage";

type NotificationPermissionKey =
  | "notifications.view"
  | "notifications.manage_rules"
  | "notifications.manage_templates"
  | "notifications.test_send";
type OneLapTrackerPermissionKey =
  | "masters.one-lap-tracker.view"
  | "masters.one-lap-tracker.update"
  | "masters.one-lap-tracker.sync";
type AttachmentPermissionKey =
  | "attachments.view"
  | "attachments.create"
  | "attachments.download"
  | "attachments.delete";

export type PermissionKey =
  | MasterPermissionKey
  | LorryReceiptPermissionKey
  | TripPermissionKey
  | VehicleJourneyPermissionKey
  | TripExpensePermissionKey
  | TripAdvancePermissionKey
  | LogSlipPermissionKey
  | OrderPermissionKey
  | EwaybillPermissionKey
  | TrackingPermissionKey
  | CustomerCarePermissionKey
  | FinanceWorkflowPermissionKey
  | VPLoadingPermissionKey
  | VPSchedulePermissionKey
  | CashPlanningPermissionKey
  | BillingPermissionKey
  | ReceiptPermissionKey
  | AccountsPaymentPermissionKey
  | DriverFinancePermissionKey
  | ClaimPermissionKey
  | LedgerPermissionKey
  | WorkshopPermissionKey
  | GRNPermissionKey
  | RailBranchGRNPermissionKey
  | DeliveryChallanPermissionKey
  | RailRakeOperationPermissionKey
  | RakeAtRailHeadPermissionKey
  | RakeAtBranchPermissionKey
  | AdminPermissionKey
  | OneLapTrackerPermissionKey
  | MRRRPermissionKey
  | NotificationPermissionKey
  | AttachmentPermissionKey
  | FeedbackPermissionKey;

type MasterPerms<Slug extends MasterSlug> = {
  VIEW: `masters.${Slug}.view`;
  CREATE: `masters.${Slug}.create`;
  UPDATE: `masters.${Slug}.update`;
  DELETE: `masters.${Slug}.delete`;
  BULK_IMPORT: `masters.${Slug}.bulk_import`;
  EXPORT: `masters.${Slug}.export`;
};

const masterPerms = <Slug extends MasterSlug>(
  slug: Slug,
): MasterPerms<Slug> => ({
  VIEW: `masters.${slug}.view`,
  CREATE: `masters.${slug}.create`,
  UPDATE: `masters.${slug}.update`,
  DELETE: `masters.${slug}.delete`,
  BULK_IMPORT: `masters.${slug}.bulk_import`,
  EXPORT: `masters.${slug}.export`,
});

export const PERMS = {
  MASTERS: {
    STATE: masterPerms("state"),
    CITY: masterPerms("city"),
    AREA: masterPerms("area"),
    TRANSPORT: masterPerms("transport"),
    VEHICLE: masterPerms("vehicle"),
    SPARE_CATEGORY: masterPerms("spare-category"),
    SPARE_PART: masterPerms("spare-part"),
    SPARE_PART_SUPPLIER: masterPerms("spare-part-supplier"),
    CUSTOMER: masterPerms("customer"),
    ONE_LAP_TRACKER: {
      VIEW: "masters.one-lap-tracker.view",
      UPDATE: "masters.one-lap-tracker.update",
      SYNC: "masters.one-lap-tracker.sync",
    },
    COMPANY: masterPerms("company"),
    BRANCH: masterPerms("branch"),
    ROUTE: masterPerms("route"),
    WAREHOUSE: masterPerms("warehouse"),
    DRIVER: masterPerms("driver"),
    LABOUR: masterPerms("labour"),
    GOODS: masterPerms("goods"),
    UNIT_OF_MEASURE: masterPerms("unit-of-measure"),
    PUMP: masterPerms("pump"),
    WAGON: masterPerms("wagon"),
    RAILWAY_FREIGHT: masterPerms("railway-freight"),
    AGREEMENT: masterPerms("agreement"),
    RATE_MATRIX: masterPerms("rate-matrix"),
    VEHICLE_TYPE: masterPerms("vehicle-type"),
    CREDITOR: masterPerms("creditor"),
    CASH_ACCOUNT: masterPerms("cash-account"),
    DETENTION_SLAB: masterPerms("detention-slab"),
  },
  LORRY_RECEIPT: {
    VIEW: "lorry_receipt.view",
    CREATE: "lorry_receipt.create",
    UPDATE: "lorry_receipt.update",
    DELETE: "lorry_receipt.delete",
    APPROVE: "lorry_receipt.approve",
    CANCEL: "lorry_receipt.cancel",
    GENERATE_INVOICE: "lorry_receipt.generate_invoice",
    DELIVER: "lorry_receipt.deliver",
    ACKNOWLEDGE: "lorry_receipt.acknowledge",
  },
  VP_LOADING: {
    VIEW: "vp_loading.view",
    CREATE: "vp_loading.create",
    UPDATE: "vp_loading.update",
    DELETE: "vp_loading.delete",
    MARK_LOADED: "vp_loading.mark_loaded",
    CANCEL: "vp_loading.cancel",
    COMPLETE: "vp_loading.complete",
    VERIFY: "vp_loading.verify",
    CAPACITY_OVERRIDE: "vp_loading.capacity_override",
    ASSIGN_TRACKER: "vp_loading.assign_tracker",
    REPLACE_TRACKER: "vp_loading.replace_tracker",
    RELEASE_TRACKER: "vp_loading.release_tracker",
  },
  TRIP: {
    VIEW: "trip.view",
    CREATE: "trip.create",
    UPDATE: "trip.update",
    DELETE: "trip.delete",
    CLOSE: "trip.close",
    CANCEL: "trip.cancel",
    CORRECT_CLOSED: "trip.correct_closed",
    CORRECT_IN_TRANSIT: "trip.correct_in_transit",
  },
  VEHICLE_JOURNEY: {
    VIEW: "vehicle_journey.view",
    CREATE: "vehicle_journey.create",
    UPDATE: "vehicle_journey.update",
    CLOSE: "vehicle_journey.close",
    CANCEL: "vehicle_journey.cancel",
    REOPEN_SETTLEMENT: "vehicle_journey.reopen_settlement",
    OVERRIDE_CHAIN: "vehicle_journey.override_chain",
  },
  TRIP_EXPENSE: {
    VIEW: "trip_expense.view",
    CREATE: "trip_expense.create",
    UPDATE: "trip_expense.update",
    APPROVE: "trip_expense.approve",
    REVERSE: "trip_expense.reverse",
  },
  TRIP_ADVANCE: {
    VIEW: "trip_advance.view",
    CREATE: "trip_advance.create",
    REVERSE: "trip_advance.reverse",
  },
  LOGSLIP: {
    VIEW: "logslip.view",
    GENERATE: "logslip.generate",
    POST_ACCOUNTS: "logslip.post_accounts",
    REOPEN: "logslip.reopen",
    PRINT: "logslip.print",
  },
  VP_SCHEDULE: {
    VIEW: "vp_schedule.view",
    CREATE: "vp_schedule.create",
    UPDATE: "vp_schedule.update",
    DELETE: "vp_schedule.delete",
    CONFIRM: "vp_schedule.confirm",
    CANCEL: "vp_schedule.cancel",
  },
  MRRR: {
    VIEW: "mrrr.view",
    CREATE: "mrrr.create",
    UPDATE: "mrrr.update",
    DELETE: "mrrr.delete",
    SUBMIT: "mrrr.submit",
    CANCEL: "mrrr.cancel",
  },
  GRN: {
    VIEW: "grn.view",
    CREATE: "grn.create",
    UPDATE: "grn.update",
    DELETE: "grn.delete",
    SUBMIT: "grn.submit",
    CANCEL: "grn.cancel",
  },
  RAIL_BRANCH_GRN: {
    VIEW: "rail_branch_grn.view",
    CREATE: "rail_branch_grn.create",
    UPDATE: "rail_branch_grn.update",
    DELETE: "rail_branch_grn.delete",
    SUBMIT: "rail_branch_grn.submit",
    CANCEL: "rail_branch_grn.cancel",
  },
  DELIVERY_CHALLAN: {
    VIEW: "delivery_challan.view",
    CREATE: "delivery_challan.create",
    UPDATE: "delivery_challan.update",
    DELETE: "delivery_challan.delete",
    ISSUE: "delivery_challan.issue",
    CANCEL: "delivery_challan.cancel",
    /**
     * Entering the broker's claim and approving it are deliberately two
     * separate permissions, not one. The broker has no ERP login, so staff
     * transcribe his bill; whoever types it must not also be the one who
     * rules it payable, or the separation of duties collapses. The service
     * enforces this per user as well — the filer cannot approve their own
     * acknowledgement.
     *
     * A third key, `delivery_challan.ack.supervisor`, was retired on
     * 2026-11-07 with the supervisor acknowledgement itself.
     */
    ACK_BROKER: "delivery_challan.ack.broker",
    APPROVE: "delivery_challan.approve",
  },
  RAIL_RAKE_OPERATION: {
    VIEW: "rail_rake_operation.view",
    CREATE: "rail_rake_operation.create",
    UPDATE: "rail_rake_operation.update",
    DELETE: "rail_rake_operation.delete",
    SUBMIT: "rail_rake_operation.submit",
  },
  RAKE_AT_RAIL_HEAD: {
    VIEW: "rake_at_rail_head.view",
    CREATE: "rake_at_rail_head.create",
    UPDATE: "rake_at_rail_head.update",
    DELETE: "rake_at_rail_head.delete",
    SUBMIT: "rake_at_rail_head.submit",
  },
  RAKE_AT_BRANCH: {
    VIEW: "rake_at_branch.view",
    CREATE: "rake_at_branch.create",
    UPDATE: "rake_at_branch.update",
    DELETE: "rake_at_branch.delete",
    SUBMIT: "rake_at_branch.submit",
  },
  ORDER: {
    VIEW: "order.view",
    CREATE: "order.create",
    UPDATE: "order.update",
    DELETE: "order.delete",
    APPROVE: "order.approve",
    REJECT: "order.reject",
    CANCEL: "order.cancel",
  },
  EWAYBILL: {
    VIEW: "ewaybill.view",
    CREATE: "ewaybill.create",
    UPDATE: "ewaybill.update",
    DELETE: "ewaybill.delete",
    EXTEND: "ewaybill.extend",
    CANCEL: "ewaybill.cancel",
  },
  TRACKING: {
    VIEW: "tracking.view",
  },
  CUSTOMER_CARE: {
    VIEW: "customer_care.view",
    MANAGE: "customer_care.manage",
  },
  FINANCE_WORKFLOW: {
    VIEW: "finance_workflow.view",
    MANAGE: "finance_workflow.manage",
    APPROVE: "finance_workflow.approve",
  },
  CASH_PLANNING: {
    VIEW: "cashplanning.view",
    ENTER: "cashplanning.enter",
    APPROVE: "cashplanning.approve",
    CLOSE: "cashplanning.close",
  },
  BILLING: {
    VIEW: "billing.view",
    CREATE: "billing.create",
    UPDATE: "billing.update",
    APPROVE: "billing.approve",
    FINALISE: "billing.finalise",
    CANCEL: "billing.cancel",
    PRINT: "billing.print",
    CHARGE_APPROVE: "billing.charge_approve",
    TAX_RULE_MANAGE: "billing.tax_rule_manage",
    CREDIT_NOTE_CREATE: "billing.credit_note_create",
  },
  RECEIPT: {
    VIEW: "receipt.view",
    CREATE: "receipt.create",
    APPROVE: "receipt.approve",
    CANCEL: "receipt.cancel",
  },
  ACCOUNTS: {
    PAYMENT: {
      VIEW: "accounts.payment.view",
      CREATE: "accounts.payment.create",
      APPROVE: "accounts.payment.approve",
      DISBURSE: "accounts.payment.disburse",
      CANCEL: "accounts.payment.cancel",
    },
  },
  DRIVER_FINANCE: {
    SALARY_VIEW: "driver_finance.salary_view",
    SALARY_MANAGE: "driver_finance.salary_manage",
    SALARY_APPROVE: "driver_finance.salary_approve",
    ADVANCE_MANAGE: "driver_finance.advance_manage",
    PAY: "driver_finance.pay",
  },
  CLAIM: {
    VIEW: "claim.view",
    CREATE: "claim.create",
    UPDATE: "claim.update",
    SETTLE: "claim.settle",
    RECOVERY: "claim.recovery",
    APPROVE: "claim.approve",
  },
  LEDGER: {
    VIEW: "ledger.view",
    VOUCHER_VIEW: "ledger.voucher_view",
    MANAGE: "ledger.manage",
    JOURNAL_CREATE: "ledger.journal_create",
  },
  WORKSHOP: {
    PO_VIEW: "workshop.po.view",
    PO_MANAGE: "workshop.po.manage",
    PO_APPROVE: "workshop.po.approve",
    INWARD_VIEW: "workshop.inward.view",
    INWARD_MANAGE: "workshop.inward.manage",
    JOBCARD_VIEW: "workshop.jobcard.view",
    JOBCARD_MANAGE: "workshop.jobcard.manage",
    JOBCARD_FINALISE: "workshop.jobcard.finalise",
    JOBCARD_RETURN_APPROVE: "workshop.jobcard.return_approve",
    SERVICEBILL_VIEW: "workshop.servicebill.view",
    SERVICEBILL_MANAGE: "workshop.servicebill.manage",
    SERVICEBILL_PAY: "workshop.servicebill.pay",
    REPLACEMENT_VIEW: "workshop.replacement.view",
    REPLACEMENT_MANAGE: "workshop.replacement.manage",
  },
  ADMIN: {
    RBAC_MANAGE: "admin.rbac.manage",
    AUDIT_LOG_VIEW: "admin.audit_log.view",
    TRAINING_MANAGE: "admin.training.manage",
  },
  NOTIFICATIONS: {
    VIEW: "notifications.view",
    MANAGE_RULES: "notifications.manage_rules",
    MANAGE_TEMPLATES: "notifications.manage_templates",
    TEST_SEND: "notifications.test_send",
  },
  ATTACHMENTS: {
    VIEW: "attachments.view",
    CREATE: "attachments.create",
    DOWNLOAD: "attachments.download",
    DELETE: "attachments.delete",
  },
  // remove-before-prod: in-app feedback (testing phase only).
  FEEDBACK: {
    VIEW: "feedback.view",
    MANAGE: "feedback.manage",
  },
} as const;

/**
 * Flat list of every permission key. Used by the seed script to upsert the
 * `Permission` catalog table and by the resolver to validate inputs.
 */
export const ALL_PERMISSION_KEYS: readonly PermissionKey[] = (() => {
  const keys = new Set<string>();
  const walk = (node: unknown) => {
    if (typeof node === "string") {
      keys.add(node);
      return;
    }
    if (node && typeof node === "object") {
      for (const v of Object.values(node as Record<string, unknown>)) walk(v);
    }
  };
  walk(PERMS);
  return Array.from(keys).sort() as PermissionKey[];
})();

const registryOrder = (() => {
  const order = new Map<string, number>();
  const walk = (node: unknown) => {
    if (typeof node === "string") {
      if (!order.has(node)) order.set(node, order.size);
      return;
    }
    if (node && typeof node === "object") {
      for (const v of Object.values(node as Record<string, unknown>)) walk(v);
    }
  };
  walk(PERMS);
  return order;
})();

/**
 * Sorts keys in the order PERMS declares them, so an area reads
 * View → Create → Edit → Delete → its special actions. Unknown keys go last.
 */
export const comparePermissionKeys = (a: string, b: string): number =>
  (registryOrder.get(a) ?? Infinity) - (registryOrder.get(b) ?? Infinity) ||
  a.localeCompare(b);

/**
 * Derive the module code from a permission key. The module is the first two
 * segments for masters (`masters.customer`) and the first segment otherwise
 * (`lorry_receipt`, `trip`, `admin`).
 */
export const moduleCodeOf = (key: PermissionKey): string => {
  const parts = key.split(".");
  return parts[0] === "masters" ? `${parts[0]}.${parts[1]}` : parts[0]!;
};
