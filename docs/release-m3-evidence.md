# R1 release-preparation evidence

Updated 7 December 2026. **Repository hardening prepared; not fully release-verified.** No hosted configuration, preview deployment, main push or production deployment was performed. Only synthetic local services were used. The [criterion register](release-m3-criteria.md) accounts for all 79 unchanged definitions.

This is the historical R1 checkpoint. The later WebKit installation/focus correction and current passing engine results are recorded in [M4 follow-up](acceptance-m4.md); installation-blocked outcomes below are retained as history.

## Changes and scope

Migration 010 adds administrator-only all-owner cleanup and a weekly Sunday 03:00 UTC pg_cron job, reusing existing owner locks/redaction. No HTTP cron endpoint, service key or new user table; browser/service-role helper execution is revoked. Read-time catch-up still fails closed. Dashboard dates now follow browser locale without changing stored strings or calendar days across timezones.

`vercel.ts` replaces static `vercel.json`, using a tested JavaScript factory to allow only the selected validated Supabase and two Open-Meteo origins. Invalid/partial/hosted-loopback settings fail; production requires cloud settings. Script/style restrictions, build gate and SPA/output boundaries remain. No runtime dependency was added.

Added absent-owner/real worker, synthetic blocked-restore, ordering, localized date, network CSP and M3 route axe/reflow checks. Synthetic request timeouts prevent indefinite test hangs. Suitcase/3D and remaining V2 milestones remain intact and unexposed; no recovery/export/sharing functionality was added.

## Executed evidence

Pinned Node **22.23.5**, npm **11.12.1**, locked dependencies, local `packingmate-v2-local` Docker stack; migrations through 010. R1 results precede subsequent M4 changes, which require separate evidence.

| Check | Actual outcome |
| --- | --- |
| `npm ci` | Pass: clean install, 231 added / 232 audited, zero reported vulnerabilities |
| `npm test` | Pass after clean install: 234 Node/domain and 30 React tests, retaining all original regressions |
| `npm run check` | Pass: application/functions/tests lint and legacy syntax |
| `npm run build` | Pass: intended assets only, no detected secrets/source maps/V1 persistence scripts; main 370.69 kB (gzip 120.29), lazy SDK 218.89 kB (gzip 56.77), CSS 9.46 kB (gzip 2.81) |
| `npm run test:integration` | Pass after clean install: 43/43, including actual local Cron worker, synthetic blocked-restore and dashboard ordering. |
| `npm run test:e2e` | Chromium 13/13 and Firefox 13/13 pass; WebKit request-only asset test passes but 12 browser cases fail before launch because required `webkit-2388/Playwright.exe` is missing. Overall command failed; not a full browser pass. |
| `npm run test:e2e:auth -- --project=chromium --project=firefox` | Pass 12/12: managed Auth/deletion/isolation and M3 cloud/template/copy/import, plus new route/date checks |
| WebKit install retry | Trusted Windows CA resolved initial TLS failure; extraction repeatedly failed with Windows EPERM on Playwright.exe. Retry stopped without security/TLS bypass. Auth WebKit cases remain not tested. |
| Focused route/date retry | Chromium pass, followed by complete available-engine Auth pass. Earlier broad attempt stalled/timed out and was interrupted; interrupted work is not counted as passing. |
| `npm audit --omit=dev --audit-level=low` | Pass: zero reported runtime vulnerabilities |
| Vercel named config import | Pass under pinned Node with type stripping; actual Vercel evaluation still needs preview verification |
| `npm run audit:m0` | Pass: 79 criteria, 30 V2 tasks, ten areas, 36 baseline recommendation fixtures, unchanged historical tasks and original DAG. Narrow authorized V2-30 implementation exception never allows verified completion with incomplete prerequisites. |

The initial sandboxed test command could not spawn children (EPERM); authorized local execution succeeded. Database/real-Auth browser suites run sequentially where shared privileges/server locks matter. Auth traces/retained artifacts remain disabled; generated outputs and credentials are not committed.

## Security established locally

Managed no-confirmation signup; persistent sessions; server identity/current-password deletion; five-table RLS; restricted-role positive controls; anonymous/A/B raw CRUD/nested/RPC denials; altered owner/parent/child/source IDs; revoked/deleted identities; normalization, capacities, revisions and atomic rollback; no wrong-account draft replay. Cleanup covers local-date boundaries, redundant date erasure, idempotency, absent owners, registered weekly job, actual local worker, stale payloads and failed catch-up blocking reads.

Synthetic recovery revokes the private RPC, restores a deleted fixture only while blocked, reconciles a trusted deletion inventory and overdue dates, and verifies unrelated data. It does not discover unknown deletion history or certify provider restoration. Unknown history/failure must keep affected data inaccessible.

## Remaining release gates

1. Resolve WebKit host file access or run the same pinned suites on an approved clean runner. Complete current/previous branded desktop Chrome/Edge/Firefox/Safari and current mobile Safari/Chrome; Playwright/emulation do not certify these actual versions/devices.
2. Record manual keyboard/focus/dialog, screen-reader status/error, contrast, zoom/reflow, password-manager and touch checks on shipped routes. Axe/320-1280px checks do not complete WCAG 2.2 AA validation.
3. Verify actual free eligibility/capacity, US region/retention, Auth email/confirmation settings, Edge server secrets/exact origins/CORS and deletion before public registration; hosted scheduler identity/run/pause evidence and preview isolation remain untested.
4. Verify actual Vercel config/CSP/HTTPS/deep links/assets, hosted synthetic A/B/failure smoke and clean/populated migration/compatible recovery. Block restored data if deletion reconciliation cannot be established.
5. Review/freeze commit/schema/config inventory and obtain separate production approval. Actual production URL, main auto-deploy and failed-build retention remain not tested by design.

Follow [preview-only instructions](vercel-preview.md). A preview may finish isolated checks; it is not production readiness. Full V2 tasks are preserved in tasks.md. The authorized GitHub push is to the feature branch only.
