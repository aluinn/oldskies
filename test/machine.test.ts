import { describe, expect, it } from 'vitest';
import { LONDON } from '../src/astro/horizon';
import { buildMachine } from '../src/astro/machine';
import { PLANETS } from '../src/astro/planets';
import { skyAt } from '../src/astro/sky';
import { add, length, scale, sub, turnAboutPole, ZERO, type Vec3 } from '../src/astro/vec';

const steps = Array.from({ length: 101 }, (_, i) => i / 100);
const dates = ['2026-12-24', '2027-01-10', '2027-02-19', '2027-06-18', '2028-03-01'].map((d) => new Date(d));
const close = (a: Vec3, b: Vec3) => expect(length(sub(a, b))).toBeLessThan(1e-12);

describe.each(PLANETS)('the machine for %s', (planet) => {
  const each = (check: (m: ReturnType<typeof buildMachine>, sun: Vec3, out: Vec3, t: number) => void) => {
    for (const date of dates) {
      const sky = skyAt(date, LONDON);
      const [sun, out] = [sky.earthToSun, sky.sunToPlanet[planet]];
      for (const t of steps) check(buildMachine(planet, sun, out, t), sun, out, t);
    }
  };

  it('leaves the planet exactly where it is, all the way through the swipe', () => {
    each((m, sun, out) => close(m.planet, add(sun, out)));
  });

  it('never stretches or turns either arrow', () => {
    each((m, sun, out) => {
      close(sub(m.yearArrow.head, m.yearArrow.tail), sun);
      close(sub(m.planetArrow.head, m.planetArrow.tail), out);
    });
  });

  it('is a chain from Earth to the planet at both ends of the swipe', () => {
    each((m, _sun, _out, t) => {
      if (t !== 0 && t !== 1) return;
      const chain = [m.yearArrow, m.planetArrow].sort((a, b) => length(a.tail) - length(b.tail));
      close(chain[0].tail, ZERO);
      close(chain[0].head, chain[1].tail);
      close(chain[1].head, m.planet);
    });
  });

  it('starts with the big circle on Earth and ends with both on the Sun', () => {
    each((m, sun, _out, t) => {
      if (t === 0) {
        const big = length(m.yearCircle.centre) < length(m.planetCircle.centre) ? m.yearCircle : m.planetCircle;
        close(big.centre, ZERO);
      }
      if (t === 1) {
        close(m.yearCircle.centre, sun);
        close(m.planetCircle.centre, sun);
      }
    });
  });

  it("carries the planet on Ptolemy's small circle, and Earth on its own orbit in Copernicus", () => {
    each((m, sun, _out, t) => {
      const carried = add(m.yearCircle.centre, turnAboutPole(sun, m.yearCircle.turn));
      if (t === 0 && !['Mercury', 'Venus'].includes(planet)) close(carried, m.planet);
      // Turning the circle over ignores a wobble of Earth's orbit too small to draw.
      if (t === 1) expect(length(carried)).toBeLessThan(0.0005);
      close(add(m.planetCircle.centre, scale(sub(m.planetArrow.head, m.planetArrow.tail), 1)), m.planetArrow.head);
    });
  });
});
