# Overpour feature map

The shared vocabulary for screens and controls. Names in backticks are accessible names (or visible labels) exactly as the browser exposes them.
`scripts/drive.mjs` uses every one of them, and `tests/feature-map.test.js` fails if a name here is missing from the driver.
Run the driver with `npm run e2e`; it saves screenshots to `artifacts/<flow>-<viewport>.png` (390x844 phone and 1280x800 desktop).

## Home (flow: `home`)

- Heading `Choose a recipe.`
- Featured card button `Open Tetsu Kasuya 4:6 recipe`
- `All recipes` button
- Bottom navigation `Main navigation` with buttons `Home` and `Library`
- Header label `Offline ready` only once a service worker is active (flow: `offline-shell`); `Not yet available offline` when registration or install fails or service workers are unavailable, and nothing while it is still installing

## Library (flows: `library-filter`)

- Heading `Library`
- Each recipe row shows its brewer, `30g : 500g` coffee and water, and ratio
- Select `PORTION SIZE` (options `Any amount`, then one per distinct water amount, such as `500 ml`)
- Select `COFFEE WEIGHT` (options `Any amount`, then one per distinct dose, such as `30 g`)
- Both selects are remembered on the device and restored when the Library opens; `Any amount` clears them
- Empty state `No recipes match these filters.`

## Recipes people made before (flow: `saved-recipes`)

- Overpour has only its built-in recipes; people can no longer make, edit, import or delete their own (POUR-85)
- Someone with recipes of their own still stored on the device sees the region `Your own recipes` on the Library, with button `Save a copy`, which downloads them as a readable text file
- The app never changes or deletes those stored recipes, and a default that points at one falls back to the built-in default
- Everyone else sees nothing about them

## Detail (flow: `detail`)

- Heading with the recipe name, for example `James Hoffmann V60`
- Region `Recipe measurements`
- Button `Brew this recipe`
- Button `☆ Set as default`, which becomes `★ Default recipe`
- Button `Back`
- Switch `Sound cues` (flow: `sound-cues`), off by default and remembered on the device; when on, a beep at each new pour step and a double beep when the brew completes
- Switch `Count my brews` (flow: `pour-counter`), on by default and remembered on the device, with a one-line disclosure; when on, a finished brew adds one to an anonymous count by method and the screen shows today's count for the recipe's method, for example `128 V60s brewed today`; when off, the app sends nothing
- Source credit link `@dailycafeclub` on recipes published by someone else (Chad Wong V60); recipes without a source show none

## Recipe links (flow: `share-link`)

- Each recipe opens at /r/ followed by its id, for example /r/v60-30-500 for `James Hoffmann V60`, in a fresh browser and offline; the address stays there while the recipe (or its brew) shows, so a reload reopens it
- The page at that address carries that recipe's title in its Open Graph tags, so a pasted link previews with the recipe name
- Button `Share recipe`: opens the system share sheet, or copies the link and shows `Link copied` where there is no share sheet
- An unknown id opens the Library with the notice `That recipe link is not in Overpour`

## Navigation (flow: `back-navigation`)

- Every screen change adds one browser history entry, so browser Back and Android back return one screen at a time and Forward goes again (POUR-57)
- The recipe and brew screens have the recipe's address (/r/ and its id); every other screen is /; a reload reopens the recipe
- Back during a brew does what `Return to recipe` does: the brew pauses and the recipe shows; Forward shows the paused brew. The brew itself is never in the address or storage (POUR-17)
- Back from the first screen leaves the app, as on any site
- A new screen opens at the top; Back returns to the same place in the list (POUR-81)
- Each screen has its own browser title, and opening one moves focus to its heading (POUR-83)

## Brew (flow: `brew-start-pause-reset`)

- Button `Start brew timer` (the Start overlay on the ring; only before the brew starts)
- Status text `Tap Start to begin`, `GET READY`, `Timer running`, `Timer paused`
- Button `Pause timer` while running, `Resume timer` while paused; hidden before the start, during the countdown and once the brew is complete (POUR-74)
- Button `Restart brew`
- Button `Return to recipe`
- There is no Back, Skip, Previous or Next control on this screen (POUR-3)
- Keyboard focus stays on the pause control through pause, resume and step changes; starting with Start moves focus to the timer ring during the countdown and then to `Pause timer` (POUR-76); one hidden live region outside the screen announces each step and status change once (POUR-58)

- Leaving during the 3-2-1 countdown with `Return to recipe` never starts the timer afterwards (flow: `brew-exit-during-countdown`)
- On a phone held sideways the timer sits beside the step and everything fits without scrolling (flow: `brew-sideways`)

## Finish (flow: `brew-finish`)

- Status text `Brew complete`
- Elapsed time `3:30` for the default recipe
- No pause or resume control (POUR-74)
- Button `Finish` (opens the summary)
- Summary screen with an illustration, a short closing line and the recipe's name and time
- Button `Brew again` (summary), `Back to recipes` (summary)
- Button `Return to recipe`
