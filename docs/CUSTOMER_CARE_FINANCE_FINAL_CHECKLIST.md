# Customer Care and Finance implementation checklist

## Scope

The six supplied flowcharts are the accepted workflow target for Customer Care and Finance. Existing ERP modules outside these two areas are considered the working baseline and are out of scope for changes unless a direct dependency requires one.

The source PDFs describe proposed ERP behavior. Any step marked for confirmation in the source remains a business decision until its owner supplies the rule, approval path, effective date, and an example. This checklist does not authorize sending emails, filing returns, connecting bank accounts, or changing production data.

## Customer Care flow

```mermaid
flowchart TD
    A([Start: Customer Care work]) --> B[Open assigned branch and work queue]
    B --> C{Choose work type}
    C --> D[Daily bookings]
    C --> E[Shipment tracking and client updates]
    C --> F[LR papers and POD follow-up]
    C --> G[Client reports and rates]

    D --> D1[Review booking amounts and missing fields]
    D1 --> D2{Complete and verified?}
    D2 -- No --> D3[Request correction and keep exception open]
    D3 --> D1
    D2 -- Yes --> D4[Calculate totals and prepare report]
    D4 --> D5[Review, export or send using approved recipients]

    E --> E1[Check LR, rake, route and e-way bill status]
    E1 --> E2{Status confirmed?}
    E2 -- No --> E3[Ask Operations and keep update pending]
    E3 --> E1
    E2 -- Yes --> E4[Record call or client update]

    F --> F1[Record LR receipt, scan and handoff]
    F1 --> F2{Required paper and proof received?}
    F2 -- No --> F3[Add to overdue follow-up queue]
    F3 --> F1
    F2 -- Yes --> F4[Link acknowledgement and proof to LR]

    G --> G1[Prepare client MIS or rake expense comparison]
    G1 --> G2{Figures match source records?}
    G2 -- No --> G3[Resolve mismatch with branch or Accounts]
    G3 --> G1
    G2 -- Yes --> G4[Review and export report]
    G --> G5[Check rate matrix or request LR freight correction]
    G5 --> G6{Change approved and LR editable?}
    G6 -- No --> G7[Keep request pending or route to Accounts]
    G6 -- Yes --> G8[Save reason and audit history]
```

## Finance flow

```mermaid
flowchart TD
    A([Start: Finance work]) --> B[Select company, branch and period]
    B --> C{Choose work type}
    C --> D[Cash and bank position]
    C --> E[Payment request]
    C --> F[Statutory work]
    C --> G[FCI or RCF billing]
    C --> H[Client or vendor follow-up]
    C --> I[Audit and period close]

    D --> D1[Review balances, receipts and due payments]
    D1 --> D2{Bank data reconciled?}
    D2 -- No --> D3[Match statement and record exceptions]
    D3 --> D1
    D2 -- Yes --> D4[Review and approve cash plan]

    E --> E1[Match invoice, service proof, payee and amount]
    E1 --> E2{Checks and approval passed?}
    E2 -- No --> E3[Hold with reason and assign correction]
    E3 --> E1
    E2 -- Yes --> E4[Authorize payment and record bank reference]
    E4 --> E5[Allocate payment and update payable]

    F --> F1[Prepare tax and statutory working]
    F1 --> F2[Review with responsible Finance or CA owner]
    F2 --> F3{Approved and reconciled?}
    F3 -- No --> F4[Resolve mismatch and retain evidence]
    F4 --> F1
    F3 -- Yes --> F5[File through approved process and record acknowledgement]

    G --> G1[Collect contract records and supporting proof]
    G1 --> G2{Bill pack complete and rates confirmed?}
    G2 -- No --> G3[Keep pending and follow up for missing proof]
    G3 --> G1
    G2 -- Yes --> G4[Prepare, approve and submit contract bill]
    G4 --> G5[Reconcile submission and payment]

    H --> H1[Review receivable, vendor bill or NDC request]
    H1 --> H2[Record follow-up, response and next due date]

    I --> I1[Reconcile ledgers, tax, cash and outstanding items]
    I1 --> I2{Close checks passed?}
    I2 -- No --> I3[Assign exception and correct with audit trail]
    I3 --> I1
    I2 -- Yes --> I4[Approve reports and close period]
```

**Shared control:** every correction, approval, hold and reconciliation should retain its owner, timestamp, reason and supporting evidence. Company and period must stay attached to each Finance record.

## Customer Care

| Workflow | Current code evidence | Status |
| --- | --- | --- |
| Daily booking report: date range, missing/zero booking amount, totals, review and export | LR list and unloading report exist. No dedicated daily booking score report or report-specific totals were found. | Missing |
| Shipment tracking and client status updates | Tracking/OneLap views exist. No Customer Care client-update workflow with confirmed status, client isolation, and send history was found. | Partial |
| Daily rake updates, client calls, and e-way bill monitoring | Rake, tracking, and e-way bill screens exist. No Customer Care follow-up queue tying these tasks together was found. | Partial |
| Monthly train schedule and booking confirmations | VP schedule and rail operations exist. No Customer Care schedule communication and confirmation workflow was found. | Partial |
| LR hard-copy acknowledgement, branch scan, handoff/courier and overdue follow-up | LR acknowledgement, delivery and attachment capability exist. The office receipt register, dispatch/courier handoff and overdue paper follow-up workflow were not found. | Partial |
| Branch rake expense sheet match | Rail charge/expense screens exist. The Customer Care comparison to pending LR sheets and print-ready exception report were not found. | Partial |
| Client MIS with reporting/transit/agreement/delay measures | Vehicle reports exist. A client-facing shipment MIS with the source's measures was not found. | Missing |
| Customer rate matrix and per-LR freight correction with reason/history | Rate Matrix and billing correction capabilities exist. The Customer Care confirmation and per-LR change review/report workflow needs verification. | Partial |

## Finance

| Workflow | Current code evidence | Status |
| --- | --- | --- |
| Daily bank position and cash plan | Cash Planning and opening balances exist. Automatic bank feeds and bank-statement reconciliation were not found. | Partial |
| Payment request, approval, disbursement, hold reason and bill allocation | Vendor payment and cash-planning queues exist. | Built in part; verify each flow against the checklist |
| Cash-credit account monitoring/renewal | Cash/bank accounts and daily planning exist. CC limit, renewal, covenant and document workflow were not found. | Missing |
| TDS, PF, ESIC, PT, GST, income tax and notices | GST calculation rules exist. Statutory calendar, return working, filings, acknowledgements and notices workflow were not found. | Partial |
| FCI Chandrapur and RCF bill preparation, proof checks, submission and reconciliation | Generic bills, purchase/service bills and rail/contract records exist. Dedicated FCI/RCF contract billing and submission workflow was not found. | Partial |
| Client collection follow-up and No Dues Certificate | Receipts, statements and outstanding reports exist. NDC request, approval and issue workflow was not found. | Partial |
| Vendor bill verification and payment follow-up | Purchase/service bills, vendor payment approvals and disbursement exist. Finance Manager checklist coverage needs a workflow-by-workflow verification. | Partial |
| Internal audit, period close, statements and management reports | Ledgers, day book, journals and some operational reports exist. A complete period-close flow and the listed finance statements/reconciliations were not found as one controlled workflow. | Partial |
| Finance work queue, due dates, exceptions and supervision | Generic My Work/notifications exist. Finance-specific compliance and close task tracking was not found. | Missing |

## Guardrails for implementation

- Preserve existing orders, LR, road, rail, billing, receipts, payment, ledger, cash-planning, workshop, and master-data behavior.
- Reuse existing records and APIs where they match the approved workflow. Avoid creating duplicate ledgers, bills, receipts, payment records, or LR acknowledgements.
- Keep SKTPL and SCK data, approvals, payroll records, and reports clearly separated by company and financial period.
- Do not hard-code rates, tax treatment, legal deadlines, payment thresholds, contacts, mail recipients, or detention rules from an unconfirmed example.
- Require evidence, actor, timestamp, reason, and approval history for corrections and payment/compliance decisions.
- Mark an item implemented only after the ERP workflow and its permission boundaries match the relevant PDF pages and are verified against agreed examples.

## Source set

- `Customer_Care_ERP_Detailed_Flowchart.pdf`
- `Finance_Manager_SOP_Detailed_ERP_Flowchart.pdf`
- `Suvarna_Detailed_ERP_Flowchart.pdf`
- `SSOP_ERP_Detailed_Flowchart.pdf` and `Logistics_SOP_Detailed_Flowcharts.pdf` for shared dependencies
- `SKTPL_SCK_Detailed_ERP_Flowchart.pdf` for company separation and common accounting handoffs

`mermaid-diagram (4).png` is blank. The PDF flowcharts above are the source of truth for this scope.

## Implementation in this workspace

The Customer Care and Finance Manager workbenches provide a tracking and review queue for the workflow families listed above. The queue stores company and branch, optional customer and source-record references, owner, due date, period, priority, status, supporting attachments, notes, review approval, and append-only workflow events. The two departments use separate permission keys and views. Finance approval is separate from work-item creation and the creator cannot approve their own item. This queue does not mean that each transaction-specific SOP step, external filing, bank reconciliation, courier handoff, or downstream accounting action is automated or complete.

Customer Care includes a daily booking report with day and month-to-date totals, road and rail counts, billed value, delivery/POD counts, LR trace, missing booking amount flags, and CSV export. Its work queue can track booking review/reporting, stock and rake updates, client calls, e-way bill follow-up, train schedule confirmation, hard-copy receipt and courier handoff, branch POD scans, pending originals, rake expense reconciliation, client MIS, rate matrix review, and per-LR freight correction. A queue item does not perform or verify those actions unless it links to an implemented source-module operation.

Finance work queue can track daily cash position, payment checks and release references, bank reconciliation, cash-credit monitoring and renewal, TDS, PF/ESIC/PT, GST, income tax/notices, contract and rail/RCF work verification and billing, receivables, NDC, vendor bills, internal audit, close, statement pack, record retention, and team/SOP review. Work items link to existing billing, receipt, payment, cash-planning, ledger, rail, rate and LR screens where those transactions already live. It does not itself file returns, release bank payments, reconcile statements, issue NDCs, or close an accounting period.

**Security/release status:** the API now requires a clean ClamAV scan before an uploaded attachment is available; scanner failure keeps the file quarantined. Production deployment still requires host RAM verification, an end-to-end scanner check, expanded route-level branch/company security coverage, and verified production backup/restore and migration gates. See `docs/SYSTEM_DESIGN_AUDIT.md`.

Customer, branch, date, amount, rate, tax, statutory deadline, contact, contract, recipient and approval choices are not seeded from the sample names or examples in the PDFs. They come from ERP records, user selections, or recorded work notes. The new queue records and routes follow-up; existing ERP transaction screens remain responsible for posting bills, payments, receipts, LR changes and accounting entries. This keeps the existing books and operational records authoritative.

Implementation files: `apps/server/src/modules/workflow-case/workflow-case.route.ts`, `apps/server/prisma/schema.prisma`, `apps/server/prisma/migrations/20261230000000_customer_care_finance_workflows/migration.sql`, `apps/web/features/workflow-cases/`, and the Customer Care / Finance dashboard routes.
