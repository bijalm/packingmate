# V2 requirement traceability

Reconciled 6 December 2026. This is the complete criterion inventory; expected outcomes are in SPEC.md and duplicated in [the JSON matrix](requirements-v2.json). Implementation owners exclude release-only/audit-only tasks. The JSON's featureVerification fields preserve the M0 mapping snapshot, when features were not tested. Current executed milestone results and scoped acceptance evidence are maintained in [acceptance-v2.md](acceptance-v2.md); task completion is maintained in tasks.md. M0 validates this mapping, not the features themselves.

## Requirement-section coverage

| Requirement area | Tasks |
| --- | --- |
| Scope, exclusions and service cost | V2-03, V2-06, V2-10, V2-11, V2-25, V2-27 |
| Base/type/weather tables, editing and entry progress | V2-04, V2-05, V2-17, V2-19, V2-20, V2-22 |
| Guest memory, explicit transfer and legacy import | V2-04, V2-05, V2-10, V2-13, V2-14 |
| Dates, seasons, cleanup and reuse | V2-17, V2-08, V2-13, V2-15, V2-30 |
| Save boundaries, capacities, conflicts and templates | V2-07, V2-08, V2-12, V2-13, V2-15, V2-16 |
| Account lifecycle, privacy and trusted authorization | V2-07, V2-08, V2-09, V2-10, V2-11, V2-30 |
| City/forecast/laundry and provider failures | V2-18, V2-19, V2-20, V2-21 |
| Data contracts, IDs, normalization and migration | V2-04, V2-07, V2-08, V2-14, V2-16, V2-30 |
| Visual/license/accessibility/browser requirements | V2-03, V2-05, V2-18, V2-19, V2-22, V2-23 |
| GitHub/Vercel testing/preview/release/rollback | V2-03, V2-06, V2-24, V2-25, V2-26, V2-27, V2-28, V2-29 |

## Acceptance criterion coverage

| Criterion | Expected behavior (summary; full assertion in SPEC/JSON) | Implementation | Test/evidence tasks | Feature status |
| --- | --- | --- | --- | --- |
| AC-01 | Guest generation accepts whole-number duration 1–30 and requires one existing trip type and manual Hot/Mild/Cold; trim durati… | V2-04, V2-05, V2-13 | V2-24 | Not tested |
| AC-02 | Normal generation includes all seven base entries in the generation tables, categories and quantities as specified; Hot repla… | V2-04, V2-05, V2-20, V2-13 | V2-24 | Not tested |
| AC-03 | Without laundry or template overrides, 1/3/30-day trips produce 1/3/30 shirts (or Lightweight shirts), sock pairs and underwe… | V2-04, V2-05, V2-20, V2-13 | V2-24 | Not tested |
| AC-04 | Each selected Beach/City/Hiking/Business type contributes exactly its table entries, with no other type's additions. Authenti… | V2-04, V2-05, V2-20, V2-13 | V2-24 | Not tested |
| AC-05 | Each weather selection applies exactly its weather rules. Hot weather contains Lightweight shirts and Sunscreen, with no sepa… | V2-04, V2-05, V2-19, V2-20, V2-13 | V2-24 | Not tested |
| AC-06 | Checking and unchecking any entry updates its packed state for its entire quantity and recalculates progress. | V2-04, V2-05, V2-13 | V2-24 | Not tested |
| AC-07 | Adding a valid custom item displays its trimmed name, chosen category, quantity and unchecked state. Empty names, case-insens… | V2-04, V2-05, V2-13 | V2-24 | Not tested |
| AC-08 | With 1 of 3 entries packed, progress is 33%; with 2 of 3, it is 67%. Adding an unpacked fourth entry to the latter list produ… | V2-04, V2-05, V2-20, V2-13, V2-22 | V2-24 | Not tested |
| AC-09 | For authenticated lists, after acknowledged Save/checklist autosave, reload or a second same-account browser context restores… | V2-04, V2-05, V2-13 | V2-24 | Not tested |
| AC-10 | At viewport widths of 320px and 1280px, the page has no horizontal scrolling and all inputs, item names, quantities, checkbox… | V2-04, V2-05, V2-13 | V2-23, V2-24 | Not tested |
| AC-11 | Input changes alone leave the current checklist unchanged. First successful generation needs no replacement confirmation. Sub… | V2-04, V2-05, V2-13 | V2-24 | Not tested |
| AC-12 | Malformed/unsupported legacy browser data is not restored into guest state, uploaded or deleted automatically. Memory-only gu… | V2-04, V2-05, V2-13 | V2-24 | Not tested |
| V2-AC-GUEST-01 | Generate/edit/pack a guest list normally; reload or open a fresh page and observe blank original guest inputs, no checklist a… | V2-04, V2-05, V2-10, V2-11, V2-13, V2-14 | V2-24, V2-28 | Not tested |
| V2-AC-GUEST-02 | The guest UI states that packing work is temporary and login is required to save. An unauthenticated save persists no packing… | V2-04, V2-05, V2-10, V2-11, V2-13, V2-14 | V2-24, V2-28 | Not tested |
| V2-AC-GUEST-03 | Retain the current temporary checklist in application memory during in-app login and then offer an explicit Save this list ac… | V2-04, V2-05, V2-10, V2-11, V2-13, V2-14 | V2-24, V2-28 | Not tested |
| V2-AC-IMPORT-01 | With a valid existing V1 snapshot, a guest session starts empty. After login, an import offer identifies the destination acco… | V2-07, V2-08, V2-14, V2-26 | V2-09, V2-21, V2-24, V2-26 | Not tested |
| V2-AC-IMPORT-02 | Import retry after network failure, lost acknowledgement or repeated submission creates at most one cloud list for the same a… | V2-07, V2-08, V2-14, V2-26 | V2-09, V2-21, V2-24, V2-26 | Not tested |
| V2-AC-IMPORT-03 | Given an imported list with no city/dates, viewing, toggling packed entries, adding/removing valid items and saving those edi… | V2-07, V2-08, V2-14, V2-26 | V2-09, V2-21, V2-24, V2-26 | Not tested |
| V2-AC-AUTH-01 | Valid email/password registration succeeds without email confirmation or sending a confirmation message. The user can access … | V2-10 | V2-21, V2-24, V2-28 | Not tested |
| V2-AC-AUTH-02 | Registration explains that initial V2 provides no forgotten-password recovery/reset. No recovery link, reset-email action or … | V2-10 | V2-21, V2-24, V2-28 | Not tested |
| V2-AC-AUTH-03 | Reloading the same browser restores a valid persistent SDK session. Without an authenticated session, guest generation and ch… | V2-10 | V2-21, V2-24, V2-28 | Not tested |
| V2-AC-AUTH-04 | If login or logout would discard unsaved work, canceling the warning preserves the draft and account context. Confirmed logou… | V2-10, V2-11, V2-12 | V2-21, V2-24, V2-28 | Not tested |
| V2-AC-AUTH-05 | With an expired session, protected mutations are not committed and the unsaved draft remains available in the current session… | V2-10, V2-11, V2-12 | V2-21, V2-24, V2-28 | Not tested |
| V2-AC-AUTH-06 | Login never uploads current in-memory guest work or old browser data automatically. Guest Save this list and legacy import ea… | V2-10, V2-11, V2-12, V2-14 | V2-21, V2-24, V2-28 | Not tested |
| V2-AC-LIST-01 | Saving a valid named list makes its acknowledged contents available after reload and in a second authenticated browser contex… | V2-07, V2-08, V2-12, V2-13, V2-14, V2-15, V2-16, V2-30 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-LIST-02 | Unsaved title/trip-detail edits remain drafts until Save. Neither editing nor saving those details changes existing checklist… | V2-17, V2-07, V2-08, V2-12, V2-13, V2-14, V2-15, V2-16, V2-30 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-LIST-03 | A valid checklist mutation starts an automatic save. Saved appears only after acknowledgement. A rejected/failed save display… | V2-07, V2-08, V2-12, V2-13, V2-14, V2-15, V2-16, V2-30 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-LIST-04 | Given two clients with revision N, after one successfully changes the list, a write using stale revision N is rejected withou… | V2-07, V2-08, V2-12, V2-13, V2-14, V2-15, V2-16, V2-30 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-LIST-05 | A user with 14 saved lists can create a fifteenth; with 15, further creation, duplication or import is rejected without parti… | V2-07, V2-08, V2-12, V2-13, V2-14, V2-15, V2-16, V2-30 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-LIST-06 | A resulting list with 200 entries is accepted; an operation that would produce 201 is rejected atomically without truncation … | V2-07, V2-08, V2-12, V2-13, V2-14, V2-15, V2-16, V2-30 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-LIST-07 | Trimmed titles of 1 and 100 characters are accepted; blank or 101-character titles are rejected without changing saved data. … | V2-07, V2-08, V2-12, V2-13, V2-14, V2-15, V2-16, V2-30 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-LIST-08 | Canceling deletion retains the list and its entries. Confirming a successful deletion removes that list and its child entries… | V2-07, V2-08, V2-12, V2-13, V2-14, V2-15, V2-16, V2-30 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-DUP-01 | Duplicating a saved edited list copies its saved trip fields and actual entries/quantities, preserves removals and recommenda… | V2-08, V2-15, V2-30 | V2-09, V2-24 | Not tested |
| V2-AC-DUP-02 | Before copying a source with unsaved changes, require saving or discarding those changes; cancellation creates no copy. Offer… | V2-08, V2-15, V2-30 | V2-09, V2-24 | Not tested |
| V2-AC-DUP-03 | Duplicating a completed season-only list retains its destination and actual checklist quantities but requires new start/end d… | V2-08, V2-15, V2-30 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-01 | A user can create a private template manually or from a saved checklist and add, remove or edit its item definitions. A check… | V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-02 | Applying a template during new-list creation combines its items with the new trip's recommendations and previews the result b… | V2-20, V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-03 | Applying a template to an existing generated list is unavailable. Editing the source template does not change a list already … | V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-04 | Creating a tenth template is allowed; creating an eleventh is rejected, including concurrent requests. A template containing … | V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-05 | Template item creation/editing rejects empty names, invalid categories, non-positive/fractional quantities and names duplicat… | V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-06 | Trimmed template titles of 1 and 100 characters are accepted; blank or 101-character titles are rejected without changing sto… | V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-07 | Saving a template with zero items is rejected; saving one valid item succeeds. An empty unsaved editing draft is allowed, but… | V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-08 | Canceling template deletion preserves the template and its child entries. Confirmed successful deletion removes both and free… | V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TPL-09 | For a list initially created using a template, changing inputs does not change its entries. The regeneration warning explains… | V2-07, V2-08, V2-16 | V2-09, V2-24 | Not tested |
| V2-AC-TRIP-01 | Saving a new authenticated list with no selected city, no start date or no end date is rejected with associated field errors … | V2-17, V2-18, V2-07, V2-08, V2-13, V2-15, V2-30 | V2-24 | Not tested |
| V2-AC-CITY-01 | Simulated search timeout, request failure and no matching results leave current trip-detail inputs intact, show an appropriat… | V2-18, V2-13 | V2-21, V2-24 | Not tested |
| V2-AC-TRIP-02 | A same-day range produces duration 1, June 10–12 produces 3, and June 1–30 produces 30. June 1–July 1 (31 days) and end-befor… | V2-17, V2-07, V2-08, V2-13, V2-15, V2-30 | V2-24 | Not tested |
| V2-AC-TRIP-06 | Authenticated generation succeeds with no selected trip type when other inputs are valid. Before any template merge, the outp… | V2-17, V2-07, V2-08, V2-13, V2-15, V2-30 | V2-24 | Not tested |
| V2-AC-WEATHER-01 | Complete usable coverage of all requested trip dates permits automatic classification under V2-AC-WEATHER-02. A missing date,… | V2-19, V2-13 | V2-21, V2-24 | Not tested |
| V2-AC-WEATHER-02 | With complete usable daily means, classify trip averages below 10°C as Cold, exactly 10°C through below 25°C as Mild, and exa… | V2-19, V2-13 | V2-21, V2-24 | Not tested |
| V2-AC-WEATHER-03 | With no saved unit preference, display Celsius and a labeled °C/°F switch. Show temperatures to one decimal place: 10°C displ… | V2-19, V2-13 | V2-21, V2-24 | Not tested |
| V2-AC-WEATHER-04 | With complete forecast-derived Hot weather, the user can select manual Cold and save it. Reloading or opening the list on ano… | V2-19, V2-12, V2-13 | V2-21, V2-24 | Not tested |
| V2-AC-LAUNDRY-01 | A 10-day trip with washing every 3 days generates 3 shirts, 3 sock pairs and 3 underwear sets; Hot uses Lightweight shirts wi… | V2-20, V2-07, V2-12, V2-13 | V2-24 | Not tested |
| V2-AC-LAUNDRY-02 | With laundry enabled, blank, nonnumeric, fractional, zero or negative wash intervals are rejected with a field error and no c… | V2-20, V2-07, V2-12, V2-13 | V2-24 | Not tested |
| V2-AC-LAUNDRY-03 | Custom and template quantities remain fixed when laundry changes. For a 10-day Mild trip with interval 3 and a matching templ… | V2-20, V2-07, V2-12, V2-13 | V2-24 | Not tested |
| V2-AC-TRIP-03 | For a selected destination timezone, a newly authored cloud trip starting yesterday is rejected without a saved record; a tri… | V2-17, V2-07, V2-08, V2-13, V2-15, V2-30 | V2-24 | Not tested |
| V2-AC-TRIP-04 | The next weekly cleanup after a trip ends in its destination timezone removes exact start/end dates and redundant structured … | V2-17, V2-07, V2-08, V2-13, V2-15, V2-30 | V2-24 | Not tested |
| V2-AC-TRIP-05 | Derive the retained season from the original start month and destination hemisphere using the mapping above. Northern June st… | V2-17, V2-07, V2-08, V2-13, V2-15, V2-30 | V2-24 | Not tested |
| V2-AC-TRIP-07 | Regenerating an existing completed season-only list first requires new valid upcoming dates using the selected destination ti… | V2-17, V2-07, V2-08, V2-13, V2-15, V2-30 | V2-24 | Not tested |
| V2-AC-SERVICE-01 | Document the selected free plans, US database region, relevant quotas/attribution/retention and isolated preview configuratio… | V2-03, V2-06, V2-18, V2-19, V2-08, V2-10, V2-25 | V2-24, V2-28, V2-29 | Not tested |
| V2-AC-SERVICE-02 | Before enabling public registration, verify confirmation is disabled and complete signup/login/logout with a non-team email i… | V2-03, V2-06, V2-18, V2-19, V2-08, V2-10, V2-25 | V2-24, V2-28, V2-29 | Not tested |
| V2-AC-PRIVACY-01 | Lists/templates remain accessible to their owner after trips end, with season conversion under V2-AC-TRIP-04 rather than whol… | V2-07, V2-08, V2-11, V2-30, V2-26 | V2-09, V2-21, V2-24, V2-26, V2-28 | Not tested |
| V2-AC-PRIVACY-02 | Account deletion without successful reauthentication or explicit confirmation is rejected without data deletion. Cancel prese… | V2-07, V2-08, V2-11, V2-30, V2-26 | V2-09, V2-21, V2-24, V2-26, V2-28 | Not tested |
| V2-AC-PRIVACY-03 | After season cleanup, submitting an older draft or altered payload containing removed trip dates cannot restore them or overw… | V2-07, V2-08, V2-11, V2-30, V2-26 | V2-09, V2-21, V2-24, V2-26, V2-28 | Not tested |
| V2-AC-UI-06 | An empty list has 0% suitcase fill; 1 of 3 entries packed shows 33%, 2 of 3 shows 67%, and all entries packed shows 100%. Unc… | V2-22 | V2-23, V2-24 | Not tested |
| V2-AC-UI-07 | Record and pass a release-candidate browser matrix for current/previous major desktop Chrome/Edge/Firefox/Safari and current … | V2-22 | V2-23, V2-24 | Not tested |
| V2-AC-UI-01 | Saved lists are ordered by most recent update first and display trip dates when present. Templates are ordered alphabetically… | V2-13, V2-16, V2-22 | V2-23, V2-24 | Not tested |
| V2-AC-TEXT-01 | After trimming, list and template title length is the number of Unicode code points, consistently in browser and database. A … | V2-07, V2-13, V2-15, V2-16, V2-22 | V2-24 | Not tested |
| V2-AC-UI-02 | City search results display the city, region and country when supplied by the provider, allowing similarly named cities to be… | V2-18, V2-13, V2-16, V2-22 | V2-23, V2-24 | Not tested |
| V2-AC-UI-03 | During list/template reads and city/weather lookups, show a textual loading status; on empty results show an explanation and … | V2-05, V2-18, V2-19, V2-13, V2-16, V2-22 | V2-23, V2-24 | Not tested |
| V2-AC-UI-04 | Display calendar dates using the browser locale while storing travel dates without a time-of-day. Verify two browser locales … | V2-05, V2-19, V2-13, V2-22 | V2-23, V2-24 | Not tested |
| V2-AC-UI-05 | Decorative transitions do not convey essential information. With reduced motion requested, disable movement/continuous animat… | V2-05, V2-19, V2-13, V2-22 | V2-23, V2-24 | Not tested |
| V2-AC-SECURITY-01 | With anonymous/A/B test sessions, no table/view/RPC/endpoint permits reading or changing another owner's lists, child items, … | V2-03, V2-04, V2-06, V2-07, V2-08, V2-11, V2-16, V2-30, V2-25 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-SECURITY-02 | Every user-owned table has RLS enabled; direct API routes cannot bypass revision checks, capacity limits, ownership or cleanu… | V2-03, V2-04, V2-06, V2-07, V2-08, V2-11, V2-16, V2-30, V2-25 | V2-09, V2-21, V2-24, V2-28 | Not tested |
| V2-AC-ACCESS-01 | Check WCAG 2.2 AA applicable criteria for forms/auth, city autocomplete, dialogs, status/error messages and checklist: labels… | V2-05, V2-10, V2-13, V2-16, V2-22 | V2-23, V2-24 | Not tested |
| V2-AC-RELIABILITY-01 | Inject timeout/network/429/5xx/malformed/out-of-order city/weather responses and failed/expired-session cloud requests. Reque… | V2-18, V2-19, V2-12, V2-30 | V2-21, V2-24 | Not tested |
| V2-AC-DEPLOY-01 | Source and specification/constitution/plan/tasks are maintained in GitHub. A fresh approved checkout can run documented insta… | V2-03, V2-06, V2-25, V2-26 | V2-24, V2-26, V2-28, V2-29 | Not tested |
| V2-AC-DEPLOY-02 | Before an authorized production push/merge, require passing relevant tests/check/build and reviewed AC evidence. An authorize… | V2-03, V2-25, V2-26 | V2-24, V2-26, V2-28, V2-29 | Not tested |
| V2-AC-DEPLOY-03 | In isolated staging, verify clean/populated schema migration, old/new frontend compatibility where supported, and frontend ro… | V2-03, V2-25, V2-26 | V2-24, V2-26, V2-28, V2-29 | Not tested |
## Historical identifier reconciliation

Current source had no definitions for AC-13–AC-16. Their V1 test/task references are preserved only as history: local distribution/privacy maps to V2-AC-GUEST-01–02, V2-AC-SECURITY-01–02 and V2-AC-DEPLOY-01; public URL/main auto-deploy/failure retention map to V2-AC-DEPLOY-01–03. No claim is made that the missing historical text was recovered or separately approved.

## Incremental release applicability

The [R1 criterion register](release-m3-criteria.md) accounts for all 79 approved IDs for the proposed through-M3 release. It is a release overlay; this full-V2 mapping and its machine-readable definitions/task dependencies remain unchanged. Only decorative suitcase scope is proposed deferred, not security/privacy/accessibility or required browser validation for shipped features.
