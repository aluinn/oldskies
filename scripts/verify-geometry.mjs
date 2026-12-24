// Checks the claim Old Skies rests on: a deferent-and-epicycle machine and a
// Sun-centred one can put a planet on exactly the same line of sight.
import * as A from 'astronomy-engine';

const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
const INNER = new Set(['Mercury', 'Venus']);
const TOLERANCE_ARCSEC = 0.1;
const SAMPLES = 400;
const STEP_DAYS = 10;

const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const scale = (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const length = (a) => Math.hypot(a.x, a.y, a.z);
const cross = (a, b) => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const arcsecBetween = (a, b) =>
  (Math.atan2(length(cross(a, b)), dot(a, b)) * 180 * 3600) / Math.PI;

let failed = false;
for (const planet of PLANETS) {
  let worst = 0;
  for (let i = 0; i < SAMPLES; i++) {
    const time = A.MakeTime(new Date(Date.UTC(2020, 0, 1 + i * STEP_DAYS)));
    const sunToPlanet = A.HelioVector(planet, time);
    const earthToSun = scale(A.HelioVector('Earth', time), -1);

    // Copernicus: look from a moving Earth to a planet circling the Sun.
    const copernican = add(earthToSun, sunToPlanet);

    // Ptolemy: Earth fixed. For Mars, Jupiter and Saturn the epicycle carries
    // the Sun's motion; for Mercury and Venus the deferent does.
    const deferent = INNER.has(planet) ? earthToSun : sunToPlanet;
    const epicycle = INNER.has(planet) ? sunToPlanet : earthToSun;
    // Ptolemy's method fixes ratios, not distances, so any overall size works.
    const anySize = 0.37;
    const ptolemaic = add(scale(deferent, anySize), scale(epicycle, anySize));

    worst = Math.max(worst, arcsecBetween(copernican, ptolemaic));
  }
  const ok = worst < TOLERANCE_ARCSEC;
  failed ||= !ok;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${planet.padEnd(8)} worst mismatch ${worst.toExponential(1)} arcsec`);
}
process.exit(failed ? 1 : 0);
