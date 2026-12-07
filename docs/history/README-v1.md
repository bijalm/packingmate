# Historical V1 instructions - not the V2 entry point

# PackMate

A lightweight travel packing checklist built with HTML, CSS and browser JavaScript. No framework, runtime dependencies, backend, database or API credentials. The approved requirements are in [SPEC.md](SPEC.md).

## Run locally

Install Node.js 22 or newer. No `npm install` is needed.

```powershell
npm start
```

Open **http://localhost:3000**. Keep the same address and port when returning to your saved list. Stop the server with Ctrl+C. To use another port in PowerShell:

```powershell
$env:PORT = '3001'
npm start
```

The server serves only `public/` and is a local development tool. Do not open `index.html` directly through a `file://` URL; use the HTTP server for browser modules and consistent storage behavior.

## Run checks

```powershell
npm test
npm run check
```

Tests use Node's built-in test runner. They cover all trip/weather combinations at 1, 3 and 30 days, exact recommendations, categories, default and daily quantities, input validation, duplicate custom items, progress rounding, regeneration, independent saved state, corrupt data and storage failures. The syntax check covers browser JavaScript modules.

Controller tests also exercise the real application event handlers through a small DOM test double: field errors, item mutations, restored state, confirmation/cancellation (including Escape after a previous replacement), and storage warnings. These tests do not emulate browser layout, native focus traversal or native dialog behavior. Static-server integration tests check HTTP assets and ensure repository documents are not served. Deployment configuration checks do not publish the site.

Browser acceptance checks:

1. Generate a list; check/uncheck entries, add a custom item, remove entries, and refresh. Verify saved state and progress.
2. Change trip inputs. Verify the list summary stays associated with the original trip. Generate again: cancel to preserve the list, then confirm to replace all edits and packed states.
3. Remove all entries. Verify 0% progress, custom item creation and confirmation before regeneration.
4. Try invalid inputs and a duplicate name with different capitalization/spaces. Verify associated field errors and an unchanged list.
5. At 320px and 1280px widths, verify no horizontal scrolling and usable controls. Navigate with Tab, Shift+Tab, Space and Enter; check focus indicators, checkbox labels and the replacement dialog (including Escape to cancel).
6. Open a separate browser profile: verify an independent empty list. In browser developer tools, corrupt `packmate.state` or block local storage; verify the documented fallback. During packing actions, verify no application network requests are made.

## Project structure

- `public/index.html`, `styles.css`, `favicon.svg`: responsive interface and local artwork.
- `public/domain.js`: validation, deterministic recommendations, state transitions and progress.
- `public/storage.js`: versioned local storage and saved-state validation.
- `public/app.js`: UI events and rendering; user-entered names render as text.
- `test/`: automated business-rule and persistence tests.
- `scripts/serve.js`: local static server.
- `vercel.json`: static output and checks before deployment.

## Persistence

One list is saved under `packmate.state` in local storage for the current browser profile and origin. Progress is derived, not stored. Invalid form drafts retain the previous saved valid values. Clearing browser storage removes the list. People sharing a browser profile share its list. Different devices, browser profiles, local/preview/production origins do not synchronize. Sharing the website URL shares the application, not checklist data.

## Vercel deployment (when authorized)

This repository is prepared for static hosting; it has **not been deployed as part of this implementation**.

When deployment is approved, import the GitHub repository into Vercel, select **Other** for the framework, set the production branch to **main**, and use the repository root as the project root. The committed `vercel.json` runs `npm test && npm run check` and serves `public/`. No environment variables or backend services are needed. Enable public access for the production deployment. The Git integration must be configured to deploy pushes to `main` automatically.

Verify the public URL and automatic deployment acceptance criteria only after that setup is authorized. Use the stable production URL for saved lists; preview URLs have separate browser storage. No push or deployment is required to run or test locally.
