// Makes src/data/stars.json from the d3-celestial star catalogue (BSD-3-Clause).
// You only need this to rebuild the file: download the package with `npm pack d3-celestial`,
// unpack it, then run `node scripts/build-stars.mjs path/to/package/data`.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FAINTEST = 5;
const NAMED = 1.6; // Only the brightest stars carry a name on screen.
const source = process.argv[2];
if (!source) throw new Error('Say where the d3-celestial data folder is.');

const read = (file) => JSON.parse(readFileSync(join(source, file), 'utf8'));
const names = read('starnames.json');
const round = (value, places) => Number(Number(value).toFixed(places));

const stars = read('stars.6.json')
  .features.filter((star) => star.properties.mag <= FAINTEST)
  .sort((a, b) => a.properties.mag - b.properties.mag)
  .map((star) => {
    const [ra, dec] = star.geometry.coordinates;
    const { mag, bv } = star.properties;
    const row = [round((ra + 360) % 360, 3), round(dec, 3), round(mag, 2), round(bv || 0, 2)];
    const name = mag <= NAMED ? names[star.id]?.name : '';
    return name ? [...row, name] : row;
  });

const file = 'src/data/stars.json';
writeFileSync(file, `[\n${stars.map((star) => JSON.stringify(star)).join(',\n')}\n]\n`);
console.log(`${stars.length} stars to magnitude ${FAINTEST} written to ${file}`);
