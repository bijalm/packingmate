# R1 Vercel preview instructions

This is an isolated **preview**, not production approval. No deployment was performed by the release preparation. Keep the remaining gates in [release evidence](release-m3-evidence.md) open until actually verified. Use synthetic accounts/data only. Never run local integration helpers against hosted projects.

## 1. Validate locally (repository work)

Use Node 22.23.5 (`.nvmrc` / `.node-version`) and the committed lockfile:

```powershell
npm ci
npm run services:start
npm run services:migrate
```

In another terminal run `npm run services:functions`. Then, sequentially:

```powershell
npm test
npm run check
npm run build
npm run test:integration
npx playwright install chromium firefox webkit
npm run test:e2e
npm run test:e2e:auth
npm run audit:m0
git diff --check
```

Do not count unavailable engines as passes. Windows installation/file-access failures must be resolved in the host environment or the same pinned suites run on an approved clean runner; do not disable TLS or security controls. Keep credential-bearing Auth traces disabled. Review the candidate diff and record its exact commit before sharing the preview; unrelated presentation artifacts are not release inputs.

## 2. Prepare an isolated Supabase staging project (owner)

1. Create/select a **Free** staging project, separate from production, in the approved US region (West Coast preferred if available). Confirm actual account capacity, limits, inactivity/pause and retention policies. No paid branching, SMTP or upgrade is needed or authorized.
2. Enable email/password signup, disable email confirmation, and leave social/SMS/anonymous providers and outgoing account-email flows unused. The app has **no password recovery** and does not claim email ownership verification. Confirm the no-recovery notice before using signup.
3. Apply the ten versioned SQL migrations in filename order, ending at `202612060010_weekly_cleanup.sql`, to staging only. Use the Supabase SQL editor or your authenticated CLI with an explicitly checked staging project reference. Do not paste database passwords/tokens into chat or commits. Stop on any migration failure; do not repair it with destructive resets.
4. Migration 010 installs `pg_cron` in the actual `postgres` database and registers `packmate-weekly-cleanup`, Sundays at **03:00 UTC**, calling `select public.packmate_cleanup_all();`. Verify one active job, correct database/administrator identity and schedule in the Cron dashboard. No HTTP cron endpoint or Vercel Cron plan is needed. Run the command once in staging and verify successful execution; later check the scheduled run history. Read-time catch-up remains mandatory after missed runs or provider pauses. Do not expose the helper to browser roles.
5. Deploy the repository's `delete-account` Edge Function to **staging only**, using its committed gateway configuration. For example, after signing in privately with the CLI, `npx supabase functions deploy delete-account --project-ref YOUR_STAGING_REFERENCE`. Do not deploy to the production reference.
6. Verify server environment provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` expected by the current handler. These belong only to the function environment. Set `PACKMATE_ALLOWED_ORIGINS` to exact permitted HTTPS preview origin(s), comma-separated; no wildcard. This value can be added after the first preview URL is known, but do not invite signup testers until deletion works. Missing allowed origins fail closed. Never put server/admin keys into Vite or Vercel browser variables.
7. Gateway `verify_jwt=false` is deliberate: the handler still verifies the bearer with managed Auth, reauthenticates the current password and derives the deletion identity server-side. Test unauthorized/foreign-origin calls and wrong-password deletion, not just preflight headers. Local gateway CORS behavior is not hosted evidence.

## 3. Configure a preview-only Vercel project (owner)

Use Vercel **Hobby** for this personal, non-commercial project. Avoid importing a Git repository in a way that immediately deploys `main`. An existing Git integration must have production deployment guarded before any push. The simplest initial preview is CLI deployment from this feature branch without connecting Git production yet.

1. From the reviewed repository, sign in privately with `npx vercel login`, then `npx vercel link`. Select/create the intended free project. Check organization/project identity carefully; linking does not authorize production deployment.
2. Add only these values to the **Preview** environment in Project Settings, or with the interactive CLI commands below:

```powershell
npx vercel env add VITE_SUPABASE_URL preview
npx vercel env add VITE_SUPABASE_PUBLISHABLE_KEY preview
```

Use staging's `https://YOUR_STAGING_REFERENCE.supabase.co` and modern `sb_publishable_...` browser key. These are intentionally public identifiers. A remote legacy anon JWT is not accepted by the frontend. Never add a service-role key, database password or account password. Do not copy production settings to Preview. Environment changes require a new deployment.

3. The repository uses `vercel.ts` with `scripts/vercel-config.mjs` to derive exact CSP connection origins from that deployment's validated public configuration. It preserves self-only script/style restrictions, adds the two Open-Meteo origins, and permits only the selected Supabase origin. It rejects malformed/partial cloud settings and a production build without cloud settings. There is no new runtime dependency. Actual Vercel configuration evaluation is a hosted verification step.
4. Keep Vite framework, Node 22.x, install `npm ci`, output `dist`, and the repository build command `npm test && npm run check && npm run build`. The SPA rewrite excludes asset paths. Do not override the build command to skip tests. The full browser/integration gate is manual for this small release: attach passing evidence and require owner review before any future main push; Vercel does not run those suites automatically.
5. Run **only** the preview command, with no production flag:

```powershell
npx vercel deploy
```

Read the resulting URL/project/environment and confirm **Preview**. Do not run `--prod`, promote a deployment, merge/push main, or connect production Git auto-deployment as part of these instructions. Keep preview access restricted using available project controls where possible. A reachable preview is not a verified public release.
6. Add the exact returned preview origin to the staging function allowlist; set Auth Site URL/allowed return URLs to the intended preview origin only as needed. This password-only flow has no recovery/confirmation callbacks. Keep production projects out of the preview configuration.

## 4. Verify the preview before sharing (owner/manual evidence)

- Confirm HTTPS, refresh of `/lists` and `/templates`, assets/notices and actual CSP response headers. The only cloud origin permitted must be staging. Ensure source documents, tests, environment files and V1 storage scripts are not published.
- Register two dedicated non-team test identifiers without account email, log out/in/reload, and verify current-password account deletion. No recovery/social/unfinished suitcase/export/public-sharing actions should be offered.
- Test A/B ownership and direct RPC/table/child-ID denial using synthetic data; never use customer accounts. Local helpers deliberately refuse hosted targets, so perform a separately reviewed hosted smoke rather than weakening their guard.
- Save/edit/reload across two same-account contexts; test capacity/conflict/error states, guest consent/import, duplication and templates. Check city search and weather/manual fallback without exhausting provider quotas. Verify no silent regeneration, automatic upload or guest persistence.
- Verify scheduler configuration/run history and season cleanup, deleted-session denial, privacy/provider retention notices, keyboard/screen-reader/contrast/zoom/password manager and the required real desktop/mobile browser matrix. Playwright engines are not branded previous-major browsers or physical mobile Safari.
- Record commit, all migration versions, deployment ID, URL, sanitized settings and criterion outcomes in `docs/acceptance-v2.md`. Do not attach tokens, emails/passwords or personal packing data.

If a security/privacy problem appears, stop affected backend access as well as frontend access. Do not promote this preview until all applicable pre-production gates pass and the owner separately approves production actions.

## Recovery boundaries

Prefer additive migrations and forward fixes. A frontend rollback does not revert SQL, and historical V1 is not a compliant V2 guest fallback. Keep a verified schema-compatible V2 artifact or a maintenance path. Rehearse provider restoration only on isolated synthetic fixtures: revoke authenticated execution of `public.packmate_api(text,jsonb)` before restored data is reachable (direct tables are already denied), reconcile a trusted deletion inventory and run all-owner cleanup, verify isolation, then restore access. If deletion history is unknown or cleanup fails, keep affected data inaccessible. Do not add product backup/restore controls. The local recovery test demonstrates the gate and reconciliation; it cannot recover unknown deletion history or certify a provider restore.

References: [Vercel programmatic configuration](https://vercel.com/docs/project-configuration/vercel-ts), [environment scopes](https://vercel.com/docs/environment-variables), [Supabase Cron installation](https://supabase.com/docs/guides/cron/install), [Cron quickstart](https://supabase.com/docs/guides/cron/quickstart).
