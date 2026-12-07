# PackMate Constitution

These principles apply to all future development. [SPEC.md](SPEC.md) defines approved product behavior; this document defines how we design, maintain and release the application. Keep the architecture and process proportionate to a small travel application.

Managed authentication, cloud storage, saved trips, templates, destination search, weather integration and a UI redesign are permitted directions, subject to individual feature specifications and approval. This constitution does not select providers, authorize deployment or make every proposed enhancement an approved requirement. Existing SPEC.md, plan.md and tasks.md must be reconciled with approved scope changes before dependent implementation begins.

## 1. Specification before functionality

- Reflect every functionality change in SPEC.md, including affected business rules, edge cases and objectively testable acceptance criteria. Resolve unclear or conflicting requirements with the project owner before implementing dependent behavior.
- Keep implementation, tests and specification aligned in the same change. Do not add undocumented features or expand scope without approval. Amend these principles explicitly if an approved change requires it.

## 2. Proportionate architecture and maintainable code

- Use the simplest architecture that satisfies approved requirements. Permit managed services, minimal backend/serverless endpoints and a framework or build system when their benefits justify their maintenance cost. Document significant architectural decisions and dependencies.
- Keep deterministic packing rules separate from UI, authentication, persistence and external-service integrations. Preserve the distinction between edited form values and the inputs that produced a checklist. Derive progress from items.
- Keep local development and core automated tests possible without production credentials. Use mocks, local services or isolated test environments for integrations. Prefer locally bundled application assets where practical.
- Prefer small functions, descriptive names and straightforward code. Follow existing JavaScript conventions: two-space indentation, single quotes, semicolons and `const` unless reassignment is needed. Keep HTML and CSS readable, explain non-obvious decisions and avoid unrelated refactoring.

## 3. Privacy, data ownership and isolation

- Keep trips, checklist items and personal templates private to their owner by default. Separate anonymous in-memory state from authenticated cloud data. As explicitly approved for V2, guest packing contents are temporary and must not be persisted; only authenticated users save lists. Non-packing preferences and SDK sessions follow their separate approved policies. Define public starter-template access separately; sharing or collaboration requires explicit approved rules.
- Collect only necessary data and disclose what is stored or sent to each provider. Follow approved retention and account-deletion rules. Initial V2 excludes user export and application-managed backup/restore features; do not require or add them as launch functionality. Verify/disclose applicable managed-provider retention without promising immediate removal of all provider copies. Do not add tracking without an approved specification change.
- Clear account-specific UI state and caches on logout or account changes. A shared browser profile or the existing `packmate.state` key is not an account security boundary. Never show one account's cached data to another account.
- Import existing local lists into an account only after explicit user confirmation. Preserve existing lists during upgrades and define handling of unsaved work before implementing account transitions.
- Do not unnecessarily log packing contents, travel dates or precise locations. Exclude credentials and tokens from logs. Send external providers only the fields required for the approved operation.

## 4. Authentication and authorization

- Prefer maintained authentication services over custom password storage. Specify login, expiration and logout behavior, including unsaved changes. Initial V2 uses Supabase email/password without confirmation emails; forgotten-password recovery/reset is explicitly out of scope and must be disclosed at registration. Do not add custom password tables or recovery mechanisms without a separately approved scope change.
- Verify identity and enforce authorization through trusted server or managed-service policies for every protected operation. Deny access by default. Hidden controls, client-side ownership checks and hard-to-guess IDs are not authorization.
- Derive user identity from the verified session, not a submitted owner ID. Authorize access to both parent records and child items, including reads, updates, deletion and template copying.
- Initial V2 explicitly accepts SDK-managed persistent JavaScript-readable sessions for the approved React/Vite SPA. Apply safe text rendering, tested CSP, session isolation and appropriate XSS/CSRF protections; never treat localStorage or a submitted owner ID as proof of permission. Reconsider HttpOnly server sessions only through a separately justified architecture change.

## 5. Database and application security

- Give private records verifiable ownership. Require row-level security or equivalent enforced access policies for exposed data, including child records. Use restricted database roles, validated queries and version-controlled migrations.
- Keep development and test data separate from production. Test data must be synthetic or appropriately sanitized. Never expose database administrative credentials to the browser.
- Treat form values, saved browser state and external responses as untrusted. Validate before use, render user-entered names as text, and avoid unsafe HTML insertion or dynamic code execution.
- Serve the application over HTTPS and publish only intended assets and endpoints. Keep source-only files, tests, private data and temporary artifacts out of public output. Retain confirmation before replacing an edited checklist.

## 6. API keys and service boundaries

- Keep secret credentials in environment-specific secret configuration, outside Git, browser bundles, logs and error messages. Distinguish intentionally publishable client identifiers from secret/service-role keys; publishable identifiers still require effective access policies.
- Restrict credentials to necessary permissions and services, support rotation, and keep preview deployments away from production administrative access.
- Bound and validate search/weather endpoint inputs, allow only approved upstream destinations, and apply rate limits and abuse controls. Do not create unrestricted public proxies.

## 7. Free-tier service constraints and reliability

- Approved personal/non-commercial providers are Vercel Hobby, Supabase Free and Open-Meteo's non-commercial APIs, with US database region and West Coast preference if available. Verify current eligibility, quotas, retention, inactivity behavior and potential charges at setup/release. Initial V2 sends no account email and needs no purchased domain or SMTP provider. No purchases, paid upgrades or overages without explicit approval.
- Use quotas, monitoring, caching and rate limits to control consumption. Obtain approval before enabling paid plans or automatic overages. Quota exhaustion must produce an understandable failure state while protecting existing data.
- Specify timeouts, bounded retries, rate-limit handling and loading/error states. Debounce destination searches and ignore stale responses. Cache only as provider terms permit, label stale weather and respect forecast horizons.
- Preserve manual weather selection and core packing generation as fallback behavior. Weather refreshes must not silently regenerate an edited list. Mark failed cloud saves as unsaved; define conflict resolution and session-expiry behavior before cloud editing launches.

## 8. Accessibility and responsive design

- Target WCAG 2.2 AA. Use semantic HTML, native controls where appropriate, accessible labels, associated errors, readable contrast, visible focus and keyboard-operable actions. Manage focus as content and dialogs change.
- Retain the specified 320px and 1280px layout checks and verify zoom, reflow, mobile touch controls and reduced-motion preferences.
- Include destination autocomplete, authentication, dialogs, loading states and save errors in accessibility checks. Support password managers and accessible authentication. Test real keyboard and screen-reader interactions as appropriate; component-library claims alone are insufficient.

## 9. Third-party components and licensing

- Review licenses before adopting libraries, UI components, copied snippets, icons, fonts or other assets. Record versions, sources, applicable license identifiers and required notices; use SPDX identifiers where available.
- Confirm suitability for intended use and distribution. Do not assume public availability permits reuse. Preserve required attribution and notices, and review external API attribution and caching terms.
- Keep dependencies limited and maintained, commit lockfiles when dependencies are added, and review security advisories before release. Resolve exploitable security issues that affect the release.

## 10. Compatibility, testing and release validation

- Preserve existing packing calculations, validation, progress, custom-item behavior and replacement safeguards except explicit V2 changes in SPEC.md. Guests use temporary memory only; authenticated users save to Supabase. Legacy browser data is read only for authenticated consent-based import, never restored into guest UI. Preserve the original V1 fixtures/history as regression and migration evidence rather than a competing persistence requirement.
- Maintain automated tests for domain rules, state changes and persistence failures. Add integration tests for authentication, database policies and migrations, and real-browser tests for redesigned flows. Add failing regression coverage for confirmed defects before fixing them where practical.
- Test that user A cannot read, modify or delete user B's trips, items or templates through altered IDs or direct API requests. Include logout/account switching, expired sessions, external API failures, quota exhaustion and failed saves.
- Before release, run `npm test`, `npm run check` and relevant browser/integration checks. Update these commands when tooling changes. Record acceptance criterion IDs, evidence and pass/fail/not-tested status. Test doubles do not establish real-browser or production behavior.
- Functionality changes must be reflected in SPEC.md and validated before release. Resolve failures and required validation gaps before a production push. After deployment, verify affected production criteria, including authorization, data isolation and service failure handling.
- Version and test data migrations without silently discarding existing lists. Include migration and rollback instructions with releases; prefer additive migrations and forward fixes. Application-managed backup/restore is out of initial V2 scope. A frontend rollback does not roll back the database. Validate compatibility; any destructive migration without an approved safe recovery path must be blocked rather than expanding scope. If provider/operator restoration occurs, reapply approved deletions and overdue date cleanup before restored data is accessible.

## 11. Documentation and version control

- Keep source, SPEC.md, this constitution, plan.md, tasks.md and README.md in GitHub. Keep the specification, technical plan, task status, setup commands, architecture, storage behavior and deployment instructions aligned with approved changes.
- Use focused commits, descriptive messages and short-lived branches. Review the diff, specification alignment, dependency/license implications and validation evidence before merging. Exclude secrets, installed dependencies and temporary build/test artifacts. Do not overwrite shared history without explicit authorization.
- Treat `main` as the production branch: pushes trigger Vercel deployment once connected. Push only release-ready, authorized changes. Keep automated checks in the deployment build, isolate preview/test services and preserve the last successful application deployment if a build fails.
