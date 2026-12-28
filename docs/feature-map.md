# Overpour feature map

The shared vocabulary for screens and controls. Names in backticks are accessible names (or visible labels) exactly as the browser exposes them.
`scripts/drive.mjs` uses every one of them, and `tests/feature-map.test.js` fails if a name here is missing from the driver.
Run the driver with `npm run e2e`; it saves screenshots to `artifacts/<flow>-<viewport>.png` (390x844 phone and 1280x800 desktop).

## Home (flow: `home`)

- Heading `Choose a recipe.`
- Featured card button `Open Tetsu Kasuya 4:6 recipe`
- `All recipes` button
- Bottom navigation `Main navigation` with buttons `Home` and `Library`
- Header label `Offline ready` only once a service worker is active (flow: `offline-shell`); `Not yet available offline` when registration or install fails or service workers are unavailable, and nothing while it is still installing; a release is saved for offline use only once all its files are, and a stalled network shows the saved app after 3 seconds (POUR-88), and a server error shows it at once (POUR-89); a new release opens only once its files are saved too, so a weak connection shows the saved app and never an empty screen (POUR-98); the app opens offline right after the first visit, whatever Vary header its files came with (POUR-90)

## Library (flows: `library-filter`, `library-offline-line`)

- Heading `Library`
- Line `Every recipe works offline.` under the heading only once a service worker is active, appearing in place if that happens while the Library is open; nothing while it is installing or when it cannot install (POUR-104)
- Each recipe row shows its brewer, `30g : 500g` coffee and water, and ratio
- Select `PORTION SIZE` (options `Any amount`, then one per distinct water amount, such as `500 ml`)
- Select `COFFEE WEIGHT` (options `Any amount`, then one per distinct dose, such as `30 g`)
- Both selects are remembered on the device and restored when the Library opens; `Any amount` clears them
- Empty state `No recipes match these filters.`

## Detail (flow: `detail`)

- Heading with the recipe name, for example `James Hoffmann V60`
- Level 2 headings `PREP`, `SOURCE` and `METHOD` title the recipe's sections, so a screen reader can jump between them; a recipe without a source has no `SOURCE` heading (POUR-106)
- Region `Recipe measurements`
- Button `Brew this recipe`, or `Return to brew` with the elapsed time while a brew of this recipe is paused; it opens the paused brew (POUR-95)
- Button `☆ Set as default`, which becomes `★ Default recipe`; it follows a default picked in another tab without redrawing the screen (POUR-105)
- Button `Back`
- Switch `Sound cues` (flow: `sound-cues`), off by default and remembered on the device; it and `Count my brews` follow a change made in another tab (POUR-99); when on, a beep at each new pour step and a double beep when the brew completes
- Switch `Count my brews` (flow: `pour-counter`), on by default and remembered on the device, with a one-line disclosure; when on, a finished brew adds one to an anonymous count by method and the screen shows today's count for the recipe's method, for example `128 V60s brewed today`, or no line when none were brewed (POUR-130); when off, the app sends nothing
- When a choice (or a Library filter) cannot be saved, a notice says so on that screen until a save works, and the switch keeps its real setting; a notice never follows to the next screen (flow: `settings-not-saved`, POUR-89)
- Source credit link, such as `@dailycafeclub` or `Hario UK`, on every recipe that names a person or roaster (POUR-86); recipes without a source show none

## Recipe links (flow: `share-link`)

- Each recipe opens at /r/ followed by its id, for example /r/v60-30-500 for `James Hoffmann V60`, in a fresh browser and offline; the address stays there while the recipe (or its brew) shows, so a reload reopens it
- The page at that address carries that recipe's title in its Open Graph tags, so a pasted link previews with the recipe name
- Button `Share recipe`: opens the system share sheet, or copies the link and shows `Link copied` where there is no share sheet
- An unknown id opens the Library with the notice `That recipe link is not in Overpour`; like every notice it has a `Dismiss notice` button, so on a phone held sideways it never has to sit over the filters (POUR-117)

## Navigation (flow: `back-navigation`)

- Every screen change adds one browser history entry, so browser Back and Android back return one screen at a time and Forward goes again (POUR-57)
- The recipe and brew screens have the recipe's address (/r/ and its id); every other screen is /; a reload reopens the recipe, and a reload in the Library stays in the Library (POUR-126)
- Back during a brew does what `Return to recipe` does: the brew pauses and the recipe shows; Forward shows the paused brew. The brew itself is never in the address or storage (POUR-17)
- Back from the first screen leaves the app, as on any site
- A new screen opens at the top; Back returns to the same place in the list (POUR-81), also after Back, Forward, Back (POUR-97); Forward returns to the place a screen was left with Back (POUR-121)
- The second tap of a double tap never presses a button on the screen the first tap opened (POUR-88), and holding Enter presses a button once (POUR-89)
- Each screen has its own browser title, and opening one moves focus to its heading (POUR-83), also when history jumps from one recipe straight to another (POUR-90)

## Brew (flow: `brew-start-pause-reset`)

- Button `Start brew timer` (the Start overlay on the ring; only before the brew starts)
- Status text `Tap Start to begin`, `GET READY`, `Timer running`, `Timer paused`
- Button `Pause timer` while running, `Resume timer` while paused; hidden before the start, during the countdown and once the brew is complete (POUR-74)
- Button `Restart brew`
- Button `Return to recipe`
- There is no Back, Skip, Previous or Next control on this screen (POUR-3)
- The brew screen opens with focus on Start, and focus moves from Pause to Finish when the brew ends (POUR-88); keyboard focus stays on the pause control through pause, resume and step changes; starting with Start moves focus to the timer ring during the countdown and then to `Pause timer` (POUR-76); one hidden live region outside the screen announces each status change once (POUR-58), each preview with how many seconds are left, and each step when it starts (POUR-96), and is empty on every other screen

- The large goal weight is always the current step's, until that step ends; the next step is previewed below it in a smaller `UP NEXT` line with its weight and the seconds left (POUR-127). The preview starts 10 seconds early, or for the last third of a step shorter than 30 seconds (POUR-89, POUR-125); before a step without water the hint does not ask for the kettle (POUR-96)
- A button held down while the countdown or step changes still works when it is released (flow: `brew-press-during-change`, POUR-90)
- Time spent redrawing the screen still counts as brew time (flow: `brew-slow-screen`)
- Changing the device clock while the brew is on screen leaves the brew time, pause and resume unchanged (flow: `brew-clock-jump`, POUR-92); setting it forward while the page is hidden counts as sleep, because a page cannot tell the two apart; sleep before the brew starts is never counted (flow: `brew-lock-in-countdown`, POUR-99)
- Leaving during the 3-2-1 countdown with `Return to recipe` never starts the timer afterwards (flow: `brew-exit-during-countdown`)
- On a phone held sideways the timer sits beside the step and everything fits without scrolling, down to 320px high (flow: `brew-sideways`)
- Pausing or leaving at the moment a step starts or the brew ends still gives that cue and counts the brew (flow: `brew-cue-on-pause`)

## Finish (flow: `brew-finish`)

- Status text `Brew complete`
- Elapsed time `3:30` for the default recipe
- No pause or resume control (POUR-74)
- Button `Finish` (opens the summary)
- Summary screen with an illustration, a short closing line and the recipe's name and time
- Back from the summary shows the recipe, and Forward shows the summary again (POUR-91)
- On a phone held sideways the closing line and recipe name show above the summary buttons, not behind them, and every summary scene fills the picture side to side (flow: `brew-sideways`, POUR-91)
- Button `Brew again` (summary), `Back to recipes` (summary)
- Button `Return to recipe`
