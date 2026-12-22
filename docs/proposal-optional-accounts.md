# Proposal: optional accounts for sync and backup

Out of date since 2026-12-22: custom recipes, Export and Import are gone (POUR-85), so there are no recipes left to sync.

Status: proposal for review. Approving this document does not approve building it; implementation would be its own ticket(s).
When: only if the launch gets traction and people ask for their recipes on a second device.

## 1. Summary

Overpour stays an app you use without an account. This proposal adds one optional thing: sign in with a passkey (or an emailed link) to keep your own recipes and settings in step across your devices and to have a copy off the phone.
Nothing else changes. Brewing, the library, and creating, editing, exporting and importing recipes all keep working signed out and offline, as they do today.

The message stays **"No account needed."** Sign-in is offered only in the Library's "Your data" section, next to Export and Import, as "Sync across devices (optional)". It never appears on Home, in the brew flow or as a prompt on first launch.

## 2. Goals and non-goals

Goals:

- One person, several devices: recipes and settings made on one show up on the others.
- An off-device copy that survives a cleared browser or a lost phone.
- Easy to leave: one control deletes the account and everything stored on the server.

Non-goals (each would need its own decision):

- Sharing custom recipes with other people, public profiles, or community features.
- Brew history sync (there is no brew history yet).
- Real-time collaboration or merging edits inside one recipe.
- Analytics, marketing email, or any use of the data beyond sync.

## 3. What gets synced

The unit of sync is the export file from the backup feature (format `overpour-backup`, `src/backup.js`): the user's own recipes plus settings (go-to recipe, sound cues, library filters). Built-in recipes are never sent; they ship with the app.

The current file (version 1) cannot carry last-write-wins on its own, because recipes have no edit time and deletions leave no trace. Sync needs a **version 2** of the file:

| Addition | Why |
| --- | --- |
| `updatedAt` (ISO time) on each recipe, set on create, edit and duplicate | Decides which copy of a recipe wins |
| `deleted: [{ id, deletedAt }]` (tombstones) | Without them a recipe deleted on one device comes back from another |
| `settingsUpdatedAt` | Settings are merged as one record, also last-write-wins |

Version 2 is a plain extension: Import keeps reading version 1 files (recipes without `updatedAt` are treated as older than any stamped copy), and Export writes version 2. This part is worth doing even without accounts, since it also makes importing a backup onto a device that has been used since behave sensibly.

### Merge rule (last-write-wins per recipe)

For each recipe id, the copy (or tombstone) with the latest `updatedAt`/`deletedAt` wins. On an exact tie, the lexically larger device id wins, so every device reaches the same answer.
Edits inside one recipe are not merged: if the same recipe is edited on two devices between syncs, the later save wins whole. For a personal recipe library this is rare and easy to explain; the app shows "Updated from your other device" when a sync replaces a recipe that is open in the editor, and keeps the losing copy as a local draft rather than discarding it silently.
Times come from the device clock. A badly wrong clock can make an old edit win; the server rejects stamps more than a day in the future, which covers the worst case. Tombstones are kept 90 days, then pruned.

### When it syncs

On app open, after any save, and when the app comes back online, with a short debounce. Sync is a single round trip: the device sends its file plus the time of its last successful sync; the server merges and returns the merged file. Everything stays local-first: the app never waits on the network to show or save a recipe, and a failed sync just retries later.
The service worker currently caches every same-origin GET (`public/sw.js`); it must skip `/api/` so that sync responses are never served from cache.

## 4. Sign-in

- **Passkey first.** Face ID, fingerprint or the device PIN; no password and no email needed. Passkeys sync through iCloud Keychain or Google Password Manager, which is exactly the multi-device case.
- **Magic link as the fallback** for browsers without passkeys and for recovery on a new device whose passkey provider is different. Email is asked for only when someone picks this route, and adding an email to a passkey account is optional and encouraged as recovery.
- No passwords, no social logins (fewer third parties, nothing to leak).
- Library: [Better Auth](https://www.better-auth.com/) (open source, MIT), with its passkey and magic-link plugins, on Cloudflare D1. It runs inside a Worker, keeps its tables in our own database, and has no per-user fee. A hand-rolled alternative (SimpleWebAuthn plus our own session table) is possible but is more security-sensitive code to own; Better Auth is the recommendation.
- Sessions: an HttpOnly, Secure, SameSite=Lax cookie on the app's own origin, 60-day rolling expiry. No tokens in local storage.

## 5. Architecture

Today the site is static files on Cloudflare Workers Static Assets with no Worker script. Accounts add:

- A small Worker script (`main` in `wrangler.jsonc`) that handles `/api/auth/*` (Better Auth) and `/api/sync`, with `run_worker_first` limited to `/api/*` so every other request is still served as a static asset.
- One D1 database: Better Auth's `user`, `session`, `passkey` and `verification` tables, plus one sync table:

  ```sql
  CREATE TABLE sync_item (
    user_id    TEXT NOT NULL,
    kind       TEXT NOT NULL,      -- 'recipe' | 'settings'
    item_id    TEXT NOT NULL,      -- recipe id, or 'settings'
    updated_at TEXT NOT NULL,
    deleted    INTEGER NOT NULL DEFAULT 0,
    body       TEXT,               -- the recipe or settings JSON; NULL for a tombstone
    PRIMARY KEY (user_id, kind, item_id)
  );
  ```

  One row per recipe makes the merge a single upsert that only replaces a row when the incoming `updated_at` is newer, and keeps each write small.
- Limits: the request body is capped at the existing 2 MB backup limit and validated with the same code as Import (`parseBackup`), so the server never stores a file the app could not read. Per-user rate limit on `/api/sync` (Workers rate-limiting binding).
- An email sender for magic links only (for example Cloudflare's email sending or Resend). Transactional only, no lists.

### Prerequisite: settle the domain first

Passkeys are bound to the site's domain. The app is still served from the legacy Keg host at overpour.keglab.dev while the custom domain is not yet attached to the Worker. Accounts must launch on the final domain, served by the Worker: moving domains afterwards would strand every passkey and force everyone to sign in again by email. The Keg host has no place to run the API, so this work depends on finishing the move to Cloudflare (and on the CI deploy job working, which it currently does not).

## 6. Costs

Prices are Cloudflare's and the email provider's published list prices at the time of writing (December 2026); recheck at decision time.

| Item | Free tier | If it grows |
| --- | --- | --- |
| Workers requests | 100,000 per day on the free plan; static asset requests are free and do not count | Workers Paid, $5/month, includes 10 million requests/month |
| D1 | 5 GB storage, 5 million rows read and 100,000 rows written per day | Included in Workers Paid up to 25 billion reads, 50 million writes and 5 GB per month; then usage-based |
| Email (magic links) | A few thousand emails per month on typical free tiers | Low single-digit dollars per month at small scale |
| Better Auth | Free (open source, self-hosted) | Free |

Rough sizing: a heavy user has around 50 recipes of about 2 KB each, so about 100 KB per user, and 10,000 users is about 1 GB. If each active user syncs ten times a day and each sync touches about five rows, 1,000 daily users is about 10,000 requests and 50,000 row operations per day, which fits the free plan. Expected cost: **$0 at launch, about $5/month** once usage outgrows the free plan. The real cost is upkeep: an auth library to keep patched, a database to back up and migrate, an email sender to keep out of spam folders, and support requests about lost sign-ins.

## 7. Privacy

What the server stores, and nothing more:

- For each account: an internal user id, the passkey public keys (no biometrics ever leave the device; the private key never leaves the passkey provider), an email address only if the user gave one, and active sessions (with browser and IP for "signed-in devices", kept only while the session lives).
- The user's own recipes and settings, as synced.

What it does not do: no analytics or tracking scripts, no advertising, no selling or sharing data, no reading of recipe content beyond validating its shape, no email other than sign-in links and account-deletion confirmations.

Other points:

- Data is stored with Cloudflare (Workers and D1), which acts as processor. D1 data is encrypted at rest. The database's location can be pinned with a location hint or jurisdiction if EU users need it.
- Recipes are stored as plain JSON on the server, not end-to-end encrypted. End-to-end encryption would conflict with magic-link recovery (a lost passkey would mean lost data) and protects little for coffee recipes; the choice should be stated plainly in the privacy note rather than implied.
- A short privacy note in plain words is linked from the sign-in screen and covers the above before anyone creates an account.
- Signing out leaves the recipes on the device; nothing local is erased.

## 8. Deleting data

- **Delete account** in "Your data", behind one confirmation: deletes the user, sessions, passkey records, email address and every `sync_item` row at once, then signs out. The recipes on the current device stay, so the user loses nothing they can see; other devices keep their local copy and stop syncing.
- **Leftovers to disclose:** D1 Time Travel keeps point-in-time restore data for 30 days (7 days on the free plan), so deleted rows are fully gone after that window. The privacy note says "within 30 days". Server logs keep no request bodies.
- **Inactive accounts:** accounts unused for 24 months are emailed (if there is an email) and deleted 30 days later. Passkey-only accounts with no email are deleted after 24 months without notice; their local data is unaffected.
- **Export at any time:** the existing Export button already gives the user everything the server holds about their recipes, which covers data-access requests.
- A deleted account's passkey stays in the user's password manager; the confirmation screen tells them they can remove it there.

## 9. Risks

- **Message dilution.** A sign-in button can make the app look as if it needs one. Mitigation: no sign-in on Home or in onboarding, and the "No account needed" line stays.
- **Lost sign-in.** Passkey-only users who change phone platform without an email cannot recover the account. Their recipes are still on the old device and in any export file; the app suggests adding an email when the account is created.
- **Security surface.** First server-side code and first personal data in the project. Needs a security review before launch and dependency updates afterwards.
- **Hosting dependency.** Blocked until the domain moves to the Worker and the CI deploy works (see section 5).

## 10. Suggested phasing (if approved later)

1. Backup format version 2 (edit times and tombstones) with last-write-wins on Import. Useful on its own, no server.
2. Worker API, D1 schema, sync endpoint behind a hidden flag; driver flow that syncs two browser profiles.
3. Passkey sign-in, then magic-link fallback, privacy note and Delete account.
4. Security review, then make it visible in "Your data".

## 11. Decision asked of Kevin

1. Is cross-device sync wanted at all, or is local storage plus Export/Import the end state? (This is the open question in the product plan.)
2. If yes: passkey plus magic link with Better Auth on D1, as above, or a different sign-in approach?
3. Should step 1 (backup format version 2) go ahead regardless, since it helps Import today?
