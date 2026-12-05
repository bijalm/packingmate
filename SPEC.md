# PackMate

## Feature: Smart Packing List Generator

### Overview

Help travelers prepare for their trips by generating personalized packing checklists based on trip duration, trip type and expected weather.

PackMate will be publicly accessible through a shareable website URL hosted on Vercel. Sharing the website URL gives others access to the application; it does not share a user's packing list.

### Inputs and Validation

- Trip duration: Required whole number between 1 and 30 days, inclusive.
- Trip type: Required selection of Beach, City, Hiking or Business.
- Expected weather: Required selection of Hot, Mild or Cold.
- Trim surrounding whitespace from duration input before validation. Reject empty, nonnumeric, fractional, zero, negative and out-of-range values.
- Invalid inputs display a descriptive error associated with the relevant field. Generation must not change the existing checklist or saved state when validation fails.

### Outputs

- A checklist grouped into Clothing, Footwear, Toiletries, Documents and Accessories. Empty categories may be hidden.
- Each entry displays its name, positive whole-number quantity and packed checkbox.
- Packing progress displayed as a whole-number percentage.

### Generation Rules

The generated list consists of the base items, the selected trip type's items and the selected weather's items below. Every generated entry starts unpacked. Every recommendation without an explicit quantity has quantity 1.

#### Base Items

| Item | Category | Quantity |
| --- | --- | --- |
| Shirts | Clothing | Trip duration in days |
| Socks (pairs) | Clothing | Trip duration in days |
| Underwear (sets) | Clothing | Trip duration in days |
| Toothbrush | Toiletries | 1 |
| Toothpaste | Toiletries | 1 |
| Travel documents | Documents | 1 |
| Phone charger | Accessories | 1 |

#### Trip Type Items

| Trip type | Item | Category |
| --- | --- | --- |
| Beach | Swimsuit | Clothing |
| City | Comfortable walking shoes | Footwear |
| Hiking | Hiking shoes | Footwear |
| Hiking | Reusable water bottle | Accessories |
| Business | Formal outfit | Clothing |

#### Weather Rules

| Weather | Rule | Category |
| --- | --- | --- |
| Hot | Replace Shirts with Lightweight shirts, retaining the daily quantity | Clothing |
| Hot | Add Sunscreen | Toiletries |
| Mild | Add Light jacket | Clothing |
| Cold | Add Warm coat | Clothing |
| Cold | Add Gloves (pair) | Clothing |

Weather additions do not replace other base or trip type items. For example, a formal outfit is additional to the daily shirts, socks and underwear. Hot weather produces only Lightweight shirts, with no separate Shirts entry.

### Checklist Editing and Progress

- One checkbox applies to an entire entry: checking an entry with quantity 7 marks all 7 units packed. Partial quantities are not supported.
- Users can add custom items with a name, one of the five categories and a positive whole-number quantity. The quantity defaults to 1; name and category are required. Custom items start unpacked.
- Custom item creation becomes available after the first successful generation and remains available if all entries are removed.
- Trim surrounding whitespace from custom names before saving. Reject names that are empty after trimming.
- Reject a custom item if its trimmed name matches any current entry's trimmed name, ignoring letter case, regardless of category. Show a field error and leave the checklist unchanged.
- Reject missing categories and empty, nonnumeric, fractional, zero or negative custom quantities with a field error and no checklist change.
- Generated lists must also contain no duplicate names under the same normalization rule. A recommendation applicable through more than one rule produces one entry, without adding its quantities together.
- Users can remove any entry, including a generated essential item. Removed entries do not reappear until the list is generated again.
- Editing existing names, categories or quantities is out of scope; users may remove an item and add a replacement.
- Progress = packed entry count / total entry count * 100, rounded to the nearest whole number (half rounds up). Quantities do not weight progress. An empty list displays 0%.
- Recalculate progress after adding, removing, checking, unchecking or generating items.

### Generation and Replacement Flow

- Changing trip inputs does not change the current checklist. Generate uses the current validated inputs.
- The first successful generation creates a checklist without replacement confirmation.
- Once a checklist has been generated, Generate requires confirmation before replacing it, even if its inputs are unchanged or all its entries have been removed.
- Confirmation warns that custom items, removals and packed states will be discarded.
- Confirming replaces the entire checklist using the current inputs and resets all entries to unpacked.
- Cancelling leaves the checklist and its packed states unchanged; the edited input values remain available for a later attempt.

### Persistence

- Store one current packing state in browser local storage, independently for each browser profile, device and website origin. Packing lists and packed states are not uploaded to GitHub, Vercel or any application service. Synchronization across browsers or devices is not required.
- People using the same browser profile and website origin share that local state; there is no user identity or account-based separation. Separate browser profiles or devices have independent state.
- Local development, preview URLs and the production website have separate storage when their origins differ. Sharing a URL does not transfer saved state. Clearing browser storage removes the saved list.
- Save valid trip input changes and each successful checklist mutation. Invalid input drafts are not saved; previously saved valid values remain.
- Store the inputs used to generate the checklist separately from the current form inputs so changing inputs or cancelling replacement does not misrepresent the existing list.
- After refresh, restore saved inputs, generated checklist, custom entries, removals and packed states. Derive progress from the restored items.
- With no saved state, show blank required trip inputs, no checklist and 0% progress.
- If saved data is malformed or uses an unsupported schema version, ignore it and show the initial empty state. If local storage cannot be read or written, allow use for the current session and display a message that changes cannot be saved.

### Technical Constraints and Deployment

- Maintain application source code and SPEC.md together in a GitHub repository, with main as the production branch.
- Host the application as a lightweight static website on Vercel, accessible to visitors through a public HTTPS URL without sign-in.
- Connect the GitHub repository to Vercel. Each push to main must automatically trigger a production deployment without a separate manual deployment step. A successful deployment updates the production URL; a failed deployment must leave the last successful production deployment available.
- All packing generation, validation, editing and progress calculation must run in the browser. No application backend, serverless functions, database or paid APIs are required.
- Use browser local storage for persistence and bundle the assets needed by the application. No external API calls are required for application functionality.
- Keep local development supported through a static HTTP server, without requiring GitHub or Vercel access to run the application locally.
- Public hosting and deployment use GitHub and Vercel; these are delivery services, not application data stores. The shareable production URL remains the same across successful deployments.

### Acceptance Criteria

- AC-01: Duration values 1 and 30 are accepted. Empty input, text, 0, -1, 1.5 and 31 are rejected. Missing trip type or weather is rejected. Each invalid field has an associated error, and no list is generated or replaced.
- AC-02: Every newly generated checklist contains all seven base entries, with Shirts replaced by Lightweight shirts for Hot weather, and categories and quantities matching the generation tables.
- AC-03: A 3-day trip produces 3 shirts (or lightweight shirts), 3 pairs of socks and 3 sets of underwear. A 1-day or 30-day trip produces the corresponding daily quantities.
- AC-04: Each trip type produces exactly its additions from the trip type table; the other trip types' additions are absent.
- AC-05: Each weather selection applies exactly its weather rules. Hot weather contains Lightweight shirts and Sunscreen, with no separate Shirts entry. Mild includes Light jacket; Cold includes Warm coat and Gloves (pair).
- AC-06: Checking and unchecking any entry updates its packed state for its entire quantity and recalculates progress.
- AC-07: Adding a valid custom item displays its trimmed name, chosen category, quantity and unchecked state. Empty names, case-insensitive duplicates, missing categories and invalid quantities are rejected without changing the list. Any entry can be removed.
- AC-08: With 1 of 3 entries packed, progress is 33%; with 2 of 3, it is 67%. Adding an unpacked fourth entry to the latter list produces 50%. An empty list is 0%, and all entries packed is 100%, regardless of quantities.
- AC-09: Refresh restores the saved form values and checklist, including custom items, removals and packed states, and displays the correctly recalculated progress on the same browser/device.
- AC-10: At viewport widths of 320px and 1280px, the page has no horizontal scrolling and all inputs, item names, quantities, checkboxes and actions remain visible or reachable through vertical scrolling. All controls have accessible labels and are operable by keyboard with a visible focus indicator.
- AC-11: Input changes alone leave the checklist unchanged. Generating a replacement prompts for confirmation. Cancel preserves the list; confirm discards all previous edits and packed states and generates the exact recommendations for the current inputs.
- AC-12: Malformed or unsupported saved state loads the initial empty state without a crash. Unavailable storage shows a persistence message while generation and checklist editing continue to work for the session.
- AC-13: Opening the production HTTPS URL in a browser without a GitHub or Vercel login loads PackMate and allows generation, editing and progress tracking.
- AC-14: Given two separate browser profiles using the same production URL, creating or changing a checklist in one does not change the other. Refresh restores each profile's own saved state. Sharing that URL with a fresh profile opens the initial empty state rather than the sender's checklist.
- AC-15: The GitHub repository contains both source code and SPEC.md. Pushing a valid visible change to main automatically triggers a Vercel production deployment, and the change appears at the existing production URL after successful deployment without a manual deploy action. If a deployment fails, the last successful production site remains available.
- AC-16: Generation, validation, checklist editing and progress calculation operate without backend endpoints, a database or paid API credentials. These actions do not send trip inputs, checklist contents or packed states over the network. The same functionality runs locally through a static HTTP server.

### Suggested Data Schema

Persist a single state object; recommendation tables can remain static application data. Do not persist progress separately.

| Entity | Field | Type and constraints |
| --- | --- | --- |
| PackingState | schemaVersion | Integer; initially 1 |
| PackingState | formInputs | TripInputs; each field may be null before it has a valid value |
| PackingState | generatedFor | Complete TripInputs or null; null means no list has been generated yet |
| PackingState | items | Array of PackingItem; initially empty |
| TripInputs | durationDays | Integer, 1 through 30 |
| TripInputs | tripType | Beach, City, Hiking or Business |
| TripInputs | weather | Hot, Mild or Cold |
| PackingItem | id | Unique string within the saved state |
| PackingItem | name | Nonempty trimmed string; unique across current items ignoring letter case |
| PackingItem | category | Clothing, Footwear, Toiletries, Documents or Accessories |
| PackingItem | quantity | Positive integer |
| PackingItem | isPacked | Boolean; initially false |
| PackingItem | source | generated or custom |
| PackingItem | recommendationKey | Stable recommendation identifier for generated items; null for custom items |

Use the same recommendation key for Shirts and its Lightweight shirts variant. Keep generatedFor populated even when every entry is removed, so subsequent generation still requires replacement confirmation.

### Out of Scope

- User accounts and authentication.
- Real-time weather integration.
- AI-generated recommendations.
- Multiple saved trips.
- Cloud storage of trip inputs, packing lists or packed states; GitHub source hosting and Vercel static hosting are in scope.
- Sharing individual packing lists, collaborative editing and synchronization across users, browsers or devices.
- Application backends, serverless functions, databases and paid API integrations.
