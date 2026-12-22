# Overpour product plan

## Product intent

Overpour should make a good pour-over easy to repeat. It is designed first for a phone beside the kettle: choose a recipe, see the next pour and target weight, and keep the brew moving without mental arithmetic.

Overpour is a phone-first companion for choosing a pour-over recipe, following each pour target, and focusing on the brew. V1 is personal and offline-first.

## First milestone

The product direction is confirmed as a personal, offline brewing companion. V1 delivers a dependable local-first app:

1. Make the brew flow clear and reliable, including timer controls, step progress, and recovery when the app is interrupted.
2. Make the recipe library real, with a set of built-in recipes.
3. Keep every recipe available offline.
4. Keep core screens usable on small phones; make controls accessible and understandable.

Brew history is intentionally out of scope for the first milestone; there is no History tab. No account, community, or sync service is planned for this milestone.

## V1 implementation

- Home and Library screens show the built-in recipes. A user can choose a default recipe. The Library can be filtered by water and coffee amount, and the filter is remembered.
- Recipe details include coffee dose, water amount, ratio, total time, timed step targets, instructions, and a source link where the recipe has one.
- There are no custom recipes; Kevin removed them on 2026-12-22 (POUR-85). Recipes people made earlier stay stored on their device, and the Library offers a text copy.
- The guided brew timer has a start countdown and can be paused, resumed, reset, and moved through manually. Back and Forward move between screens, and returning to a brew in the same page session keeps its elapsed time; reopening the app starts a fresh brew session. The screen stays awake while brewing where the browser allows it.
- Each new pour and the end of the brew vibrate on phones that support it. Optional sound cues (off by default, switched on the recipe screen) beep once at each new pour and twice when the brew is done.
- Recipes can be shared from the recipe screen with the share sheet or a copied link. Each recipe has its own address (`/r/<recipe id>`) with a link preview.
- A brew counter adds each finished brew to an anonymous daily count by brew method, and the recipe screen shows how many brews of that method were made today. It is on by default and can be switched off on the recipe screen; see the README for what is sent.
- The installable PWA caches its production app shell and bundles, shows whether it is ready to work offline, and uses local storage for settings. It has no external font dependency.
- Brew history, accounts, cloud sync, and recipe scaling are not part of v1. Settings live as switches on the recipe screen; there is no separate settings screen.

## Later decisions

- Should brew history be added later, and if so should it include ratings, tasting notes, and adjustments?
- Should the app support multiple brewers, scales, or guided timer automation beyond the current manual steps?
- Is cross-device sync needed, or is local-only storage the desired end state?

## Candidate follow-on work

- Brew ratings, tasting notes, and comparisons across attempts.
- More brew methods and recipe guidance.

These are possibilities, not committed scope. Resolve the open product decisions before expanding into accounts, community features, or analytics.

## Product principles

- Keep attention on the brew: show the current action, target weight, and time prominently.
- Make the common path usable with one hand and without an account.
- Keep every recipe usable offline.
- Keep defaults useful.
