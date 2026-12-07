# M1 third-party dependency review

M2 Auth SDK review (6 December 2026): `@supabase/supabase-js` 2.120.0 and its Auth, Functions, PostgREST, Storage and Realtime packages 2.120.0 are MIT; `@supabase/phoenix` 0.4.5 and `iceberg-js` 0.8.1 are MIT, `tslib` 2.8.1 is 0BSD. Exact installed manifests/license texts were reviewed and notices appended to the shipped notices file. Node >=22 matches the pinned runtime. The SDK is dynamically imported only for valid public cloud configuration; unused Storage/Realtime features are not enabled. Installation audit reports zero vulnerabilities. Official session guidance: [Auth events](https://supabase.com/docs/reference/javascript/auth-onauthstatechange), [session storage](https://supabase.com/docs/reference/javascript/auth-getsession), [local logout](https://supabase.com/docs/reference/javascript/auth-signout). Session storage is not trusted for authorization: the controller checks managed `getUser`, and database operations enforce live ownership independently.

Reviewed 6 December 2026 from exact installed package manifests and npm registry metadata. Lockfile is authoritative; no new 3D/font/image library is adopted in M1. Runtime license texts are shipped at /THIRD_PARTY_NOTICES.txt. Original favicon/travel artwork comes from this repository. System fonts require no remote font request.

| Package | Pinned version | License | Upstream manifest repository |
| --- | --- | --- | --- |
| react | 19.3.1 | MIT | https://github.com/react/react.git |
| react-dom | 19.3.1 | MIT | https://github.com/react/react.git |
| react-router-dom | 7.18.7 | MIT | https://github.com/remix-run/react-router |
| @axe-core/playwright | 4.12.1 | MPL-2.0 | https://github.com/dequelabs/axe-core-npm.git |
| @eslint/js | 10.0.1 | MIT | https://github.com/eslint/eslint.git |
| @playwright/test | 1.65.2 | Apache-2.0 | git+https://github.com/microsoft/playwright.git |
| @testing-library/jest-dom | 8.0.0 | MIT | https://github.com/testing-library/jest-dom |
| @testing-library/react | 16.3.3 | MIT | https://github.com/testing-library/react-testing-library |
| @testing-library/user-event | 14.6.14 | MIT | https://github.com/testing-library/user-event |
| @vitejs/plugin-react | 6.3.1 | MIT | git+https://github.com/vitejs/vite-plugin-react.git |
| eslint | 10.16.0 | MIT | eslint/eslint |
| eslint-plugin-react-hooks | 7.1.1 | MIT | https://github.com/facebook/react.git |
| globals | 17.15.0 | MIT | sindresorhus/globals |
| jsdom | 31.0.1 | MIT | git+https://github.com/jsdom/jsdom.git |
| vite | 8.4.1 | MIT | git+https://github.com/vitejs/vite.git |
| vitest | 5.1.2 | MIT | git+https://github.com/vitest-dev/vitest.git |
| supabase (development CLI) | 3.5.0 | MIT | https://github.com/supabase/cli.git |

MIT/ISC/BSD notices are retained; Playwright is Apache-2.0; axe test tooling is MPL-2.0 and is not shipped in the runtime bundle. No vendor files are modified. Source/license texts remain in installed packages. Full runtime notices ship with the build. Optional transitive licenses remain in package-lock and installed packages; re-review the inventory/advisories whenever changing the lockfile. Installation and clean npm ci reported zero vulnerabilities; final audit evidence is recorded with the milestone.

The axe adapter is pinned to 4.12.1 to avoid the documented Firefox ARIA-reflection crash in newer axe releases with the stable Playwright browser. No accessibility rules are disabled. Revisit this compatibility pin when upgrading Playwright: [axe issue 5549](https://github.com/dequelabs/axe-core/issues/5549), [Playwright issue 44135](https://github.com/microsoft/playwright/issues/44135).

Unicode 17.0 normalization data is generated from pinned Node 22.23.5 (ICU 78.3) and reviewed against native ECMAScript lowercase for every scalar and contextual Greek sigma cases. Its Unicode-3.0 permission notice is retained in docs/Unicode-LICENSE.txt and appended to the shipped THIRD_PARTY_NOTICES.txt. Sources: [Unicode license](https://www.unicode.org/license.txt), [Unicode 17](https://www.unicode.org/versions/Unicode17.0.0/). This fixes older local Postgres ICU's 55 mapping differences without changing the approved trim/case duplicate rule. Regenerate client and database artifacts together with scripts/generate-unicode.mjs only during an explicit reviewed normalization/runtime upgrade; newly colliding stored keys must fail migration for review, never silently merge/delete items.
