/** @typedef {import('./types.js').Recipe} Recipe */

export const DEFAULT_RECIPE_ID = 'daily';

/** @type {Recipe[]} */
export const builtInRecipes = [
  {
    id: 'daily',
    name: 'Tetsu Kasuya 4:6',
    brewer: 'Hario V60',
    coffee: 20,
    water: 300,
    time: '3:30',
    description:
      'The 2016 World Brewers Cup champion’s 4:6 method. A smaller first pour than second is the sweeter-leaning starting point; reversing them ' +
      'shifts the balance toward acidity. Coarse grounds and five pours divide the rest for strength.',
    prep: [
      'Water: 92°C',
      'Grind: coarse',
      'Use a V60; let the bed drain between pours',
    ],
    source: {
      author: 'Hario UK',
      url: 'https://www.hario.co.uk/blogs/hario-ambassadors/hario-v60-recipe-interview-with-hario-ambassador-tetsu-kasuya',
    },
    steps: [
      { title: 'Pour 1 · Bloom', at: 0, note: 'Smaller than the next pour, for a sweeter cup.', target: 50 },
      { title: 'Pour 2', at: 45, note: 'This completes the first 40% of the water.', target: 120 },
      { title: 'Pour 3', at: 90, note: 'The other 60% goes in as three equal pours.', target: 180 },
      { title: 'Pour 4', at: 130, note: '', target: 240 },
      { title: 'Pour 5', at: 160, note: 'Let the bed drain, then remove the dripper, around 3:30.', target: 300 },
    ],
  },
  {
    id: 'clean',
    name: 'Clean & Sweet',
    brewer: 'Kalita Wave',
    coffee: 20,
    water: 320,
    time: '3:15',
    description:
      'A steady, four-pour 1:16 recipe for a balanced, easy-drinking cup. The flat-bottom Wave and level bed make this a forgiving everyday brew; ' +
      'the flavor will still depend on the coffee and grind.',
    prep: [
      'Grind: medium',
    ],
    steps: [
      { title: 'Bloom', at: 0, note: 'Gently stir to wet all the grounds.', target: 60 },
      { title: 'First pour', at: 40, note: 'Keep the bed level.', target: 160 },
      { title: 'Second pour', at: 80, note: 'Pour in small circles.', target: 240 },
      { title: 'Finish', at: 120, note: 'Then let it draw down. A total brew around 3:15 is a starting point.', target: 320 },
    ],
  },
  {
    id: 'bright',
    name: 'Bright Morning',
    brewer: 'Origami',
    coffee: 15,
    water: 250,
    time: '2:30',
    description:
      'A compact 1:16.7 recipe with a small bloom and two pours. Try it with a light, washed coffee when you want its brighter fruit and acidity ' +
      'to stand out.',
    prep: [
      'Grind: medium-fine; adjust it to reach a similar total time',
      'Rinse the filter and preheat the dripper',
    ],
    steps: [
      { title: 'Bloom', at: 0, note: 'Wet all the grounds.', target: 45 },
      { title: 'Main pour', at: 45, note: 'Pour steadily, keeping the water below the rim.', target: 150 },
      {
        title: 'Finish',
        at: 75,
        note: 'Then let the coffee draw down.',
        target: 250,
      },
    ],
  },
  {
    id: 'v60-30-500',
    name: 'James Hoffmann V60',
    brewer: 'Hario V60',
    coffee: 30,
    water: 500,
    time: '3:30',
    description:
      'James Hoffmann’s HARIO-published V60 recipe uses a bloom swirl, two main pours, then a gentle stir and final swirl to level the bed for an ' +
      'even finish. A clear, balanced baseline for a two-cup brew.',
    prep: [
      'Water: 97°C (especially useful for light roasts)',
      'Grind: fine-medium',
      'Rinse filter; make a shallow well in the coffee',
    ],
    source: {
      author: 'Hario UK',
      url: 'https://www.hario.co.uk/blogs/hario-ambassadors/hario-v60-recipe-interview-with-hario-ambassador-james-hoffmann',
    },
    steps: [
      { title: 'Bloom', at: 0, note: 'Swirl the brewer until the coffee is evenly wet.', target: 60 },
      { title: 'First pour', at: 45, note: 'Finish this pour by 1:15, with gentle agitation.', target: 300 },
      { title: 'Finish pour', at: 75, note: 'Pour gently, finishing by 1:45. Keep the cone topped up.', target: 500 },
      { title: 'Stir', at: 105, note: 'Stir once in each direction to release grounds from the filter wall.', target: 500 },
      { title: 'Final swirl', at: 120, note: 'Give the dripper a gentle swirl to level the bed.', target: 500 },
      { title: 'Drawdown', at: 150, note: 'Let it finish draining; around 3:30 is a useful reference, not a hard rule.', target: 500 },
    ],
  },
  {
    id: 'v60-15-250',
    name: 'Small-batch V60',
    brewer: 'Hario V60',
    coffee: 15,
    water: 250,
    time: '2:30',
    description:
      'A smaller, simple pulse-pour V60 for one cup. The short sequence and medium-fine grind give you a quick starting point; grind finer or ' +
      'coarser to suit the coffee and your drawdown.',
    prep: [
      'Grind: medium-fine',
      'Use hot water, especially for light roasts',
      'Rinse the filter and preheat the cone',
      'Make a small well in the grounds',
    ],
    steps: [
      { title: 'Bloom', at: 0, note: 'Swirl until evenly mixed.', target: 30 },
      { title: 'Pour 2', at: 45, note: 'Pour over about 30 seconds.', target: 150 },
      { title: 'Pour 3', at: 75, note: 'Pour over about 30 seconds, a little slower.', target: 250 },
      { title: 'Stir', at: 105, note: 'Stir clockwise, then anticlockwise. Swirl during drawdown to level the bed.', target: 250 },
    ],
  },
  {
    id: 'chemex-45-750',
    name: 'Chemex · 2–3 servings',
    brewer: 'Chemex',
    coffee: 45,
    water: 750,
    time: '5:00',
    description:
      'Counter Culture Coffee’s 1:17 Chemex recipe, sized for a small group (their guide calls it two 12 oz cups). Medium-coarse grounds and a ' +
      '30-second bloom; repeated pours keep the bed evenly wet. The thick Chemex filter makes a particularly clear, light-bodied cup.',
    prep: [
      'Water: 200°F / 93°C',
      'Grind: medium-coarse; adjust it if the brew runs much faster or slower than 4–5 minutes',
      'Rinse the filter thoroughly and discard rinse water',
      'Use a 6-cup Chemex or larger',
    ],
    source: { author: 'Counter Culture Coffee', url: 'https://counterculturecoffee.com/pages/quick-easy-chemex' },
    steps: [
      { title: 'Bloom', at: 0, note: 'Wet all the grounds.', target: 100 },
      { title: 'Pour 2', at: 30, note: 'Pour in circles.', target: 200 },
      { title: 'Pour 3', at: 60, note: 'Try to keep the water level steady.', target: 300 },
      { title: 'Pour 4', at: 90, note: '', target: 450 },
      { title: 'Pour 5', at: 120, note: '', target: 600 },
      { title: 'Finish pour', at: 150, note: 'Then let the bed drain.', target: 750 },
      {
        title: 'Drawdown',
        at: 180,
        note: 'Aim for a total of around 4–5 minutes.',
        target: 750,
      },
    ],
  },
  {
    id: 'chemex-60-1000',
    name: 'Chemex · 4 servings',
    brewer: 'Chemex',
    coffee: 60,
    water: 1000,
    time: '5:30',
    description:
      'A one-litre group batch scaled from Counter Culture Coffee’s 1:17 Chemex recipe. The pour pattern is adapted for a larger bed, with a ' +
      'coarse grind as a practical starting point. Expect a clean, light-bodied cup from the thick Chemex filter; this larger dose may drain more ' +
      'slowly.',
    prep: [
      'Water: 200°F / 93°C',
      'Grind: medium-coarse to coarse; adjust it on the next brew by taste and flow',
      'Rinse the filter thoroughly and discard rinse water',
      'Use an 8-cup Chemex or larger',
    ],
    source: { author: 'Counter Culture Coffee (45g recipe)', url: 'https://counterculturecoffee.com/pages/quick-easy-chemex' },
    steps: [
      { title: 'Bloom', at: 0, note: 'Wet all the grounds.', target: 130 },
      { title: 'Pour 2', at: 30, note: '', target: 260 },
      { title: 'Pour 3', at: 60, note: 'Keep the water level controlled.', target: 400 },
      { title: 'Pour 4', at: 90, note: '', target: 600 },
      { title: 'Pour 5', at: 120, note: '', target: 800 },
      { title: 'Finish pour', at: 150, note: 'Then let the bed drain.', target: 1000 },
      {
        title: 'Drawdown',
        at: 210,
        note: 'A larger bed can take longer to drain.',
        target: 1000,
      },
    ],
  },
  {
    id: 'v60-chad-wong',
    name: 'Chad Wang V60',
    brewer: 'Hario V60',
    coffee: 15,
    water: 250,
    time: '2:15',
    description: 'Chad Wang’s 2017 World Brewers Cup–winning V60 recipe: a 30g spiral bloom, then a single centre pour to 250g.',
    prep: [
      'Water: 93°C',
      'Equipment: glass V60 (Hario), gooseneck kettle (Fellow), filter press (Codale Workshop), grinder (Comandante)',
    ],
    source: { author: '@dailycafeclub', url: 'https://www.instagram.com/p/Dgpa6FTMmjD/' },
    steps: [
      { title: 'Bloom', at: 0, note: 'Pour in a spiral.', target: 30 },
      { title: 'Centre pour', at: 30, note: 'Pour in the centre, then let it drain. Target drawdown time: 2:00–2:15.', target: 250 },
    ],
  },
  {
    id: 'kasuya-10-pour',
    name: 'Tetsu Kasuya 10-Pour',
    brewer: 'Any pour-over',
    coffee: 20,
    water: 300,
    time: '3:30',
    description:
      'Tetsu Kasuya’s 10-pour method: a 30g bloom, then 30g every 15 seconds for ten pours in total, for big body and sweetness with almost no bitterness.',
    prep: [
      'Water: 95–96°C (203–205°F)',
      'Grind: very coarse',
    ],
    source: { author: '@obsorption', url: 'https://www.instagram.com/p/DfXxbq9J0Ei/' },
    steps: [
      { title: 'Pour 1 · Bloom', at: 0, note: 'Let it bloom for 30 seconds.', target: 30 },
      { title: 'Pour 2', at: 30, note: '', target: 60 },
      { title: 'Pour 3', at: 45, note: '', target: 90 },
      { title: 'Pour 4', at: 60, note: '', target: 120 },
      { title: 'Pour 5', at: 75, note: '', target: 150 },
      { title: 'Pour 6', at: 90, note: '', target: 180 },
      { title: 'Pour 7', at: 105, note: '', target: 210 },
      { title: 'Pour 8', at: 120, note: '', target: 240 },
      { title: 'Pour 9', at: 135, note: '', target: 270 },
      { title: 'Pour 10', at: 150, note: 'Then let it drain; the post gives a total time of 3:00–3:30.', target: 300 },
    ],
  },
  {
    id: 'one-pour-15-225',
    name: 'One Pour',
    brewer: 'Any pour-over',
    coffee: 15,
    water: 225,
    time: '1:15',
    description: 'Jun’s one-pour recipe (Fix My Brew, episode 22): all 225g of water in a single pour, for a total brew time of 1:15.',
    prep: [
      'Water: 93°C',
      'Grind: 8 (K-Ultra)',
    ],
    source: { author: '@brewwithjun', url: 'https://www.instagram.com/p/Dd87c_NCtSx/' },
    steps: [
      { title: 'Single pour', at: 0, note: 'All the water in one pour, then let it drain. Total brew time: 1:15.', target: 225 },
    ],
  },
  {
    id: 'ufo-switch-15-200',
    name: '2026 WBrC Champion UFO Switch',
    brewer: 'UFO + Switch',
    coffee: 15,
    water: 200,
    time: '2:10',
    description:
      'The 2026 World Brewers Cup champion’s recipe from @nasjaafar, brewed by Jun (episode 23) on a UFO dripper with a Switch base: ' +
      '100g with the switch open, then 100g with it closed, opened again at 2:00. Ratio 1:13.3.',
    prep: [
      'Water: 92°C',
      'Grind: 7.7 (K-Ultra), around 700 microns',
    ],
    source: { author: '@brewwithjun', url: 'https://www.instagram.com/p/Dfrtig0io9T/' },
    steps: [
      { title: 'Pour 1', at: 0, note: 'Keep the switch open.', target: 100 },
      { title: 'Close the switch', at: 58, note: '', target: 100 },
      { title: 'Pour 2', at: 60, note: 'Keep the switch closed.', target: 200 },
      { title: 'Open the switch', at: 120, note: 'Let it drain. Total brew time: 2:10.', target: 200 },
    ],
  },
];
