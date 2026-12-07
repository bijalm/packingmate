# M4 lifecycle and integrated failure evidence

7 December 2026. R1 checkpoint **80128ff** was pushed to `origin/feature/packingmate-v2` before M4 began. No main/production action occurred. Initial M4 reused the R1 scheduler and existing lifecycle/UI/service contracts, with no additional runtime functionality/dependency. The initial build matched R1; the later WebKit focus correction below supersedes that artifact.

**Implementation complete; verification partial** pending prerequisite/real browser/manual and hosted checks. This is not production readiness and does not authorize M5. The owner explicitly authorized M4 implementation against implemented prerequisites; the document audit exception never permits a full pass with unverified dependencies.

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

## WebKit recovery follow-up - 7 December 2026

The owner installed the correct WebKit engine in a working separate cache and reported 7/8 Auth cases passing. The remaining recovery failure was reproduced intermittently: non-sensitive field/focus events showed main-content focus arriving between email focus and text insertion, leaving the native required email field empty. No invalid credential or backend authorization failure caused that attempt.

Confirmed defect: route focus ran in a passive React effect, allowing it to steal focus after typing began. It now runs in useLayoutEffect before paint. The test explicitly waits for the route-focus contract, clicks the checkbox that expiry immediately removes (rather than asserting its post-click state after detachment), and handles only the expected account-change confirmation. Saved flags, no false success, same-account recovery and cross-account isolation assertions remain unchanged. No sleeps, automatic retries, longer success assertion, dependency or authentication-policy changes. Temporary event instrumentation was removed; error diagnostics contain only status/field names, never input values/tokens. Local pw-browsers/ downloads are ignored rather than committed.

Executed after correction:

- Five independent WebKit recovery repetitions: **5/5 passed**.
- Complete WebKit Auth/M3/M4 suite: **8/8 passed**.
- Complete Chromium/Firefox Auth/M3/M4 suite: **16/16 passed**.
- Full Node/domain + React suite: **234 + 30 passed**; lint and build passed.
- New main artifact: index-BaQAyJ0i.js, 370.84 kB / gzip 120.37 kB. Scheduler/database/security code unchanged; previous 44/44 integration evidence remains applicable.
- Complete general guest/provider/CSP suites: **39/39 passed** (13 each Chromium, Firefox and WebKit). Together with 24/24 Auth/M3/M4 cases, **63/63 browser checks passed** on the corrected application; five extra WebKit repetitions also pass.

These results supersede the installation-blocked local WebKit status at the initial R1/M4 checkpoints, without rewriting that history or claiming real Safari/mobile/manual/hosted acceptance. Production/main remain untouched.

Final follow-up lint, build, documentation/history/DAG audit and diff checks pass. No source changes to Auth, SQL, security policies or recommendation calculations were needed. Previous backend integration evidence is retained rather than presenting an unexecuted new run.
