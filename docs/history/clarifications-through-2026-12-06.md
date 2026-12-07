# Archived clarification ledger — not current requirements

This preserves the chronological discussion/evidence through 6 December 2026. Later decisions supersede earlier pending labels and proposals. This file is historical only; SPEC.md, plan.md, tasks.md and docs/acceptance-v2.md are the reconciled current baseline.

# PackingMate V2 acceptance and milestone evidence

## Current execution context

- Review date: 5 December 2026 (America/Los_Angeles).
- Base commit: `52f52bf66190b23a1e0d4f5e57bbd16fb26c8643`; validation applies to the existing application in the current working tree, not a clean release commit. Pre-existing document/presentation changes were present and retained.
- Environment: Windows PowerShell; Node `v24.15.0`, npm `11.12.1`. This is baseline evidence, not verification of the planned pinned Node 22/Vite environment.
- Scope: M0 requirements reconciliation. No application/test code, dependency installation, service configuration, merge or deployment performed.

## Task state

| Task | Implementation | Verification | Evidence / remaining work |
| --- | --- | --- | --- |
| V2-01 | In progress | Blocked | Authentication/session decisions below approved and added to SPEC.md. Remaining decision groups and criterion mappings are unresolved. |
| V2-02 | Not started | Blocked by V2-01 | Existing tests were run as preliminary baseline diagnostics. Dedicated frozen fixtures, final AC mapping and full baseline artifacts remain to be created after V2-01. |
| V2-03–29 | Not started | Not tested | Required predecessors incomplete. No feature implementation authorized by bypassing these dependencies. |

## Approved decisions

The owner explicitly approved all three questions in the first group:

1. Email/password registration, email confirmation and recovery; retain guest packing; exclude social login.
2. React/Vite and SDK-managed persistent browser sessions, accepting JavaScript-readable tokens rather than HttpOnly application cookies.
3. Prompt before discarding unsaved work on account transitions; retain expired-session drafts in memory for their original account; clear account data on logout; import guest data only with explicit consent.

These map to SPEC.md V2-AC-AUTH-01–06. They establish requirements, not implemented or tested features. No retention/deletion/export policy, SMTP provider, commercial-use eligibility or quota limit is approved by these answers.

The owner subsequently approved explicit Save for trip details with checklist autosave; stale-write rejection with a retained draft and warned/confirmed reload; and the recommended limits/deletion policy with **15** lists/account (not 50), 200 entries/list and trimmed 1–100 character titles, duplicate titles allowed, confirmed permanent list/child deletion and no trash. These decisions map to V2-AC-LIST-01–08. All are requirements only: implementation not started, verification not tested. Applicable task mappings were updated; M0 remains incomplete.

The owner approved the recommended duplication/template group: saved-detail/actual-item duplication with fresh IDs and unpacked state; editable Copy of [title] and source save/discard; manual or saved-checklist templates with editable fixed-quantity items; initial new-list application with recommendation merge, template-wins collisions and preview. Limits: 10 templates/account and 200 items/template, separate from saved-list slots. These map to V2-AC-DUP-01–03 and V2-AC-TPL-01–09. They are requirements, not implementation/test evidence.

The owner also approved trimmed 1–100 character template titles with duplicates allowed; at least one item required to save, with empty unsaved drafts permitted; confirmed permanent template/child deletion without trash or effects on existing lists; and later confirmed list regeneration discarding all template contributions without reapplying the template. V2-AC-TPL-06–09 capture these decisions. No feature implementation or new test execution occurred in this documentation update.

The owner approved all seven proposed minor defaults together: recent-update list ordering, alphabetical templates, Unicode-code-point title counts, city/region/country search labels, brief loading/empty states, browser-locale calendar-date display and subtle reduced-motion-safe transitions. SPEC.md V2-AC-UI-01–05 and V2-AC-TEXT-01 record them; tasks.md maps them to affected tasks. Unicode title-length counting is now resolved. Documentation-only checks do not establish feature verification.

The owner approved required selected city/start/end dates for new authenticated cloud lists, preserving guest packing and allowing imported legacy lists to open without those fields. SPEC.md V2-AC-TRIP-01 records the decision; V2-17 and V2-18 map the validation/selection work. It is approved but not implemented or tested. No application tests were rerun for this documentation-only update.

The owner approved inclusive calendar-date duration with the existing 1–30 day limit: same-day is 1; June 10–12 is 3; new cloud lists have no separate editable duration. V2-AC-TRIP-02 defines boundaries, reversed-range rejection and calendar-safe arithmetic. V2-17 is mapped accordingly. Requirement status: approved; implementation not started; verification not tested. Documentation diff checks passed; application tests were not rerun for this documentation-only update.

The owner approved upcoming-only new cloud trips (today determined in destination time) and permanent removal of start/end dates after trip completion, replacing dates with a season and retaining duration. Original dates must no longer be viewable/copied. V2-AC-TRIP-03 is specified; V2-AC-TRIP-04 records the lifecycle direction with unresolved timing/mapping gates. Both remain unimplemented/not tested; no application tests were rerun for this documentation update.

The owner approved the calendar-season mapping: original start month, north/south by latitude, equator uses north, and cross-season trips keep their starting season. V2-AC-TRIP-05 defines this and V2-17 includes its test cases. Implementation not started; verification not tested. Documentation checks only.

The owner approved the recommended server-side cleanup with a weekly cadence instead of daily: weekly Supabase Cron, up to seven days after destination-local completion during normal service, with the outage/failure/pause exception and overdue cleanup before affected data is returned. V2-AC-TRIP-04 and V2-17 reflect this. No scheduler was configured, no feature code changed and no application tests were rerun; these remain unimplemented/not tested requirements.

The owner approved completed-list duplication with new required upcoming dates, retained destination and actual checklist quantities, and no automatic regeneration. V2-AC-DUP-03 specifies this exception to copying saved trip fields; V2-15 includes the date validation and no-partial-copy test evidence requirements. Implementation not started; verification not tested. Documentation-only checks do not establish feature acceptance.

The owner approved zero or one optional Beach/City/Hiking/Business selection for authenticated V2, with no type adding only base/weather recommendations (plus separately approved initial templates). V2-AC-TRIP-06 records the behavior and V2-17 maps its tests; guest required selection remains unchanged. No multi-activity feature is introduced. Implementation not started; verification not tested.

The owner approved complete usable daily coverage as the prerequisite for automatic weather. Partial/missing coverage requires explained whole-trip manual Hot/Mild/Cold selection without estimating uncovered days or regenerating an existing checklist. SPEC.md V2-AC-WEATHER-01 and task V2-19 record the requirement and evidence obligations. Implementation not started; verification not tested.

The owner approved classification using the arithmetic average of daily mean temperatures: Cold below 10°C, Mild 10°C to below 25°C, Hot 25°C and above, and requested selectable Fahrenheit/Celsius. V2-AC-WEATHER-02–03 define canonical unrounded classification and display-only conversion; V2-19 maps required tests. The owner subsequently approved all grouped minor unit defaults: initial Celsius, one decimal place, browser-only preference storage and current-session switching if storage is unavailable. V2-AC-WEATHER-03 and V2-19 now include these requirements/tests. Implementation not started; verification not tested.

The owner approved always-available manual weather override, saved with each list and retained until explicit Use forecast. V2-AC-WEATHER-04 connects this to existing trip Save, coverage fallback and no-silent-regeneration rules; V2-19 maps the persistence, source and unchanged-checklist tests. Requirement approved; implementation not started; verification not tested.

The owner approved enabled laundry with a days-between-washes input and generated daily clothing quantity min(duration, interval), assuming washing before the next cycle and no spare set. Only shirts/sock pairs/underwear change; custom/fixed-template quantities remain unchanged. V2-AC-LAUNDRY-01–03 and V2-20 specify examples, validation, template precedence, save/regeneration boundaries and unchanged guest/progress behavior. Implementation not started; verification not tested.

The owner approved city-search failure/no-result handling: preserve current trip-detail draft, explain and offer retry, retain the resolved-city requirement for new cloud saves and keep guest packing available. V2-AC-CITY-01 and V2-18 capture the behavior/test obligations. No arbitrary-text fallback or guessed location metadata is approved. Implementation not started; verification not tested.

Pending decision groups: stale-client and backup handling and direct regeneration of the original completed list; local-import timing/retry and subsequent legacy-field completion; privacy/deletion/export/retention; operational providers/limits. Resolve consequential decisions individually; group minor low-risk defaults for approval. Keep initial V2 scope manageable. Application tests were not rerun for this documentation-only update.

## Executed checks

| Command | Actual result | Interpretation |
| --- | --- | --- |
| `npm test` (sandbox) | Exit 1; four test files could not launch because child-process spawn returned EPERM | Environment restriction; assertions did not execute. Not a confirmed implementation defect. |
| `npm test` (approved retry with child-process access) | Exit 0; 74 passed, 0 failed, 0 skipped | Existing automated regression passes. No V2 feature coverage is implied. |
| `npm run check` | Exit 0 | Existing app/domain/storage JavaScript syntax checks pass. |

## Existing acceptance evidence

Pass below means the listed automated behavior passed, with manual gaps stated separately. No real-browser or production verification was performed in this milestone.

| Criterion | Expected behavior | Existing evidence | Automated status | Outstanding verification |
| --- | --- | --- | --- | --- |
| AC-01 | Valid 1–30 day inputs; required enums; invalid submission preserves state and exposes errors | `test/domain.test.js`: boundaries, fractional precision, enum validation; `test/app.test.js`: invalid submit | Pass | Real-browser error association and focus |
| AC-02 | Seven base entries, exact categories/quantities, Hot shirt replacement | `test/domain.test.js`: 36 exact duration/type/weather combinations and stable shirt key | Pass | Visual presentation |
| AC-03 | Daily clothing equals 1/3/30 days | Same exact recommendation matrix | Pass | Laundry changes not yet specified |
| AC-04 | Exactly selected trip-type additions | Same exact recommendation matrix | Pass | Optional activity changes not yet specified |
| AC-05 | Exact Hot/Mild/Cold rules without separate Hot Shirts entry | Same exact recommendation matrix | Pass | Forecast classification not yet specified |
| AC-06 | Toggle entire entry and recalculate progress | `test/app.test.js`: adds/packs/unpacks/removes/restores; domain progress tests | Pass | Real checkbox interaction |
| AC-07 | Validate trimmed custom names/category/quantity; reject duplicates; remove any item | Domain custom validation and app lifecycle tests | Pass | Real-browser input interaction |
| AC-08 | Entry-based rounded percentage, empty 0%, all packed 100% | Domain rounding and controller lifecycle tests | Pass | Visual progress/announcement checks |
| AC-09 | Restore input snapshots and actual edited checklist locally | Storage round-trip and app controller restoration tests | Pass | Actual browser reload/profile checks; cloud behavior is future scope |
| AC-10 | Reachable layout at 320/1280, labels and keyboard focus | No actual layout/keyboard evidence from this run | Not tested | Real-browser responsive, keyboard, zoom, assistive-technology checks |
| AC-11 | Edits alone preserve items; confirm resets; cancel preserves | Domain regeneration and controller cancellation/confirmation/repeated Escape tests | Pass | Native dialog focus/Escape in real browser |
| AC-12 | Safe malformed/unknown-schema fallback and usable session on storage failure | Storage validation/quota and controller failure tests | Pass | Browser-enforced storage denial |
| V2-AC-AUTH-01–06 | Approved authentication/session/consent behaviors in SPEC.md | Requirements only; no V2 implementation or tests | Not tested | All implementation, integration, browser and auth-provider checks |
| V2-AC-LIST-01–08 | Private cross-device lists, explicit trip save/checklist autosave, conflict protection, 15-list/200-entry/title limits and confirmed permanent deletion | Approved requirements in SPEC.md and mapped V2 tasks; no implementation | Not tested | All database, concurrency, UI, cross-user and failure tests |
| V2-AC-DUP-01–03 | Independent saved-snapshot duplication with fresh IDs/unpacked state and source/save/title safeguards | Approved requirements and mapped V2-15; no implementation | Not tested | All duplication/transaction/authorization tests |
| V2-AC-TPL-01–09 | Private fixed-item templates, initial-only merge/preview, template-wins collision, 10-template/1–200-item limits, title validation, confirmed deletion and discard on regeneration | Approved requirements and mapped V2-16; no implementation | Not tested | All template validation/merge/concurrency/isolation tests |

Additional business-rule gap: generated uniqueness is asserted for existing combinations, but they contain no actual colliding recommendation. The direct no-quantity-summing collision branch remains T21/V2-04 work. Do not claim the branch is covered from uniqueness checks alone.

Historical T21–T28 remain unchanged: direct collision coverage, final candidate regression, browser lifecycle/accessibility/privacy, release evidence, Vercel configuration, public production release and automatic-deployment/failure-retention checks are still open in that record. The current 74-pass run is preliminary evidence, not completion of all historical acceptance or release criteria. Legacy AC-13–16 references have no current SPEC definitions and remain a traceability issue for V2-01.

## Release boundary

V2-AC-UI-01–05 and V2-AC-TEXT-01 are approved requirements only: implementation not started and verification not tested. No application tests were rerun for this documentation-only update.

M0 is not complete. Do not start M1, modify remaining business rules by assumption, merge into main, push a production-triggering commit or deploy. Subsequent approved decisions should be added to SPEC.md and this ledger before updating dependent task mappings. Production verification requires a separately authorized release and observed evidence.

## Superseding guest-state decision

The owner explicitly changed V2 guest lists to temporary application memory only: only logged-in users save. SPEC.md V2-AC-GUEST-01–02 supersede guest persistence portions of AC-09/12 and earlier browser-local guest assumptions. Plan architecture now uses a volatile guest repository; constitution privacy wording and task mappings are aligned. Auth sessions and the non-packing unit preference retain their separately approved storage policies. Existing V1 test passes remain historical evidence, not verification of memory-only V2 behavior.

Implementation not started; verification not tested. Existing V1 data must not be automatically restored into guest UI, deleted or uploaded. Legacy-data handling and saving an in-memory guest draft after login remain blocked decisions. No feature code or dependencies changed and no application tests were rerun for this documentation update.

## Approved legacy import decision

The owner additionally approved V2-AC-IMPORT-03: imported lists remain editable/saveable without missing city/dates until regeneration or duplication, when normal valid upcoming trip fields are required. Plan/task mappings updated; not implemented/tested. This supersedes earlier notes that subsequent legacy-field completion remained undecided.

## Consolidated remaining approval groups

To keep clarification bounded and initial V2 manageable, consolidate remaining decisions into four groups rather than reopening approved rules or asking separately about routine implementation safeguards:

1. Remaining user flows: saving a current volatile guest draft after login and direct regeneration of a completed season-only original list.
2. Privacy lifecycle: account deletion/export, data and backup retention. Stale-client revision protection, owner isolation and scrubbing expired dates after restore are required safeguards under existing decisions, not optional new features; reflect final retention boundaries in tests.
3. Services/operations: intended commercial/non-commercial use, approved API/SMTP providers, region, quota/cost policy and free-tier suitability. Provider setup is not deployment authorization.
4. UI scope: approve the bounded 3D approach/resource choice and browser support together; batch minor visual/operational defaults. No premium resources or elaborate scenes by inference.

No further one-by-one questions for already approved quantities, limits, naming, sorting, units, city fallback, date counting, season mapping or template behavior. Unexpected implementation conflicts still require disclosure, rather than silent requirement changes. This is a clarification roadmap, not approval of the four groups.

The owner approved preserving existing V1 data without guest restoration and offering a one-time consent-based import after login. V2-AC-IMPORT-01–02 define validation, owner isolation, actual-snapshot preservation, atomic capacity enforcement, idempotent retries and retained local originals. V2-14 is mapped; no new guest persistence is authorized. This supersedes earlier notes that legacy import timing/handling remained undecided. Subsequent legacy-field completion and new in-memory draft transfer still require approval. Implementation not started; verification not tested; documentation checks only.

## Final user-flow group approved

The owner approved both remaining user-flow recommendations. V2-AC-GUEST-03 permits explicit Save this list after in-app login, with an in-memory-only draft and required title/resolved city/upcoming dates/capacity, preserving actual entries/quantities/progress without regeneration. V2-AC-TRIP-07 permits direct regeneration of a completed original list only after valid new dates and replacement confirmation. Plan/task mappings include validation, cancellation, failures and no silent regeneration. These decisions supersede earlier pending-flow notes. Implementation not started; verification not tested; no application tests rerun for this documentation update.

Three approval groups remain: privacy lifecycle; services/cost; bounded UI scope/browser support. Do not reopen approved user flows or introduce extra features. No application code, service configuration, merge or deployment was performed.

## Privacy group approved with scope exclusions

### Service package approval — 6 December 2026

Owner approved the proposed Vercel Hobby, Supabase Free, Open-Meteo non-commercial and Resend Free SMTP package, US region preference and no-spend-without-approval policy. SPEC.md V2-AC-SERVICE-01–02 and V2-06 map the service/secret/quota/email checks. Domain ownership was not answered; do not infer ownership, DNS access or purchase authorization from package approval. Service configuration, email verification and all related tests remain unperformed. UI/browser-scope approval remains outstanding. This supersedes earlier pending provider-selection notes, without authorizing implementation or deployment.

Service-group clarification: owner confirmed personal/non-commercial use. This settles intended use only; provider package, SMTP/domain readiness, region and spend policy remain pending. No feature or service setup performed.

Owner approved data retention until owner/account deletion (weekly date cleanup remains separate), reauthenticated/confirmed account deletion and cleanup safeguards. Export and backups are explicitly out of scope: no user export, application backup scheduling/download/restore, or 30-day retention promise. Constitution, SPEC V2-AC-PRIVACY-01–03, plan and tasks are amended. Provider retention must still be verified/disclosed; conditional provider/operator restoration must not resurrect deletions/expired dates. No backup infrastructure is authorized.

Two approval groups remain: services/cost and bounded UI/browser support. Earlier privacy/export/backup proposal notes are superseded by this decision. All feature implementation remains not started and verification not tested; documentation checks only.

## Superseding no-purchase authentication approval - 6 December 2026

### UI scope approval - 6 December 2026

Owner approved the final bounded UI/browser package and requested a suitcase that fills as entries are marked packed. SPEC.md V2-AC-UI-06–07 and V2-22/V2-23 now include a redundant, accessible progress visualization using the existing entry-based percentage. No quantity-weighted capacity, physics or separate animation persistence is introduced. Free licensed assets only; static/reduced-motion/WebGL fallback and browser evidence are required. All four clarification groups now have owner decisions; remaining work is document reconciliation and objective M0 review, not another general approval group. No feature implementation, dependency installation, service configuration or deployment performed. These new criteria remain not tested; application tests were not rerun for documentation-only edits.

Owner explicitly approved email address as username with Supabase password auth, confirmation disabled, no outgoing account email and no forgotten-password recovery/reset in initial V2. AUTH-01/02 and SERVICE-01/02 are amended, retaining IDs for traceability rather than claiming old email criteria pass. Remove Resend, SMTP, domain ownership/DNS and email delivery as launch gates. State loss-of-access implications at registration; keep managed password hashes, SDK sessions, RLS and password reauthentication for account deletion. No arbitrary username/password database or manual recovery substitute is authorized.

SPEC.md, constitution.md, plan.md and task V2-06/V2-10/V2-27/V2-28 are aligned. Prior email/SMTP/domain-readiness notes in this historical ledger are superseded. Service accounts/configuration and feature code remain unchanged; implementation not started and verification not tested. No application tests rerun for this documentation-only amendment. Remaining approval group: bounded UI/3D scope and browser support, then document reconciliation and M0 evidence review before feature implementation.
