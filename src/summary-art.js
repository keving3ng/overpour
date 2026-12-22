import cat from './art/cat.svg?raw';
import pour from './art/pour.svg?raw';
import sunrise from './art/sunrise.svg?raw';

/**
 * @typedef {object} SummaryLine
 * @property {string} start
 * @property {string} emphasis
 */

export const SUMMARY_SCENES = [sunrise, pour, cat];

/** @type {SummaryLine[]} */
export const ANYTIME_LINES = [
  { start: 'Thanks for', emphasis: 'brewing.' },
  { start: 'Sit back and', emphasis: 'enjoy.' },
  { start: 'See you', emphasis: 'next time.' },
];

/** @type {SummaryLine[]} */
export const MORNING_LINES = [
  { start: 'Have a good', emphasis: 'morning.' },
];

export const MORNING_START_HOUR = 5;
export const MORNING_END_HOUR = 12;
