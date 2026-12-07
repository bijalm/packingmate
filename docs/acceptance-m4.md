# M4 lifecycle and integrated failure evidence

7 December 2026. R1 checkpoint **80128ff** was pushed to `origin/feature/packingmate-v2` before M4 began. No main/production action occurred. M4 reuses the R1 scheduler and existing lifecycle/UI/service contracts; no additional runtime functionality or dependency was necessary. The application build remains identical to the R1 artifact.

**Implementation complete; verification partial** pending prerequisite/WebKit/real browser/manual and hosted checks. This is not production readiness and does not authorize M5. The owner explicitly authorized M4 implementation against implemented prerequisites; the document audit exception never permits a full pass with unverified dependencies.

## Task and acceptance evidence

| Task / criteria | Expected behavior | Executed evidence | Status |
| --- | --- | --- | --- |
| V2-30; TRIP-04/05, PRIVACY-01/03, SECURITY-01/02 | Weekly absent-owner redaction and season retention; protected reads catch up or fail closed; stale/altered drafts cannot restore dates | R1 real Cron-worker/registration test plus `test/integration/cleanup-contract.test.js`, `recovery.test.js`, `authorization-contract.test.js` | Local automated evidence; hosted cadence/recovery configuration not tested |
| V2-30; TRIP-07, DUP-03, AC-11, LIST-02/04 | Completed copies need new dates, preserve actual quantities and unpack; regeneration needs valid upcoming dates and explicit confirmation; cancel preserves original contents | New `e2e/lifecycle.spec.js`; new current-revision old-date/invalid-regeneration atomicity test in cleanup-contract; existing domain/duplicate/editor regressions | Chromium/Firefox pass; final integration outcome below; WebKit/hosted/manual pending |
| V2-21; LIST-03, AUTH-04/05, RELIABILITY-01, SECURITY-01 | Failed autosave retains optimistic draft with explicit retry; expiry does not commit; same-account recovery retained only in memory, different account never receives/replays draft | New `e2e/failures.spec.js` with real local Auth/RPC and injected failed transport/401 responses; `test/repository.test.js`, `session.test.js`, `list-editor.test.js` | Chromium/Firefox pass; complete browser/hosted acceptance pending |
| V2-21; CITY-01, WEATHER-01-04, SERVICE-01, GUEST-01/02 | Bounded provider failure/retry, 429/malformed/stale/partial coverage, manual fallback, preference failure and usable guest generation; no paid fallback or silent regeneration | Existing cities/weather domain/component/browser regressions and new failures flow; R1 guest/provider engine evidence retained because application source is unchanged | Local automated coverage; hosted quota/settings and complete browser/manual acceptance pending |
| V2-21; LIST-01/04-08, IMPORT-01-03, TPL-01-09, PRIVACY-01-03 | Owner isolation, atomic limits/revisions, import consent/idempotency and protected deletion | Complete actual local integration suite, existing M3 browser flows and synthetic restore rehearsal | Local evidence below; required hosted/manual checks not waived |

Criterion prefixes in this table abbreviate `V2-AC-`; AC-11 remains the legacy stable ID. Full definitions and all individual ownership mappings remain in SPEC.md and docs/requirements-v2.json. Local coverage does not imply every composite/manual clause has passed.

## Commands and outcomes

- `npm test`: **234 Node + 30 React passed**, including complete existing regression tests.
- `npm run check` and `npm run build`: **passed**. Main artifact remains `index-edvmFEQ8.js`, CSS `index-sNqVdmUl.css`, lazy SDK `dist-BLm7Vzq0.js`; no application-source changes after R1.
- Focused `npm run test:e2e:auth -- --project=chromium --grep M4`: **2/2 passed** after correcting the new test selector to include the quantity in the checkbox's accessible name. An initial selector timeout is not counted as passing; no application defect was hidden.
- Complete `npm run test:e2e:auth -- --project=chromium --project=firefox`: **16/16 passed**, including existing Auth/M3 regressions and both M4 flows.
- `npm run test:integration`: **44/44 passed**, including the new current-revision expired-date and atomic regeneration case.
- R1 guest/provider/CSP evidence remains **13 Chromium + 13 Firefox passes**; there were no runtime changes requiring a duplicate guest rerun. The full WebKit command remains blocked by the documented executable-install EPERM; it is never reported as passing.

The lifecycle flow verifies actual source data and unrelated/copy data after each operation, not only UI labels. Failure flow reads actual backend packed flags to prove rejection, confirms explicit retry count, recovers through in-app login (a reload intentionally loses volatile drafts), then proves no cross-account attachment. Synthetic services and no-trace Auth harness only; no external quota exhaustion/customer data.

## Remaining gates

WebKit host/runner remediation, specified actual browser/version/mobile matrix, manual accessibility/password-manager/touch results, hosted free-plan/region/retention/Auth/deletion/CORS/CSP/weekly run/pause evidence, hosted migration/recovery and future production verification remain open. No requirement, numerical rule, security boundary or future V2 scope changed. Use [preview instructions](vercel-preview.md) to finish isolated hosted checks. Stop at the M4 boundary before M5.

Final document/history/DAG audit passed (79 criteria, 30 V2 tasks); git diff checks passed. No runtime files changed relative to R1 commit 80128ff.
