/** Everything the app draws differently from the truth. The README repeats this list. */
export const SIMPLIFIED: [heading: string, text: string][] = [
  ['The sky', 'The Sun and Moon are drawn 3 times too large. It is always dark, even by day. Air bends light near the horizon, and that is left out. All four views use the same modern positions.'],
  ['Time', 'It runs in star days of 23 hours 56 minutes, so the stars hold still. The Moon is hidden while time runs.'],
  [
    'Ptolemy and Copernicus',
    "Both are fitted to today's sky with modern positions, not their own numbers. Ptolemy's eccentric and equant and Copernicus's small epicycles are left out.",
  ],
  [
    'Sizes',
    'A Ptolemaic machine gives the same sky at any size, so each planet is scaled to fit outside the last. From above, the ring of sky is drawn just outside the machine. The real stars are immensely farther.',
  ],
  ['Newton', "Only the Sun's pull is drawn. The arrows follow 1/distance², at one scale chosen so you can see them."],
  [
    'Einstein',
    "The grid is a picture. It is bent at least 20 million times too much, and it leaves out time. Mercury's orbit turns 100,000 times too fast. The real turn is about 43 arcseconds per century.",
  ],
];

export const CREDITS: [heading: string, text: string][] = [
  ['Stars', 'd3-celestial by Olaf Frohn, BSD-3-Clause.'],
  ['Positions', 'astronomy-engine by Don Cross, MIT.'],
  ['Drawing', 'three.js, MIT.'],
  ['Lettering', 'IM Fell Great Primer by Igino Marini and Atkinson Hyperlegible by the Braille Institute, both under the SIL Open Font License.'],
  ['Privacy', 'Your location stays on this device. There are no accounts and nothing is counted.'],
];
