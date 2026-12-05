# PackMate Initial Implementation Plan

This document reconstructs the plan that should have preceded the current implementation. It describes building the approved application from [SPEC.md](SPEC.md), following [constitution.md](constitution.md). It is a planning reference, not a claim that these steps were documented before the existing code, a test-results report or authorization to deploy.

## 1. Scope and technical approach

Build a small website that generates one categorized packing checklist from trip duration (1–30 days), trip type (Beach, City, Hiking or Business) and expected weather (Hot, Mild or Cold). Users can mark whole entries packed, add custom entries, remove entries and restore their current list after refresh.

Use static HTML, CSS and JavaScript ES modules, with locally bundled assets and no runtime dependencies. All rules and state changes run in the browser. Use Node.js 22+ for a local static HTTP server and the built-in test runner. Maintain source and documentation in GitHub and prepare Vercel static hosting with automatic production deployment from `main`.

**Out of scope:** laundry access and laundry-based quantity reductions; accounts; multiple saved trips; live weather; AI recommendations; sharing individual lists; cloud synchronization; application backends; serverless functions; databases; paid APIs; editing existing item names, categories or quantities in place.

## 2. Components to create

| Component | Responsibility |
| --- | --- |
| `public/index.html` | Semantic trip form, checklist, progress display, custom-item form, associated errors, storage warning and replacement dialog. |
| `public/styles.css` | Clean travel-inspired design, responsive layouts, readable contrast, visible focus and reduced-motion support. |
| `public/favicon.svg` | Small locally bundled brand asset. |
| `public/domain.js` | Pure validation, deterministic packing recommendations, progress calculation and state transitions. |
| `public/storage.js` | Versioned localStorage loading, schema validation, saving and safe failure handling. |
| `public/app.js` | Form collection, UI events, safe text rendering, focus management and persistence coordination. |
| `scripts/serve.js` | Local HTTP server serving only `public/`, with correct asset content types and path containment. |
| `test/domain.test.js` | Packing rules, quantities, validation, progress and generation transitions. |
| `test/storage.test.js` | State round trips, profile isolation, malformed/unsupported records and storage failures. |
| `test/app.test.js` | Controller interactions, validation errors, custom items, packed states and replacement confirmation/cancellation. |
| `test/static.test.js` | Local HTTP assets, published-directory boundaries and static-hosting configuration. |
| `package.json`, `.gitignore`, `vercel.json` | Local commands, supported Node version, excluded artifacts and deployment checks/output. |
| `README.md` | Setup, local commands, project structure, storage limits, browser checks and deployment instructions. |

Keep business rules separate from DOM operations and browser storage. Use small functions and project coding conventions. Do not introduce a framework or unrelated features.

## 3. Initial data model

Create a single version-1 packing state; no schema migration is required for the initial release.

| Entity | Fields and constraints |
| --- | --- |
| `PackingState` | `schemaVersion: 1`, `formInputs`, `generatedFor`, `items`. |
| `TripInputs` | `durationDays`: integer 1–30; `tripType`: supported trip enum; `weather`: supported weather enum. Form fields may be null before a valid value is entered. |
| `generatedFor` | Complete TripInputs snapshot, or null before first generation. Keep it separate from edited form values. |
| `PackingItem` | Unique string `id`, trimmed nonempty `name`, supported `category`, positive integer `quantity`, Boolean `isPacked`, `source` (`generated` or `custom`), and stable `recommendationKey` (null for custom entries). |

Names must be unique across current items after trimming and ignoring letter case. Categories are Clothing, Footwear, Toiletries, Documents and Accessories. Use the same recommendation key for Shirts and Lightweight shirts. Calculate progress from items rather than storing a percentage.

## 4. Business rules and calculation logic

### Generation

1. Validate required trip inputs before generating. Reject blank, nonnumeric, fractional, zero, negative or out-of-range duration values; show associated field errors without replacing the current checklist.
2. Generate Shirts, Socks (pairs) and Underwear (sets), each with quantity equal to travel days. Include Toothbrush, Toothpaste, Travel documents and Phone charger with quantity 1.
3. Add the selected trip type's items: Beach gets Swimsuit; City gets Comfortable walking shoes; Hiking gets Hiking shoes and Reusable water bottle; Business gets Formal outfit.
4. Apply weather rules: Hot replaces Shirts with Lightweight shirts at the same daily quantity and adds Sunscreen; Mild adds Light jacket; Cold adds Warm coat and Gloves (pair).
5. Default every unspecified quantity to 1. Combine rules without duplicate entries or summing overlapping recommendation quantities. Start every generated item unpacked and group items using the specification's categories.

For example, a 3-day Beach/Hot trip produces nine entries, including 3 lightweight shirts, 3 sock pairs, 3 underwear sets, one swimsuit and one sunscreen. No separate Shirts entry is generated.

### Editing and progress

- Enable custom items after first generation, including when all generated entries have been removed. Require a trimmed nonempty name, supported category and positive whole-number quantity, defaulting to 1. Reject duplicates across categories. Start custom items unpacked.
- Permit removal of any entry. Removed recommendations return only on regeneration. A packed checkbox applies to the whole entry, regardless of quantity.
- Progress is `round(packed entry count / total entry count * 100)`, with half rounding up. Show 0% for an empty list. Recalculate after every list mutation: 1/3 is 33%, 2/3 is 67%, and adding an unpacked fourth entry to the latter produces 50%.

## 5. Interaction and persistence behavior

- Initial state: blank required trip inputs, no generated checklist and 0% progress.
- Input edits do not change the existing list or its trip summary. Save valid form-field changes; invalid drafts retain the last saved valid values.
- First generation needs no replacement confirmation. Every subsequent generation requires confirmation, even with unchanged inputs or an empty list. Confirm discards custom items, removals and packed states; cancel preserves the list and leaves edited inputs available. Escape must cancel safely, including after earlier successful replacements.
- Save one state object under `packmate.state` after valid input changes and successful checklist mutations. Restore form inputs, generated-trip inputs, custom entries, removals and packed states after refresh; derive progress again.
- Keep a non-null `generatedFor` marker after all items are removed, so generation still requires confirmation.
- Validate saved data as untrusted input. Malformed data or unsupported versions load the initial empty state. Storage read/write failures show a warning and allow continued in-memory use.
- Keep storage independent by browser profile, device and origin. Shared browser profiles share their local list. Local, preview and production origins do not synchronize; clearing browser storage removes the list. Sharing the website URL shares the app only.

## 6. Technical risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Vague requirements lead to invented behavior | Resolve ambiguity and update SPEC.md with approved examples before implementation. |
| Numeric conversion rounds a fractional input into an integer | Validate the input's integer value without silently accepting precision loss; add boundary and precision cases. |
| Weather creates duplicate shirts or changes daily quantities | Use stable recommendation keys and verify complete expected item sets. |
| Input edits or regeneration erase user work unexpectedly | Separate form/generated snapshots and test confirm, cancel, Escape and empty-list replacement. |
| Storage is corrupt, blocked or full | Validate records, catch read/write failures and preserve session functionality with a warning. |
| Custom text executes as markup | Render names with text APIs, validate inputs and avoid dynamic code execution. |
| A test double passes while browser interaction fails | Check real keyboard navigation, native dialogs, focus, refresh and responsive layouts. |
| A push releases incomplete work | Develop on a short-lived branch, review the diff and evidence, and authorize production release before pushing/merging to `main`. |

## 7. Testing and acceptance validation

| Criteria | Planned evidence |
| --- | --- |
| AC-01 | Duration boundaries 1/30; blank/text/0/negative/fractional/31 rejection; required selections; associated errors and unchanged state on invalid submission. |
| AC-02–05 | Exact item names, categories and quantities across all trip/weather combinations at 1, 3 and 30 days; Hot replacement, default quantities and uniqueness. |
| AC-06–08 | Check/uncheck, custom validation/defaults, removal of any item, entry-based progress, rounding, empty list and all-packed cases. |
| AC-09 | Saved-state round trips and real-browser refresh, including custom items, removals, packed states and distinct form/generated inputs. |
| AC-10 | Real-browser checks at 320px and 1280px: no horizontal overflow, reachable controls, accessible labels, keyboard operation and visible focus. |
| AC-11 | Input edits leave the list unchanged; first/subsequent generation, confirm/cancel/Escape, repeated replacement and empty generated lists. |
| AC-12 | Malformed/unsupported storage, access denial and write failure; visible warning and continued generation/editing. |
| AC-13–15 | After authorized deployment: public HTTPS without login, independent production browser profiles, GitHub source/specification, automatic `main` deployment and retention of the last successful site on failure. |
| AC-16 | Local HTTP operation, locally bundled assets, no backend/API credentials and no packing-data network requests. |

Use Node's built-in test runner and meaningful controller/storage tests. Treat browser and production checks as distinct from automated unit coverage. For confirmed defects, add regression coverage, fix the implementation and rerun relevant checks.

Run `npm test`, `npm run check` and `git diff --check` before release. Record each acceptance criterion's expected behavior, evidence and pass/fail/not-tested status. Resolve required local validation gaps before release; complete production-only checks immediately after the authorized deployment.

## 8. Implementation sequence and release gate

1. Review and approve SPEC.md, scope, this plan and measurable acceptance criteria before coding. Reflect functionality changes in SPEC.md before implementing dependent behavior.
2. Establish the static project structure, local server, test commands and initial data model.
3. Implement and test pure validation, recommendation generation, item-state transitions and progress calculations.
4. Implement and test storage validation, persistence and failure recovery.
5. Build the accessible responsive interface, connect controller actions and test the complete generation/editing/replacement flow.
6. Run automated and browser checks, audit against all business rules and acceptance criteria, fix defects and update README.md.
7. Prepare Vercel configuration: Other framework preset, `public/` output and `npm test && npm run check` as the build command. Review source, documentation and validation evidence together in GitHub.
8. When deployment is authorized, verify the repository connection and `main` production branch, enable public production access and release. Confirm the stable HTTPS URL, browser-local isolation, automatic deployment and failure behavior against AC-13–15.

**This revision changes plan.md only. It does not change application code, tests, SPEC.md, constitution.md or deployment settings. Laundry access is excluded.**
