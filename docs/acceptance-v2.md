# PackingMate V2 milestone acceptance evidence

## R1 release assessment ? 6 December 2026

**NO-GO as-is.** See [release plan](release-m3.md) and [all-criterion register](release-m3-criteria.md). Below are historical local checkpoint results, not a new frozen-candidate release certification. Source review confirms raw ISO date display violates V2-AC-UI-04 and no weekly all-owner scheduler satisfies V2-AC-TRIP-04. Current production CSP blocks required external connections. Hosted security/configuration, full browser/accessibility/failure checks and migration/recovery/release controls remain open. M3 implementation-only sequencing approval does not waive these gates. No feature tests or hosted actions were executed in this documentation review; document checks are recorded separately below.


## M3 implementation continued by owner direction

After the V2-11 browser blocker was reported, the owner directed “go on to the next section.” M3 implementation proceeds against implemented dependencies, with verification remaining partial. No business requirement, security acceptance criterion or release gate is waived. V2-11 stays partially verified; dependent M3 tasks cannot be marked verified until it and their own tests pass.

### V2-12 cloud repository/editor — implemented, verification partial

Account/epoch-bound SDK RPC adapter rejects malformed/foreign records, aborts old-account work and serializes mutations. The list editor separates explicit detail saves from checklist autosave; optimistic operations use acknowledged revisions, preserve newer edits and remap temporary item IDs after acknowledgement. Conflicts/failures retain requests without automatic replay. Retry preserves the original explicit operation; warned reload discards only after confirmation and cannot overwrite edits made while its fetch was pending. Creation IDs remain stable through draft recovery; lost acknowledgements cannot duplicate committed operations. There is no packing storage adapter.

Final M3 core evidence: **232 Node tests and 29 React tests passed**. Full isolated integration suite: **40/40 passed**, including RLS/cross-user, SDK sessions, actual deletion Edge runtime and the new saved-list/template/copy cases. These cover queued revisions, source ownership, malformed/failed responses, duplicate rollback, capacity boundaries, stale conflicts, no cross-account replay, lost acknowledgement without duplicate items, canceled reload, newer in-flight edits and account-bound draft recovery. Source lint/build and document/history/DAG audit pass. Full multi-engine verification remains open.

### V2-13 saved-list screens — implemented, verification partial

Dashboard, city/date/optional-type/weather/laundry form, saved checklist, explicit detail Save, entry-based progress, confirmed regeneration/deletion and named-account guest transfer are implemented. Component tests verify progress, exact input precision, last-item focus, consent cancellation and unchanged guest source. Chromium exercises actual two-browser-context persistence, checklist/detail separation, canceled navigation with raw draft recovery, conflicts and canceled/confirmed reload. A forecast effect that depended on cloned destination object identity was corrected to depend on actual context content; its regression proves unchanged trip metadata does not refetch/reset weather. Existing trip/title edits can save without a usable forecast while generation still requires valid weather.

### V2-14 legacy import — implemented, verification partial

Read-only adapter runs only after authentication. Frozen states, partially filled ungenerated drafts, generated-then-emptied lists, invalid/unknown schemas, denied storage, canonical SHA-256 fingerprinting and changed-account responses are tested. Original bytes are never rewritten or deleted. UI requires consent naming the account; actual Chromium import preserves packed state and nullable form inputs, and receipt suppression survives imported-list deletion. No guest restore or automatic upload is added.

### V2-15 duplication — implemented, verification partial

Save/discard/cancel source resolution is component-tested; overlong Unicode `Copy of` suggestions remain untruncated and cannot save. Real API tests cover legacy/completed sources requiring valid new dates, independent fresh IDs/unpacked flags, unchanged actual quantities and truthful old generation context. Chromium verifies a three-day template-derived quantity of five remains five in a one-day copy; confirmed regeneration then reduces the copy under normal rules without changing the source.

### V2-16 templates — implemented, verification partial

Private CRUD, manual or saved-contents creation, fixed definitions, self-name editing, new-versus-existing child IDs, precision/duplicate/minimum validation and confirmed deletion are implemented. Initial-only preview and exact normalized-name/category/quantity override use the shared pure generator; preview cancellation makes no cloud write and an over-200 merged list cannot save. Real API tests verify saved contents become definitions without dates/location/packed state, duplicate edits roll back, source/template deletion leaves materialized lists unchanged, and regeneration drops contributions. Chromium verifies fixed five overriding normal/laundry quantities, independent copies, template edit/delete and regeneration reset. Quantity errors and item removal restore focus to the appropriate control.

### M3 browser/regression and remaining gates

- **Chromium: 12/12 guest/provider regressions and 5/5 authenticated browser cases passed.** The three M3 cases were rerun after the navigation-recovery fix and all passed again. The saved-list screen axe scan reports zero violations. Browser data/credentials are synthetic; Auth traces and retained failure artifacts remain disabled.
- The full integration run originally overloaded the owner lock with 16 concurrent creates and returned PostgreSQL cancellation `57014`. The final test seeds 14 lists / 9 templates and races two actual requests for the last slot, requiring exactly one success and one **P0001 capacity rejection**, then verifies counts 15/10. It still tests concurrency and atomic limits, without confusing timeout load testing with the quota invariant. Production deadlines and limits were not increased. The legacy static asset harness now closes each HTTP connection to avoid a stale keep-alive socket race; archived V1 server code is unchanged.
- No product requirements changed and no new runtime dependency was installed in M3. Static Vercel build/output checks pass. The optional local configuration helper writes only publishable local settings into an ignored file and refuses overwrite; it was not run against any existing environment file.
- Final build: main JS 370.51 kB / gzip 120.24 kB, separate lazy SDK chunk 218.89 kB / gzip 56.77 kB, CSS 9.46 kB / gzip 2.81 kB. Output inspection excludes legacy persistence modules, source-only files and credentials. No hosted project or deployment was touched.
- **Not yet verified:** missing-executable Firefox/WebKit environment, full cross-browser M3 cases, real screen-reader/password-manager/zoom/contrast checks, hosted environment/CSP/retention settings and production deployment. No release approval is implied. Weekly scheduling and broader outage/cleanup integration remain M4; final suitcase/3D redesign remains M5. Main/hosted/production remain untouched.

## Continuing development after M1 approval — M2 evidence

### V2-11 account isolation/deletion — in progress

The V2-10 gate passed. Account deletion endpoint/UI are implemented; **verification remains partial because final full browser regression is blocked by disappearing Playwright executables**. No hosted function configuration or deployment is authorized by these local tasks. The owner's subsequent next-section direction permits M3 implementation only; verification remains gated.

Final M2 rerun: production build passed, then all 12 Chromium checks passed. Firefox's city/guest checks timed out and subsequent launches explicitly reported the freshly installed `Temp/packingmate-browser-validation/firefox-1572/firefox/firefox.exe` missing. Earlier the normal-cache WebKit executable disappeared and reinstall there failed with EPERM. A clean temporary cache initially restored all 12 WebKit checks and all six focused Auth/deletion checks, but reinstalling all engines did not prevent recurrence in Firefox. No browser/application assertion or timeout was relaxed; experimental timeout changes were reverted. The unsuccessful run was interrupted after missing-executable failures. Its partial result must not be counted as a completed regression pass. The cause remains undetermined; no security settings/exclusions were changed. Restore a stable browser environment before marking V2-11 or dependent M3 work fully verified. The owner's later direction permits M3 implementation while those verification gates remain open.

- Current regression: **214 Node + 16 React passed; 36/36 integration passed**, including actual Deno Edge runtime 1.80.0 (Deno 2.1.4 compatibility), managed password reauthentication/deletion and all prior RLS/schema/RPC/SDK tests. Integration files now run sequentially to avoid temporary schema/grant DDL blocking other test files; explicit 16-create, item-limit and revision concurrency tests remain unchanged and pass. Verified same-account refresh preserves its data epoch and draft, while expiry/account switches invalidate pending operations.
- Handler tests deny missing session/consent, forged owner, foreign origin, malformed/oversized input, wrong password, reauthenticated identity mismatch and throttling; Auth/admin/network failures never claim deletion. Actual managed deletion cascades all five owned tables, denies the old token and preserves B's list/template/receipt unchanged. The actual endpoint verifies CORS/routing and rejects foreign-origin POST before deletion; the local gateway's broader response headers are documented in privacy.md.
- Controller tests verify cancel/failure retains drafts, acknowledged deletion clears them, and a late A deletion acknowledgement cannot clear or populate B. Browser Auth/deletion checks **4/4 Chromium/Firefox + 2/2 WebKit passed**, including native confirmation cancel, wrong password, permanent deletion, old-token denial and subsequent B login; original signup/reload/axe flows are included. WebKit uses the clean pinned temporary cache.
- No extra server dependency was installed: the narrow Edge handler uses bounded native fetch to managed Auth, takes identity only from verified session, reauthenticates that identity's password, and reserves the server key for its deletion. Temporary reauthentication sessions are revoked on failure; credentials are never logged. Hosted execution requires an explicit origin allowlist and environment configuration. Source lint and production build/output gate pass; runtime audit has zero vulnerabilities. Real assistive technology, hosted configuration/provider retention and production validation remain later tasks.

### V2-10 authentication UI/session work — verified locally

Email/password registration/login, local logout, no-recovery disclosure and separate SDK session storage are implemented. Missing configuration keeps guest packing usable. The SDK is lazy-loaded with an eight-second request bound and URL callback detection disabled. The volatile session controller verifies managed identity, retains an expired draft only for its original account, confirms discards, clears logout/account-switch state and rejects prior epochs. Auth has no packing upload capability.

- Current domain/controller suite: **209/209 passed**; React suite **16/16 passed**. Tests cover safe credential errors, password clearing, error focus, password-manager attributes, account transitions, cancellation, same-account recovery, stale asynchronous verification, throttling/network errors and disabled configuration.
- Full local integration suite: **34/34 passed**, including exact SDK 2.120.0 registration without email confirmation, duplicate registration rejection, password login, persistent session restoration, refresh, protected read and logout. All prior database/security regressions are included.
- Real browser Auth flow: **3/3 passed** (Chromium/Firefox/WebKit), covering signup, registration/account/error axe scans, native invalid email, reload, guest retained through in-app login but cleared by reload, wrong-password error/focus, login/logout and no automatic cloud list. A real touch-target failure was fixed; error focus was moved to an effect after render. Test cleanup no longer waits for a password input on pages that have none.
- Browser Auth uses its own local-only server/public configuration; no environment file or hosted credentials. Credential-bearing traces and retained failure artifacts are disabled. All **36 unique guest/provider checks pass**: the full run passed 34 but encountered two WebKit weather timeouts; its browser executable subsequently disappeared and reinstall in that cache failed with EPERM. The same pinned build installed in a clean temporary cache and **all 12 WebKit tests passed unchanged**, including both failures. Chromium/Firefox's 24 checks passed in the full run. No rules/timeouts were changed for this successful rerun. Vite test servers run sequentially. Manual password-manager products, screen readers and hosted configuration remain later verification, not automated claims.
- MIT SDK/transitive notices are shipped; installation audit found zero vulnerabilities. Production output gate passes with a separate lazy SDK chunk. Production CSP endpoint configuration remains a release prerequisite; no deployment occurred.

### V2-09 independent direct-API security audit — verified locally

`test/integration/security.test.js`: **3/3 passed**, after the V2-08 gate. Identical legacy snapshots have independent owner receipts; deletion/retry suppression in A leaves B unchanged. Raw JSON fractional quantities are rejected without rounding, invalid expected revisions and absent/string/false deletion consent leave acknowledged data unchanged. All 16 API actions reject anonymous and tampered signed tokens. Together with the V2-08 bidirectional all-table restricted-role policies, raw CRUD/nested routes, foreign parent/child/source swaps, unchanged-data assertions and deleted-token checks, this verifies the local database API boundary before Auth UI. Hosted configuration, deletion Edge Function and full application lifecycle remain later gates.

The owner approved M1 tests and authorized remaining development tasks in dependency order. Main/production and hosted configuration retain their explicit operational approval gates. No requirements were changed. M1 results below are historical; future tasks must not inherit their passes.

### V2-06 local service/configuration dependency — verified

- Docker Desktop's existing Linux engine was started. Only the isolated `packingmate-v2-local` Supabase stack was created; unrelated containers were left intact. No hosted account login/project link/configuration/migration/deployment occurred.
- Pinned Supabase CLI 3.5.0 (MIT), license reviewed from installed manifest/license and official CLI docs. npm installation audit: zero vulnerabilities. Node 22.23.5 used, no global Node replacement. Local Postgres image 17.12.0.006, Auth v2.199.0, PostgREST v16.6. CLI telemetry/update checks disabled in wrapper; generated/admin credentials are captured only in memory, not printed or saved to logs.
- `supabase/config.toml` explicitly disables confirmation emails, anonymous/SMS registration, SMTP and unused services. Password minimum 8; no arbitrary usernames, social or application recovery flow. Setup/free-tier/privacy/isolation boundaries documented in [services.md](services.md). Current provider terms were checked; actual hosted region/account capacity/retention remain remote-release checks.
- `src/config.js` accepts approved HTTPS Supabase public configuration or loopback local anon configuration; absent/malformed/secret values fail closed without echoing credentials. No production credentials were used. Guest code/bundle is unchanged.
- `npm test`: **180 Node + 6 React passed**, including the complete legacy/M1 suite and two configuration tests. Final malformed-type guard rechecked in the configuration test. `npm run check` and `npm run build` passed; production bundle hashes/sizes unchanged from M1. Final M2/browser/security suites will be recorded separately.
- `npm run test:integration`: **1 passed, 0 failed/skipped**. Actual local Auth health/settings confirm `mailer_autoconfirm=true`; synthetic non-team `example.test` registration returns a session and password login succeeds. Test deletes only its own synthetic identity with the local admin credential afterward. No mock result is counted as service evidence.
- Scoped AC results: V2-AC-SERVICE-01/02 and V2-AC-DEPLOY-01 local setup **pass**; V2-AC-AUTH-01/02 managed no-email service configuration **pass**, full Auth UI not implemented; V2-AC-SECURITY-01/02 configuration isolation/public-secret boundary **pass**, RLS/cross-user/atomic database operations **not tested yet**.

### V2-18 city adapter/selection contract — verified

`src/services/{http,cities}.js` and `CitySearch.jsx` implement fixed-endpoint encoded queries, three-character/300ms debounce, eight-second attempt timeouts, at most one network/5xx retry, bounded Retry-After cooldown with no automatic 429 loop, cancellation/epoch protection, 20-entry/one-hour memory cache, resolved coordinates/timezone validation and city/region/country labels with provider attribution. No free-text destination bypass. These are reusable contracts; the guest screen remains unchanged. Cloud Save validation integration remains V2-13.

- `npm test`: **184 Node + 9 React tests passed**. Adapter tests cover Unicode/ambiguous/missing-region/empty/invalid metadata, encoding/cache isolation/expiry, 429/5xx/network/invalid JSON, timeout and abort. Component tests cover selection/edit invalidation, late-response rejection and ArrowUp/Down wrap. A test-only ambiguous status selector was corrected; a confirmed ArrowUp-first-index defect was fixed and given regression coverage.
- `npm run check`: pass. `playwright test e2e/city-search.spec.js`: **6/6 passed** (two each Chromium/Firefox/WebKit), including native keyboard/selection, axe zero violations, search failure/empty/retry and preserving raw draft. The component test entry under e2e/fixtures is served by a separate loopback dev server, never included in dist. All upstream responses in these tests are mocked; no live load/paid API test occurred.
- Scoped V2-AC-CITY-01, V2-AC-TRIP-01, V2-AC-UI-02/03, V2-AC-RELIABILITY-01 and service criteria: **pass for adapter/component behavior**. Actual authenticated page/atomic save integration and full manual screen-reader review remain later tasks. M1 guest behavior remains covered by the complete Node/React suite; full production-browser regression is rerun after milestone integration.

### V2-19 forecast/manual/unit contract — verified

Pure forecast coverage/classification and a bounded Open-Meteo adapter require every inclusive trip day to have a finite Celsius daily mean; missing/duplicate dates, partial data, invalid timezone/units, API failure and dates beyond the 16-day horizon require manual weather. Average before rounding: 9.99/10/24.99/25 and 5+15/20+30 boundaries are tested. Cache is bounded to 20 entries/one hour, keyed by location/timezone/dates; expired/failed refresh never supplies stale automatic weather. No extrapolation or extreme-based override.

`WeatherSelection.jsx` is a controlled trip-detail component; it cannot mutate checklist items. Manual selection survives forecast refresh/unit switching until explicit Use forecast. Celsius/Fahrenheit display is one decimal with a separate browser preference key; denied storage keeps switching usable in memory. Late forecasts for old dates cannot update the current category. Authenticated persistence/checkbox-save isolation is still M3 work, not claimed here.

- `npm test`: **193 Node + 12 React passed**, complete prior regressions included. `npm run check`: pass. Weather node tests cover complete/partial/non-finite/duplicate coverage, thresholds/rounding, 30-day horizon, cache/expiry/failure and denied-unit storage. Shared HTTP tests cover bounded timeout/retry/429/invalid JSON.
- `playwright test e2e/weather.spec.js`: **6/6 passed**, two each Chromium/Firefox/WebKit; manual override, refresh, explicit forecast return, persisted unit reload, unavailable forecast, denied preference storage and axe zero violations. Initial six failures were one ambiguous test locator matching native select options instead of city results; scoping to the matching-cities listbox corrected the harness without application behavior changes.
- Scoped V2-AC-WEATHER-01–04, reliability/service/UI status/reduced-motion foundations: **pass for pure adapter/component contracts**. Actual list save/reload/cross-device, date-locale presentation, generation pipeline and failure persistence remain assigned integration tasks. No live weather call or provider load test was used as acceptance evidence.

### V2-20 laundry/recommendation contract — verified

Pure `validateLaundry`/`applyLaundry` and initial-generation recommendation/template-merge contracts reduce generated daily clothing to min(duration, interval) before fixed-template overrides. Template-derived definitions materialize as custom entries, with no live linkage; normal regeneration omits the template. The controlled laundry component changes draft settings only and explains that saved settings do not regenerate entries. Guest code still uses the original generator without laundry.

- `npm test`: **203 Node + 13 React passed** (all prior regressions included); `npm run check`: pass. Cases include 10/3→3, 1/3→1, 3/3→3, 4/3→3, 30/7→7, interval 1/>duration/disabled, blank/text/fractional precision/0/negative rejection without mutation, Hot naming, fixed/custom/non-daily quantities, exact template 5-over-generated-3 with no sums and distinct Hot names, entry-count progress and post-merge 200 cap.
- Scoped V2-AC-LAUNDRY-01–03, AC-02–05/08 and V2-AC-TPL-02: **pass for pure/component contracts**. Database enforcement, settings Save/replacement/cross-device integration and full template CRUD remain later tasks, not inherited passes.

### V2-07 private schema/constraints — verified

Three additive local migrations define five application tables, owner/child relationships, separate current settings/generated context, UUID identities, Unicode-normalized unique names, safe integral quantities, 15/200/10 capacities, deferred template minimum, durable import receipts and account cascades. All five tables have RLS enabled and browser SELECT/INSERT/UPDATE/DELETE grants revoked. Current trip dates/destination/duration are canonical columns; `trip_inputs` holds schema-versioned type/weather/laundry settings without redundant current date copies. Generated context is a separately validated complete snapshot. No stored percentage/password/profile/guest-persistence table.

- `npm run services:migrate`: clean local application and repeated no-op both pass. `npm run test:integration`: **11/11 passed**, including actual Auth smoke and ten database/migration tests. A disposable, randomly named local fixture database verifies base schema plus populated additive upgrades preserve title/duration/items/packed state/receipt; only that test-created database is removed. It is not used as evidence for Auth/RLS authorization.
- Database tests verify all five RLS flags and all anon/authenticated table CRUD grants; JavaScript/ICU Unicode equality (Greek final sigma, dotted-I, accents/combining text, BOM/NBSP/internal spaces); 100/101 emoji titles and allowed duplicate titles; safe/fractional precision quantities, categories, exact-name uniqueness, immutable identity; 15/16 lists, 200/201 entries on both child tables, 10/11 templates, minimum 1 versus 0, receipt uniqueness/retention after list deletion and full account cascade.
- An added normal template-item update test exposed a table-specific trigger field error. The next additive migration fixes separate parent-field branches; regression now passes. NULL/unknown settings and unstructured generated date copies are rejected. All fixtures are synthetic and transactions roll back.
- Scoped schema invariants for list/template/trip/laundry/import/text/privacy/security criteria: **pass**. Constraint checks using local admin SQL are **not RLS/cross-user authorization proof**; raw API/owner policies, revision/locking/read-cleanup contracts and adversarial tokens are V2-08/09. No hosted migration occurred.

### V2-08 authorization/transaction contracts — verified locally

Owner policies/private cleanup/read/transaction helpers and the authenticated `packmate_api` entrypoint are implemented with direct table routes still revoked. All helpers except the live-own-account policy predicate have browser execution revoked. Definer search paths/privileges and explicit source/target/live-account authorization are tested. This verifies database primitives, not completed saved-list or Auth screens.

The exhaustive scalar test exposed 55 older-ICU casing differences. A shared Unicode 17.0 contract now replaces runtime-dependent lowering in V2 and Postgres, with a reviewed Unicode-3.0 notice and reproducible Node 22.23.5 generator. Every scalar and contextual sigma combination passes the independent pinned-native Node oracle and database comparison. Generated key recomputation fails atomically on any newly colliding stored names rather than dropping/merging data. V1 frozen source remains unchanged.

- `npm run test:integration`: **30/30 passed** against isolated local Auth/Postgres/PostgREST, followed by an expanded restricted-role RLS test also passing. Synthetic A/B tokens exercise every list/template mutation, foreign sources/children, anonymous access, raw CRUD/nested paths, private-helper denial and old tokens after identity deletion. Foreign records are compared unchanged. Transaction-local grants expose policies under `authenticated` for own read/update, foreign read/update/delete invisibility and foreign owner/child insert denial; grants roll back and are checked revoked afterward. Fixture administrator SQL is not isolation evidence.
- Concurrent tests verify 15/16 lists, 10/11 templates, 199/200/201 entries, template minimum rollback and checklist-versus-regeneration revision conflicts. SQL output matches the shared generator for five optional types, three weather categories and laundry on/off. Detail saves leave actual items/generated context intact; copies have fresh IDs/unpacked contents; template edits are independent. Frozen legacy imports preserve nullable current/generated snapshots and actual contents, including generated-then-emptied lists. Approved ungenerated draft exclusions reject without a record; durable receipt retries remain idempotent after deletion.
- Cleanup tests cover all months in north/south/equator, destination midnight, independent expired generated dates with future current dates, forecast coverage redaction, unchanged entries/progress, revisions/idempotency and stale-write rejection. Injected cleanup failure blocks reads without returning expired dates. Scheduling/outage/hosted checks remain V2-30/release work.
- Migration 008 fixes a deferred template trigger's commit-time privilege failure using a locked-path definer boundary with live-owner validation. Migration 009 binds automatic generation to forecast location/date coverage/category, rejects non-finite provenance and accepts whole numeric duration notation. The adapter carries forecast location; the component clears old automatic weather while a new context loads and preserves manual selections.
- Regression: **204 Node + 14 React passed; 36/36 browser tests passed** across Chromium/Firefox/WebKit. Production build/output gate passes (JS 297.67 kB, gzip 99.66 kB; CSS 7.98 kB, gzip 2.47 kB). Lint and M0 document/history/DAG audit pass. Browser scope remains guest/provider components; real Safari/Edge/mobile/screen-reader, hosted settings and production checks are not claimed.
- Harness corrections: filtered raw DELETE probes reach permission checks; schema updates target only their synthetic owner to avoid parallel-test interference. No requirements were weakened. No hosted migration, main merge or deployment occurred.

Two explicit owner approvals clarified V2-AC-IMPORT-01: no import offer/record for any blank or partially filled form-only snapshot with no generation history/items; leave bytes intact. Previously generated lists emptied by users remain eligible. SPEC/plan/tasks/machine mapping reflect those approvals; no other product rule was changed. Valid generated legacy snapshots with nullable current form duration retain a strict, date-free original form snapshot separately from retained duration/generated context; no duration is invented.

No whole-M2 or V2-release pass is implied. Next dependent tasks remain unstarted.

## M1 — React/Vite, pure contracts and memory-only guest flow

**Review date: 6 December 2026, America/Los_Angeles. M1 complete and locally verified.** Authorized scope is M1 only, on `feature/packingmate-v2`. M0 dependencies were verified before V2-03 → V2-04 → V2-17 → V2-05. No requirements changed. No authentication, database, provider integration, laundry, templates or animated suitcase feature was implemented. No commit, main merge/push or deployment was performed.

The historical M0 report below remains a dated record, not a statement that today's application is still V1. Frozen fixtures/source hashes and the original T01–T28 task history were preserved; authorized package/configuration/distribution changes are not concealed by replacing that baseline. Current scoped results below supersede M0's “not tested” statements only for M1. The 79-row requirements matrix remains the complete traceability inventory; its JSON feature flags are the frozen M0 snapshot, not current release certification.

### Task outputs and verification boundary

| Task | Implemented output | Verification evidence |
| --- | --- | --- |
| V2-03 | Pinned Node 22.23.5, exact React/Vite/router/tool dependencies and lockfile; ESLint/Vitest/Playwright/axe; isolated static/dist output, Vercel build configuration, local instructions and dependency notices | Pass: clean final npm ci; dev HTTP/module smoke; lint; unit/component tests; production build/package checks; all 24 browser tests. Actual Vercel setup/deployment remains M6/M7. |
| V2-04 | Pure packing domain, first-name-wins collision seam and immutable volatile guest repository | 36 outputs equal frozen fixtures; true normalized-name collision retains first quantity/category without summing; guest mutation/lifetime/subscription tests; browser storage/network checks. No legacy reader is invoked on guest startup. |
| V2-17 | Inclusive calendar-day dates, resolved-city validation, destination-local upcoming rules, optional authenticated type, unchanged historical-edit exception, start-month season/lifecycle representation | 1/3/30/31, reversal, leap/DST, LA/Tokyo midnight and invalid metadata; 45 none/four-type × three-weather × three-duration combinations; all 12 northern/southern/equatorial seasons. These are pure contracts, not cloud-save/cleanup execution. |
| V2-05 | Responsive React guest forms/checklist, custom entries, progress, native replacement dialog, memory-preserving routing, error/status/focus handling | Pass: six React integration tests; all 24 production browser checks covering lifecycle, validation, literal text, dialog/empty-list/navigation/reload/storage, axe/reflow/reduced motion. |

### Commands and actual results

Executed with Node **22.23.5**, npm **11.12.1**, Windows PowerShell. Global Node was not changed; the pinned Node executable was selected for these commands. No cloud credentials or live provider APIs were used.

| Command/check | Result |
| --- | --- |
| npm ci (final lockfile) | Pass: 214 packages installed, audit reports 0 vulnerabilities |
| npm test | Pass: **178 Node tests** (74 existing + 104 new), **6 React tests**; 0 failed/skipped |
| npm run check | Pass: ESLint and V1 syntax checks |
| npm run dev + local HTTP checks | Pass: index and transformed React module return HTTP 200 on 127.0.0.1:5173; server stopped afterward |
| npm run test:e2e | Pass: **24/24**, 8 each in Chromium 159.0.8154.6, Firefox 159.0 and WebKit 27.2; 0 failed/skipped/retries, 2.4 minutes. Final JSON report: ignored test-results/browser-results.json. |
| npm run build (also part of test:e2e) | Pass: 27 modules; JS 272.45 kB / 86.54 kB gzip, CSS 7.01 kB / 2.27 kB gzip; intended assets only, no V1 persistence scripts/source maps/private-key patterns |
| npm audit --json | Pass: 0 known vulnerabilities in final pinned dependency tree; this is not a guarantee against unknown vulnerabilities |
| npm run audit:m0; git diff --check | Pass: 79 criteria, 30 tasks, 10 requirement areas, ordered acyclic DAG, 36 frozen outputs, 3 valid/5 invalid snapshots, unchanged historical task hash; no whitespace errors. Source-hash equality is intentionally not asserted after authorized implementation. |

The original V1 app/domain/storage assets remain unchanged. The static distribution test was deliberately updated to assert the approved Vite/dist build instead of the old public/ deployment configuration; its historical static-server/asset tests still run. New tests assert that V1 app.js/domain.js/storage.js do not ship in V2. No fake browser-storage implementation is used as evidence for real-browser guest privacy.

### Scoped acceptance results

“Pass (scope)” means the stated M1 behavior was executed; it does not pass unimplemented authenticated/provider/lifecycle portions of the same criterion. All four M1 tasks have implementation complete and verification pass; full V2 release acceptance remains incomplete.

| Criterion IDs | Expected behavior in this milestone | Executed test evidence | Status / remaining coverage |
| --- | --- | --- | --- |
| AC-01 | Guest duration 1–30, required type/weather, invalid values do not replace list | Original domain/controller regressions; test/m1-domain.test.js; React invalid-field focus; e2e lifecycle precision case | Pass (guest scope) |
| AC-02–05 | Exact base/type/weather entries, duration quantities, Hot shirt replacement, defaults and uniqueness | Frozen 36-combination equality in test/m1-domain.test.js; actual collision seam test; original generation tests | Pass (normal guest rules); laundry/template overrides later |
| AC-06–08 | Whole-entry packing, validated trimmed custom items/removal, entry-count percentage and empty/full behavior | Original boundary/progress regressions; M1 memory/domain tests; React lifecycle/removal; real-browser mutation checks | Pass (guest scope) |
| AC-09; V2-AC-GUEST-01 | Guest refresh/new page resets, no stored guest checklist; saved accounts later | Memory lifetime/remount tests; e2e reload and independent same-browser tabs; pre-existing v1 key plus denied storage getters and cookie spy; component storage spies | Pass (guest scope); authenticated restoration not tested |
| AC-10; V2-AC-ACCESS-01 | Guest labels/errors/status, visible focus, keyboard/dialog behavior and 320/1280 reflow | React error/removal focus; e2e keyboard/dialog, bounds/long-name checks and axe scans; Chromium/Firefox screenshots visually inspected at both widths | Pass (automated M1 scope), 0 axe violations across three engines and dialog; full manual WCAG/browser matrix not tested, Windows WebKit native link-tab limitation below |
| AC-11 | Input snapshot separation; all subsequent generations confirm, including emptied list; cancel/Escape preserve; confirm clears edits/progress | Domain/memory tests; React summary test; e2e repeated native cancel/confirm/Escape and emptied generation marker | Pass (guest scope); authenticated template/revision behavior later |
| AC-12 | Guest ignores malformed legacy state and remains usable with storage denied | Existing invalid fixture tests; M1 no-storage store; real-browser denied localStorage/sessionStorage/indexedDB getters + cookie spy and no API/external requests | Pass (guest scope); import/cloud/unit failures not tested |
| V2-AC-GUEST-02 | Clearly disclose temporary work and signed-in saving; no guest persistence | React notice and real-browser storage/network assertions; no unauthenticated save action exposed | Pass (M1 notice/no-save scope); account-transition behavior later |
| V2-AC-GUEST-03 | Retain temporary draft during in-app navigation, separate current/generated inputs | Guest store above routes; e2e unknown-route return retains checklist and invalid/raw trip/custom drafts | Pass (navigation foundation only); login/consented Save not tested |
| V2-AC-TRIP-01–03/06; V2-AC-LIST-02 | Pure new-trip validation/date duration/upcoming/type contracts and historical edit exception | test/m1-dates.test.js, including 45 exact optional-type combinations and operation-specific reuse rejection | Pass (pure contracts only); city UI, trusted RPC/atomic save and list limits not tested |
| V2-AC-TRIP-04/05/07 | Define season-only representation, all-month hemisphere mapping, require new dates on reuse | test/m1-dates.test.js lifecycle/season/regenerate validation | Pass (pure contracts only); actual cleanup/redaction/catch-up/confirmed cloud regeneration not tested |
| V2-AC-UI-03 | Usable guest empty state and text status/error messages | React rendering and native browser empty-list/lifecycle tests | Pass (guest scope); cloud/provider loading/failure states not tested |
| V2-AC-UI-04 | Date presentation does not shift calendar days across locales | No travel-date UI in M1; pure calendar/date arithmetic tested separately | Not tested; later date UI task |
| V2-AC-UI-05 | Decorative movement disabled for reduced motion, controls remain usable | e2e computed transition duration under reduced-motion preference in three engines | Pass (current guest scope); 3D/static fill belongs to M5 |
| V2-AC-SECURITY-01/02 | M1 guest uses no cloud/account storage; safe literal text; publish no secret/source-only assets | Component and browser injection payload; request/storage observation; build inspection; .env ignore checks | Pass (frontend foundation only); RLS/RPC/cross-user/atomicity security not tested |
| V2-AC-SERVICE-01/02 | M1 works locally with no paid/external services | No credentials, no runtime external requests, locally bundled assets/system fonts; dependency/license review | Pass (M1 local scope); actual provider terms/quotas/region/configuration later |
| V2-AC-DEPLOY-01–03 | Reproducible install/tests/build, intended output and Vite/Vercel configuration foundation | Clean install/dev/preview/build; static config and packaged-file checks | Pass (local build scope); GitHub gates, actual HTTPS/deep links/CSP headers, migration/rollback/auto-deploy/failure retention not tested |

All criteria/parts outside this table remain **not tested** for V2, including Auth, account transitions, imports, database/RLS/cross-user access, saved lists, copies/templates/capacities/conflicts, city/weather/laundry integrations and API failure handling, retention/account deletion/weekly cleanup, 3D UI and production deployment. Passing V1 storage tests certifies historical reference code only and does not authorize persistent guest state.

### Findings fixed and test-environment limitations

- Confirmed WebKit focus defects fixed: checking an entry explicitly retains its focus; closing the replacement dialog returns focus to Generate. Final tests include these assertions.
- Newer axe caused a documented Firefox ARIA-reflection browser crash. Exact test-only axe 4.12.1 is compatible; no rules disabled and no vendor patches. See [dependency review and primary issue links](third-party-notices.md). The compatible Firefox accessibility scan passed in the final full rerun.
- Windows stable WebKit's default Tab skips links and focuses Duration; Alt+Tab does not enable the macOS preference here. The test asserts that real first form target, programmatically focuses the skip link, then verifies Enter moves focus to main. It does **not** claim that native Tab reaches links in this browser configuration. Chromium/Firefox test native first-Tab skip-link focus. Full Safari keyboard-navigation preferences remain manual verification, tracked below; see [Playwright issue 44323](https://github.com/microsoft/playwright/issues/44323).
- The three-scan axe/reflow test has a 90-second test timeout for slower Windows browser engines; default interaction assertions still time out normally, no retries or skipped tests conceal failures. Initial 30-second WebKit scan timeout is recorded rather than counted as an application defect.
- Browser downloads initially rejected a certificate chain on this machine. Using Node's Windows system CA store fixed downloads while keeping TLS verification enabled. Browser/tool processes need the sandbox-approved child-process permission; no application behavior depends on that permission.

### Outstanding manual/configuration requirements and stopping point

- No M1 cloud setup or secrets are required. M2 needs a running local container daemon/Supabase CLI and isolated synthetic service configuration; none was configured here. Remote projects, US region/quotas, disabled email confirmation and service access policies require actual setup evidence in their assigned tasks.
- Manual screen-reader announcements, real Safari/Edge and mobile/current-previous OS/browser matrix, native link-tab settings, zoom/contrast/touch and full WCAG 2.2 AA review remain M5/release work. Automated axe and reflow checks alone do not certify WCAG compliance. Static guest suitcase artwork is decorative; animated fill is not claimed implemented.
- Vercel settings, real CSP/security response headers, HTTPS/deep-link refresh, previews, migrations, rollback and production automation remain unverified until their approved milestones. Local preview is not proof of deployed headers or a production release.
- Stop at M1 for owner review. M2 is the next milestone; do not start it, merge/push main or deploy production under this authorization.

---

## Historical M0 acceptance review (unchanged dated evidence)

**Review: 6 December 2026, America/Los_Angeles. M0 complete.** Only specification/planning/evidence artifacts and local validation fixtures/script changed. No feature implementation, dependency installation, provider configuration, commit/main merge/push or deployment occurred.

Base application commit: `52f52bf66190b23a1e0d4f5e57bbd16fb26c8643`; working tree already contained documentation/presentation changes. [Frozen metadata](m0-baseline-metadata.json) and [fixtures](../test/fixtures/v1/baseline.json) identify the unchanged 13 application/test/configuration file hashes. Node v24.15.0, npm 11.12.1, Windows PowerShell. The planned pinned supported Node 22/Vite runtime is later M1 work, not certified by this baseline.

The [archived clarification ledger](history/clarifications-through-2026-12-06.md) preserves earlier discussions, approvals and superseded proposals. It is explicitly non-normative. Current SPEC.md, constitution.md, plan.md and tasks.md express one target with no unresolved product decision. Future operational/version choices and actual feature tests are assigned to tasks, not declared completed.

## M0 criteria and evidence

| Completion check | Evidence | Status |
| --- | --- | --- |
| All approved decisions documented | Guest memory-only and explicit transfer/legacy import; no-email Auth/no recovery; private saves/conflicts/limits; fixed templates/copies; dates/optional type/weather/laundry; weekly season deletion; retention/deletion; no export/backups/purchases; approved services/US region; suitcase/accessibility/browser matrix | Pass — manual semantic reconciliation |
| Superseded requirements removed from active baseline | Original guest refresh/storage and email/SMTP requirements replaced; old identifiers AC-13–16 explained historically, no invented recovered text; archived ledger/history isolated | Pass |
| ACs have observable outcomes | 79 stable/newly formalized criteria, numerical boundary examples and explicit failure/cancel cases; security/accessibility/deployment criteria formalize approved constitution obligations | Pass — document review; no feature pass implied |
| Plan supports all behavior | Volatile guest, truthful input snapshots, minimal private import receipt, hardened RPC/revision/read-cleanup boundary, deletion function, weekly Cron, pure packing rules and bounded UI | Pass — design review, implementation tests scheduled |
| Full task and test traceability | [79-row matrix](requirements-v2.md), machine-readable expected outcomes and task mappings | Pass — each criterion has a non-audit implementation owner and test owner |
| Dependencies/milestones ordered | 30 unique tasks; pure date/provider/laundry contracts precede schema/list consumers; lifecycle has explicit V2-30; topologically ordered DAG | Pass — validator plus manual prerequisite review |
| Baseline fixtures frozen | 36 duration/type/weather combinations; initial, edited custom/removal/packed independent-snapshot and generated-empty states; five invalid/unsupported raw snapshots | Pass |
| Existing regression and syntax | npm test 74/74 and npm run check exit 0 | Pass for unchanged V1 only |
| Fixtures/source/history integrity | node scripts/validate-m0.mjs checks all fixtures, coverage/DAG, defined references, relative links, 13 source hashes and original T01–T28 block hash | Pass |
| Historical gaps retained honestly | T21–T28 remain verbatim/open; mapped below, no inherited V2 completion | Pass |
| Scope boundary respected | No application code/config/tests modified; only fixtures/validation script added for M0; original source hashes remain equal | Pass |

**V2-01:** implementation complete (reconciled artifacts); verification pass (M0 review/checks). **V2-02:** implementation complete (fixtures/audit/report); verification pass (current commands). **V2-03–30:** implementation not started; verification not tested. M0 completion is requirements/readiness validation, not a V2 release acceptance result.

## Commands executed on this working tree

| Command | Result | Interpretation |
| --- | --- | --- |
| npm test in restricted sandbox | Exit 1, child-process spawn EPERM in four files; assertions did not execute | Environment restriction, not four confirmed product defects |
| npm test with approved child-process retry | Exit 0: 74 passed, 0 failed, 0 skipped | Existing V1 regression passes |
| npm run check | Exit 0 | Existing app/domain/storage syntax passes |
| node --check scripts/validate-m0.mjs | Exit 0 | M0 audit script syntax passes |
| node scripts/validate-m0.mjs | Exit 0: 79 criteria, 30 tasks, 10 requirement areas, 36 recommendation fixtures, 3 valid snapshots, 5 invalid snapshots, 13 unchanged sources, unchanged V1 history, acyclic ordered DAG | Local M0 artifact/fixture validation passes |
| git diff --check | Exit 0 (line-ending conversion notices only where emitted) | No whitespace errors |

The installed Docker CLI was detected; its daemon/local Supabase was not started or certified because M0 uses no database integration. Browser/DB dependencies have not been installed. A fixture pass is not proof of future migration/RLS correctness. Operational service terms/source documentation were reviewed during clarification/design; actual configured projects/quotas/region/retention are verified in V2-06/27.

The final audit caught a Windows CRLF parsing issue in the new M0 validator's historical-section lookup. Normalizing document line endings before parsing fixed the validator; it then passed with the original historical-content hash unchanged. No application defect or historical-content edit was needed.

## Existing V1 acceptance evidence

| Criterion | Expected existing behavior | Executed evidence | V1 automated result / limitation |
| --- | --- | --- | --- |
| AC-01 | 1–30 day input/enums; invalid submit preserves list | domain precision/boundary/enum tests; controller invalid-submit test | Pass; real field focus remains browser work |
| AC-02–05 | Exact base/type/weather entries and quantities | 36 exact combinations plus categories/stable shirt key; frozen matrix | Pass; new date/type/laundry/template semantics not implemented |
| AC-06–07 | Whole-entry pack/add/remove and validated custom inputs | domain validation and controller lifecycle | Pass; real browser interaction later |
| AC-08 | Entry percentage rounding and empty/full cases | domain rounding + controller mutation tests | Pass |
| AC-09 | Existing V1 storage restoration | storage round-trip + controller restoration + edited fixture | Pass for V1 only; V2 guest reset intentionally differs |
| AC-10 | Actual 320/1280 layout/keyboard focus | No real-browser layout run in M0 | Not tested; V2-05/22/23 own future evidence |
| AC-11 | Input separation and confirm/cancel/repeated Escape | domain/controller replacement tests + generated-empty fixture | Pass for controller logic; native browser dialogs later |
| AC-12 | Existing V1 invalid storage/session fallback | storage malformed/quota tests + invalid fixtures | Pass for V1; guest no-storage/cloud failure target differs |

Generated uniqueness is checked in every current combination, but no current combination creates a true colliding recommendation. The explicit no-quantity-summing branch remains V2-04 work; do not claim it covered by existing uniqueness assertions. Existing static tests assert V1 public/no-network output; V2-03/25 must intentionally replace those assumptions while preserving safe distribution.

## Reconciliation findings resolved

1. Removed layered superseding/pending prose from active docs and consolidated into a single current SPEC; preserved chronological ledger separately.
2. Guest memory-only replaces AC-09/12 persistence portions. Legacy data is only read after authentication for consent-based import; SDK/unit storage are separate. Current guest Save preserves actual contents without new local persistence.
3. No confirmation/recovery/Resend/SMTP/domain gate remains. Account deletion uses password reauthentication and a server-only verified function; no readable credential table.
4. Added explicit receipt schema to enforce already-approved import retry/one-time semantics, including after imported-list deletion. RLS/ownership tests include this fifth table.
5. Closed plan's privilege loophole: raw table grants must not bypass expected revisions/capacities or expose overdue dates during missed-run recovery. Scoped RPCs check live owner and cleanup before returning affected data; privileged bodies require explicit checks, not assumed RLS protection.
6. Moved pure date/type and city/forecast/laundry contracts before dependent database/cloud screens. V2-30 owns scheduler/lifecycle integration after trusted primitives; no forward/cyclic prerequisites remain.
7. Kept expired historical date edits distinct from new/upcoming validation. Redact original dates from generated/weather snapshots even if current inputs changed; preserve truthful copied context and fixed-template quantities.
8. Preserved template normalized-name override semantics: Shirts and Hot Lightweight shirts are distinct names, not a new semantic alias; later confirmed regeneration discards template contributions.
9. Removed export/application backups and automatic retention promises; conditional provider-restore safety is fail-closed fixture/incident validation, not an unapproved restore product. Provider retention disclosure remains later operational evidence.
10. Formalized already-approved security/WCAG/release obligations as measurable criteria and mapped them to tasks. Historical AC-13–16 text was absent, so only known obligations are mapped to current deployment/security criteria without claiming historical recovery.

## Historical gap carry-forward

| V1 record | V2 owner / remaining evidence |
| --- | --- |
| T21 collision test gap | V2-04, V2-24 |
| T22 final release regression | This run is baseline only; V2-24/27 must validate actual candidate |
| T23 full browser lifecycle | V2-05, V2-13–16, V2-23/24 |
| T24 accessibility/privacy | V2-04/09/21/23/24 |
| T25 release review/GitHub contents | V2-24/27 |
| T26 actual Vercel configuration | V2-06/25/27, remote authorization required |
| T27 public production | V2-28 after explicit authorization |
| T28 auto-deploy/failure retention | V2-29 after controlled-check authorization |

## Remaining implementation/release verification — not M0 blockers

- Configure isolated Supabase and later actual US production region; verify free-tier/current terms/retention, confirm disabled email confirmation, approved API attribution and secrets/grants. No project/account setup was performed.
- Compile/license-review exact pinned runtime/test/3D versions when introduced; verify Unicode casing/whitespace consistency and configured password policy in local DB/Auth tests. These are implementation choices under fixed contracts, not new product approval groups.
- Execute RLS/RPC/constraint/concurrency/deletion/cleanup tests with anon/A/B identities on real isolated services. Weekly cadence/paused catch-up requires simulated-time tests plus later observed configured job evidence. No unconditional free-tier availability promise.
- Run real browser/OS matrix, native dialogs, screen reader/keyboard/zoom/contrast/touch/reduced motion and mobile WebGL/static fallback. Unavailable platforms require a later test machine/manual reviewer before release, not fabricated M0 evidence.
- Rehearse safe populated migrations and only compatible frontend rollback/forward fixes; a rollback to V1 must not re-enable guest persistence or bypass V2 privacy after cutover. No unsafe restored-data serving or application backup feature.
- Update README/setup/license notices and release evidence as code changes. Main merge/push and production migrations/deployment remain explicitly unauthorized until owner approval. Provider/operator access is a future execution prerequisite.

**Outstanding product decisions requiring approval: none identified.** **M0 blockers: none.** Any future discovered requirement conflict must still be explained and approved before changing SPEC. No promise is made that unimplemented V2 criteria pass.

## Final roadmap

1. M1: React/Vite and test tooling, pure domain/date/type contracts and memory-only accessible guest flow (V2-03, V2-04, V2-17, V2-05). First development task: V2-03.
2. M2: isolated provider contracts, weather/laundry, private schema/RPC/RLS verification, managed Auth and own-account deletion.
3. M3: acknowledged cloud saves/screens, guest/legacy transfer, duplicates and personal templates.
4. M4: weekly season cleanup/lifecycle and integrated failures.
5. M5: suitcase design, accessibility/browser matrix and full criterion regression.
6. M6: CI/preview, migration/rollback rehearsal, review and separately authorized production/deployment verification.

Estimated plan remains 20–32 focused developer days, not a delivery commitment. Feature implementation remains unstarted under this request.

## R1 documentation validation ? 6 December 2026

`node scripts/validate-m0.mjs --documents-only` passed: 79 criteria, 30 original V2 tasks, ten requirement areas, 36 recommendation fixtures, unchanged historical tasks and acyclic/topologically ordered original DAG. A separate register check confirmed 79 unique R1 criterion rows exactly matching the approved criterion IDs. `git diff --check` passed (line-ending normalization warnings only). This validates documentation/traceability, not feature or hosted release readiness. Application tests were not rerun for this documentation-only assessment; no application, migration, deployment configuration or production changes were made. R1 operational checklist dependencies were manually reviewed separately; the original DAG audit does not certify the new R1 track.

## R1 implementation evidence - 7 December 2026

Owner authorized minimum through-M3 hardening and then feature-branch push/M4 continuation. See [release evidence](release-m3-evidence.md), [79-criterion register](release-m3-criteria.md) and [preview instructions](vercel-preview.md). All acceptance definitions and future V2 tasks remain unchanged. Weekly scheduler (migration 010), locale-safe dates and dynamic per-environment CSP are implemented. Clean npm ci, 234 Node + 30 React tests, 43/43 integration tests, lint/build and zero-vulnerability audit pass. Chromium/Firefox general browser checks pass 13/13 each; actual Auth/M3 checks pass 12/12 total. WebKit general command fails before 12 browser cases can launch; its request-only case passes. Download TLS was resolved with trusted system CA, but executable extraction repeatedly fails EPERM. No security settings changed, skipped-engine pass or hosted claim. Earlier interrupted/time-out Auth work is not counted; the final available-engine rerun passed.

M3 route checks cover account/list/new/detail/copy/template routes at 320/1280px with axe; dashboard dates verified in en-US/Honolulu and en-GB/Kiritimati. RLS/Auth/deletion, raw API/child ID denial, lost acknowledgements, quota/revision atomicity, real local Cron absent-owner execution and synthetic blocked-restore safety are exercised. Complete real browser/version/mobile and manual accessibility, hosted settings/retention/scheduler/security/migration/recovery remain gates. The narrow M0 audit exception records authorized minimum V2-30 implementation only, without changing its full dependency graph or permitting verified completion. No production merge/push/deployment.

## M4 lifecycle and failure validation - 7 December 2026

After the authorized R1 feature-branch push (80128ff), owner directed M4 continuation. V2-30 and V2-21 implementation/test artifacts are complete; verification remains partial. [M4 evidence](acceptance-m4.md) maps lifecycle/reuse/atomic-redaction and integrated failed-save/expiry/account-isolation checks to acceptance IDs. Full available-engine Auth/M3/M4 suite passes 16/16; complete Node/React regressions pass 234 + 30, lint/build pass with identical runtime output. Complete database regression passes 44/44, including the current-revision expired-date case. The first new failure test timed out due to an overly exact accessible-name selector; the corrected focused and full reruns passed without changing application behavior. No M5, requirement change, hosted project or production action. WebKit/real browser/manual/hosted and prerequisite gates remain explicit.

## WebKit recovery follow-up - 7 December 2026

Working separate-cache installation allowed WebKit execution. Owner report 7/8 exposed a route-focus race, not an Auth/RLS regression: passive main focus could interrupt email insertion. src/App.jsx now focuses routes before paint; no approved behavior or Auth policy changed. Five independent recovery repetitions pass; complete WebKit Auth/M3/M4 suite passes 8/8 and Chromium/Firefox passes 16/16 after correction. Full domain/React tests pass 234 + 30; lint/build pass. Detailed red/green evidence and residual real-browser/manual/hosted gates: [M4 follow-up](acceptance-m4.md). Initial blocked attempts remain historical evidence, not current installation status.

Final follow-up general browser checks pass 39/39 (13 per engine), bringing corrected-application browser coverage to 63/63 with 24 Auth/M3/M4 checks. The five extra WebKit recovery repetitions also pass. This closes the local automated WebKit gate; actual branded/version/mobile, manual accessibility and hosted configuration/release gates remain open.
