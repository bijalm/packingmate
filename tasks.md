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
