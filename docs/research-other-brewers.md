# Recipes for brewers Overpour doesn't cover yet

Research for POUR-53, 2026-12-15. This is research only: nothing in the app changes. Each recipe Kevin picks becomes its own ticket.

## What I searched and what I left out

- **Already in the library:** V60, Kalita Wave, Origami, Chemex, and the UFO dripper on a Switch base. I left out recipes for all of these.
- **Brewers covered here:** Orea, April Brewer, Kono, Hario Switch (with its own glass V60 cone), Clever Dripper and Melitta. That's six brewers, with one or two recipes each. AeroPress gets a short note at the end.
- **Where I looked:** the brewer's maker first, then a well-known roaster or coffee writer. I opened every source linked below. I didn't use Instagram and nothing needed a sign-in.
- **Overlap with the competition-recipes document** (`docs/research-competition-recipes.md`, POUR-52):
  - That document already has Martin Wölfl's 2024 Orea V4 recipe and Sherry Hsu's 2022 Orea V3 recipe. I left both out and used Orea's own house recipes instead.
  - The Switch recipe here (Ole Kristian Bøen, 2021) comes from a World Brewers Cup routine, but it isn't in that document, so it isn't a duplicate.
- **Not usable:**
  - **Clever Dripper's own site:** cleverdripper.com is now a parked domain, and the maker's site (abid.com.tw) has no recipe. I used a roaster's recipe instead.
  - **Kono's own site:** coffee-kono.co.jp doesn't resolve. Both Kono recipes come from coffee writers and roasters. A Japanese guide (coffee-labo.co.jp) describes the traditional drop-by-drop Kono method, but it gives no times, temperature or grind.
  - **James Hoffmann's Clever technique and Tetsu Kasuya's Switch "hybrid":** the videos' descriptions carry no recipe, and I only found the numbers in second-hand write-ups.
  - **April's per-coffee recipes on its shop pages:** they don't name a brewer, and one page gives two different times for the second pour (0:35 in the text, 0:30 in its example).
  - **Melitta's US site** returned HTTP 403.
  - **Hario USA's Switch partner recipes** (Partners Coffee, Daddy Got Coffee): the pages load, but the recipe text didn't come through when read automatically, so I couldn't check them.

## How to read the entries

- **Times** are when each step starts, counted from when the timer starts (m:ss). **Water** is the running total in grams, matching how Overpour's steps store `target`.
- **Units:** some sources give water in ml or cc. At brewing temperature 1 ml is close enough to 1 g, so I copied the figure as grams and marked it "(ml in source)".
- **MISSING** means the source doesn't give the value. **DERIVED** means I worked it out from what the source says; the working is shown next to it.
- **"Overpour can't show"** lists anything that doesn't fit today's recipe fields:
  - A step has one start time and one water total.
  - A temperature can only go in the prep notes.
  - A step that adds no water keeps the previous total; that's how the UFO Switch recipe's "close the switch" and "open the switch" steps work today.

---

## Orea

### 1. Orea "Easy Does It: One Cup" (Orea V4)

- **Author:** Orea, the brewer's maker
- **Source:** https://orea.uk/guides-v4 (the recipe card "EASY DOES IT – ONE CUP"). Undated.
- **Coffee:** 16 g
- **Water:** 260 g (ml in source)
- **Total time:** 2:30–3:00
- **Prep notes:**
  - Water: 94°C
  - Grind: medium-coarse, 22–26 clicks on a Comandante
  - Brewer: V4 Narrow with the Fast bottom
  - Filter: the timings assume Orea's Flat paper with its Negotiator insert. For Wave or Sibarist papers, Orea suggests a slightly finer grind.
  - Wet the paper with cold water. Orea says the V4 doesn't need preheating.
  - Pour rate: about 5 g per second, so a 50 g pour takes about 10 seconds.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Spiral pour | 60 g |
| 0:40 | Spiral pour | 110 g |
| 1:15 | Spiral pour | 160 g |
| 1:45 | Spiral pour | 210 g |
| 2:15 | Spiral pour | 260 g |

- **Overpour can't show:** nothing blocks it.
  - Orea treats the times as suggestions: pour again when the water has almost reached the coffee bed.
  - The pour rate would go in a note.
- **In brief:** five even pours on a fixed clock, written by the maker. The cleanest fit in this document.

### 2. Orea "Base ONE" (Orea V3, also V2)

- **Author:** Orea
- **Source:** https://orea.uk/guides-v3 (the recipe card "Base ONE"). Undated.
- **Coffee:** 12 g
- **Water:** 200 g (ml in source)
- **Total time:** 2:00–2:30
- **Prep notes:**
  - Water: 96°C
  - Grind: medium, 20–24 clicks on a Comandante
  - Filter: Orea Wave. No preheat needed.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Spiral pour | 50 g |
| 0:40 | Spiral pour | 100 g |
| 1:10 | Spiral pour | 150 g |
| 1:40 | Spiral pour | 200 g |

- **Overpour can't show:** nothing blocks it. The same note as above applies: the times are a guide, so pour when the water has almost reached the bed.
- **In brief:** a smaller, four-pour version of the same idea for the older Orea. If Kevin wants only one Orea recipe, recipe 1 is the one to add.

## April Brewer

### 3. April Coffee: 13 g / 200 g two-pour recipe

- **Author:** April Coffee Roasters (Copenhagen), from their "Coffee with April" video series, episode 154
- **Source:** "How to Brew Different Volumes with the April Brewing Kit", published 17 December 2020: https://www.youtube.com/watch?v=X-fXQKqkYxI (the recipe is in the video description)
- **Coffee:** 13 g
- **Water:** 200 g
- **Total time:** 2:40–3:00
- **Prep notes:**
  - Water: 94°C. April uses filtered water at about 45 ppm total hardness.
  - Grind: 26 clicks on a Comandante
  - Brewer: April Brewer. The filter is MISSING; the video only says "April Brewing Kit".
  - Each pour lasts 10 seconds: the first 30 g in circles, then 70 g into the centre.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour 100 g by 0:10: 30 g in circles, then 70 g in the centre | 100 g |
| 0:35 | Pour 100 g by 0:45, the same way | 200 g (DERIVED: 100 + 100) |

- **Overpour can't show:**
  - The pour's end time (by 0:10, by 0:45). That would only be a note.
  - The circle/centre split within one pour. That would only be a note too.
- **In brief:** April's signature two-pour structure, from the maker, with a clean fit.
- **Bigger versions:** the same video gives 20 g / 300 g (a third pour at 1:05, 30 clicks, 3:10–3:30) and 30 g / 500 g. These could be extra recipes later.

## Kono

### 4. Alvin Cheng's small Kono recipe

- **Author:** Alvin Cheng. Published by Andrew Pautler on Pull & Pour Coffee.
- **Source:** https://pullandpourcoffee.com/small-kono-pour-over-recipe/ (the page data dates it 10 June 2021)
- **Coffee:** 15 g
- **Water:** 240 g
- **Total time:** about 3:30
- **Prep notes:**
  - Water: 95°C (205°F)
  - Grind: medium-fine. No grinder or setting is named.
  - Brewer and filter: Kono dripper with a conical filter; rinse the filter first. The model (Meimon or another) isn't named.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 (DERIVED: the bloom is the first step) | Bloom | 45 g |
| 0:35 | Low, slow, gentle circular pours | 110 g |
| 1:10 | Gentle circular pour, before the bed fully drains | 180 g |
| 1:55 | Pour round the edge to wash down grounds, then circular pours | 240 g |

- **Overpour can't show:** nothing blocks it.
  - The source says "around" for each time and says to pour again before the bed fully drains.
  - The bloom's start time isn't stated, so 0:00 is assumed.
- **In brief:** a familiar four-step pulse recipe that suits Kono's cone.

### 5. Bean Bros. Kono recipe

- **Author:** Bean Bros. (roaster)
- **Source:** https://beanbros.co/blogs/brew-guides/brewing-with-the-kono-dripper. Undated.
- **Coffee:** 12 g
- **Water:** 200 g
- **Total time:** "five to five and a half minutes" for it all to drain
- **Prep notes:**
  - Water: 99°C for the bloom, then 97°C
  - Grind: MISSING
  - Filter: wet it first
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom, then swirl | 30 g |
| 1:00 (DERIVED: "let it sit for one minute") | Swirl, then pour | 130 g |
| about 3:00 (DERIVED: "let it sit for two minutes"; unclear whether that counts from the start or the end of the pour) | Final pour, gentle swirls | 200 g |

- **Overpour can't show:**
  - A temperature change between pours.
  - The last pour's start time is uncertain.
  - The grind is missing.
- **In brief:** slow and hot. A weaker candidate than recipe 4.

## Hario Switch (with its own glass V60 cone)

### 6. Ole Kristian Bøen's Switch recipe

- **Author:** Ole Kristian Bøen (Norway). He used it in his 2021 World Brewers Cup routine. Published by HARIO Europe.
- **Source:** https://www.hario-europe.com/blogs/hario-community/ole-kristian-boens-switch-recipe, 15 December 2021
- **Coffee:** 16.5 g
- **Water:** 240 g (the header says 240 ml; the steps are in grams and add up to 240)
- **Total time:** 3:00–3:15
- **Prep notes:**
  - Water: 96°C
  - Grind: medium-fine. No grinder or setting is named.
  - Brewer: glass Switch, 02 size
  - Filter: MISSING
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Switch closed: pour the bloom | 50 g |
| 0:40 (DERIVED: "bloom for 40 seconds") | Open the switch, then straight away pour 100 g in the centre | 150 g (DERIVED: 50 + 100) |
| 1:30 | Close the switch, then pour 90 g in circles | 240 g (DERIVED: 150 + 90) |
| 2:10 | Open the switch and let it drain | 240 g |

- **Overpour can't show:** nothing blocks it.
  - Opening and closing the switch fit the way the UFO Switch recipe's steps work today.
  - Two steps combine a switch change with a pour. They would be one step each ("Open the switch and pour to 150 g").
- **In brief:** a hybrid recipe that alternates the switch: closed, open, closed, open. It's from the maker's own site and gives V60 owners a Switch recipe.

### 7. Hario's instruction-manual recipe (immersion)

- **Author:** Hario. This is the manual for the glass Switch, linked as "USER MANUAL" from Hario Europe's Switch product page.
- **Source:** https://www.hario-europe.com/cdn/shop/files/HARIO_Switch_Glass_Manual_SSD-EU2610.pdf. Undated.
  - The research agent read this PDF. My own re-read couldn't extract the text (no PDF tools here), so check the numbers before adding it.
- **Coffee:** 20 g (02 size)
- **Water:** about 240 g (ml in source)
- **Total time:** MISSING. The steep is "approximately 2 min"; the drain time isn't given.
- **Prep notes:**
  - Water: MISSING (just "hot water")
  - Grind: medium
  - Filter: V60 02 paper
  - Stirring is optional, for a stronger cup.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Switch closed: pour all the water | 240 g |
| 2:00 (DERIVED: the 2-minute steep timed from the pour) | Open the switch and let it drain | 240 g |

- **Overpour can't show:** the steps fit, but the temperature and total time are missing.
- **In brief:** the simplest possible Switch brew. It's useful as a "lazy" option, but it needs a temperature and total time before it can go in.

## Clever Dripper

### 8. Ozone Coffee Clever Dripper recipe

- **Author:** Ozone Coffee (UK roaster)
- **Source:** https://ozonecoffee.co.uk/pages/brew-guide-clever-dripper. Undated.
- **Coffee:** 15 g
- **Water:** 250 g
- **Total time:** about 3:30. Lift the dripper off once it has mostly drained, between 3:00 and 3:30.
- **Prep notes:**
  - Water: 95°C
  - Grind: medium filter grind. No grinder or setting is named.
  - Filter: rinse it in the dripper over the mug, then pour away the rinse water. The 300 ml Clever takes size 2 papers and the 500 ml takes size 4.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour all the water, then stir gently for about 15 s | 250 g |
| 0:15 (DERIVED: after the ~15 s stir) | Put the lid on and steep | 250 g |
| 2:15 | Set the Clever on the mug or carafe to open the valve and drain | 250 g |

- **Overpour can't show:** nothing blocks it.
  - Stirring, the lid and setting the brewer on a mug all become steps with no new water, like the Switch steps today.
  - The 15-second stir sits inside the first step.
- **In brief:** a full-immersion brew that uses the timer mostly as a steep clock. It fits, but the timer does less than in a pour-over.
- **Also seen, not written up:**
  - The North American Clever distributor's recipe (cleverbrewing.coffee): 18.5 g / 310 g, boiling water, 2:30. It pours the water before the coffee and starts the timer after, so no step pours water while the timer runs.
  - Archers Coffee's recipe (archerscoffee.com): a 55 ml bloom and a 200 ml pour at 0:30, given in ml.

## Melitta

### 9. Melitta Japan: Hasami porcelain filter

- **Author:** Melitta Japan, the maker
- **Source:** https://www.melitta.co.jp/enjoyment/how_to/brewing_with_hasamicoffeefilter/ (in Japanese; the page data dates it 1 August 2024)
- **Coffee:** 8 g per cup
- **Water:** 140 g per cup (cc in source); a cup is 125 cc
- **Total time:** MISSING
- **Prep notes:**
  - Water: MISSING. Melitta says to adjust the temperature to the beans.
  - Grind: MISSING. It only says to use more coffee for a coarser grind.
  - Brewer: Melitta one-hole cone (Hasami porcelain, 1x1 or 1x2 size). Fold the paper's seams and warm the filter and server first.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom with about as much water as coffee, for 20–30 s | 8 g (DERIVED: "same amount as the coffee") |
| 0:20–0:30 | Pour the rest of the water for the number of cups in one go | 140 g |

- **Overpour can't show:**
  - The temperature, grind and total time are all missing.
  - The bloom time is a range.
  - Scaling to two cups (16 g / 280 g) is DERIVED from "per cup", not stated as a recipe.
- **In brief:** Melitta's classic method is deliberately simple: the single-hole filter controls the flow. It's authentic but thin, and needs filling in.

### 10. Ryan Woldt, quoting ProjectBarista.com (Melitta cone)

- **Author:** Ryan Woldt (Roast! West Coast), quoting a recipe from ProjectBarista.com
- **Source:** https://roastwestcoast.substack.com/p/coffee-smarter-melitta-filter-coffee-dripper, 27 October 2020
- **Coffee:** 21 g
- **Water:** 300 g (ml in source)
- **Total time:** 3:00–3:20
- **Prep notes:**
  - Water: 88°C
  - Grind: medium-coarse
  - Filter: MISSING
- **Steps:** the source gives a 30-second bloom and then a pour every 15 seconds, in six 50 ml pours. The times below are DERIVED from that.

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom | 50 g |
| 0:30 | Pour | 100 g |
| 0:45 | Pour | 150 g |
| 1:00 | Pour | 200 g |
| 1:15 | Pour | 250 g |
| 1:30 | Pour | 300 g |

- **Overpour can't show:** nothing blocks it, but the source contradicts itself. The prose under the recipe says 20 g of coffee and a 40–50 g bloom, not 21 g and 50.
- **In brief:** second-hand and inconsistent. Use it only if Melitta's own recipe is too thin.

---

## AeroPress and other immersion brewers: does the timer suit them?

- **The official recipe** is at https://aeropress.com/pages/how-to-use ("Signature Brew"):
  - 16–18 g of medium-ground coffee and water at 85°C, filled to the 4 mark on the chamber
  - stir for about 3 seconds
  - set the plunger in to hold a vacuum
  - wait 60 seconds (30 seconds with fresh, finer grounds)
  - press until the hiss starts and stops
- **Short answer: the timer suits it only loosely.**
  - There is one pour. The rest is a stir, a steep and a press.
  - The water is measured by a mark on the chamber, so the official recipe gives no grams.
  - The press ends by sound, not by time.
- **What would work today:** a two-step "pour at 0:00, press at 1:00" recipe, with the stir and plunger in notes. It would work as a steep timer, but it would add little over a kitchen timer.
- **The Clever Dripper (recipe 8) is the same case:** immersion recipes fit Overpour's steps as no-water steps, but they don't use its pour guidance.

## Ranked shortlist

1. **Orea "Easy Does It" (Orea V4), recipe 1:**
   - from the maker
   - five clean pours on the clock
   - adds the library's first Orea recipe
2. **April Coffee 13 g / 200 g (April Brewer), recipe 3:**
   - from the maker
   - two pours
   - an exact fit, with bigger sizes ready in the same source
3. **Ole Kristian Bøen (Hario Switch), recipe 6:**
   - published by Hario
   - uses the switch steps Overpour already supports
   - gives the many V60 owners with a Switch base something new
4. **Alvin Cheng (Kono), recipe 4:**
   - a simple four-pour recipe that fits exactly
   - the source is a coffee writer, not the maker, whose site is down
5. **Ozone Coffee (Clever Dripper), recipe 8:**
   - a popular brewer
   - fits as an immersion recipe with steps that add no water
6. **Melitta Japan (Melitta cone), recipe 9:**
   - the maker's own method
   - temperature, grind and total time are missing, so Kevin would need to accept that or pick recipe 10
7. **Orea "Base ONE" (Orea V3), recipe 2:** a second Orea recipe. Add it only if Orea gets more than one.
8. **Hario manual immersion (Hario Switch), recipe 7:** missing a temperature and total time, and the numbers need a second check.
9. **Ryan Woldt / ProjectBarista (Melitta cone), recipe 10:** second-hand, and its numbers disagree with each other.
10. **Bean Bros. (Kono), recipe 5:** a two-temperature recipe with an uncertain last pour time and no grind.

**Feature gaps these recipes expose**, any of which could become its own ticket:
- a temperature on each step (Bean Bros. Kono)
- a pour that must end by a given time (April's 10-second pours)
- step types for stir, steep and press, so immersion brewers (Clever, AeroPress) read naturally
