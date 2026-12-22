export const ACTIVE_DESIGN_ID = 'drip';

export const SUMMARY_LINES = ['Thanks for brewing', 'Enjoy', 'See you next time'];

export const MORNING_LINE = 'Have a good morning';

export const MORNING_ENDS_BEFORE_HOUR = 12;

export const SUMMARY_DESIGNS = [
  {
    id: 'drip',
    name: 'Drip',
    svg: `<svg viewBox="0 0 300 130" xmlns="http://www.w3.org/2000/svg"><path d="M92 14 H208 L172 78 H128 Z" fill="#d8784d"/><rect x="124" y="78" width="52" height="9" rx="4" fill="#153f37"/><path d="M150 87 V104 A8 8 0 0 0 166 104 V96" fill="none" stroke="#829e78" stroke-width="4" stroke-linecap="round"/><circle cx="150" cy="116" r="3" fill="#829e78"/><circle cx="140" cy="60" r="3" fill="#fffaf4"/><circle cx="160" cy="44" r="3" fill="#fffaf4"/></svg>`,
  },
  {
    id: 'rings',
    name: 'Rings',
    svg: `<svg viewBox="0 0 300 130" xmlns="http://www.w3.org/2000/svg"><circle cx="150" cy="65" r="52" fill="none" stroke="#e8dfd4" stroke-width="9"/><path d="M150 13 A52 52 0 1 1 98 65" fill="none" stroke="#d8784d" stroke-width="9" stroke-linecap="round"/><circle cx="150" cy="65" r="8" fill="#153f37"/><circle cx="150" cy="13" r="5" fill="#fffaf4" stroke="#d8784d" stroke-width="3"/><circle cx="202" cy="65" r="4" fill="#829e78"/><circle cx="150" cy="117" r="4" fill="#829e78"/></svg>`,
  },
  {
    id: 'steam',
    name: 'Steam',
    svg: `<svg viewBox="0 0 300 130" xmlns="http://www.w3.org/2000/svg"><path d="M118 52 H182 V84 A34 34 0 0 1 148 118 H152 A34 34 0 0 1 118 84 Z" fill="#153f37"/><path d="M182 62 H192 A14 14 0 0 1 192 90 H182" fill="none" stroke="#153f37" stroke-width="6"/><path d="M134 40 C124 30 144 22 134 8" fill="none" stroke="#829e78" stroke-width="4" stroke-linecap="round"/><path d="M158 40 C148 30 168 22 158 8" fill="none" stroke="#d8784d" stroke-width="4" stroke-linecap="round"/><path d="M110 124 H190" stroke="#829e78" stroke-width="4" stroke-linecap="round"/></svg>`,
  },
];
