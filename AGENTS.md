# Agent notes for Overpour

## Testing

Tests live in `tests/` and run with `npm test` (Node's built-in `node:test`). Keep the suite small and meaningful:

- Test behaviour through public interfaces (user actions, rendered output, stored data), not internals or mocks.
- One test per behaviour or branch; no duplicates.
- Prefer table-driven cases over copy-pasted tests.
- Don't test trivial code or framework/browser behaviour.
- A regression test names the bug it guards (ticket ID or a short description) in its title.
- First look for a test or driver flow that already fails when the behaviour breaks. If there is one, name it and add nothing. There is no cap on test files or lines.
- A new test must fail without the change it covers; check this before committing.
- Unit tests import the domain modules directly (no DOM, no `node:vm`). What the screens do is covered by `npm run e2e` (see UI changes and verification below); do not rebuild a fake DOM in `tests/`.
- When adding several tests at once, review the suite size and cut anything that's now redundant.

## UI changes and verification

- Screens have no URLs, so `scripts/drive.mjs` is how a change is seen working: `npm run e2e` builds, serves `vite preview`, runs every flow in Chromium and saves screenshots to `artifacts/` (gitignored) at 390x844 and 1280x800.
- A ticket that changes what the user sees attaches the relevant driver screenshots as its UI evidence (the Proof `ui:` line). Run a single flow with `npm run drive -- <flow>`.
- Check a live release with `BASE_URL=<live url> npm run drive` (the workers.dev URL printed by the CI `deploy` job).
- `docs/feature-map.md` names every screen and control. Add new controls there and exercise them in the driver; `npm test` fails if a name in the map is not used by the driver.
- One-time setup on a new machine: `npx playwright install chromium`.

## Code layout

- `src/main.js` is bootstrap only: it installs the routes and shows the first screen.
- Domain modules are DOM-free and importable in Node: `recipes.js` (data), `format.js` (time parsing and formatting), `recipe-filter.js`, `brew-shape.js` (water to add, step progress and fill levels), `brew-timer.js` (pure brew state functions and the only timers), plus `app-state.js`, `recipe-store.js`, `brew-session.js`, `storage.js` (the only `localStorage` user).
- Screens live in `src/views/` and reach each other only through `views/routes.js`. Lint fails if a domain module imports from `src/views/` or uses `document`, `window` or a timer.
- All mutable app state is the one `appState` object in `app-state.js`; assign to its fields rather than adding module-level `let` variables.
- Home screen icons (`public/apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`) are generated from `public/icon.svg` by `npm run icons`; rerun it and commit the PNGs after changing the SVG. The same command writes `favicon.ico` and the link preview `og-image.png`. `tests/icons.test.js` fails if a manifest or apple-touch icon file is missing or the wrong size. The font's license ships with the site as `public/gabarito-license.txt`; keep it there while the font is used.
- Colors carry meaning: orange for water going in, green for a step without water, cream for reading, dark brown for the finish. Keep a new screen or control within that, and check text contrast on each color.
- Name numbers (durations, limits) as constants; lint rejects magic numbers and lines over 160 characters.
- Write no comments; say it in names and constants. Lint (`local/no-comment`) fails any comment except a JSDoc block holding only type tags (`@param {T} name`, `@returns {T}`, `@typedef`, `@property`, `@template`, `@type`, `@callback`) with no prose.

## Releases (Cloudflare CI)

Cloudflare owns releases. A push to `main` runs the `deploy` job in `.github/workflows/ci.yml` once `check` passes: build, `node scripts/write-version.mjs`, `wrangler deploy` (Workers Static Assets, config in `wrangler.jsonc`, cache headers in `public/_headers`), then the smoke check against the deployed `*.workers.dev` URL. A second Worker (`wrangler.www.jsonc`, `worker/www-redirect.js`) answers www.overpour.cafe with a 301 to https://overpour.cafe; `scripts/check-www-redirect.mjs` checks it after deploy. The job's smoke output is the release evidence; a failed deploy job means the release is not live. Local `wrangler` is not needed (and is broken on Homebrew node); CI does the deploy.

Keg (`npm run homelab:deploy`, `Dockerfile`, `nginx.conf`, `keg.json`) is the legacy host for https://overpour.keglab.dev, which now only answers with a 301 to the same path on https://overpour.cafe (POUR-48); it serves no app files. `npm run homelab:smoke` checks that redirect. Kevin decided on 2026-12-14 to keep this redirect for now, so the files stay until he asks to retire the Keg service; then remove it from Keg, delete these files and the `homelab:*` scripts.

## Post-release smoke check

To run it by hand, from a checkout of the released commit: `npm run smoke -- <live url>`. It builds, then checks `/version.json` against HEAD (`--sha <commit>` overrides), `no-store` and no ETag on `/` and `/sw.js`, the live bundle against the local build, and the recipe-filter, share-link and brew driver flows. It only reads; the flows write to the browser's local storage, never to the server. With `BASE_URL` set, the driver answers `/api/pours` itself, so a live check never adds to the brew count. Exit 1 means do not call the release live.

Test brews on the live site count toward the public total: a brew finished by hand on https://overpour.cafe adds one to the count everyone sees. Turn off `Count my brews` first, or use the driver.

## Code Review Rules

Lint, typecheck, `npm test` and `npm run e2e` already run in CI; don't repeat their findings. Review what they cannot see.

Blockers (request changes):

- A CI step fails, or the change adds an `eslint-disable`, an entry in `eslint-suppressions.json`, or a `@ts-` suppression.
- A domain module gains DOM, timer or `localStorage` use, or a screen reaches another screen without `views/routes.js`.
- New mutable state outside `appState`, or a caught error that is swallowed instead of returned, logged or shown with `setNotice()`.
- A change to stored data (storage keys) that loses a person's settings, or a change to `public/sw.js` that would cache `/version.json`, `/api/` or stale HTML.
- A bug fix without a regression test that names the bug and fails without the fix.
- A new or renamed control missing from `docs/feature-map.md` or not exercised in `scripts/drive.mjs`.
- A visible change without driver screenshots at 390x844 and 1280x800.
- Secrets or credentials in code, config, tests or logs.

Tests expected:

- New domain behaviour gets `node:test` cases in `tests/` that import the module directly, table-driven where there are several inputs. No mocks, no fake DOM, no `node:vm`, no tests of trivial code.
- New screen behaviour gets a driver flow, not a unit test.
- Flag duplicate or redundant tests as a non-blocking finding.

Not blockers (comment only): naming, wording of user-facing text, and refactors the ticket did not ask for.
