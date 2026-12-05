# PackMate Constitution

These principles apply to all future development. [SPEC.md](SPEC.md) defines product behavior; this document defines how we maintain and release it. Keep both appropriate for a small website.

## 1. Specification before functionality

- Reflect every functionality change in SPEC.md, including affected business rules, edge cases and objectively testable acceptance criteria. Resolve unclear or conflicting requirements with the project owner before implementing dependent behavior.
- Keep implementation, tests and specification aligned in the same change. Do not add undocumented features or expand scope without approval. Amend these principles explicitly if an approved change requires it.

## 2. Lightweight technical approach

- Use static HTML, CSS and JavaScript ES modules. Keep generation, validation, checklist editing and progress calculation in the browser. No application backend, serverless functions, database or paid APIs.
- Preserve local operation through a static HTTP server and static hosting on Vercel. Bundle required assets locally. Add dependencies or build tooling only for a documented need that justifies their maintenance cost.
- Keep one versioned packing state per browser profile and origin in localStorage. Derive progress from items, preserve the distinction between form inputs and the generated trip, and handle corrupt or unavailable storage safely.

## 3. Clear, maintainable code

- Separate deterministic packing rules, storage and UI behavior. Prefer small functions, descriptive names and straightforward code over abstractions that the current application does not need.
- Follow existing JavaScript conventions: two-space indentation, single quotes, semicolons and `const` unless reassignment is needed. Keep HTML and CSS readable. Comment non-obvious decisions and avoid unrelated refactoring.

## 4. Security and privacy

- Treat form values and saved browser data as untrusted. Validate before use, render user-entered names as text, and avoid unsafe HTML insertion or dynamic code execution.
- Never commit credentials or place secrets in browser assets. Do not transmit packing data, introduce tracking or add external services without an approved specification change.
- Publish only intended static assets from `public/` over HTTPS. Keep tests, temporary artifacts and private files outside the published directory. Preserve confirmation before replacing an existing checklist.

## 5. Accessibility and responsive design

- Use semantic HTML, native controls, accessible labels, associated error messages, readable contrast and visible keyboard focus. Keep all actions operable by keyboard and manage focus when content or dialogs change.
- Verify the specified 320px and 1280px layouts without horizontal scrolling. Respect reduced-motion preferences. Browser checks must cover layout, keyboard navigation and native dialog behavior.

## 6. Validation and release

- Maintain automated tests for packing rules, input validation, progress, state changes and persistence failures. Add regression coverage for confirmed defects and test changed behavior against its acceptance criteria.
- Before release, run `npm test`, `npm run check` and relevant browser checks. Record acceptance criterion IDs, evidence and pass/fail/not-tested status. Test doubles do not establish real-browser or production behavior.
- Functionality changes must be reflected in SPEC.md and validated before release. Resolve failures and required validation gaps before pushing a production release. After deployment, verify affected production criteria, including public access and browser-local state isolation.

## 7. Documentation and version control

- Keep source, SPEC.md, this constitution and README.md in GitHub. Update README instructions when setup, commands, architecture, storage or deployment behavior changes.
- Use focused commits with descriptive messages and short-lived branches for changes. Review the diff, specification alignment and validation evidence before merging. Exclude secrets, dependencies and temporary build/test artifacts. Do not overwrite shared history without explicit authorization.
- Treat `main` as the production branch: pushes trigger Vercel deployment once connected. Push only release-ready, authorized changes. Keep automated checks in the deployment build and preserve the last successful site if a deployment fails.
