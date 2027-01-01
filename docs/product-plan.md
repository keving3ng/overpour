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

- One start screen shows the usual (default) recipe, one tap from brewing, above every built-in recipe. The list can be filtered by coffee dose, and the filter is remembered. There is no separate Library or navigation bar (POUR-132).
- Recipe details show coffee dose, water amount, ratio, total time, timed step targets, instructions, and a link to the source. Every recipe's times and weights come from a published source.
- The guided brew timer has a start countdown and can be paused, resumed and restarted. Its drawing shows the kettle pouring, the dripper draining and the cup filling; orange means pour, green means no water. Returning to a brew in the same page session keeps its elapsed time; reopening the app starts a fresh brew session. The screen stays awake while brewing where the browser allows it. The end of the brew opens the finish screen by itself.
- Each new step and the end of the brew vibrate on phones that support it. Optional sound cues (off by default, switched on the brew screen) beep once at each new step and twice when the brew is done.
- Recipes can be shared from the recipe screen with the share sheet or a copied link. Each recipe has its own address (`/r/<recipe id>`) with a link preview.
- A brew counter adds each finished brew to an anonymous daily count by brew method, and the start screen shows how many brews of the usual recipe's method were made today. It is on by default and can be switched off there; see the README for what is sent.
- The installable PWA caches its production app shell and bundles, shows whether it is ready to work offline, and uses local storage for settings. Its one font is bundled and cached with it.
- Brew history, accounts, cloud sync, and recipe scaling are not part of v1. Settings live as switches where they apply; there is no separate settings screen.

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
