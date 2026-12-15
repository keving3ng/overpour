# Roasters' own pour-over recipes worth adding to Overpour

Research for POUR-54, 2026-12-15. This is research only: nothing in the app changes. Each recipe Kevin picks becomes its own ticket.

## What I searched and what I left out

- **Searched for:** brew guides that specialty roasters publish on their own websites, for any pour-over brewer. I looked at Canadian roasters on purpose; five of the ten recipes come from four of them.
- **Where I looked:** each roaster's own site. I opened every source linked below on 2026-12-15 and each loaded (HTTP 200). I didn't use Instagram and nothing needed a sign-in.
- **What's already in the app, for comparison:**
  - V60: Tetsu Kasuya 4:6 (20 g / 300 g), Kasuya 10-Pour (20 g / 300 g), James Hoffmann (30 g / 500 g), Small-batch V60 (15 g / 250 g), Chad Wang (15 g / 250 g), Jun's One Pour (15 g / 225 g)
  - Kalita Wave: Clean & Sweet (20 g / 320 g, four pours)
  - Origami: Bright Morning (15 g / 250 g)
  - Chemex: two Counter Culture recipes (45 g / 750 g and 60 g / 1000 g), both 93°C with a pour every 30 seconds
  - UFO dripper on a Switch: the 2026 champion's recipe (15 g / 200 g)
- **Left out because they're covered elsewhere:** Counter Culture (already in the app), and the roasters used in the two sibling research documents (Wildkaffee, April Coffee, Bean Bros., Ozone).
- **Usable, but too close to what's in the app** (not written up below):
  - **Pilot Coffee Roasters (Toronto), pour over:** https://pilotcoffeeroasters.com/pages/how-to-brew-pour-over. 20 g / 320 g like Clean & Sweet, in three pours (60 g at 0:00, to 220 g at 0:45, to 320 g at 2:00), 3:15–3:30. The temperature is only "30 seconds off the boil".
  - **Pilot, Chemex:** https://pilotcoffeeroasters.com/pages/how-to-brew-with-a-chemex. 30 g / 480 g; another mid-sized Chemex next to Counter Culture's.
  - **49th Parallel (Vancouver), V60:** https://49thcoffee.com/blogs/brew-guides/pour-over. 20 g / 330 g, a 60 g bloom then the rest in one pour from 0:30, about 3:30. Close to the Kasuya and Chad Wang V60s; 49th Parallel's Chemex (recipe 4) differs more.
  - **Square Mile (London), V60:** https://shop.squaremilecoffee.com/blogs/all/v60-brew-guide. 15 g / 250 ml in five equal pours every 30 seconds, which is very close to the Small-batch V60 and has no temperature.
  - **Stumptown (Portland), V60:** https://www.stumptowncoffee.com/pages/brew-guide-hario-v60. 21 g / 360 g, 3:00, but the bloom has no weight ("just enough water to cover the grounds").
  - **Sightglass (San Francisco), V60:** https://sightglasscoffee.com/pages/sightglass-brewing-guides-v60. 20 g / 320 g, but no times after 0:45.
  - **Phil & Sebastian (Calgary), Kinto:** https://philsebastian.com/pages/kinto-brewing-guide. 25 g / 425 g on a metal-filter Kinto set, with no water temperature.
- **Not usable:**
  - **Intelligentsia (Chicago):** one recipe for all brewers, with no temperature, total time or times for the pours.
  - **Pallet Coffee Roasters (Vancouver):** the steps contradict each other (it says to "add another 60g of coffee", and the "final" pour is followed by another).
  - **Detour, Chemex:** the later pours are timed by the water level dropping, not the clock.
  - **Blue Bottle:** HTTP 403 to automated reads, so I couldn't check it.
  - **Onyx:** its guides are per coffee and live on a third-party site (brew.link), not its own.
  - **Drop Coffee (Sweden):** the Kalita page has no recipe in its text (probably an image or video).
  - **Canadian roasters with no written recipe I could use:** Propeller (pages have only a title), Transcend (grind advice only), Monogram (no recipes on its own site; the ones in search results are on third-party sites), Rogue Wave (no brew guides), Nemesis (French press and AeroPress only), Rosso (videos only), Ethica (empty page), Elysian and De Mello (no guide found). Luna and Social didn't load (timeout, expired certificate).

## How to read the entries

- **Times** are when each step starts, counted from when the timer starts (m:ss). **Water** is the running total in grams, matching how Overpour's steps store `target`.
- **Units:** some sources give water in ml. At brewing temperature 1 ml is close enough to 1 g, so I copied the figure as grams and marked it "(ml in source)". Fahrenheit temperatures are converted to °C and rounded.
- **MISSING** means the source doesn't give the value. **DERIVED** means I worked it out from what the source says; the working is shown next to it.
- **"Overpour can't show"** lists anything that doesn't fit today's recipe fields:
  - A step has one start time and one water total.
  - A temperature can only go in the prep notes.
  - A step that adds no water (a stir or swirl) keeps the previous total.

---

## 1. Kurasu Kyoto: Kalita Wave, 14 g / 200 g

- **Roaster:** Kurasu (Kyoto, Japan)
- **Source:** "How to brew with Kalita Wave by Kurasu Kyoto 2023", 13 March 2023: https://kurasu.kyoto/blogs/kurasu-journal/how-to-brew-with-kalita-wave-2023
- **Brewer:** Kalita Wave 155 with Kalita Wave 155 filters
- **Coffee:** 14 g
- **Water:** 200 g
- **Ratio:** 1:14.3 (DERIVED: 200 ÷ 14)
- **Total time:** about 2:05–2:15
- **Prep notes:**
  - Water: 92°C
  - Grind: coarse. No grinder or setting is named.
  - Rinse the filter starting from the centre while holding its edge down, so the paper keeps its shape.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | First pour: 30 g | 30 g |
| 0:40 | Second pour: 30 g, poured hard onto the bed | 60 g |
| 1:10 | Last pour: 140 g in one thin stream at the centre | 200 g |

- **Overpour can't show:** nothing blocks it. The page says to double it for two cups with a coarser grind; that could go in the description.
- **In brief:** a stronger, quicker Kalita cup than Clean & Sweet. Two small pours, then one long thin pour in the centre carries most of the water.

## 2. Hatch Coffee: "The Triple Double" (V60 or Origami)

- **Roaster:** Hatch Coffee (Markham, Ontario, Canada)
- **Source:** "Brew Guides & Recipes", recipe A: https://hatchcrafted.com/brew-guides. Undated.
- **Brewer:** a cone brewer ("V60, Origami, etc."). Hatch suggests it for coffees that drain slowly, such as a washed Ethiopian.
- **Coffee:** 15 g
- **Water:** 240 g (ml in source)
- **Ratio:** 1:16
- **Total time:** 2:10–2:20
- **Prep notes:**
  - Water: about 94°C
  - Grind: about 22–24 clicks on a Comandante C40. Go coarser if the brew runs past 2:20, finer if it finishes before 2:10.
  - Pour speed: about 6 ml per second
  - Rinsing the filter: MISSING
- **Steps:** every pour is 80 g, half in a circle and half in the centre.

| Start | Step | Water total |
|---|---|---|
| 0:00 | 40 g in a circle, then 40 g in the centre | 80 g |
| 0:40 | 40 g in a circle, then 40 g in the centre | 160 g |
| 1:20 | 40 g in the centre, then finish with 40 g in a circle | 240 g |

- **Overpour can't show:** the circle-then-centre split inside each pour fits in the step note. The pour speed is a prep note.
- **In brief:** three equal pours 40 seconds apart, with no separate bloom. It has a grinder setting and a rule for adjusting it, which few recipes in the app give.

## 3. Hatch Coffee: "The Vortex" (V60 or Origami)

- **Roaster:** Hatch Coffee (Markham, Ontario, Canada)
- **Source:** the same page, recipe B: https://hatchcrafted.com/brew-guides
- **Brewer:** a cone brewer ("V60, Origami, etc."). Hatch suggests it for fast-draining coffees: naturals, honey, anaerobic and other long-fermented coffees.
- **Coffee:** 16 g
- **Water:** 240 g (ml in source)
- **Ratio:** 1:15
- **Total time:** 2:15–2:30
- **Prep notes:**
  - Water: about 92°C
  - Grind: about 22–24 clicks on a Comandante C40. Go coarser past 2:30, finer under 2:15.
  - Pour speed: about 5 ml per second
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour 60 g in a circle | 60 g |
| 0:50 | Pour in a circle to 240 g. When the slurry is halfway down, swirl the brewer gently three times. | 240 g |

- **Overpour can't show:** the swirl happens "when the slurry is halfway", not at a set time, so it belongs in the note rather than as its own timed step.
- **In brief:** a long 50-second bloom, then one pour. It's also the only recipe I found that a roaster aims at a type of coffee (processed, fast-draining beans) rather than at a brewer.

## 4. 49th Parallel: Chemex, 40–44 g / 660 g

- **Roaster:** 49th Parallel Coffee Roasters (Vancouver, Canada)
- **Source:** "Chemex Brew Guide", 1 June 2023: https://49thcoffee.com/blogs/brew-guides/chemex-brew-guide
- **Brewer:** Chemex (the page links the 6-cup Classic)
- **Coffee:** 40–44 g. The page gives a range, not one number.
- **Water:** 660 g
- **Ratio:** 1:16.5 at 40 g, 1:15 at 44 g (both in the source)
- **Total time:** 4:00–4:15
- **Prep notes:**
  - Water: 98–99°C (208–210°F)
  - Grind: medium-coarse to coarse
  - Wet the Chemex and filter well with hot water first.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: 80 g, then swirl to wet all the grounds | 80 g |
| 0:30 | Pour slowly to 430 g, finishing between 1:15 and 1:20. Then stir the bed gently. | 430 g |
| 2:00 | Pour slowly to 660 g, finishing between 2:45 and 2:50. Wait 10–15 seconds, then swirl to settle the bed. | 660 g |

- **Overpour can't show:**
  - "Finish this pour by 1:20" is a pace, which only fits in the note.
  - Overpour needs one coffee weight. Picking 40 g or 44 g, or splitting the difference, is Kevin's call; the source supports either end.
- **In brief:** a hotter, faster Chemex than Counter Culture's: two big pours instead of five, just off the boil, done in about four minutes.

## 5. Coffee Collective: Kalita Wave 185, 32 g / 500 g

- **Roaster:** Coffee Collective (Copenhagen, Denmark)
- **Source:** "Kalita Wave" brew guide: https://coffeecollective.dk/pages/brew-guide/kalita-wave. Undated.
- **Brewer:** Kalita Wave 185. The same page gives 16 g / 250 g for the Wave 155, with a 30 g bloom and the same times.
- **Coffee:** 32 g
- **Water:** 500 g
- **Ratio:** 1:15.6 (DERIVED: 500 ÷ 32)
- **Total time:** 1:45–2:45 (the page's "infusion time")
- **Prep notes:**
  - Water: 92–95°C
  - Grind: the summary box says "Medium/Filter"; step 2 says medium-coarse.
  - Rinse the filter paper.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: 60 g, wetting all the coffee; leave it 30 seconds | 60 g |
| 0:30 | Pour the rest slowly and steadily, circling from the centre out and back, reaching 500 g by about 1:45 | 500 g |
| 1:45 | Let it drain; stir quickly before serving | 500 g |

- **Overpour can't show:** the "reach 500 g by 1:45" pace goes in the note; the final stir happens after brewing.
- **In brief:** the app's first large flat-bottomed brew. Two cups with one long slow pour after the bloom, compared with Clean & Sweet's four pours for one cup.

## 6. Heart Coffee Roasters: V60, 22 g / 360 g

- **Roaster:** Heart Coffee Roasters (Portland, Oregon, USA)
- **Source:** "V60 Brew Recipe": https://www.heartroasters.com/pages/v60. Undated.
- **Brewer:** V60
- **Coffee:** 22 g
- **Water:** 360 g
- **Ratio:** 1:16.4 (DERIVED: 360 ÷ 22)
- **Total time:** 2:20–2:30 contact time
- **Prep notes:**
  - Water: 200–205°F (about 93–96°C): wait 45 seconds to a minute after the boil
  - Grind: medium-fine
  - Rinse the filter well; settle the grounds into an even bed.
- **Steps:** the page doesn't say when to start the timer. The times below are DERIVED, counting from the start of the bloom: a 20-second wait after the bloom, then a pour that "should take" 1:50 to 2:00.

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: 40–50 g, then stir hard so all the coffee is wet | 50 g (the source says 40–50 g) |
| 0:20 | Pour slowly into the centre, keeping the water barely above the coffee, until 360 g | 360 g |
| about 2:10–2:20 | At 360 g, stir once more to bring grounds down off the sides, then let it drain | 360 g |

- **Overpour can't show:** the bloom is a range; the step needs one number, so I put the top of the range. The timings depend on when the timer starts, which the page doesn't say.
- **In brief:** a bigger cup with a stirred bloom and one slow centre pour of nearly two minutes. Chad Wang's centre pour is short and fast; this one is long and gentle.

## 7. Subtext Coffee Roasters: Kalita Wave 155 or Orea, 14 g / 230 g

- **Roaster:** Subtext Coffee Roasters (Toronto, Canada)
- **Source:** "Grind and Brew Guide": https://www.subtext.coffee/pages/brew-guide. Undated. You pick a grinder and a brewer and the page shows the recipe. The recipe text isn't in the page itself: the page's script loads it from Subtext's own data file, https://subtextal.github.io/subtext-data/Grind_Map_Data.csv. The figures below are from the 1Zpresso K-Ultra row in that file.
- **Brewer:** "Kalita155/ Orea with Wave Filter". Subtext says it tested on a steel Kalita 155 with Kalita filters, and on an Orea V3.
- **Coffee:** 14 g
- **Water:** 230 g
- **Ratio:** 1:16.4 (DERIVED: 230 ÷ 14)
- **Total time:** 3:10–3:40
- **Prep notes:**
  - Water: 96°C
  - Grind: 6.5–7.4 on a 1Zpresso K-Ultra, counted from one click after the burrs touch. The page gives settings for other grinders too.
  - Rinse the filter with hot water and empty the carafe.
- **Steps:** after 80 g the source says to keep pouring 30 g at a time, pausing 10–12 seconds between pours. Five pours of 30 g take it from 80 g to 230 g (DERIVED: 150 ÷ 30 = 5). Their start times are MISSING; how long each pour takes isn't given.

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour 40 g in circles, then swirl three times | 40 g |
| 0:45 | Pour to 80 g, then pause 10 seconds | 80 g |
| MISSING | Pour 30 g, pause 10–12 s | 110 g |
| MISSING | Pour 30 g, pause 10–12 s | 140 g |
| MISSING | Pour 30 g, pause 10–12 s | 170 g |
| MISSING | Pour 30 g, pause 10–12 s | 200 g |
| MISSING | Pour 30 g, then swirl twice | 230 g |

- **Overpour can't show:** the pulse pours have no clock times. They could be guessed (for example one every 15 seconds), but that would be invented, so the ticket that adds this should either ask Subtext or show them as one "pulse to 230 g" step.
- **In brief:** small, frequent pours on a flat-bottomed brewer, at 96°C, for a smaller cup. Nothing in the app pulses this way on a flat bed.

## 8. Detour Coffee Roasters: V60, 25 g / 400 g

- **Roaster:** Detour Coffee Roasters (Ontario, Canada; the page doesn't give a city)
- **Source:** "Brewing Pour Over": https://detourcoffee.com/pages/brewing-pour-over. Undated.
- **Brewer:** Hario V60
- **Coffee:** 25 g
- **Water:** 400 g
- **Ratio:** 1:16
- **Total time:** 3:15 in the summary; the tips say about 3 minutes, give or take 30 seconds.
- **Prep notes:**
  - Water: 94°C (200°F)
  - Grind: medium-coarse, like kosher salt
  - Fold back the filter's seam, then rinse it in the brewer.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Bloom: 50 g over 20 seconds, then stir | 50 g |
| 0:40 (DERIVED: 20 s pour + 20 s rest) | Pour 200 g in circles, then wait 20 seconds | 250 g |
| MISSING | Pour the last 150 g in circles and let it drain | 400 g |

- **Where the source disagrees with itself:** the tips say to stir "after the initial 100g", but the steps give a 50 g bloom.
- **Overpour can't show:** the last pour's start time is MISSING; it depends on how long the 200 g pour takes.
- **In brief:** a mid-sized V60 between the one-cup recipes and Hoffmann's 500 g, with a stirred bloom and three pours.

## 9. La Cabra: V60, 15 g / 250 g

- **Roaster:** La Cabra (Aarhus, Denmark)
- **Source:** "V60 Brew Guide": https://lacabra.com/pages/v60-brew-guide. Undated.
- **Brewer:** V60
- **Coffee:** 15 g
- **Water:** 250 g, purified to about 30–50 ppm
- **Ratio:** 1:16.7 (DERIVED: 250 ÷ 15)
- **Total time:** 3:00
- **Prep notes:**
  - Water: 96°C
  - Grind: medium-fine
  - Rinse the filter.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Start the timer and pour 60 g | 60 g |
| 0:45 | Pour to 155 g | 155 g |
| 1:30 | Pour to 250 g | 250 g |

- **Source error:** the page prints 155 g as "1.94oz". 155 g is about 5.5 oz, so the ounce figure is wrong; the gram figure fits the rest of the recipe.
- **Overpour can't show:** nothing blocks it.
- **In brief:** the same size as the Small-batch V60 but with a big 60 g bloom (four times the dose), pours 45 seconds apart, and a slower 3:00 finish.

## 10. Tim Wendelboe: any dripper, 32.5 g / 500 g

- **Roaster:** Tim Wendelboe (Oslo, Norway)
- **Source:** "How to brew pourover and filter coffee": https://timwendelboe.no/pages/how-to-brew-pourover-and-filter-coffee. Undated.
- **Brewer:** not named ("your dripper")
- **Coffee:** 32.5 g (the page's rule is 65 g per litre)
- **Water:** 500 g
- **Ratio:** 1:15.4 (DERIVED: 500 ÷ 32.5)
- **Total time:** about 3:00–3:30 (DERIVED: the page says pouring takes 2–2.5 minutes, then about a minute for the rest to drip through)
- **Prep notes:**
  - Water: MISSING (the page only says to rinse the filter with hot water)
  - Grind: "for filter brewing"; grind finer for smaller amounts.
  - Rinse the filter.
- **Steps:**

| Start | Step | Water total |
|---|---|---|
| 0:00 | Pour about 60 g and stir with a teaspoon | 60 g |
| 0:30 | Pour to about 200 g, making sure all the coffee is wet | 200 g |
| MISSING | Keep pouring in circles to 500 g, finishing by about 2:00–2:30 | 500 g |

- **Overpour can't show:** the water temperature and the start of the last pour are MISSING, and the page names no brewer. It stirs the finished brew before serving.
- **In brief:** a stronger two-cup brew with a stirred bloom. It's from a well-known roaster, but it's the least complete recipe here.

---

## Ranked shortlist

1. **Kurasu Kyoto, Kalita Wave 14 g / 200 g (recipe 1):** complete and dated. A stronger 1:14 cup with one long centre pour, which no Kalita recipe in the app has.
2. **Hatch "The Triple Double" (recipe 2, Canada):** complete, with a grinder setting and a clear adjustment rule. Three equal 80 g pours with no separate bloom; nothing in the app is split this way.
3. **49th Parallel Chemex (recipe 4, Canada):** a second Chemex that differs clearly from Counter Culture's: 98–99°C, two big pours instead of five, about four minutes. Kevin needs to pick 40 g or 44 g.
4. **Hatch "The Vortex" (recipe 3, Canada):** complete and simple: a 50-second bloom, then one pour with a swirl. It's aimed at natural and fermented coffees, a new idea for the library.
5. **Coffee Collective Kalita 185, 32 g / 500 g (recipe 5):** the first two-cup flat-bottomed recipe. The second pour's "reach 500 g by 1:45" pace lives in the note.
6. **Heart V60, 22 g / 360 g (recipe 6):** a stirred bloom and one slow two-minute centre pour. The step times depend on reading the page as "start the timer at the bloom".
7. **La Cabra V60, 15 g / 250 g (recipe 9):** complete and simple, but the same size as the Small-batch V60. What's new is the 60 g bloom and the 96°C water.
8. **Subtext Kalita / Orea, 14 g / 230 g (recipe 7, Canada):** a pulse recipe on a flat bed, but the five 30 g pulses have no clock times.
9. **Detour V60, 25 g / 400 g (recipe 8, Canada):** a useful in-between size, but the last pour has no start time and the page contradicts itself on the bloom.
10. **Tim Wendelboe, 32.5 g / 500 g (recipe 10):** no temperature, no brewer and no start time for the last pour.

**How the shortlist differs from the app, in short:**
- **New sizes:** 14 g / 200 g (Kurasu), 25 g / 400 g (Detour), 22 g / 360 g (Heart) and a 500 g Kalita (Coffee Collective). The app jumps from 300–320 g straight to 500 g.
- **Stronger ratios:** 1:14.3 (Kurasu) and 1:15 (Hatch Vortex, 49th Parallel at 44 g). Most of the app is 1:16–1:17.
- **New pour patterns:** equal pours with no bloom (Hatch Triple Double), small pulses on a flat bed (Subtext), one long slow pour (Heart, Coffee Collective).
- **Brew times:** a 4-minute Chemex (49th Parallel) next to Counter Culture's 5:00–5:30, and several brews of about 2:15.

**Feature gaps these recipes expose**, any of which could become its own ticket:
- a pour that must finish by a given time (49th Parallel, Coffee Collective, Heart)
- a range for the dose or the bloom (49th Parallel's 40–44 g, Heart's 40–50 g bloom)
- pulse pours given as "30 g at a time with short pauses" rather than clock times (Subtext)
