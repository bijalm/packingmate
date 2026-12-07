# PackMate V2

V2 is being implemented in dependency-ordered milestones from [tasks.md](tasks.md). The React/Vite application now includes private saved lists, duplication, reusable templates and opt-in legacy import. Guests use memory only: refresh clears their list. M3 implementation is complete with verification partial: core/local integration and Chromium checks pass; full browser and manual release checks remain open.

## Local prerequisites

Use Node **22.23.5** (pinned in .nvmrc/.node-version) and npm. With a Node version manager, select that version before installing. Docker/Supabase are not required for M1.

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:5173. Stop with Ctrl+C. The strict port avoids accidentally opening another local server. Never use file://.

## Validation

```powershell
npm test
npm run check
npm run build
npx playwright install chromium firefox webkit
npm run test:e2e
```

npm test runs all original V1 Node regressions plus new M1 domain tests and React component tests. Browser tests run the built V2 bundle through a local preview server; no deployment occurs. Browser packages are installed once by Playwright. Browser results/traces are ignored under test-results/.

If browser downloads on Windows report a certificate-chain error behind a managed network, use the trusted Windows root store for that command: `$env:NODE_USE_SYSTEM_CA='1'` before `npx playwright install chromium firefox webkit`. Keep TLS verification enabled. The pinned axe adapter avoids a documented Firefox accessibility-engine crash; see [dependency review](docs/third-party-notices.md).

Browser validation currently has a local environment blocker: Playwright executables disappeared during runs; reinstall in the original cache failed with `EPERM`, and Firefox disappeared again after installation in a clean temporary cache. No security settings were changed. Investigate the missing files/file-access environment before treating browser regressions as verified. A clean cache can be selected with `$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $env:TEMP 'packingmate-browser-validation'`, followed by installing the three pinned engines in that shell, but this alone did not prevent recurrence here. See the milestone evidence for the exact failed/rerun results.

```powershell
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
npm run audit:m0
```

The M0 audit in documents-only mode checks fixture integrity/traceability/history, not unchanged source hashes after authorized implementation. Original baseline source hashes remain frozen. Full milestone evidence is in [docs/acceptance-v2.md](docs/acceptance-v2.md).

## Source and storage boundaries

src/ is the V2 application; static/ contains only intended static assets and dist/ is generated output. public/ and scripts/serve.js preserve V1 solely for regression and legacy import reference, outside the Vite public directory. npm run start:legacy serves that historical version and its old localStorage behavior; do not use it to validate V2 guest persistence. Historical commands are archived in docs/history/README-v1.md.

Supabase Auth uses email address/password, no verification emails and no forgotten-password recovery. SDK sessions and temperature preference use separate browser keys; guest packing contents never do. Do not add credentials to source or chat. Real .env files are ignored; .env.example contains public placeholders and is optional for guest packing.

## Local V2 services

Use `npm run services:start`, `npm run services:status` and `npm run test:integration` with Docker's Linux engine running. Stop only this project's stack with `npm run services:stop`. These commands suppress generated keys and target synthetic local services only. See [service setup and isolation](docs/services.md) for configuration, free-tier boundaries and later hosted prerequisites. Core guest tests still need no Docker or credentials.

To try the account/saved-list screens locally: start the stack, apply migrations, then run `npm run services:configure` once before `npm run dev`. This writes only the local URL and publishable key to ignored `.env.local`, prints no keys, and refuses to overwrite an existing file. Run `npm run services:functions` in a separate terminal for account deletion. No hosted project, paid service or production deployment is involved.

Apply committed local migrations with `npm run services:migrate`. Start `npm run services:functions` in a separate terminal before integration tests or `npm run test:e2e:auth`; this serves the local deletion function. The Auth browser suite exercises signup/login/logout, session restoration, deletion/cancel/failure and account isolation in three engines. The test server receives only local publishable identifiers in memory; it creates no environment file and does not contact hosted projects. Auth traces and retained failure artifacts are disabled. `npm run test:e2e` separately runs guest/provider browser regressions without requiring Docker. See [privacy and deletion boundaries](docs/privacy.md).

## Deployment boundary

The approved through-M3 R1 release is being hardened; it is not certified for production. See [release evidence](docs/release-m3-evidence.md), [criterion register](docs/release-m3-criteria.md) and [step-by-step Vercel preview instructions](docs/vercel-preview.md).

`vercel.ts` derives exact-origin CSP from the deployment's validated public Supabase configuration through `scripts/vercel-config.mjs`; no new runtime dependency is added. The Vercel build runs test/check/build and serves only Vite `dist`. Configure staging identifiers in Preview separately from production. No main merge/push, hosted migration or production deployment has been performed.

Migration `202612060010_weekly_cleanup.sql` registers all-owner weekly cleanup with Supabase pg_cron (Sunday 03:00 UTC); read-time fail-closed catch-up remains active. Hosted execution/configuration is a separate verification gate. Local browser engines do not establish the required branded-version/mobile or manual assistive-technology matrix. No unfinished suitcase/3D, recovery, export or public-sharing action is exposed.
