import { describe, expect, it } from 'vitest';
import { axisOf, drawnTurnPerOrbit, gridExaggeration, MERCURY_EXAGGERATION, turnAbout } from '../src/astro/curvature';
import { orbitPath } from '../src/astro/orbit-path';
import { degreesBetween, length, vec } from '../src/astro/vec';

describe("Mercury's turning orbit", () => {
  it('turns by 43 arcseconds a century, times the factor shown on screen', () => {
    const orbitsPerCentury = 36525 / 87.969;
    const perCentury = ((drawnTurnPerOrbit() * 180) / Math.PI) * 3600 * orbitsPerCentury;
    expect(perCentury / MERCURY_EXAGGERATION).toBeCloseTo(43, 6);
  });

  it('is drawn turning a few degrees each time round, enough to see', () => {
    const degrees = (drawnTurnPerOrbit() * 180) / Math.PI;
    expect(degrees).toBeGreaterThan(2);
    expect(degrees).toBeLessThan(4);
  });

  it('turns within its own tilted plane', () => {
    const path = orbitPath('Mercury', new Date('2027-01-10'));
    const axis = axisOf(path);
    // Mercury's orbit is tilted by 7 degrees.
    expect(degreesBetween(axis, vec(0, 0, 1))).toBeCloseTo(7, 0);
    const turned = turnAbout(path.points[10], axis, 0.3);
    expect(length(turned)).toBeCloseTo(length(path.points[10]), 9);
    expect(degreesBetween(axis, turned)).toBeCloseTo(degreesBetween(axis, path.points[10]), 9);
  });
});

describe('the grid', () => {
  it('reports how exaggerated it is, to one figure', () => {
    // A bend of a fifth of an astronomical unit is 30 million km, against a true 1.5 km.
    expect(gridExaggeration(0.2)).toBe(20_000_000);
  });
});
