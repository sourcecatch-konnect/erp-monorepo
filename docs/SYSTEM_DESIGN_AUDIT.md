# System Design and Security Audit

**Date:** 2026-12-30  
**Scope:** Static repository-wide architecture review, with focused review of Customer Care and Finance workflow additions, authentication, attachment access, data integrity, deployment, and operational controls.  
**Release decision:** **Do not deploy to production yet.** Local code checks pass where completed, but production security and operations gates are not verifiable, and file scanning is not implemented.

## Scope and evidence

This is a source and design review, not a penetration test, live infrastructure assessment, or a claim that every process in the supplied PDFs has been implemented. The PDFs are acceptance references; company and product names in them are examples. The PDF files were not available in the repository for page-by-page traceability. Existing financial transaction modules remain the authoritative owners of bills, receipts, payments, and ledger postings.

## Current controls reviewed

- Workflow reads and writes use company/branch scope; Finance and Customer Care have separate permissions.
- Finance completion goes through approval, rejects creator self-approval, requires reasons on hold/cancel/completion, and disallows transitions from terminal states.
- Case mutation and event creation share a database transaction. Workflow event update/delete is rejected by a database trigger. Company/branch are required for workflow records.
- Password reset changes increment a session version checked by access and refresh authentication. Login endpoints have process-local rate limits.
- Credentialed CORS uses configured exact origins. Cross-site cookies are disabled in production.
- Attachment operations resolve and authorize their owning records; upload completion checks object size and MIME metadata.
- Admin bootstrap uses environment credentials, enforces a long initial password, and does not reset or print an existing administrator credential.
- The API container runs as the non-root `node` user.

## Findings and release gates

| Priority | Area | Status | Finding / required evidence |
|---|---|---|---|
| High | Attachment malware handling | Implemented; production unverified | Uploads are streamed to a private ClamAV service and remain unavailable unless a clean result is returned. Scanner failures leave the attachment quarantined. The production host must have at least 4 GiB available for ClamAV signature loading/reload peaks, and the real service must be exercised before release. |
| High | Production release safety | Blocked | Current working tree contains unrelated pre-existing order/LR changes and local files. No clean, scoped release commit is available. The GitHub connector returned an action failure and outbound GitHub access from this workspace is blocked, so the production branch and CI state could not be rechecked or updated. |
| High | Database safety | Unverified | No production-like migration run, verified backup, restore drill, or rollback evidence is available. Schema validation alone is not sufficient. |
| High | Authorization coverage | Partial | Workflow policy unit tests pass, but route-level tenant/branch, attachment-host, and cross-role tests are not comprehensive. Source references can still be user-supplied strings and are not proven to resolve to an accessible source record. |
| High | SOP implementation coverage | Partial | The new modules provide queues, due dates, notes, reporting, attachments and review routing. They do not themselves implement all transaction-specific validations, bank reconciliation, statutory filing, contract bill submission, courier dispatch, or period close steps shown in the flowcharts. Existing source modules or approved integrations must own those actions. |
| Medium | Login throttling | Partial | Limits are process-local, so counts reset on restart and are not shared across instances. Use a shared store or edge-level control before horizontal scaling. |
| Medium | Workflow reporting | Partial | Reports and task templates need acceptance checks against the relevant PDF pages and user-approved scenarios. The presence of a queue item is not proof that a downstream ERP action occurred. |
| Medium | Runtime operations | Unverified | Live TLS, secrets, monitoring/alerts, access logs, database permissions, backups and instance topology were not accessible for this audit. |

## Architecture assessment

- **Module boundaries:** The workflow layer is separate from the existing transaction owners and does not duplicate ledger posting. This is a sound boundary, provided the queue links to verified source records and does not present notes as completed transactions.
- **Tenant isolation:** Workflow case operations use company/branch scope, and attachment authorization resolves supported host records. Full endpoint-level adversarial coverage remains incomplete.
- **Financial controls:** Finance approval is distinct from case management. This does not replace approval and posting controls in bill, payment, receipt, or ledger modules.
- **Auditability:** Workflow events are transactionally written and protected against update/delete through a DB trigger. Production DB role and migration behavior still need verification.
- **Attachment safety:** A bounded ClamAV `INSTREAM` client fails closed on missing, invalid, or timed-out scanner replies. The Compose scanner port is private to the internal network. Production memory capacity and a real ClamAV/EICAR end-to-end check remain unverified.
- **Authentication:** Session version revocation, exact-origin CORS, production cookie restrictions, and login throttling improve baseline controls. Rate limiting is not distributed.
- **Reliability and scale:** Process-local rate limiting and any other in-memory coordination assume a single server instance. Horizontal scaling requires shared coordination and cache invalidation.
- **Deployment:** The Compose file parses locally, but local secret warnings mean this is not evidence of a valid production configuration. Migration, backup, restore, health, TLS, and rollback gates remain unverified.

## Verification performed in this workspace

- Server test suite: **579 tests passed across 57 files**, including clean/infected/unavailable scanner protocol cases.
- Server TypeScript check: passed.
- Web TypeScript check: passed.
- Prisma schema validation: passed.
- Production Compose syntax with private ClamAV service: parsed; database and Redis variables were unset locally, so this was structural only.
- Server lint: passed with zero warnings after adding bootstrap variables to Turbo pass-through environment.
- Web lint: passed with zero warnings.
- Server production TypeScript build: passed after scanner integration.
- Web production build: passed; 97 routes generated.
- `git diff --check`: found and fixed one trailing whitespace line in the root environment example; remaining output was line-ending notices.
- Dependency advisory scan: not run because the workspace package-manager launcher stalled; no network-backed advisory result is claimed.
- No production database, infrastructure, backup, or deployed environment was accessed.

## Required before production

1. Confirm production host RAM capacity for ClamAV, run the actual scanner image, and exercise clean/EICAR/unavailable upload flows.
2. Add endpoint-level tests for role and company/branch boundaries, workflow transitions, source linkage, attachment host access, upload completion and concurrency.
3. Reconcile the branch with current production and isolate only approved changes; do not include unrelated edits or local artifacts.
4. Run migrations against a production-like database, take and verify a backup, and demonstrate restore/rollback steps.
5. Verify secrets, TLS, alerting, health checks, DB roles, retention, and deployment topology in the target environment.
6. Trace each Customer Care and Finance acceptance flow to a working ERP screen/API and approved business scenario. Clearly mark manual or external actions and avoid reporting a queue task as an executed transaction.
7. Require CI to pass on the exact candidate commit before production deployment, then verify the deployed commit and health checks.

No production deployment was performed. The source and production branches cannot be safely reconciled from this workspace while GitHub is unreachable; production host RAM, backup/restore, and migration checks are also unverified.
