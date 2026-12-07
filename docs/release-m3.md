# R1 incremental release through M3

Updated 7 December 2026. The owner authorized R1 hardening, a feature-branch GitHub push and subsequent M4 implementation. **No main merge/push or production deployment is authorized.** Repository blockers are addressed; full release certification remains blocked by hosted/manual/browser checks. See [executed evidence](release-m3-evidence.md), [all 79 criteria](release-m3-criteria.md) and [preview instructions](vercel-preview.md).

## Available functionality

Original deterministic packing, custom items, progress and replacement safeguards; memory-only guest use; email/password Auth and current-password account deletion; private cross-device lists (15/account, 200 entries/list); explicit trip Save, acknowledged checklist autosave and conflict recovery; city/date/optional type, forecast/manual weather, C/F and laundry; explicit guest/V1 import; actual-content duplication and fixed-item templates (10/account, 1-200 definitions).

A public website URL never means public packing-list access. Suitcase/3D and final visual redesign remain deferred from R1 only. Recovery, outgoing email, export and public sharing are not offered. All approved remaining V2 tasks/requirements stay intact.

## Blocker disposition

| Previous blocker | Repository resolution | Remaining gate |
| --- | --- | --- |
| No weekly cleanup | Migration 010 adds administrator-only all-owner pg_cron; absent-owner, actual worker and catch-up/stale-write tests | Hosted schedule identity/run/pause evidence |
| ISO date display | Browser-locale formatter; fixed UTC formatting zone preserves calendar day | Required actual branded/mobile browser matrix |
| CSP blocks services | vercel.ts derives exact selected Supabase plus Open-Meteo origins, rejects unsafe/partial/hosted-loopback configuration | Actual Vercel evaluation, response headers and staging connections |
| Verification gaps | Full local security/regression/migration/recovery and available-engine M3 route checks | Local WebKit now runs; actual browser/mobile/manual accessibility and hosted checks remain |
| Release operations | Manual main gate, source snapshot, preview/recovery instructions | Reviewed candidate and production authorization/evidence |

## Execution plan

1. Finish local checks and freeze/review candidate. Commit/push only feature/packingmate-v2, excluding unrelated presentation work. This is not production approval.
2. Follow docs/vercel-preview.md to configure isolated free staging, ten additive migrations, no-email Auth, protected deletion and weekly Cron. Configure Preview public identifiers separately from production; keep admin credentials server-side.
3. Complete required actual browser/version/mobile and manual accessibility checks; local WebKit installation/recovery follow-up is recorded in docs/acceptance-m4.md. Test hosted synthetic A/B/anonymous direct-table/RPC/child denial, save/conflict/capacity/import/copy/template, provider failures and cleanup catch-up. Record actual CSP/HTTPS/deep-link/output evidence.
4. Rehearse populated/clean hosted migration and schema-compatible fallback/forward fix. Frontend rollback does not reverse SQL; V1 is not an assumed compliant fallback. Reconcile trusted deletion history and overdue dates before restored backend access; unknown history/failure stays blocked. No backup/export feature is added.
5. Require owner review of all prelaunch evidence, exact SHA/schema/configuration inventory and recovery instructions before separately authorized production actions. Vercel unit/check/build is not the complete integration/browser/manual gate. Keep main owner-controlled; do not assume outside CI is enforced by Vercel.
6. Only after separate approval, perform production migration/function/config/main deployment, synthetic smoke, actual auto-main update and controlled failed-build retention/recovery verification. Record deployment IDs/URL and final health. No artificial outage or customer-data testing.

R1 contributes scoped evidence without completing later full milestones. The owner authorized starting M4 while verification gaps remain explicit; implementation sequencing never waives business/security or production gates. Stop before M5 unless separately directed.
