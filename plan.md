# PackingMate V2 Technical Plan

**Reconciled baseline: 6 December 2026.** Product decisions are complete in [SPEC.md](SPEC.md). [constitution.md](constitution.md) supplies project principles and [tasks.md](tasks.md) orders implementation. The owner approved M1's tests and authorized continuing the remaining development tasks with verified dependencies. Main merge/push, hosted changes and production deployment retain the explicit release gates in tasks.md. Milestone results and manual boundaries are recorded in [docs/acceptance-v2.md](docs/acceptance-v2.md).

## 1. Architecture decision and current baseline

The frozen V1 baseline is static HTML/CSS/ES modules in public/. domain.js contains pure recommendation/validation/progress logic; app.js controls DOM and native dialogs; storage.js validates one schema-v1 packmate.state snapshot. Node's built-in tests cover 36 recommendation combinations plus controller/storage/static checks. Controller doubles are not browser evidence. Its original Vercel configuration published public/.

M1 implements the React/Vite shell, extracted pure rules/date contracts and volatile guest flow in src/. Vite copies only static/ and builds dist/; public/ remains outside the shipped application for historical regression. The local Vercel build configuration targets dist/, but no remote project or deployment has been changed. Exact runtime/tool versions and license review are in package-lock.json and [dependency notices](docs/third-party-notices.md). Authentication, database/provider integrations and subsequent milestones remain unimplemented.

Target: React + Vite using JavaScript, a small client router, plain CSS, Supabase JS Auth and private Postgres RPCs, keyless Open-Meteo provider adapters and one narrow Supabase Edge Function for account deletion. Supabase Cron performs weekly cleanup. Guests use memory only. No application server/ORM/global state package/realtime subscriptions/service worker/file storage/AI/email service is required.

```text
Vercel static dist -> React pages + accessible shared components
                     pure domain: validation/dates/rules/weather/laundry/progress
                     guest repository -> volatile memory only
                     authenticated repository -> Supabase SDK + Auth session
                       -> owner-authorized transactional read/write RPCs
                       -> RLS-protected Postgres tables and constraints
                     provider adapters -> Open-Meteo city/forecast HTTPS
Supabase Cron -> idempotent date cleanup (weekly, catch-up at read boundary)
Supabase Edge Function -> verified password reauthentication + own-account deletion
```

| Choice | Trade-off / decision |
| --- | --- |
| Vanilla JavaScript UI | Lowest dependencies, but routes, auth transitions and async save lifecycles require growing manual coordination. Retain its pure domain logic, migrate UI. |
| React/Vite with JavaScript | Approved balance: component lifecycles, reusable forms/status, bounded 3D compatibility and static hosting. Add build/dependency maintenance; avoid simultaneous TypeScript/SSR conversion. |
| Next.js/server sessions | Could offer HttpOnly cookies but adds server/cookie/CSRF boundaries without a stated rendering need. Not selected; SDK JavaScript-readable persistent sessions are an explicitly accepted trade-off. |

Use small modules, two spaces/single quotes/semicolons/const, JSDoc contracts and runtime validation. Proposed paths: src/domain/, src/auth/, src/data/{memory,supabase,legacy}/, src/services/, src/pages/, src/components/, src/styles/; supabase/{migrations,functions}/, test/ and e2e/. V1 code stays untouched through M0. Fixtures preserve behavior before moving modules.

## 2. Services, configuration and cost boundary

Personal/non-commercial use; approved free services are Vercel Hobby, Supabase Free (Auth/Postgres/Cron/one deletion function) and Open-Meteo geocoding/forecast. US database region, West Coast preferred if offered. No domains, Resend, SMTP, paid upgrades/overages/premium assets. Recheck quotas/eligibility/retention at setup and release; respect manual fallback on exhausted services, never silently upgrade.

Supabase Free can pause after inactivity; weekly cleanup excludes outages/pauses and must catch up before affected data is served. Its listed free database/egress/project allowances are finite; local containers plus one isolated staging/test project avoid paid branching. Do not send private packing contents/email/tokens to weather providers. Disclose email identifiers and account/list storage, coordinate/date requests, and actual provider retention. No zero-provider-copy or backup-retention guarantee.

[Supabase pricing](https://supabase.com/pricing), [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Open-Meteo terms/limits](https://open-meteo.com/en/pricing) were checked during clarification; revalidation is a setup/release task, not missing product approval.

M1 pins Node 22.23.5 and compatible stable tooling in the lockfile; use Node 22 locally/CI/Vercel. This satisfies Vite's Node 22.12 minimum in the reviewed [Vite guide](https://vite.dev/guide/). M0's installed Node 24 baseline is reported separately. Later dependency upgrades require compatibility, license and advisory review.

Client configuration: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY only. Example file contains placeholders; ignore actual .env* except .env.example. Admin/service-role keys belong only to local admin tests/isolated server secrets. Missing cloud config disables cloud clearly while guest packing works. Keep preview/test/prod credentials and synthetic users separate; no source/tests/docs/secrets in dist.

README.md documents the implemented npm ci, npm run dev, npm test, npm run check, npm run test:e2e, npm run build and npm run preview commands. Add npm run test:integration with the database milestone; it does not exist in M1. Core tests need no production credentials/live APIs; local Supabase will need CLI/container runtime.

## 3. Authentication and account lifecycle

Email address is the username for managed Supabase password registration/login/logout; Confirm Email disabled. No proof of email ownership claimed. No social login, arbitrary username adapter, custom credential table, confirmation/recovery messages or recovery routes. Registration discloses forgotten-password loss of access. Apply configured managed password policy, auth rate limits and accessible/password-manager fields; test known valid/invalid credentials against isolated Auth configuration.

Persist sessions through SDK, never copy tokens into packing state/logs. Observe auth refresh/expiry; clear account UI/caches and abort/ignore late results on logout/account switch. Use an auth epoch so responses from A cannot populate B. Prompt before transitions discard unsaved work; cancel preserves context. Retain expired-session drafts only in memory and only permit same-account recovery. No offline persistent authenticated cache or auto replay to another owner. Explicitly retain current guest draft across in-app login without browser packing snapshots; no upload before Save this list.

Account deletion uses one narrow server-side endpoint: require live verified session, current password reauthentication and explicit confirmation, derive owner from server-verified identity, delete that account and cascaded owned data. Never accept a submitted owner ID as authority or expose admin key to browser. Do not assume client 'recently reauthenticated' flags suffice. Use non-logging HTTPS request handling, throttle abuse and return honest failure state. Deny old tokens through live-account ownership checks after deletion; never announce deletion complete until all required active records/account are gone. Test retries/partial provider failures to avoid orphan disclosure.

Browser SDK storage trade-off is mitigated with safe text rendering, tested restrictive CSP, no arbitrary HTML/scripts, maintained locked dependencies and secret scans. No cookie session architecture is introduced. [Auth configuration](https://supabase.com/docs/guides/auth/general-configuration), [password Auth](https://supabase.com/docs/guides/auth/passwords), [user deletion semantics](https://supabase.com/docs/guides/auth/managing-user-data).

## 4. Database schema and invariants

Supabase auth.users is the identity root; no password/profile table. UUIDs globally identify cloud records; generated recommendation keys are stable rule identities, not primary keys. Progress/fill are derived, not stored.

| Table | Fields / relationships |
| --- | --- |
| packing_lists | id; immutable owner_id -> auth.users cascade; title; destination provider ID/name/country/region/lat/lon/IANA timezone; nullable calendar start/end; retained duration; optional season; lifecycle distinguishing dated/season-only/legacy; schema-versioned current trip inputs and generated context; generation marker; revision; created/updated UTC timestamps. |
| packing_items | id; immutable list_id -> packing_lists cascade; name; authoritative normalized name key; category; positive safe-integer quantity; is_packed; generated/custom source; nullable recommendation_key; position. Unique list/name key, max 200. Template user definitions materialize as custom, no live template link. |
| templates | id; immutable owner_id -> auth.users cascade; title; revision and timestamps. Max 10/owner; no dates/progress. |
| template_items | id; immutable template_id -> templates cascade; name/name key; category; positive safe-integer fixed quantity; position. Unique parent/name key; 1–200 at successful commit. |
| import_receipts | owner_id -> auth.users cascade plus stable legacy snapshot digest/import key (unique pair), nullable resulting list_id -> packing_lists SET NULL, success marker. Minimal metadata, no copied packing contents. Durable idempotency/suppressed reoffer even after imported list deletion; private to owner, removed on account deletion. |

The extra receipt table implements the approved one-time import requirement, not a new feature/history system. All five owner-owned tables require RLS; no Storage buckets or binary uploads.

Enforce max 15 lists/account, title 1–100 Unicode code points after trimming (duplicates allowed), coordinates/timezone validity, enum/category checks and safe-integer quantity/intervals in trusted write boundaries. Use owner-level locks for capacity and parent locks/revisions for atomic child edits, replacement, import/copy and template saves. Template minimum must not be bypassable by direct child deletion. Validate nullable dates by operation: newly supplied trip dates must be resolved/upcoming/inclusive 1–30; unchanged historical/legacy metadata does not block routine checklist/title saves.

Use separate current details/generated context so item autosave cannot commit unsaved trip changes; copied quantities and guest imports retain truthful generation context. Redact expired exact dates from both contexts/forecast coverage metadata even if current dates were later changed; retain duration/non-date rules and mark date provenance unavailable. Never derive removed dates from timestamps/season. Season-only/current future state can be represented distinctly from the old generated context.

Normalize trim/case consistently with V1's name contract, without accent folding/internal-space collapse. Database is authoritative; choose and verify a compatible Unicode casing/whitespace helper/collation in M2 against frozen Unicode contracts, including non-ASCII cases. It is an implementation verification task, not permission to change duplicate semantics. Index owner/parent/receipt lookup and dashboard order; avoid speculative indexes.

## 5. RLS, trusted API and atomic concurrency

Legacy eligibility amendment approved after M1: any schema-v1 snapshot with no generation history and no checklist items is a form-only draft (blank or partially filled), not an importable packing list. Leave its original bytes untouched without an offer/cloud record. A previously generated list emptied by its owner remains eligible. Apply this at both authenticated import offer and trusted transaction boundaries.

RLS is enabled as tables are created; anon has no private data grants. For parent records and receipts, authenticated owner must match auth.uid() and a live auth.users account; child policies require the same authorization through the parent. Apply old/new ownership checks, prohibit owner/parent reassignment, test SELECT/INSERT/UPDATE/DELETE and nested children. No admin token is evidence of RLS safety.

Do not expose unrestricted direct table reads/writes to browser roles: otherwise stale clients can bypass expected revisions/limits, and raw date reads can bypass missed-cleanup catch-up. Browser uses narrow allowlisted RPCs for private reads and writes. Revoke table DML/SELECT and default PUBLIC function execution from anon/authenticated where bypass is possible. Keep owner-scoped RLS as defense in depth and verify policies with restricted test roles; direct anonymous/A/B table calls must fail rather than leak data.

Use SECURITY INVOKER for helpers that need no privilege elevation. Grant the necessary authenticated RPC EXECUTE only; mutating/read-and-cleanup entrypoints can use narrowly scoped SECURITY DEFINER with locked search_path, schema-qualified relations, fixed operations, no arbitrary SQL, and explicit auth.uid()/live-account/source/target checks on every call. Document/test definer-owner RLS bypass instead of assuming RLS protects a privileged body. This small database privilege boundary is justified by the approved direct-API security and revision/cleanup requirements. Server admin access stays exclusive to own-account deletion. [Database function security](https://supabase.com/docs/guides/database/functions), [RLS guidance](https://supabase.com/docs/guides/database/postgres/row-level-security).

Define trusted contracts for list reads, create/save details/item mutation/regeneration/delete, duplicate, template CRUD/application and import. Every mutation locks, validates expected revision, increments parent revision including child changes, and commits fully or rolls back. Creation/import have idempotency identifiers; deterministic retry must not duplicate completed operations. Serialize same-client writes and never mark newer edits Saved from an older acknowledgement. Failed/conflicting writes retain in-memory drafts; explicit warned reload is the only discard, no merge/last-write-wins.

For source copies check a consistent saved source snapshot and authorize both source and target. Import inserts receipt and full list in one transaction. Account/list/template capacity must hold under concurrent requests, including direct RPC calls. Cover stale/forged payloads and race with cleanup/regeneration in M2 tests before cloud UI.

## 6. Pure trip, weather, laundry and template pipeline

Guest: original duration 1–30, required type/manual weather, one in-memory list; no laundry/date/search burden. Authenticated: resolved selected city, inclusive start/end dates, upcoming start in destination time, optional zero/one existing type. Calculate calendar difference +1 without elapsed milliseconds/DST drift. Legacy ordinary edits may retain missing fields; regeneration/copy must supply valid trip fields. Completed original regeneration also requires new valid dates plus confirmation; no old-date reconstruction.

Pipeline: validate context -> derive duration -> resolve effective weather -> generate existing base/type/weather recommendations -> reduce normal daily clothing for laundry -> normalized-name dedup -> initial-template merge -> check 200-entry limit -> preview/save or confirm replacement. No semantic name aliases: template Shirts and Hot Lightweight shirts remain distinct; an exact normalized-name collision takes template category/quantity, never sums. Subsequent replacement excludes any template/custom modifications and resets packed state. Duplicate/current-guest transfer/legacy import copy actual items instead of running this pipeline.

Laundry enabled requires positive whole-number interval; normal shirts/socks/underwear min(duration, interval), no spare or drying allowance; all other generated/custom/fixed-template quantities unchanged. Save settings explicitly; input changes do not regenerate. Keep arithmetic/date/laundry/weather/template merge pure and independently testable.

Open-Meteo city adapter: selected provider ID/coordinates/timezone, disambiguated city/region/country labels; no arbitrary text fallback. Search failure/no results preserves current draft, explains and offers retry; unresolved city blocks new cloud Save. Guest remains usable. Forecast up to the provider's actual supported horizon (currently up to 16 days); inspect returned dates/nulls rather than request bounds. Every trip day must have finite daily mean data; otherwise whole-trip manual category, no extrapolation/seasonal estimate/historical-as-forecast.

Average daily mean Celsius, unrounded: <10 Cold, 10–<25 Mild, >=25 Hot. Manual choice always available, explicitly saved with source/category and retained until Use forecast. Forecast/unit refresh alone never changes manual settings/items. Temperature display: Celsius default, one decimal, convert F=C*9/5+32; browser-only unit preference with session fallback if denied. No account profile preference.

Technical tuning (not new product options): 300 ms search debounce after three characters; eight-second attempt timeout; at most one transient network/5xx retry with backoff; bounded Retry-After handling without retry loops; cancel/ignore superseded queries. Keep bounded in-memory search cache; forecast fresh up to one hour, labeled with provenance/coverage until date cleanup removes exact dates. Do not serve a stale or mismatched forecast as complete automatic weather; offer manual fallback. Values can be tuned in implementation without changing category/coverage rules; fixture-driven tests assert the chosen bounds. [Geocoding](https://open-meteo.com/en/docs/geocoding-api), [forecast](https://open-meteo.com/en/docs), [terms](https://open-meteo.com/en/pricing).

## 7. Weekly date removal and privacy retention

At trip completion retain lists/items/progress/duration; next weekly Supabase Cron transaction computes the starting season and removes exact dates plus redundant snapshots/coverage fields. Normal-service maximum lag seven days, failures/outages/pauses explicitly excepted. Northern/equator mapping Dec–Feb Winter, Mar–May Spring, Jun–Aug Summer, Sep–Nov Fall; south reversed. No regional wet/dry labels, no date/season year retention requirement added.

Read RPC performs due catch-up if a weekly run was missed before returning affected lists; direct raw-date reads remain revoked. Catch-up failure withholds affected data rather than exposing expired exact dates. Job/read cleanup is idempotent, owner-scoped when called by user RPC, privileges narrowly bounded when run by scheduler; compare destination-local dates. Increment revision and reject stale writes that restore redacted dates. Only an explicit approved new-trip Save/regeneration/duplication may introduce newly supplied future dates. Weekly slot is deployment tuning, no additional paid scheduler. [Supabase Cron](https://supabase.com/docs/guides/cron).

Account retention/deletion follows approved privacy criteria. No export/application backup/restore or trash. If a provider/operator restore ever occurs, keep affected access disabled until deleted identities/records and expired dates can be safely reconciled against trustworthy deletion state. If deletion history cannot be verified, do not serve that restored data. Test synthetic fixtures only; do not build an external backup or deletion-history product. This conditional safeguard is a manual incident gate, not a promised restore service or 30-day retention commitment.

## 8. Pages, suitcase and design resources

Routes: / guest, /register and /login, /lists, /lists/new, /lists/:id, /templates and /templates/:id, /account privacy/logout/delete. No recovery/callback routes. Shared navigation preserves drafts or uses approved warned transition. Generic inaccessible-ID states reveal no owner metadata; SPA deep-link refresh works. Current browser-locale calendar dates do not shift across timezones.

Use readable travel palette/type, compact cards/forms and clear states. Lists sort updated descending, templates alphabetically. One decorative suitcase fills from the same rounded entry-based percentage as numeric progress (0/33/67/100), including decreases from add/remove/uncheck. No physics/quantity capacity/per-item model requirements. SVG/CSS depth baseline and static fallback; one lazy bounded 3D enhancement only if justified by licensed compatible component. It cannot block checklist loading/control use. Reduced motion gives updated static fill; hide redundant graphic from accessibility tree, retain counts/percentage/status announcements and keyboard controls. Stop hidden/unmounted animation and dispose GPU resources.

WCAG 2.2 AA target; labels/errors/focus/dialogs/autocomplete/status/password managers, 320/1280, zoom/reflow/touch and reduced motion. Test current/previous major desktop Chrome/Edge/Firefox/Safari and current mobile Safari/Chrome, recording actual versions. Automated axe plus manual keyboard/screen reader/contrast/zoom are required later; M0 does not claim browser compliance.

### Verified design resources and compatibility

These checks describe upstream sources reviewed on 5 December 2026, not installed or approved package versions. Pin an exact release/commit and review its own license, assets, transitive dependencies and advisories before adoption; moving upstream branches are not reproducible dependencies.

| Resource | License and dependencies verified | Recommendation |
| --- | --- | --- |
| [Impeccable](https://github.com/pbakaus/impeccable) | [Apache-2.0](https://github.com/pbakaus/impeccable/blob/main/LICENSE); design-agent guidance/tooling rather than a browser UI library. Current [manifest](https://github.com/pbakaus/impeccable/blob/main/package.json) lists Node >=18.19. | Use its design/accessibility review guidance after approval; no runtime dependency or CLI installation needed for this plan. Preserve applicable notices if redistributing material. |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | [MIT](https://github.com/Leonxlnx/taste-skill/blob/main/LICENSE); agent design guidance, not a required component runtime. | Use as design reference; do not treat suggested libraries/fonts as automatically approved or licensed. No browser compatibility impact from reading guidance. |
| [ThreeUI Community](https://github.com/MengTo/threeui) | [MIT code](https://github.com/MengTo/threeui/blob/main/LICENSE). Manifest version 1.2.0 declares React/React DOM >=18 <20 and Three.js >=0.149 <1 peers; also depends on aliases for Three.js 0.128 and 0.165. | React 19 is within its declared range, but whole-library adoption adds multiple runtimes. Evaluate one Community component in isolation; compile/render test its actual export, CSS and bundle before selecting it. No blanket compatibility claim. |
| ThreeUI media/fonts | [Asset notes](https://github.com/MengTo/threeui/blob/main/ASSET-LICENSES.md) distinguish included MIT assets, SIL OFL 1.1 fonts, and external catalog media not covered by repository MIT. Some scenes reference CDN libraries/remote media; Pro/Beta sources are excluded. | Audit the exact scene and [font notices](https://github.com/MengTo/threeui/blob/main/FONT-LICENSES.md); bundle permitted assets locally and retain notices. Do not copy thumbnails, videos or premium examples assuming the code license covers them. |
| [Three.js](https://github.com/mrdoob/three.js) | [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE); WebGL-based rendering can live inside an isolated React lifecycle. | If no suitable lightweight Community component survives review, use one small original scene with one pinned runtime and existing SVG fallback. Dispose GPU resources on unmount; do not add React Three Fiber/Drei unless justified separately. |

React, Vite, React Router and Supabase JS are MIT-licensed in their upstream repositories: [React license](https://github.com/facebook/react/blob/main/LICENSE), [Vite license](https://github.com/vitejs/vite/blob/main/LICENSE), [router license](https://github.com/remix-run/react-router/blob/main/LICENSE.md), [SDK license](https://github.com/supabase/supabase-js/blob/master/LICENSE). Use the router's simple client mode, not its full server framework. Record exact versions/SPDX identifiers/attribution in a third-party notice inventory, including any future fonts, icons, models and textures. Avoid unneeded animation/UI kits; CSS and native controls are the default.


## 9. Legacy migration and baseline fixtures

Memory-only guests never read/write old packmate.state. After authentication the legacy adapter may inspect it for consent-based import. Preserve original bytes, validate schema-v1, and copy actual removals/custom/packed state plus input snapshots with new UUIDs. Never truncate over-limit entries, upload/delete automatically or create a new guest persistent format. Old unknown/invalid bytes remain untouched. Durable owner/snapshot receipt makes network/ack retries idempotent and suppresses repeated offers; deletion of an imported list does not erase its receipt. Unit preference and Auth persistence are separate.

Imported missing city/dates do not block ordinary saves. Before generating/copying require valid new fields; new volatile guest Save already requires these fields. Frozen M0 fixtures include original empty/edited/generated-empty/invalid snapshots and all 36 recommendations, with source commit/hashes. They capture V1 behavior rather than asserting unchanged V2 storage. Preserve old task history verbatim; legacy AC-13–16 references remain historical only.

## 10. Test and release strategy

Keep Node domain runner and fixture validation; add locked React integration and Playwright harnesses in M1, isolated Supabase integration tests in M2. Unit fixtures cover math/normalization/collisions/template/laundry/date/weather. API tests use anon/A/B, direct unauthorized paths, allowed RPCs, parent-child operations, all five tables, capacities, revisions, concurrency, account deletion and cleanup. Failure tests cover no-network/429/malformed/stale payload, save uncertainty and no wrong-account replay. Real browser tests cover guest reset, saved reload/multi-context, templates/copies/import, auth/no-email, keyboard/dialogs/motion/viewport and package fallback.

Security/licensing review precedes dependency adoption; commit lockfile, check advisories, preserve notices for code/fonts/models/media. CI runs unit/check/build and isolated integration/browser checks. Require reviewed evidence before authorized main merge; if repository settings cannot enforce required checks, use documented manual gate rather than assume Vercel waits for outside CI. Vercel unit/check/build failure must block candidate publication.

Configure Vite dist, supported Node and SPA rewrite that excludes assets/any intended API. Publish only intended assets over HTTPS. GitHub main triggers Vercel auto deploy once connected, but no main push/merge/production migration/deploy is authorized by M0. Test local/preview first; use synthetic staging, live config/licensing/region/quota/retention review, release candidate AC evidence and owner go/no-go. Authorize controlled automatic/failed-build/rollback verification separately and record commit/schema/deployment/URL. No artificial production outage or destructive rollback.

Use additive versioned migrations and forward fixes. Test old/new frontend compatibility and schema upgrades with populated fixtures; frontend rollback never implies SQL rollback. Block unsafe destructive migration; no application backup/export service. Preserve previous successful deployment on failed build. Account/provider incident safeguards do not relax deletion requirements.

## 11. Implementation order and effort

After V2-11 implementation and its core/integration/focused browser tests, the owner directed “go on to the next section” despite the reported full-browser environment blocker. Proceed with M3 implementation in dependency order against implemented contracts; keep verification partial until deferred browser and all required acceptance checks pass. This is an implementation-sequencing exception, with no product/security criterion or release approval waived. Never mark a dependent task verified while its prerequisite verification remains open.

Local M2 implementation notes: the five-table schema is accessed through the authenticated `packmate_api(action,payload)` RPC with owner identity derived from the live session. Direct browser table reads/writes remain revoked. Current details, generated context and actual items remain separate. Migrations are additive, with frozen Unicode 17 normalization shared by client and database to avoid platform casing differences. Revision/capacity locks and catch-up cleanup are exercised before cloud screens. The SDK is lazy-loaded through `src/auth/client.js`; `src/auth/session.js` owns volatile account-bound drafts/epochs and managed identity verification. A shared AuthForm supplies registration/login without duplicating credential handling. Core guest/provider browser tests and real local-Auth browser tests run sequentially on separate configs; the latter passes publishable local configuration in memory and retains no credential-bearing traces. Production CSP origins and hosted service settings remain release configuration checks.

See tasks.md for exact DAG. M0 reconciles requirements/fixtures/evidence only. M1 establishes React/Vite, memory-only domain/guest UI and shared pure date/type rules. M2 establishes isolated provider adapters/weather/laundry contracts, complete schema/transactional security and Auth/account deletion. M3 builds cloud list screens, legacy/current-guest transfer, copies and fixed templates using those contracts. M4 completes scheduler/lifecycle UI and integrated failures. M5 finishes suitcase/design/accessibility and full AC regression. M6 validates CI/preview/migrations and, only with authorization, release/production/auto-deployment evidence.

Estimated one familiar developer: 20–32 focused engineering days (160–256 hours, approximately 4–7 working weeks). This includes tests, migration/lifecycle/security effort, UI and documentation; it is not a delivery promise. Owner/service setup access and manual browser/release review add elapsed time. No export/backup/social login/email recovery/collaboration scope. Exact dependency versions and operational settings are implementation choices verified in their tasks, not unresolved product decisions.

## 12. Proposed R1 incremental release

See [R1 release plan](docs/release-m3.md) and [criterion register](docs/release-m3-criteria.md). M1-M3 are a functional slice, not an independent release gate. R1 needs minimum weekly-retention work from V2-30, locale-date correction, exact-origin CSP/hosted configuration and release-applicable failure, security, accessibility/browser, migration/recovery and review/deployment evidence from V2-21/23-29. Decorative V2-22 suitcase/3D work is proposed deferred only from R1. Existing full-V2 tasks and their dependency graph remain unchanged; scoped R1 evidence does not mark those entire tasks complete. No implementation or hosted action is authorized by this assessment. Follow the R1 checklist in tasks.md before requesting production approval.

### R1 hardening implementation notes

Owner authorization now covers only through-M3 release blockers. Date-only dashboard rendering uses Intl with a fixed UTC formatting zone and the browser locale; persisted dates remain calendar strings. Migration 010 reuses owner-locking cleanup from migration 004 in an administrator-only all-owner function and pg_cron weekly job; browser/service-role execution is revoked, while API catch-up still fails closed. No new user table, secret-bearing cron HTTP endpoint or later visual feature is added.

Vercel uses named `config` export in `vercel.ts`, backed by the tested JavaScript config factory, to select exact Supabase CSP origin per deployment. The previous static vercel.json is replaced; malformed/partial cloud config and hosted loopback config fail, and production requires cloud settings. Build/test gate and SPA/static output boundaries remain. Local helper requests are bounded so a stalled synthetic service cannot hang release checks indefinitely. See docs/vercel-preview.md for isolated setup, manual main gate, recovery safeguards and remaining hosted checks. Full V2 roadmap/dependencies are unchanged.

### M4 continuation after the R1 checkpoint

Owner authorized M4 after the feature-branch R1 push on 7 December 2026. Reuse migration 010 and the existing completed-season UI/domain/backend contracts. Add full-pipeline lifecycle/copy/regeneration, failed checklist save/explicit retry, expiry/same-account recovery and cross-account draft disposal checks, plus current-revision expired-date rejection. Keep these service-dependent tests in the no-trace Auth harness; guest/provider tests stay independent. The runtime already implements these contracts; do not add unrelated features simply to make the milestone contain application changes. Mark verification partial until deferred prerequisites, WebKit, required real browser/manual and hosted checks pass. Stop before M5 and production.
