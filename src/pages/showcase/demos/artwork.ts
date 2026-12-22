/**
 * Pictures drawn for the demos, so nothing is loaded from elsewhere. The two
 * posters share their composition: only what the "AI" was asked to change
 * differs, which is what a before/after comparison is for.
 */
const svg = (content: string, width = 960, height = 600) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>`
  )}`;

const scene = (sky: string[], sun: string, hills: string[], extra = '') =>
  svg(
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>` +
      `<rect width="960" height="600" fill="url(#s)"/>${extra}` +
      `<circle cx="660" cy="210" r="74" fill="${sun}"/>` +
      `<path d="M0 400 L190 250 L330 370 L520 210 L760 400 L960 290 V600 H0Z" fill="${hills[0]}"/>` +
      `<path d="M0 470 Q240 380 480 460 T960 430 V600 H0Z" fill="${hills[1]}"/>` +
      `<path d="M0 540 Q300 470 560 530 T960 510 V600 H0Z" fill="${hills[2]}"/>` +
      `<g fill="${hills[3]}"><path d="M150 530 l34 -92 l34 92z"/><path d="M205 545 l28 -74 l28 74z"/><path d="M770 520 l30 -84 l30 84z"/></g>`
  );

const stars = [
  [90, 70],
  [180, 140],
  [270, 60],
  [390, 120],
  [470, 50],
  [560, 110],
  [790, 80],
  [860, 160],
  [910, 60],
  [330, 190],
]
  .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`)
  .join('');

export const dayScene = scene(['#bfe3ff', '#fff3d6'], '#ffd166', [
  '#8fb7d9',
  '#6aa886',
  '#3f8064',
  '#235443',
]);
export const nightScene = scene(
  ['#111b4d', '#5b4b8a'],
  '#f4f1de',
  ['#3b3f7a', '#2b3567', '#1c2550', '#101838'],
  stars
);
export const duskScene = scene(['#ff9a76', '#ffe0ac'], '#fff1c9', [
  '#c56a7e',
  '#8d4a6b',
  '#5c3158',
  '#3a1f42',
]);
