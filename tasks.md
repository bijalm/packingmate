# PackingMate V2 Implementation Tasks

**Reconciled 6 December 2026.** Product clarification groups and M0 are complete. The owner approved M1's tests and authorized continuing development in dependency order, with the later M3 implementation-only exception recorded below. Verified completion and release still require actual test evidence; operational/manual gates remain in force. Main merge/push, hosted configuration and production deployment remain subject to the explicit release authorizations below. Statuses use [actual milestone evidence](docs/acceptance-v2.md). [SPEC.md](SPEC.md) is authoritative; [plan.md](plan.md) defines architecture; [constitution.md](constitution.md) defines principles.

## Status and dependency convention

- Owner direction after the reported browser blocker: “go on to the next section.” M3 implementation may proceed against implemented dependencies while the V2-11 browser environment gate remains open. This sequencing exception permits implementation only: dependent tasks remain partially verified, and neither M3 verification nor release may be approved until deferred browser/security/regression checks pass. It does not waive acceptance criteria or authorize deployment.

- Implementation complete: required artifacts exist/reviewed; for validation tasks this means their checks/fixtures/report are ready. Verified complete: all task completion checks executed and evidence recorded. Future task statuses must not inherit V1 checkboxes or M0 baseline passes.
- Except for the owner's implementation-only M3 sequencing exception above, dependencies must be verified before dependent work. Verification and release gates are unchanged. Tasks are listed in topological order. IDs are stable identifiers, not numeric execution order; V2-17–20 move earlier because list/database work needs those contracts. V2-30 explicitly owns weekly lifecycle scheduling/integration; its trusted RPC primitives are tested in V2-08 first.
- M0 is a requirements/baseline gate. Later V2 criteria remain not tested until implementation. Manual/browser/provider/production checks are scheduled requirements, not unresolved product decisions or M0 feature-test blockers.
- [Requirements matrix](docs/requirements-v2.md) and [machine-readable mapping](docs/requirements-v2.json) enumerate every AC and requirement section with implementation/test owners. Historical AC-13–16 references remain only in the unchanged non-normative V1 record.

## R1 release track - through M3

**R1 hardening authorized; production release still blocked by verification/configuration gates.** [Release plan](docs/release-m3.md), [criterion register](docs/release-m3-criteria.md). Owner authorized minimum R1 retention hardening before full M3 verification. This permits only partial V2-30 implementation against implemented prerequisites; it never permits a verified/full release claim. This scoped track preserves all 30 V2 tasks, their dependencies/statuses and historical V1 tasks. Only release-critical portions of later milestones are implemented in this R1 track; remaining work is preserved. R1 tasks are a separate proposed operational sequence, not part of the existing V2 machine-audited DAG. Completion requires explicit evidence; contributions do not certify entire later V2 tasks. The owner authorized this R1 scope, deferring the decorative suitcase/3D work; production actions need separate approval.

### R1-01 - Approve scope and inventory candidate

- **Implementation:** in progress. **Verification:** partial. Scope/hardening approved and criterion inventory verified; reviewed source snapshot prepared for authorized feature-branch checkpoint; final owner release review remains open. See docs/acceptance-v2.md.
- **Criteria:** all applicable IDs in the R1 register; V2-AC-DEPLOY-01 through V2-AC-DEPLOY-03. **Dependencies:** this assessment and owner R1 scope approval; M3 implementation checkpoint.
- **Affected files/settings:** docs/release-m3.md, docs/release-m3-criteria.md, tasks.md, docs/acceptance-v2.md, Git candidate manifest.
- **Expected output/completion:** reviewed scope, baseline SHA/schema/lockfile and intended diff excluding unrelated presentation artifacts; later freeze final hardened SHA. Preserve future V2 scope. No main push.
- **Required tests:** document/history/DAG audit, criterion inventory, source-diff review; no implied feature pass.

### R1-02 - Resolve mandatory retention and locale gaps

- **Implementation:** complete. **Verification:** partial. Weekly scheduler and locale fixes have local regression evidence; hosted cadence/browser matrix gates remain. See docs/acceptance-v2.md.
- **Criteria:** V2-AC-TRIP-04/05/07, V2-AC-PRIVACY-01/03, V2-AC-UI-04. **Dependencies:** R1-01 and separate authorization for minimum hardening; existing implemented cleanup/date contracts.
- **Affected files/settings:** future reviewed supabase/migrations/, scheduler settings, src/pages/Lists.jsx, date helpers if needed, test/integration/, component/browser tests, privacy/evidence docs.
- **Expected output/completion:** minimum V2-30 weekly all-owner cleanup, fail-closed catch-up and locale-safe calendar display. Do not implement unrelated M4/M5 features. Full V2-30 verification remains governed by its original task.
- **Required tests:** never-returning owner, destination-local boundaries, seven-day normal-service cadence, missed run/pause, idempotency, stale payload and redundant date erasure; two browser locales/timezones without calendar-day shift; complete regression.

### R1-03 - Prepare isolated hosted configuration and network policy

- **Implementation:** in progress. **Verification:** partial. Dynamic exact-origin CSP/config validation and preview instructions are ready; hosted settings untouched. See docs/acceptance-v2.md.
- **Criteria:** V2-AC-AUTH-01 through V2-AC-AUTH-06, V2-AC-SERVICE-01/02, V2-AC-SECURITY-01/02, V2-AC-PRIVACY-01/02, V2-AC-DEPLOY-01. **Dependencies:** R1-01; explicit hosted setup authorization before remote changes.
- **Affected files/settings:** future reviewed vercel.json, .env.example/README, Supabase Auth/functions/secrets, Vercel environment scopes, provider notices. Reuses applicable V2-25/27 work.
- **Expected output/completion:** isolated free staging/production settings, exact-origin working CSP and deletion handler, modern browser publishable key only, admin secrets server-only, no accidental production build during import/linking. Record settings without credentials.
- **Required tests:** actual built/hosted network/CORS/deep-link checks; non-team registration/login/logout/deletion; invalid/foreign origins, bearer/password verification, secret/output scan, staging isolation, provider quota/terms review.

### R1-04 - Rehearse migration and safe recovery

- **Implementation:** in progress. **Verification:** partial. Local clean/populated migrations and synthetic blocked-restore reconciliation pass; hosted rollback/recovery rehearsal remains open. See docs/acceptance-v2.md.
- **Criteria:** V2-AC-DEPLOY-03, V2-AC-PRIVACY-03, V2-AC-TRIP-04/07, V2-AC-SECURITY-02. **Dependencies:** R1-02, R1-03.
- **Affected files/settings:** ordered migration manifest, isolated staging, recovery runbook, synthetic integration fixtures, evidence ledger. Scoped V2-26/30 contribution.
- **Expected output/completion:** clean/populated upgrade, verified compatible frontend fallback or forward fix, backend access blocked when recovery is unsafe. No destructive SQL rollback or backup/export feature. Do not assume legacy V1 is a compliant fallback.
- **Required tests:** old/new compatibility as supported, migration failure, synthetic restored deleted identities/records and overdue dates, unknown deletion history fails closed, stale drafts cannot resurrect redacted dates.

### R1-05 - Verify release candidate across all shipped flows

- **Implementation:** in progress. **Verification:** partial. Local regression/security and all three automated engines pass; actual branded/mobile/manual and hosted checks remain open. See docs/acceptance-v2.md.
- **Criteria:** all 78 applicable R1 IDs and non-deferred clauses in the register. **Dependencies:** R1-02, R1-03, R1-04; prerequisite verification including deferred V2-11 checks must pass.
- **Affected files/settings:** tests/e2e/integration as needed, docs/acceptance-v2.md, license/privacy inventories, exact candidate SHA. Scoped V2-21/23/24/27 contribution.
- **Expected output/completion:** per-ID Pass/Fail/Not tested evidence, no prelaunch failures or unexecuted required checks; full security/a11y/browser/failure regression, not only aggregate test counts. Freeze tested SHA/schema/config inventory.
- **Required tests:** npm ci/test/check/build, both browser configurations, local and hosted synthetic A/B/anonymous/raw API checks for all five tables, account switching/revocation/deletion, capacities/races/conflicts/import/copy/template, weekly lifecycle, forecast/search failures/manual fallback, complete required browser/version/mobile matrix, keyboard/screen reader/zoom/reflow/touch/contrast/motion and licenses/advisories. Never expose credentials in reports.

### R1-06 - Review release gate and obtain production authorization

- **Implementation:** not started. **Verification:** not tested.
- **Criteria:** V2-AC-DEPLOY-01 through V2-AC-DEPLOY-03, V2-AC-SECURITY-01/02 plus all prelaunch register clauses. **Dependencies:** R1-05.
- **Affected files/settings:** GitHub checks/manual gate, Vercel build gate, release evidence/runbook. Scoped V2-25/27 contribution.
- **Expected output/completion:** reviewed fixed candidate and recovery path, protected or owner-controlled main release gate, separate explicit approval for production migration/function/configuration/main push. Vercel unit/lint/build alone is insufficient.
- **Required tests:** fresh checkout reproduction, actual gate failure behavior in isolated preview, sanitized artifact/secret review, signed-off evidence; production-only checks remain not tested.

### R1-07 - Execute authorized release and verify production

- **Implementation:** not started. **Verification:** not tested.
- **Criteria:** V2-AC-DEPLOY-01/02 and all production-applicable security/functionality clauses. **Dependencies:** R1-06 and explicit production authorization. Scoped V2-28 contribution.
- **Affected files/settings:** approved production schema/functions/secrets/scheduler, GitHub main, Vercel production, docs/acceptance-v2.md.
- **Expected output/completion:** exact approved commit deployed with matching schema/config; healthy HTTPS URL, no preview production-data crossover, successful synthetic smoke evidence. A deployment is not successful merely because build passed.
- **Required tests:** HTTPS/deep links/CSP/assets; synthetic Auth/A/B isolation, saved reload, copies/templates/import, weather/manual fallback, deletion and lifecycle job/catch-up; record SHA/schema/deployment/URL and safe response if failure. No customer-data testing.

### R1-08 - Verify automatic deployment and build-failure retention

- **Implementation:** not started. **Verification:** not tested.
- **Criteria:** V2-AC-DEPLOY-02/03. **Dependencies:** R1-07 and separate authorization for controlled main-update/failed-build/recovery tests. Scoped V2-29 contribution.
- **Affected files/settings:** GitHub/Vercel pipeline, compatible recovery procedure, final evidence ledger.
- **Expected output/completion:** actual approved main update reaches stable URL, deliberately failed build leaves previous healthy deployment serving, recovery path verified without data deletion; record final healthy SHA/schema/deployment and declare release verified only after applicable checks pass.
- **Required tests:** observed automatic deployment, failed-build retention and schema-compatible rollback/forward-fix checks; no artificial outage, destructive migration or unapproved production changes.

## M0 — Requirements and baseline validation

### V2-01 — Reconcile approved requirements and task traceability

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for actual local M0 evidence.
- **Associated acceptance criteria:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03, V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03, V2-AC-AUTH-01, V2-AC-AUTH-02, V2-AC-AUTH-03, V2-AC-AUTH-04, V2-AC-AUTH-05, V2-AC-AUTH-06, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-DUP-01, V2-AC-DUP-02, V2-AC-DUP-03, V2-AC-TPL-01, V2-AC-TPL-02, V2-AC-TPL-03, V2-AC-TPL-04, V2-AC-TPL-05, V2-AC-TPL-06, V2-AC-TPL-07, V2-AC-TPL-08, V2-AC-TPL-09, V2-AC-TRIP-01, V2-AC-CITY-01, V2-AC-TRIP-02, V2-AC-TRIP-06, V2-AC-WEATHER-01, V2-AC-WEATHER-02, V2-AC-WEATHER-03, V2-AC-WEATHER-04, V2-AC-LAUNDRY-01, V2-AC-LAUNDRY-02, V2-AC-LAUNDRY-03, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-07, V2-AC-SERVICE-01, V2-AC-SERVICE-02, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-UI-06, V2-AC-UI-07, V2-AC-UI-01, V2-AC-TEXT-01, V2-AC-UI-02, V2-AC-UI-03, V2-AC-UI-04, V2-AC-UI-05, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-ACCESS-01, V2-AC-RELIABILITY-01, V2-AC-DEPLOY-01, V2-AC-DEPLOY-02, V2-AC-DEPLOY-03.
- **Dependencies:** None.
- **Affected files/settings:** `SPEC.md`, `constitution.md`, `plan.md`, `tasks.md`, `docs/requirements-v2.md`, `docs/requirements-v2.json`.
- **Expected output:** One authoritative V2 specification and acyclic implementation graph.
- **Completion criteria:** All decisions reflected, superseded behavior replaced, excluded features absent; each criterion has expected outcome, meaningful implementation task and test plan. Current docs carry no pending product decision; historical task block unchanged.
- **Required tests:** Review numerical examples, authentication/guest/privacy amendments and exclusions; run M0 document/traceability/dependency/history checks. Feature criteria are not marked passed.

### V2-02 — Freeze the unchanged V1 baseline and verify M0 evidence

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for actual local M0 evidence.
- **Associated acceptance criteria:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12.
- **Dependencies:** V2-01.
- **Affected files/settings:** `test/fixtures/v1/baseline.json`, `scripts/validate-m0.mjs`, `docs/acceptance-v2.md`.
- **Expected output:** Frozen source hashes, 36 recommendations, schema-v1 snapshots and current regression evidence.
- **Completion criteria:** Record date, base commit plus working-tree hashes, commands/versions/results. Include actual custom/removal/packed snapshots, independent form/generated inputs and generated-empty marker; carry T21–T28 gaps forward. No baseline overwrite to conceal future behavior changes.
- **Required tests:** npm test, npm run check, node scripts/validate-m0.mjs and git diff --check; validate fixture loads/invalid fallback and all 36 outputs. Record sandbox limitations and actual retry results.

## M1 — React/Vite, pure contracts and memory-only guest flow

### V2-03 — Set up React/Vite and component/browser test tooling

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for clean install, lint/build, license/audit and three-engine browser evidence; remote deployment checks belong to later milestones.
- **Associated acceptance criteria:** V2-AC-DEPLOY-01, V2-AC-DEPLOY-02, V2-AC-DEPLOY-03, V2-AC-SERVICE-01, V2-AC-SERVICE-02, V2-AC-SECURITY-01, V2-AC-SECURITY-02.
- **Dependencies:** V2-02.
- **Affected files/settings:** `package.json`, `package-lock.json`, `.nvmrc`, `.node-version`, `vite.config.js`, `eslint.config.js`, `playwright.config.js`, `vercel.ts`, `scripts/vercel-config.mjs`, `index.html`, `src/main.jsx`, `static/`, `scripts/verify-build.mjs`, `test/`, `e2e/`, `.gitignore`, `.env.example`, `README.md`, `docs/third-party-notices.md`.
- **Expected output:** Reproducible supported-Node frontend/test build.
- **Completion criteria:** Pin compatible approved stable dependencies, Node runtime and lockfile. Keep domain runner; add React integration/Playwright/axe harnesses with license review. Preserve old server/tests until replacements exist. No production credentials needed.
- **Required tests:** Clean npm ci, dev/preview smoke, check/unit/build, packaged-file/secret checks and harness smoke. Update static distribution tests deliberately for dist and approved network boundaries.

### V2-04 — Extract domain rules and memory-only guest state

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for frozen-output/collision/domain, memory lifetime and real-browser denied-storage/network evidence.
- **Associated acceptance criteria:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03, V2-AC-SECURITY-01, V2-AC-SECURITY-02.
- **Dependencies:** V2-03.
- **Affected files/settings:** `src/domain/packing.js`, `src/data/memory/guest.js`, `test/m1-domain.test.js`; unchanged references: `public/domain.js`, `test/fixtures/v1/`.
- **Expected output:** Pure shared rules plus volatile guest repository.
- **Completion criteria:** Preserve deterministic packing, validation, progress, two input snapshots and generated marker. No guest packing read/write in any persistent storage. Legacy reader is separate and not used on guest startup. Close collision branch gap using rule-level fixtures, not invented product items.
- **Required tests:** Original exact-combination/precision/name/category/progress/replacement regression; true duplicate recommendation keeps first quantity without sum. Guest reload reset, denied storage and pre-existing v1 key ignored; auth/unit storage kept distinct.

### V2-17 — Define shared date/type/lifecycle validation contracts

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for date/timezone/type/season contract tests; actual database cleanup and cloud reuse remain later work.
- **Associated acceptance criteria:** V2-AC-TRIP-01, V2-AC-TRIP-02, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-06, V2-AC-TRIP-07, V2-AC-LIST-02.
- **Dependencies:** V2-04.
- **Affected files/settings:** `src/domain/dates.js`, `src/domain/validation.js`, `src/domain/packing.js`, `src/domain/seasons.js`, `test/m1-dates.test.js`.
- **Expected output:** Pure date/type/season functions and operation-specific input contracts.
- **Completion criteria:** Resolved city/new dates required for new trips; inclusive 1–30, destination-local upcoming rule, zero/one type, guest required type. Legacy edit exception and completed-list reuse contracts explicit. Season mapping and redaction structure defined here; scheduler/API lifecycle execution is V2-30.
- **Required tests:** Same-day/3/30/31, reverse, missing city/date, yesterday/today, DST/leap/timezone; none/four types x weather x 1/3/30. All 12 months/hemispheres/equator and crossing seasons. Existing edits do not fail merely because unchanged dates passed.

### V2-05 — Port accessible guest UI and shared navigation

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for six React tests and 24 Chromium/Firefox/WebKit checks, including explicit Windows WebKit link-tab coverage limits. Full manual accessibility/browser matrix remains M5/release work.
- **Associated acceptance criteria:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03, V2-AC-ACCESS-01, V2-AC-UI-03, V2-AC-UI-04, V2-AC-UI-05.
- **Dependencies:** V2-04, V2-17.
- **Affected files/settings:** `src/App.jsx`, `src/pages/GuestPacking.jsx`, `src/components/`, `src/styles/`, `test/components/`, `e2e/guest.spec.js`.
- **Expected output:** Usable accessible React guest flow with temporary-state notice.
- **Completion criteria:** Original duration/type/manual-weather guest controls; safe custom rendering, progress and native confirmation. Memory-only refresh resets intentionally. In-app navigation retains work or warns before discard. No cloud auth requirement.
- **Required tests:** Real-browser generate/add/remove/pack/empty/refresh, invalid inputs, literal markup names and repeated confirm/cancel/Escape; keyboard/focus labels. Verify no guest packing storage/network writes.

## M2 — Provider contracts, private database security and Auth

### V2-06 — Configure isolated local services and environment contract

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for actual local Auth signup/login, configuration/regression/build checks and isolated service evidence. Hosted quotas/region/retention are separately required before remote release.
- **Associated acceptance criteria:** V2-AC-SERVICE-01, V2-AC-SERVICE-02, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-DEPLOY-01.
- **Dependencies:** V2-03, V2-05.
- **Affected files/settings:** `supabase/config.toml`, `.env.example`, `.gitignore`, `src/config.*`, `README.md`, `docs/services.md`.
- **Expected output:** Local Supabase and documented free-tier environment boundaries.
- **Completion criteria:** Personal/non-commercial approved providers, US region preference, no confirmation/recovery/SMTP/domain. Local/staging/prod isolation, quotas/attribution/retention record, no paid upgrades. Core tests/guest work without cloud config. Configure remote projects only when separately authorized; local synthetic services suffice first.
- **Required tests:** No/malformed config, secret-output scan, no confirmation setting, no-email Auth API smoke and isolated local API readiness. Verify actual free-tier/capacity/region before remote release.

### V2-18 — Build city adapter and accessible selection

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for adapter/cancellation/validation, nine React tests and six three-engine city checks; cloud Save integration remains V2-13.
- **Associated acceptance criteria:** V2-AC-CITY-01, V2-AC-TRIP-01, V2-AC-UI-02, V2-AC-UI-03, V2-AC-RELIABILITY-01, V2-AC-SERVICE-01, V2-AC-SERVICE-02.
- **Dependencies:** V2-06, V2-17, V2-05.
- **Affected files/settings:** `src/services/cities.*`, `src/components/CitySearch.jsx`, `test/services/cities.*`, `e2e/city-search.spec.*`.
- **Expected output:** Resolved-city contract, autocomplete and retry states.
- **Completion criteria:** Selected ID/lat/lon/timezone, city/region/country labels, no manual-text bypass. Debounced bounded request handling, stale cancellation and provider attribution. Failure keeps draft, offers retry and blocks unresolved new Save; guest remains usable.
- **Required tests:** Ambiguous/Unicode/empty results, keyboard combobox, timeout/429/5xx/invalid metadata/JSON, out-of-order response, canceled query, missing region and retry recovery; no guessed metadata/partial saves.

### V2-19 — Implement forecast/category/manual/unit contracts

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for coverage/threshold/cache/failure/unit/cancellation tests, 12 React tests and six three-engine weather checks; persisted cross-device settings remain V2-12/13.
- **Associated acceptance criteria:** V2-AC-WEATHER-01, V2-AC-WEATHER-02, V2-AC-WEATHER-03, V2-AC-WEATHER-04, V2-AC-RELIABILITY-01, V2-AC-SERVICE-01, V2-AC-SERVICE-02, V2-AC-UI-03, V2-AC-UI-04, V2-AC-UI-05, AC-05.
- **Dependencies:** V2-18, V2-17, V2-06.
- **Affected files/settings:** `src/services/weather.*`, `src/domain/weather.*`, `src/components/WeatherSelection.jsx`, `test/services/weather.*`, `test/domain/weather.*`.
- **Expected output:** Pure classification, bounded adapter and testable source/unit UI.
- **Completion criteria:** All-day finite means required; fallback whole-trip manual. Unrounded average <10/10–<25/>=25, no extremes override. Manual until Use forecast; explicit-save contract separate from items. Units are browser-local, Celsius default, one decimal/session fallback. No refresh regeneration.
- **Required tests:** 9.99/10/24.99/25, mixed 5+15/20+30, full/partial/missing/duplicate dates, horizon/30-day trip, failures/stale/cache; conversions/rounding invariance and denied unit storage. Controlled component/source contracts now; cross-device save tests in V2-12/13/24.

### V2-20 — Implement laundry quantities and UI contract

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for laundry/precision/template-order contracts and controlled settings tests; cloud settings/replacement persistence remains V2-12/13/16.
- **Associated acceptance criteria:** V2-AC-LAUNDRY-01, V2-AC-LAUNDRY-02, V2-AC-LAUNDRY-03, AC-02, AC-03, AC-04, AC-05, AC-08, V2-AC-TPL-02.
- **Dependencies:** V2-17, V2-19.
- **Affected files/settings:** `src/domain/laundry.*`, `src/domain/recommendations.*`, `src/components/LaundrySettings.jsx`, `test/domain/laundry.*`.
- **Expected output:** Positive-interval min(duration, interval) rule before template merge.
- **Completion criteria:** Generated daily shirts/socks/underwear only, no spares/drying model; no-laundry uses full duration. Fixed-template/custom/non-daily quantities unaffected. Guest unchanged; settings Save never regenerates by itself.
- **Required tests:** 10/3→3, 1/3→1, 3/3→3, 4/3→3, 30/7→7, interval1/>duration/disabled; blank/text/fractional precision/0/negative; Hot name, unchanged quantities/progress, template5 overriding generated3.

### V2-07 — Create complete schema and constraints

- **Implementation:** complete. **Verification:** pass - see docs/acceptance-v2.md for 11 real local integration tests, Unicode/quantity/capacity/cascade contracts and clean/populated migration evidence. Owner policies/RPC authorization are V2-08/09, not certified by admin constraint tests.
- **Associated acceptance criteria:** V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-TPL-01, V2-AC-TPL-02, V2-AC-TPL-03, V2-AC-TPL-04, V2-AC-TPL-05, V2-AC-TPL-06, V2-AC-TPL-07, V2-AC-TPL-08, V2-AC-TPL-09, V2-AC-TRIP-01, V2-AC-TRIP-02, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-06, V2-AC-TRIP-07, V2-AC-LAUNDRY-01, V2-AC-LAUNDRY-02, V2-AC-LAUNDRY-03, V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03, V2-AC-TEXT-01, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-SECURITY-01, V2-AC-SECURITY-02.
- **Dependencies:** V2-06, V2-04, V2-17, V2-19, V2-20.
- **Affected files/settings:** `supabase/migrations/`, `supabase/seed.sql`, `test/integration/schema.*`, `test/fixtures/`.
- **Expected output:** Five private application tables with owner/child relations and tested invariants.
- **Completion criteria:** Schema supports dated/season/legacy, separate current/generated context, receipt identity after list deletion, UUIDs, no stored percentage/passwords. All table RLS starts deny-by-default. Constraints/indexes/normalization/Unicode title count, 15/200/10 capacities and template minimum implemented through trusted transactions.
- **Required tests:** Clean/populated migration, safe quantities and fractional strings, categories/coordinates/timezones, name normalization/Unicode, title 1/100/101, cascades, receipt uniqueness and no new guest-storage schema.

### V2-08 — Enforce private API, RLS and atomic transaction boundaries

- **Implementation:** complete. **Verification:** pass - local private API, restricted-role RLS, revision/capacity races, atomic operations and cleanup contracts verified; see docs/acceptance-v2.md. Scheduled/hosted lifecycle and UI integration remain their later task gates.
- **Associated acceptance criteria:** V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03, V2-AC-DUP-01, V2-AC-DUP-02, V2-AC-DUP-03, V2-AC-TPL-01, V2-AC-TPL-02, V2-AC-TPL-03, V2-AC-TPL-04, V2-AC-TPL-05, V2-AC-TPL-06, V2-AC-TPL-07, V2-AC-TPL-08, V2-AC-TPL-09, V2-AC-TRIP-01, V2-AC-TRIP-02, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-06, V2-AC-TRIP-07, V2-AC-SERVICE-01, V2-AC-SERVICE-02.
- **Dependencies:** V2-07.
- **Affected files/settings:** `supabase/migrations/`, `test/integration/rls.*`, `test/integration/transactions.*`, `test/integration/cleanup-contract.*`.
- **Expected output:** Owner-authorized RPC contracts and denied bypass paths.
- **Completion criteria:** RLS on all five tables; live-account parent/child checks, immutable owner/parent. Revoke bypass table grants, allow scoped RPCs; harden definer privileges/search_path and explicit authorization. Revision/locking for all writes/cleanup, owner capacity locks, atomic multi-row creates/copies/import/templates. Cleanup/read catch-up contract implemented here; scheduled job exercised V2-30.
- **Required tests:** Anonymous/A/B direct REST/nested/RPC, restricted-role RLS positive controls, altered owners/parents, stale revisions, child-versus-regeneration/cleanup races, concurrent max capacity/template minimum, malformed payload rollback, source/target auth and receipt retry. No admin role as isolation proof.

### V2-09 — Verify cross-user and direct-API security

- **Implementation:** complete. **Verification:** pass - independent token/direct-route audit and unchanged-foreign-data controls pass locally; see docs/acceptance-v2.md.
- **Associated acceptance criteria:** V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-TPL-01, V2-AC-TPL-02, V2-AC-TPL-03, V2-AC-TPL-04, V2-AC-TPL-05, V2-AC-TPL-06, V2-AC-TPL-07, V2-AC-TPL-08, V2-AC-TPL-09, V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03, V2-AC-DUP-01, V2-AC-DUP-02, V2-AC-DUP-03.
- **Dependencies:** V2-08.
- **Affected files/settings:** `test/integration/security.*`, `docs/acceptance-v2.md`.
- **Expected output:** Repeatable adversarial API evidence before cloud UI.
- **Completion criteria:** Own-data positive controls and A→B/B→A/anonymous denial for every table and RPC, including receipts/child IDs, copying, template application, import and cleanup. Prohibited raw table routes fail closed. Assert unchanged foreign data, not just status codes.
- **Required tests:** Token-based direct read/create/update/delete, nested child exposure, source/target swaps, forged owner/revision and deleted-account tokens; run isolated service tests with verified fixture identities.

### V2-10 — Build no-email authentication UI and sessions

- **Implementation:** complete. **Verification:** pass - managed Auth UI/session, real SDK, three-engine browser flows and all guest/provider regressions verified locally; see docs/acceptance-v2.md. Manual assistive technology and hosted configuration remain later release checks.
- **Associated acceptance criteria:** V2-AC-AUTH-01, V2-AC-AUTH-02, V2-AC-AUTH-03, V2-AC-AUTH-04, V2-AC-AUTH-05, V2-AC-AUTH-06, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03, V2-AC-ACCESS-01, V2-AC-SERVICE-01, V2-AC-SERVICE-02.
- **Dependencies:** V2-09, V2-05, V2-06.
- **Affected files/settings:** `src/auth/`, `src/pages/AuthForm.jsx`, `src/pages/Account.jsx`, `src/App.jsx`, `test/session.test.js`, `test/components/Auth.spec.jsx`, `test/integration/auth-sdk.test.js`, `e2e/auth.spec.js`, `playwright.auth.config.js`, `scripts/serve-auth-test.mjs`.
- **Expected output:** Accessible email-address/password Auth without email infrastructure.
- **Completion criteria:** Confirmation disabled, no-recovery notice, no reset/social/callback routes or readable credential stores. Persistent SDK session and approved logout/expiry/same-account draft transitions. Keep guest work in memory through in-app login; no automatic upload.
- **Required tests:** Non-team signup/login/logout without email/SMTP; duplicate/invalid/wrong credentials, rate limits, session reload/refresh/expiry, password manager, keyboard/errors, no credential logs/storage mixing.

### V2-11 — Implement account transition isolation and deletion

- **Implementation:** complete. **Verification:** partial - deletion endpoint/UI and isolation tests are implemented; the later WebKit route-focus correction and complete local Auth/M3/M4 suites pass; actual branded/mobile/manual/hosted verification remains open. See docs/acceptance-v2.md. The owner subsequently directed M3 implementation to continue under the sequencing exception above; full verification remains partial.
- **Associated acceptance criteria:** V2-AC-AUTH-04, V2-AC-AUTH-05, V2-AC-AUTH-06, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03.
- **Dependencies:** V2-10, V2-08.
- **Affected files/settings:** `src/auth/`, `src/pages/Account.jsx`, `supabase/functions/delete-account/`, `docs/privacy.md`, `test/auth/`, `test/integration/account-delete.*`, `e2e/isolation.spec.*`.
- **Expected output:** Owner-only permanent deletion and account-isolated UI lifecycle.
- **Completion criteria:** Server verifies session/current password plus explicit confirmation, deletes active owned rows/receipts/Auth account and clears UI after acknowledgement. No export/backups/recovery. Handle failures/retries honestly; no old-token private access. Ignore pending A responses after B login.
- **Required tests:** Cancel/failed reauth/forged owner, own-data cascade versus B untouched, denied old token, partial failure/retry, A→logout→B with requests in flight, expiry/same-account recovery, no guest auto-upload and safe logging.

## M3 — Saved lists, transfer, duplication and templates

### V2-12 — Connect cloud repository and conflict-safe saves

- **Implementation:** complete. **Verification:** partial - repository/editor contracts, unit and real SDK integration checks pass; V2-11 and integrated browser verification remain open under the owner's M3 sequencing exception. See docs/acceptance-v2.md.
- **Associated acceptance criteria:** V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-AUTH-04, V2-AC-AUTH-05, V2-AC-AUTH-06, V2-AC-RELIABILITY-01, V2-AC-WEATHER-04, V2-AC-LAUNDRY-01, V2-AC-LAUNDRY-02, V2-AC-LAUNDRY-03.
- **Dependencies:** V2-11, V2-08, V2-19, V2-20.
- **Affected files/settings:** `src/data/repository.js`, `src/data/list-editor.js`, `test/repository.test.js`, `test/list-editor.test.js`, `test/integration/saves.test.js`.
- **Expected output:** Owner-scoped reads and acknowledged atomic save states.
- **Completion criteria:** Explicit detail Save versus checklist autosave with separate dirty payloads/snapshots. Serialize local writes, check revisions/epoch and retain unsaved drafts on failure/conflict. No offline persistence, no false Saved, no stale refresh overwrite. Read API obeys catch-up boundary.
- **Required tests:** Save/reload, two clients stale conflict/reload cancel-confirm, quota/network/expiry/lost acknowledgement/duplicate submit, item/cleanup races and no cross-account replay; manual weather/laundry Save isolation.

### V2-13 — Deliver saved-list dashboard and trip/checklist screens

- **Implementation:** complete. **Verification:** partial - dashboard, trip form, checklist, guarded navigation and named-account guest save are implemented; component and Chromium integration checks pass. Full browser/manual checks remain pending. See docs/acceptance-v2.md.
- **Associated acceptance criteria:** V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-TRIP-01, V2-AC-TRIP-02, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-06, V2-AC-TRIP-07, V2-AC-WEATHER-01, V2-AC-WEATHER-02, V2-AC-WEATHER-03, V2-AC-WEATHER-04, V2-AC-LAUNDRY-01, V2-AC-LAUNDRY-02, V2-AC-LAUNDRY-03, V2-AC-CITY-01, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03, V2-AC-UI-01, V2-AC-UI-02, V2-AC-UI-03, V2-AC-UI-04, V2-AC-UI-05, V2-AC-TEXT-01, V2-AC-ACCESS-01, AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12.
- **Dependencies:** V2-12, V2-18, V2-19, V2-20.
- **Affected files/settings:** `src/pages/Lists.jsx`, `src/pages/NewList.jsx`, `src/pages/ListDetail.jsx`, `src/pages/SavedListsArea.jsx`, `src/components/TripForm.jsx`, `src/domain/cloud-form.js`, `src/App.jsx`, `test/components/SavedLists.spec.jsx`, `e2e/lists.spec.js`.
- **Expected output:** Private multi-list CRUD and explicit current-guest Save flow.
- **Completion criteria:** Integrate resolved city/dates/optional type/effective weather/laundry and generated summary. New list or Save this list requires title/upcoming dates/capacity, preserves actual guest contents on transfer. Date edits never regenerate. Warn unsaved navigation and confirmed permanent list deletion, no partial records.
- **Required tests:** Cross-context saved reload, 14→15/15→16, 200/201, title Unicode/duplicates, list sorting/dates, city failure, guest transfer valid/invalid/cancel/failure/no upload on login, explicit-save/checkbox isolation and inaccessible IDs.

### V2-14 — Import legacy V1 snapshots with consent and idempotency

- **Implementation:** complete. **Verification:** partial - frozen snapshots, draft exclusion, account-bound digest, original-byte preservation and consent/receipt component tests pass; actual branded/mobile/manual/hosted verification remains open. See docs/acceptance-v2.md.
- **Associated acceptance criteria:** V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03, V2-AC-AUTH-06, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08.
- **Dependencies:** V2-13, V2-08, V2-04.
- **Affected files/settings:** `src/data/legacy.js`, `src/components/ImportLocalList.jsx`, `test/legacy-import.test.js`, `test/components/ImportLocalList.spec.jsx`, frozen `test/fixtures/v1/`, `e2e/lists.spec.js`.
- **Expected output:** One-time private legacy import, original bytes preserved.
- **Completion criteria:** Authenticated adapter only; fresh IDs, actual edits/packed/input snapshots and nullable legacy fields. No offer/import for blank or partially filled form-only drafts with no generation history/items; preserve original bytes and still permit a previously generated list emptied by its owner. Durable receipt/account/snapshot prevents retry copies and reoffer even after imported-list deletion. No guest restore/new persistence/automatic deletion. Legacy ordinary edits work without missing trip fields; generation/copy require them.
- **Required tests:** Frozen valid/empty/edited/invalid/unknown data, storage denied, cancel, limit violation/failed transaction/lost ack/retry/account switch, original bytes intact, receipts owner isolation, legacy missing-field edits versus blocked regeneration/copy.

### V2-15 — Duplicate saved or completed/legacy lists

- **Implementation:** complete. **Verification:** partial - save/discard/cancel source resolution and duplicate form are implemented; real legacy/completed-source integration passes. Deferred browser verification remains open. See docs/acceptance-v2.md.
- **Associated acceptance criteria:** V2-AC-DUP-01, V2-AC-DUP-02, V2-AC-DUP-03, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-TRIP-01, V2-AC-TRIP-02, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-06, V2-AC-TRIP-07, V2-AC-TEXT-01.
- **Dependencies:** V2-13, V2-14, V2-17.
- **Affected files/settings:** `src/pages/CopyList.jsx`, `src/pages/NewList.jsx`, `src/pages/ListDetail.jsx`, `test/integration/duplicate.test.js`, `test/components/SavedLists.spec.jsx`, `e2e/lists.spec.js`; existing private RPC migration contracts reused.
- **Expected output:** Independent actual-content copy with fresh IDs/unpacked state.
- **Completion criteria:** Copy saved snapshot including removals/custom quantities/keys; resolve unsaved source first. Editable Copy of title without truncation. Completed/legacy sources require valid new fields, keep destination if present and separate truthful generated context; no rescale/forecast regeneration.
- **Required tests:** Fresh IDs, source/copy independence, empty/custom/removal cases, save/discard/cancel, overlong title, capacity, foreign source/target, concurrent source/cleanup and rollback/retry; 1/30 valid and missing/past/31 dates invalid with no partial copy.

### V2-16 — Build fixed-item personal template CRUD and initial merge

- **Implementation:** complete. **Verification:** partial - template CRUD, fixed previews/initial application and regeneration reset are implemented; component, actual API and Chromium flow tests pass. Full multi-engine and manual verification remain open. See docs/acceptance-v2.md.
- **Associated acceptance criteria:** V2-AC-TPL-01, V2-AC-TPL-02, V2-AC-TPL-03, V2-AC-TPL-04, V2-AC-TPL-05, V2-AC-TPL-06, V2-AC-TPL-07, V2-AC-TPL-08, V2-AC-TPL-09, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-TEXT-01, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-ACCESS-01, V2-AC-UI-01, V2-AC-UI-02, V2-AC-UI-03.
- **Dependencies:** V2-13, V2-20, V2-08.
- **Affected files/settings:** `src/pages/Templates.jsx`, `src/pages/TemplateDetail.jsx`, `src/components/TemplateSelection.jsx`, existing `src/domain/recommendations.js`, `test/components/Templates.spec.jsx`, `test/integration/templates.test.js`, `e2e/lists.spec.js`.
- **Expected output:** Private reusable fixed quantities and new-list preview/application.
- **Completion criteria:** Manual/from-list actual definitions, editable names/categories/quantities with self-name exception. 1–200 saved entries, max10 templates, valid title/duplicates; empty drafts only. Initial-only merge by normalized name, template category/quantity wins, no sums/formulas/linkage. Confirm deletion; later regeneration discards contributions.
- **Required tests:** Manual/from-list including empty source, fixed5 overriding normal3, Hot distinct names versus exact collision, 9→10/10→11 and 200/201/minimum concurrency, title Unicode, invalid edits, source deletion independence, preview/cancel and regeneration reset, direct cross-user/child denial.

## M4 — Weekly lifecycle and integrated failure validation

Owner authorized M4 implementation against implemented dependencies while deferred verification remains open on 7 December 2026. This exception permits implementation and partial verification only; full acceptance, M5 progression and production remain gated. R1 checkpoint 80128ff was pushed to origin/feature/packingmate-v2 before this work; main was not changed.


### V2-30 — Complete weekly season cleanup and lifecycle integration

- **Implementation:** complete. **Verification:** partial - scheduler, cleanup/catch-up, completed-list copy/regeneration and stale-date protection artifacts are implemented; local automated evidence is in docs/acceptance-v2.md. Hosted cadence, real branded/mobile browser and manual gates remain open; prerequisite verification is not waived.
- **Associated acceptance criteria:** V2-AC-TRIP-01, V2-AC-TRIP-02, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-06, V2-AC-TRIP-07, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-RELIABILITY-01, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-DUP-01, V2-AC-DUP-02, V2-AC-DUP-03.
- **Dependencies:** V2-13, V2-14, V2-15, V2-16, V2-08, V2-11.
- **Affected files/settings:** `supabase/migrations/`, `supabase/config.toml`, `src/data/repository.js`, `src/data/list-editor.js`, `src/pages/ListDetail.jsx`, `test/integration/cleanup-contract.test.js`, `e2e/lifecycle.spec.js`, `docs/services.md`.
- **Expected output:** Weekly managed cleanup, safe catch-up and completed-list reuse UI.
- **Completion criteria:** Schedule existing narrow cleanup transaction; compute starting season and remove all expired dates/snapshot coverage while preserving actual list/progress/duration. Seven-day normal-service bound and outage exception. Catch-up precedes affected reads; stale writes cannot resurrect dates. Completed regeneration needs new valid dates/confirmation. No backup feature.
- **Required tests:** All season/month/hemisphere/equator/DST/local-end boundaries, never-logged-in owner, weekly eligibility/idempotency, missed run/pause catch-up and fail-closed read, raw read bypass denied, old-client dates rejected versus explicit new future dates allowed, account isolation, copied/generated provenance and synthetic restored-data safety.

### V2-21 — Verify integrated failures, quotas and privacy boundaries

- **Implementation:** complete. **Verification:** partial - integrated failure/recovery tests, fixtures and reporting are implemented; local evidence is in docs/acceptance-v2.md and docs/acceptance-m4.md. Full prerequisite/real browser/hosted/manual verification remains open.
- **Associated acceptance criteria:** V2-AC-RELIABILITY-01, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-CITY-01, V2-AC-WEATHER-01, V2-AC-WEATHER-02, V2-AC-WEATHER-03, V2-AC-WEATHER-04, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03, V2-AC-AUTH-01, V2-AC-AUTH-02, V2-AC-AUTH-03, V2-AC-AUTH-04, V2-AC-AUTH-05, V2-AC-AUTH-06.
- **Dependencies:** V2-14, V2-15, V2-16, V2-30.
- **Affected files/settings:** `test/integration/cleanup-contract.test.js`, existing provider/session/repository/security tests, `e2e/failures.spec.js`, `e2e/cloud-fixtures.js`, `playwright*.config.js`, `docs/acceptance-v2.md`, `docs/acceptance-m4.md`.
- **Expected output:** Failure-injection evidence across services/account/data.
- **Completion criteria:** Core guest/manual generation usable on provider failure; unresolved city still blocks new cloud list. Unsaved and recovery states protect drafts, no wrong-account replay, false success, unbounded retry, premium fallback or background item replacement.
- **Required tests:** Offline/429/5xx/null/stale responses, timeout+lost save ack, storage/quota denial, expiry during mutation, rapid city/date changes, logout during pending requests and failing cleanup. No live quota/load tests against providers.

## M5 — Suitcase UI, accessibility and full V2 regression

### V2-22 — Deliver travel visual design and suitcase progress

- **Implementation:** not started. **Verification:** not tested.
- **Associated acceptance criteria:** V2-AC-UI-01, V2-AC-UI-02, V2-AC-UI-03, V2-AC-UI-04, V2-AC-UI-05, V2-AC-UI-06, V2-AC-UI-07, V2-AC-ACCESS-01, V2-AC-TEXT-01, AC-08.
- **Dependencies:** V2-13, V2-16, V2-30, V2-21.
- **Affected files/settings:** `src/components/SuitcaseProgress.jsx`, `src/styles/`, `src/assets/`, `docs/third-party-notices.md`, `test/components/`, `e2e/visual.spec.*`.
- **Expected output:** Responsive travel UI and progress-driven decorative suitcase.
- **Completion criteria:** Reuse percentage, numeric text/count and accessible forms/cards. SVG/CSS baseline and at most one lazy lightweight 3D scene after exact license/dependency review. No physics/paid assets. Static reduced-motion/no-WebGL fallback; resource cleanup, no blocking import.
- **Required tests:** 0/33/67/100 and decreases, quantity ignored, guest reset/restored/copy/regeneration agreement, failed import/WebGL fallback, motion/hidden/unmount handling, browser bundle/mobile performance and license notices.

### V2-23 — Verify browser accessibility and responsiveness

- **Implementation:** not started. **Verification:** not tested.
- **Associated acceptance criteria:** V2-AC-ACCESS-01, V2-AC-UI-01, V2-AC-UI-02, V2-AC-UI-03, V2-AC-UI-04, V2-AC-UI-05, V2-AC-UI-06, V2-AC-UI-07, AC-10.
- **Dependencies:** V2-22, V2-21.
- **Affected files/settings:** `e2e/accessibility.spec.*`, `docs/accessibility-v2.md`, `docs/acceptance-v2.md`.
- **Expected output:** Automated plus real assistive-technology/browser evidence.
- **Completion criteria:** WCAG2.2AA applicable checks across every route/dialog/error/search/source/import flow. Real current/previous desktop and mobile matrix; 320/1280, zoom/reflow/keyboard/screen reader/contrast/password manager/motion. Graphic redundant, never sole progress/control.
- **Required tests:** Axe plus recorded keyboard/focus restoration/announcements and manual screen-reader/contrast/zoom/touch; no horizontal scroll/unreachable controls, delayed/failed suitcase loads and reduced-motion static correctness.

### V2-24 — Audit full V2 regression and acceptance evidence

- **Implementation:** not started. **Verification:** not tested.
- **Associated acceptance criteria:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03, V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03, V2-AC-AUTH-01, V2-AC-AUTH-02, V2-AC-AUTH-03, V2-AC-AUTH-04, V2-AC-AUTH-05, V2-AC-AUTH-06, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-DUP-01, V2-AC-DUP-02, V2-AC-DUP-03, V2-AC-TPL-01, V2-AC-TPL-02, V2-AC-TPL-03, V2-AC-TPL-04, V2-AC-TPL-05, V2-AC-TPL-06, V2-AC-TPL-07, V2-AC-TPL-08, V2-AC-TPL-09, V2-AC-TRIP-01, V2-AC-CITY-01, V2-AC-TRIP-02, V2-AC-TRIP-06, V2-AC-WEATHER-01, V2-AC-WEATHER-02, V2-AC-WEATHER-03, V2-AC-WEATHER-04, V2-AC-LAUNDRY-01, V2-AC-LAUNDRY-02, V2-AC-LAUNDRY-03, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-07, V2-AC-SERVICE-01, V2-AC-SERVICE-02, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-UI-06, V2-AC-UI-07, V2-AC-UI-01, V2-AC-TEXT-01, V2-AC-UI-02, V2-AC-UI-03, V2-AC-UI-04, V2-AC-UI-05, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-ACCESS-01, V2-AC-RELIABILITY-01, V2-AC-DEPLOY-01, V2-AC-DEPLOY-02, V2-AC-DEPLOY-03.
- **Dependencies:** V2-23, V2-09, V2-30.
- **Affected files/settings:** `test/`, `e2e/`, `docs/requirements-v2.json`, `docs/acceptance-v2.md`, `tasks.md`.
- **Expected output:** Candidate-commit criterion-by-criterion evidence.
- **Completion criteria:** Run current unit/check/integration/browser/build on fixed candidate. Pass/fail/not-tested for each expected behavior; resolve required gaps. Preserve unchanged rules and intentionally amend guest/auth changes. M0 baseline passes do not count as V2 pass; revalidate after changes.
- **Required tests:** All automated suites plus reviewed manual/browser evidence; actual colliding recommendation, cross-account APIs, populated migration and cleanup/rare failures. Record exact environment/browser/service configuration.

## M6 — Release readiness and authorized production verification

### V2-25 — Gate CI, isolated previews and Vercel build

- **Implementation:** not started. **Verification:** not tested.
- **Associated acceptance criteria:** V2-AC-DEPLOY-01, V2-AC-DEPLOY-02, V2-AC-DEPLOY-03, V2-AC-SERVICE-01, V2-AC-SERVICE-02, V2-AC-SECURITY-01, V2-AC-SECURITY-02.
- **Dependencies:** V2-24, V2-03, V2-06.
- **Affected files/settings:** `vercel.ts`, `scripts/vercel-config.mjs`, `package.json`, `.github/workflows/`, `README.md`, `docs/release-v2.md`.
- **Expected output:** Test-gated Vite dist deployment path without production release.
- **Completion criteria:** Unit/check/build in Vercel; integration/browser required before main merge, manual gate if repo settings cannot enforce. SPA assets/deep links correct; no email callback. Isolated preview credentials/data and no paid branching. Remote settings only on later authorization.
- **Required tests:** Clean build/preview routes and asset/privacy scans, failed build candidate not published, outside CI failure blocks approved merge path, no prod credentials in preview. Inspect actual remote settings when authorized.

### V2-26 — Rehearse safe migrations and frontend rollback

- **Implementation:** not started. **Verification:** not tested.
- **Associated acceptance criteria:** V2-AC-DEPLOY-01, V2-AC-DEPLOY-02, V2-AC-DEPLOY-03, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03.
- **Dependencies:** V2-24, V2-25, V2-30, V2-14.
- **Affected files/settings:** `supabase/migrations/`, `test/integration/migrations.*`, `docs/release-v2.md`, `docs/recovery-v2.md`.
- **Expected output:** Synthetic staging upgrade/compatibility/forward-fix runbook.
- **Completion criteria:** Clean/populated upgrades, old/new frontend compatibility, previous deployment rollback distinct from SQL state. No application backups/export/restore. Conditional provider restore fixtures scrub deleted records/dates; if deletion history is unknowable, affected restore stays unavailable. Preserve v1 originals/receipts.
- **Required tests:** Failed/interrupted migrations, old/new client boundary, preserved source fixtures, revoked raw grants, synthetic restored deleted identities/overdue dates and fail-closed recovery; no destructive production rehearsal.

### V2-27 — Review release candidate and obtain release approval

- **Implementation:** not started. **Verification:** not tested.
- **Associated acceptance criteria:** AC-01, AC-02, AC-03, AC-04, AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11, AC-12, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03, V2-AC-IMPORT-01, V2-AC-IMPORT-02, V2-AC-IMPORT-03, V2-AC-AUTH-01, V2-AC-AUTH-02, V2-AC-AUTH-03, V2-AC-AUTH-04, V2-AC-AUTH-05, V2-AC-AUTH-06, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-DUP-01, V2-AC-DUP-02, V2-AC-DUP-03, V2-AC-TPL-01, V2-AC-TPL-02, V2-AC-TPL-03, V2-AC-TPL-04, V2-AC-TPL-05, V2-AC-TPL-06, V2-AC-TPL-07, V2-AC-TPL-08, V2-AC-TPL-09, V2-AC-TRIP-01, V2-AC-CITY-01, V2-AC-TRIP-02, V2-AC-TRIP-06, V2-AC-WEATHER-01, V2-AC-WEATHER-02, V2-AC-WEATHER-03, V2-AC-WEATHER-04, V2-AC-LAUNDRY-01, V2-AC-LAUNDRY-02, V2-AC-LAUNDRY-03, V2-AC-TRIP-03, V2-AC-TRIP-04, V2-AC-TRIP-05, V2-AC-TRIP-07, V2-AC-SERVICE-01, V2-AC-SERVICE-02, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-UI-06, V2-AC-UI-07, V2-AC-UI-01, V2-AC-TEXT-01, V2-AC-UI-02, V2-AC-UI-03, V2-AC-UI-04, V2-AC-UI-05, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-ACCESS-01, V2-AC-RELIABILITY-01, V2-AC-DEPLOY-01, V2-AC-DEPLOY-02, V2-AC-DEPLOY-03.
- **Dependencies:** V2-24, V2-25, V2-26.
- **Affected files/settings:** `SPEC.md`, `constitution.md`, `plan.md`, `tasks.md`, `README.md`, `docs/acceptance-v2.md`, `docs/services.md`, `docs/third-party-notices.md`.
- **Expected output:** Concrete reviewed commit and release go/no-go.
- **Completion criteria:** All required AC evidence addressed; provider quotas/region/retention/no-cost eligibility, Auth no-email settings, RLS/RPC/deletion/cleanup, notices/secret scans and remote candidate match verified. Obtain explicit main/push/migration/deploy authorization; no implicit release from task completion.
- **Required tests:** Review evidence freshness and current diff, security/dependency/license findings, unresolved test gaps and remote configuration. Record approval separately from technical readiness.

### V2-28 — Execute authorized release and production smoke

- **Implementation:** not started. **Verification:** not tested.
- **Associated acceptance criteria:** V2-AC-DEPLOY-01, V2-AC-DEPLOY-02, V2-AC-DEPLOY-03, V2-AC-SERVICE-01, V2-AC-SERVICE-02, V2-AC-SECURITY-01, V2-AC-SECURITY-02, V2-AC-PRIVACY-01, V2-AC-PRIVACY-02, V2-AC-PRIVACY-03, V2-AC-AUTH-01, V2-AC-AUTH-02, V2-AC-AUTH-03, V2-AC-AUTH-04, V2-AC-AUTH-05, V2-AC-AUTH-06, V2-AC-LIST-01, V2-AC-LIST-02, V2-AC-LIST-03, V2-AC-LIST-04, V2-AC-LIST-05, V2-AC-LIST-06, V2-AC-LIST-07, V2-AC-LIST-08, V2-AC-GUEST-01, V2-AC-GUEST-02, V2-AC-GUEST-03.
- **Dependencies:** V2-27. Explicit owner release/control-check authorization is additionally required.
- **Affected files/settings:** `docs/release-v2.md`, `docs/acceptance-v2.md`, `tasks.md`, `GitHub/Vercel/Supabase production settings and logs`.
- **Expected output:** Observed public HTTPS release, linked commit/schema/deployment.
- **Completion criteria:** Requires explicit production/main authorization. Apply compatible migrations, release reviewed main and smoke with dedicated synthetic A/B accounts. Verify no-email signup/login, cloud save/copy/template/import, guest reset, manual weather, deep links and privacy-safe health. Do not probe customer data.
- **Required tests:** Observed public access, same-account multi-context, A/B denial, guest independent/reset, progress/replacement, Auth password deletion, lifecycle job configuration and log review. Mark staging-only evidence clearly; no fabricated production passes.

### V2-29 — Verify auto-deployment, failed-build retention and recovery

- **Implementation:** not started. **Verification:** not tested.
- **Associated acceptance criteria:** V2-AC-DEPLOY-01, V2-AC-DEPLOY-02, V2-AC-DEPLOY-03, V2-AC-SERVICE-01, V2-AC-SERVICE-02.
- **Dependencies:** V2-28. Explicit owner release/control-check authorization is additionally required.
- **Affected files/settings:** `docs/release-v2.md`, `docs/recovery-v2.md`, `docs/acceptance-v2.md`, `tasks.md`, `authorized GitHub/Vercel evidence`.
- **Expected output:** Traceable main-triggered release and recovery evidence.
- **Completion criteria:** Separate authorization for benign visible change/failure checks. Confirm main auto release at stable URL and controlled failed build leaves previous site. Rehearse rollback in staging; production rollback only if authorized/needed. Remove temporary changes, verify final healthy commit; no artificial outage/DB deletion.
- **Required tests:** Commit→deployment trace, observed failed-build retention, schema-compatible frontend rollback/forward fix and final smoke; do not equate configured CI with executed production behavior.

## Historical V1 tasks — unchanged, non-normative record

The original T01–T28 document follows verbatim. Its old localStorage/no-backend/no-network/laundry exclusions, original plan-section links and undefined AC-13–16 references are historical context, not active V2 requirements. Old [x] means an artifact existed when recorded; it does not verify today's release. T21–T28 gaps are carried into the corresponding V2 tests/release tasks. Do not rewrite past evidence or mark it complete from this M0 review.

---


R1 evidence contributes to V2-23-29 without completing their full-V2 scope; M4 now explicitly owns V2-21/30 validation under the new owner direction. The remaining unstarted full tasks retain their original dependencies; scoped R1 evidence stays separately tracked in docs/release-m3-evidence.md. V2-11 and all M3 tasks remain partially verified while actual branded/mobile/manual/hosted gates remain open.


Latest WebKit focus correction and per-engine test results are recorded in docs/acceptance-m4.md. The original installation failures are historical; local automated engine passes do not complete the required actual browser/manual/hosted matrix.


WebKit follow-up: all 63 automated browser checks (39 general + 24 Auth/M3/M4) pass after the route-focus correction; the previously failing recovery case also passes five independent WebKit repetitions. V2-11/M3/M4 remain partially verified solely for their outstanding actual browser/manual/hosted/prerequisite gates, not an unresolved local WebKit executable/test failure. See docs/acceptance-m4.md.

# PackMate Implementation Tasks

This is a retrospective task breakdown for the existing application, based on [SPEC.md](SPEC.md), [plan.md](plan.md) and [constitution.md](constitution.md). Dependencies describe the intended implementation order, not the historical order in which work occurred. Laundry access remains out of scope.

**Status convention:** `[x]` means the implementation or test artifact exists in the repository; it does not certify every browser or production acceptance criterion. `[ ]` means additional work or verification is still required. Tests passed in the earlier audit, but were not rerun for this documentation-only task. Deployment status has not been verified.

For verification-only tasks, affected files identify the implementation and evidence to inspect; a successful check does not require changing those files. Record execution results against the tested commit, including commands, browser/viewport where relevant, and acceptance criterion status.

## 1. Foundation and packing rules

### T01 [x] Establish the static project and local commands

- **Depends on:** none; use the approved specification and technical plan.
- **Requirements:** AC-16; technical constraints; plan sections 1–2.
- **Files:** `package.json`, `.gitignore`, `scripts/serve.js`, `test/static.test.js`.
- **Completion criteria:** Node.js 22+ can run `npm start`, `npm test` and `npm run check` without dependency installation. HTTP serves application assets with appropriate content types, confines paths to `public/` and does not expose repository documents.

### T02 [x] Define the version-1 state model

- **Depends on:** T01.
- **Requirements:** Suggested Data Schema; initial-state and replacement rules.
- **Files:** `public/domain.js`, `test/domain.test.js`, `test/storage.test.js`.
- **Completion criteria:** Initial form values are null, `generatedFor` is null and items are empty. Item fields follow the schema. Form values and generated-trip inputs are independent snapshots. Empty generated lists retain their generation marker.

### T03 [x] Validate trip inputs

- **Depends on:** T02.
- **Requirements:** AC-01; Inputs and Validation.
- **Files:** `public/domain.js`, `test/domain.test.js`.
- **Completion criteria:** Accept whole-number durations 1–30 and supported enums. Trim duration whitespace; reject blank, nonnumeric, fractional, zero, negative and out-of-range values. Include precision cases where numeric conversion could hide a fraction.

### T04 [x] Generate base items and daily quantities

- **Depends on:** T03.
- **Requirements:** AC-02–03; Base Items table.
- **Files:** `public/domain.js`, `test/domain.test.js`.
- **Completion criteria:** Generate all seven base entries in their specified categories. Shirts, sock pairs and underwear sets equal travel days; other base quantities are 1. Entries start unpacked with unique IDs and stable recommendation keys.

### T05 [x] Add trip-type recommendations

- **Depends on:** T04.
- **Requirements:** AC-04; Trip Type Items table.
- **Files:** `public/domain.js`, `test/domain.test.js`.
- **Completion criteria:** Beach adds Swimsuit; City adds Comfortable walking shoes; Hiking adds Hiking shoes and Reusable water bottle; Business adds Formal outfit. Each has the specified category and quantity 1; other trip types' additions are absent.

### T06 [x] Apply weather rules and prevent generated duplicates

- **Depends on:** T05.
- **Requirements:** AC-02, AC-05; Weather Rules and generated uniqueness rules.
- **Files:** `public/domain.js`, `test/domain.test.js`.
- **Completion criteria:** Hot replaces Shirts with Lightweight shirts at the daily quantity and adds Sunscreen. Mild adds Light jacket; Cold adds Warm coat and Gloves (pair). Shirt variants share a recommendation key. Overlapping recommendations produce one entry without summing quantities. See T21 for the remaining collision-test gap.

### T07 [x] Validate custom items

- **Depends on:** T02, T03.
- **Requirements:** AC-07; custom-item rules.
- **Files:** `public/domain.js`, `test/domain.test.js`.
- **Completion criteria:** Trim names; reject blanks and duplicates ignoring case across categories. Require a supported category and positive whole-number quantity. Return field-specific errors and normalized valid values without modifying the list.

### T08 [x] Calculate entry-based progress

- **Depends on:** T02.
- **Requirements:** AC-08; progress business rule.
- **Files:** `public/domain.js`, `test/domain.test.js`.
- **Completion criteria:** Return 0% for an empty list, 33% for 1/3, 67% for 2/3, 50% for 2/4 and 100% for all packed. Round half up and ignore item quantities.

## 2. Storage and interface behavior

### T09 [x] Validate and load saved state

- **Depends on:** T02, T03, T07.
- **Requirements:** AC-09, AC-12; Persistence and Suggested Data Schema.
- **Files:** `public/storage.js`, `test/storage.test.js`.
- **Completion criteria:** Read `packmate.state`; validate version 1, input snapshots, item fields, IDs and normalized-name uniqueness. Missing, malformed or unsupported state yields the initial empty state without a crash.

### T10 [x] Save state and handle storage failure

- **Depends on:** T09.
- **Requirements:** AC-09, AC-12, AC-14; browser-local persistence.
- **Files:** `public/storage.js`, `test/storage.test.js`.
- **Completion criteria:** Round-trip valid state without storing derived progress. Access-denial and write/quota failures return recoverable outcomes. Independent storage instances retain independent lists. No network persistence is introduced.

### T11 [x] Build the trip form and generation errors

- **Depends on:** T03, T06.
- **Requirements:** AC-01–05; initial-state rules.
- **Files:** `public/index.html`, `public/app.js`, `test/app.test.js`.
- **Completion criteria:** Show blank required inputs initially. Invalid submissions expose associated errors, focus the first invalid field and preserve the list/saved state. A valid first generation produces the exact recommendations without replacement confirmation.

### T12 [x] Render a categorized checklist safely

- **Depends on:** T06, T08, T11.
- **Requirements:** Outputs; AC-02, AC-05, AC-08; constitution security principles.
- **Files:** `public/app.js`, `public/index.html`, `test/app.test.js`.
- **Completion criteria:** Show item name, quantity and labeled packed checkbox in the specified categories, plus progress and an empty state. Render user names as text rather than HTML. Use generated-trip inputs for the list summary.

### T13 [x] Mark and unmark packed entries

- **Depends on:** T10, T12.
- **Requirements:** AC-06, AC-08–09.
- **Files:** `public/app.js`, `test/app.test.js`.
- **Completion criteria:** One checkbox changes the entire entry's packed state, updates progress immediately, persists the mutation and restores keyboard focus to the entry after rendering.

### T14 [x] Add custom entries

- **Depends on:** T07, T10, T12.
- **Requirements:** AC-07–09; custom-item availability/default rules.
- **Files:** `public/index.html`, `public/app.js`, `test/app.test.js`.
- **Completion criteria:** Enable creation after first generation. Quantity defaults to 1. Valid additions display normalized values and start unpacked; invalid additions show field errors without changing the list. Save additions and recalculate progress.

### T15 [x] Remove entries and handle an empty generated list

- **Depends on:** T13, T14.
- **Requirements:** AC-07–09, AC-11; removal and empty-list rules.
- **Files:** `public/app.js`, `test/app.test.js`, `test/storage.test.js`.
- **Completion criteria:** Remove any generated/custom entry, persist its absence and recalculate progress. Removing everything shows 0%, retains custom-item creation and keeps `generatedFor` non-null. Focus moves to a remaining action or custom-name field.

### T16 [x] Confirm checklist replacement

- **Depends on:** T11–15.
- **Requirements:** AC-11; Generation and Replacement Flow.
- **Files:** `public/domain.js`, `public/app.js`, `public/index.html`, `test/domain.test.js`, `test/app.test.js`.
- **Completion criteria:** Every subsequent Generate prompts, including unchanged inputs and empty lists. Confirm regenerates and discards all edits/packed states. Cancel preserves the list and edited form values. Escape after a previous successful replacement must not regenerate the list.

### T17 [x] Restore session state and persist valid input edits

- **Depends on:** T09–16.
- **Requirements:** AC-09, AC-11–12; Persistence.
- **Files:** `public/domain.js`, `public/app.js`, `test/domain.test.js`, `test/app.test.js`, `test/storage.test.js`.
- **Completion criteria:** Restore form values, generated summary, custom entries, removals and packed states on load. Save valid input edits separately; invalid drafts retain previous saved valid values. Storage failure displays a warning while generation/editing continue in memory.

### T18 [x] Implement the responsive, accessible presentation

- **Depends on:** T11–17.
- **Requirements:** AC-10; constitution accessibility principles; plan interface design.
- **Files:** `public/index.html`, `public/styles.css`, `public/favicon.svg`, `public/app.js`.
- **Completion criteria:** Provide a consistent travel-inspired interface, semantic/native controls, labels, associated errors, keyboard focus styles, dialog labeling and reduced-motion handling. Complete actual browser validation separately in T23–24.

## 3. Regression coverage and local verification

### T19 [x] Establish automated regression coverage

- **Depends on:** T01–18.
- **Requirements:** AC-01–09, AC-11–12, AC-16; constitution testing principles.
- **Files:** `test/domain.test.js`, `test/storage.test.js`, `test/app.test.js`, `test/static.test.js`.
- **Completion criteria:** Cover 36 exact-generation scenarios (four trip types, three weather values, durations 1/3/30), validation, categories, defaults, progress, mutations, persistence, failures and local HTTP assets. Include fractional-precision and repeated-Escape regressions. Do not equate controller doubles with browser tests.

### T20 [x] Document local operation and prepare static deployment configuration

- **Depends on:** T01, T19.
- **Requirements:** AC-15–16; technical constraints; constitution documentation principles.
- **Files:** `README.md`, `package.json`, `vercel.json`, `.gitignore`.
- **Completion criteria:** Document local server/tests, storage boundaries and deployment setup. Configure Other (`framework: null`), `public/` output and `npm test && npm run check` before publishing. Keep source/test/private artifacts outside public output. Actual GitHub/Vercel verification remains T25–28.

### T21 [ ] Close the generated-recommendation collision regression gap

- **Depends on:** T06, T19.
- **Requirements:** Generated uniqueness and no-quantity-summing business rule.
- **Files:** `test/domain.test.js`; `public/domain.js` only if a focused, behavior-preserving test seam is necessary and approved.
- **Completion criteria:** Exercise an overlapping recommendation and verify one entry with its specified quantity rather than a sum. Current rule combinations verify uniqueness but contain no collision. Do not invent a product recommendation to make the test possible; document any inability to test this branch directly.

### T22 [ ] Run the complete release regression checks

- **Depends on:** T19–21.
- **Requirements:** All automated coverage above; constitution validation/release principles.
- **Files:** `package.json`, `test/*.test.js`, affected implementation files; record results with the acceptance review.
- **Completion criteria:** Run `npm test`, `npm run check` and `git diff --check` against the candidate commit. Record actual results. For a confirmed defect, add a failing regression, fix it only when authorized, and rerun checks. Any change after validation requires the relevant checks again.

### T23 [ ] Verify the complete browser lifecycle

- **Depends on:** T17, T18, T22.
- **Requirements:** AC-01, AC-06–09, AC-11–12.
- **Files:** `public/index.html`, `public/app.js`, `public/storage.js`; `README.md` browser checklist.
- **Completion criteria:** In a real browser, verify errors, generation, check/uncheck, add/remove, full emptying, refresh and restored values. Test confirm/cancel/Escape, including repeated replacement. Exercise malformed/unsupported state and unavailable storage. Record browser evidence; prior smoke checks alone do not close this task.

### T24 [ ] Verify accessibility, responsiveness and local privacy

- **Depends on:** T18, T22.
- **Requirements:** AC-10, AC-14, AC-16; constitution security/accessibility principles.
- **Files:** `public/index.html`, `public/styles.css`, `public/app.js`, `public/storage.js`; `README.md` browser checklist.
- **Completion criteria:** Check 320px/1280px widths without horizontal scrolling; keyboard access, visible focus, labels, associated errors and native-dialog focus behavior. Verify independent browser profiles, literal rendering of markup-like custom names and no packing-data requests. Production-profile isolation remains T27.

## 4. Release preparation and deployment verification

### T25 [ ] Review acceptance evidence and GitHub release contents

- **Depends on:** T20–24.
- **Requirements:** AC-01–12, AC-15–16; constitution specification and version-control principles.
- **Files:** `SPEC.md`, `constitution.md`, `plan.md`, `tasks.md`, `README.md`, `.gitignore`, application/tests/configuration; GitHub repository.
- **Completion criteria:** Map every criterion and business rule to evidence and pass/fail/not-tested status. Resolve required local gaps. Confirm code and documentation are committed together, temporary artifacts/secrets are excluded and remote release contents match the reviewed commit. Distinguish committed local files from verified GitHub contents. Do not push `main` without release authorization.

### T26 [ ] Verify Vercel project configuration after release authorization

- **Depends on:** T25 and explicit authorization to configure/release.
- **Requirements:** AC-13, AC-15–16; Technical Constraints and Deployment.
- **Files/settings:** `vercel.json`, `package.json`; Vercel GitHub connection, project root, framework, production branch and production access settings.
- **Completion criteria:** Confirm the correct GitHub repository, repository-root project, `main` production branch, documented build/output configuration and public production access. Require no application backend, database, paid API or application credentials. Record configuration evidence without exposing secrets.

### T27 [ ] Verify the first authorized production release

- **Depends on:** T26 and authorization for the production push/deployment.
- **Requirements:** AC-13–14, AC-16.
- **Files/settings:** Reviewed GitHub commit, Vercel deployment/build logs and production URL; `public/` assets.
- **Completion criteria:** Confirm successful checks and a public HTTPS URL accessible without GitHub/Vercel sign-in. Generate/edit/refresh a list. In a separate profile, confirm an independent empty state and no cross-profile changes. Sharing the URL must not transfer a list. Verify no packing-data transmission.

### T28 [ ] Verify automatic deployment and failed-release retention

- **Depends on:** T27 and authorization for controlled deployment checks.
- **Requirements:** AC-15; deployment success/failure rules.
- **Files/settings:** GitHub `main`, Vercel deployment logs/configuration, stable production URL; any authorized test changes.
- **Completion criteria:** Push an approved visible change to `main` and confirm automatic deployment at the same production URL without a manual deploy step. Through an authorized controlled failure, verify that the last successful production site remains available. Restore any temporary test changes, rerun checks and record commit/deployment evidence. This task is not complete from configuration inspection alone.

## Completion and scope controls

- Do not reopen implemented tasks as feature work merely because this retrospective breakdown was created.
- Update SPEC.md before implementing approved functionality changes, and keep tests/documentation aligned. Do not add laundry access or other excluded features.
- Mark verification tasks complete only after their evidence is recorded. Local test results cannot establish public-hosting or automatic-deployment behavior.
- This request creates `tasks.md` only. It does not authorize code/test changes, test-gap implementation, commits, pushes, Vercel configuration or deployment.
