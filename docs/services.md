# Local and hosted service boundaries

PackingMate is a personal, non-commercial project. Use only the approved free services. Local tests use synthetic accounts and the isolated `packingmate-v2-local` stack, never a linked hosted project. Docker must be running in Linux-container mode; Node 22.23.5 and `npm ci` install the pinned Supabase CLI 3.5.0 (MIT).

## Local setup

```powershell
npm ci
npm run services:start
npm run services:status
npm run test:integration
```

First start downloads container images and can take several minutes. The wrapper suppresses generated credentials and disables CLI telemetry/update checks for its child process. It does not sign in, link a project, push a migration or deploy anything. Use `npm run services:stop` when finished; it does not request local volume deletion. Leave unrelated Docker containers untouched. If startup fails, check Docker's engine status and registry access before retrying; keep TLS verification enabled.

Configuration lives in `supabase/config.toml`, supported by the pinned CLI. API port 54321, Postgres 54322 and shadow database 54320 belong to this project; avoid conflicts with other stacks. Use this synthetic stack only on a trusted development machine/network. Local Auth permits email/password registration, disables email confirmation and anonymous/SMS signup, and has an eight-character minimum password. SMTP, Studio, Analytics, Realtime and Storage stay disabled. The Edge runtime is enabled only for the approved own-account deletion function. Run `npm run services:functions` in a separate terminal for actual endpoint/browser deletion tests; stop that server with Ctrl+C. Its first run downloads the pinned local Edge runtime (1.80.0, Deno 2.1.4 compatibility). No hosted function is deployed. No application recovery flow or social provider is configured. Tests create `example.test` accounts and delete only their exact synthetic identities afterward.

Core `npm test` and guest packing need no running Docker or Supabase. Integration tests deliberately fail if services are unavailable; they do not silently skip security evidence or fall back to production. The integration helper accepts only the local API on port 54321 and reads generated keys in memory without logging them.

Integration files run sequentially because RLS/schema probes acquire shared-schema DDL locks. Capacity and revision tests still issue concurrent requests within their own file; they are not serialized away. Run browser suites sequentially as well, since the Vite dev server uses a project lock.

## Browser environment

For the implemented M3 screens, `npm run services:configure` can create ignored `.env.local` with just the validated local URL and publishable key. It prints no keys, targets only the isolated local stack and refuses to overwrite an existing file. Restart the dev server afterward. This optional helper does not configure a hosted environment.

Copy `.env.example` to an ignored `.env.local` to try the in-progress account UI using your isolated project's public identifiers. `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are intentionally public browser identifiers. `src/config.js` disables cloud access for absent/malformed settings, non-approved remote origins and administrative keys; guest packing remains usable. Local legacy anon JWTs are permitted only for loopback configuration. A publishable key never replaces RLS or server authorization. `npm run test:e2e:auth` supplies local public configuration to its own port-5175 test server without writing a file or printing keys. It requires the local stack/migrations and installed Playwright browsers.

Never put service-role/secret keys, database passwords, access tokens or user passwords in VITE_ variables, source, screenshots, logs or chat. Local integration helpers may read local administrative credentials only for synthetic identity setup/teardown. Do not run them against hosted users. Do not attach a CLI status dump to documentation. Ignore actual `.env*`, CLI temporary state and test outputs; commit the example and migrations only.

## Hosted setup and release checks (not performed locally)

The owner creates separate free staging and production projects in a US region, preferring West Coast if offered. Do not buy branching, domains, SMTP, paid upgrades or automatic overages. Do not copy production credentials into previews. No hosted linking/configuration/migration, main push or production deployment is implied by local test success; follow the release approval task.

Reviewed 6 December 2026; verify again at actual setup/release:

| Provider | Reviewed free-tier/service boundary | Required operational verification |
| --- | --- | --- |
| Supabase Free | $0; two active projects, 500 MB database, 50,000 monthly active users, 5 GB egress; projects can pause after one inactive week | Confirm actual account quota, US region, retention/log policies and disabled email confirmation; no paid add-ons. Pause/outage requires fail-closed cleanup catch-up, not a weekly uptime promise. |
| Vercel Hobby | Personal non-commercial hosting; retain the free plan | Inspect actual usage limits, GitHub/main release trigger, build gates, environment isolation and HTTPS/route/security headers before release. No production deployment yet. |
| Open-Meteo free APIs | Non-commercial, keyless; less than 10,000 calls/day, 5,000/hour and 600/minute; CC BY 4.0 attribution; no uptime/data warranty | Attribute provider/data, bound calls/cache/retry, disclose coordinates/dates sent and keep manual weather fallback. City failure must not invent resolved metadata. No paid endpoint fallback. |

Sources: [Supabase pricing](https://supabase.com/pricing), [Vercel Hobby](https://vercel.com/docs/plans/hobby), [Open-Meteo terms](https://open-meteo.com/en/terms), [CLI installation](https://supabase.com/docs/guides/local-development/cli/getting-started), [CLI configuration](https://supabase.com/docs/guides/local-development/cli/config). Hosted provider retention must be disclosed from the actual configured service; no immediate deletion of every provider copy is promised. Export/application-managed backup/restore remain out of scope.
