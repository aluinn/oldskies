# Old Skies

Point your phone at the night sky and swipe through four ways of explaining it: Ptolemy, Copernicus, Newton, Einstein.

The planets stay where they are. The machinery behind them changes.

<img src="docs/old-skies.gif" width="312" alt="Mars loops backwards over some months. Brass circles appear behind it, then turn into orbits, then pulls, then a bent grid. Mars does not move." />

**Status:** all four views work, and the geometry is checked by tests. The code that reads a phone's motion sensors has only been tested with simulated readings, not on a real phone.

- [How the four machines share one sky](docs/geometry.md)
- [The history behind each view](docs/history.md)
- [Decisions made while building](docs/decisions.md)

## Try it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

Then open the address it prints. On a computer, drag to look around.

1. Press **See Mars turn back**. The days run, and Mars slows, stops and loops backwards.
2. Swipe the big names, or press **›**, to go from the sky to Ptolemy, Copernicus, Newton and Einstein.
3. Press **Pull back**, or pinch, to see the whole machine from above.
4. Swipe slowly between Ptolemy and Copernicus and watch the epicycle become Earth's orbit.

Pointing a phone at the sky needs a secure (https) address, so it only works once the site is online.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app on your computer while you change it |
| `npm test` | Runs the tests |
| `npm run verify` | Checks the geometry: five planets on 400 dates |
| `npm run build` | Makes the finished site in `dist` |
| `npm run preview` | Shows the finished site, including offline use |

## What is simplified

The app says these things on screen too, next to each view and under **Menu**, **What is simplified**.

- **The sky.** The Sun and Moon are drawn 3 times too large. It is always dark, even by day. Air bends light near the horizon, and that is left out. All four views use the same modern positions.
- **Time** runs in star days of 23 hours 56 minutes, so the stars hold still. The Moon is hidden while time runs.
- **Ptolemy and Copernicus** are fitted to today's sky with modern positions, not their own numbers. Ptolemy's eccentric and equant and Copernicus's small epicycles are left out.
- **Sizes.** A Ptolemaic machine gives the same sky at any size, so each planet is scaled to fit outside the last. From above, the ring of sky is drawn just outside the machine. The real stars are immensely farther.
- **Newton.** Only the Sun's pull is drawn. The arrows follow 1/distance², at one scale chosen so you can see them.
- **Einstein.** The grid is a picture. It is bent at least 20 million times too much, and it leaves out time. Mercury's orbit turns 100,000 times too fast. The real turn is about 43 arcseconds per century.
- **Uranus and Neptune** are left out. They cannot be seen with the naked eye, and neither Ptolemy nor Copernicus knew of them.

## How it works

The direction from Earth to a planet is the sum of two arrows: Earth to the Sun, and the Sun to the planet. Ptolemy and Copernicus put the same two arrows in a different order. Swiping slides the arrows past each other without changing their length or direction, so the sum, and the planet, cannot move. A test checks that every planet shifts by less than a pixel.

- `src/astro` is the maths, with tests.
- `src/scene` is the drawing.
- `src/ui` is the interface.
- `src/data` is the words and the star list.

## Privacy

Your location stays on your phone and is not saved. There are no accounts, no analytics and no API keys.

## Credits

- Stars to magnitude 5: [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn, BSD-3-Clause.
- Planet, Sun and Moon positions: [astronomy-engine](https://github.com/cosinekitty/astronomy) by Don Cross, MIT.
- Full notices: [public/credits.txt](public/credits.txt).
