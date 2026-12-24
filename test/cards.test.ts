import { describe, expect, it } from 'vitest';
import facts from '../docs/history.md?raw';
import { VIEWS } from '../src/astro/views';
import { PLANETS } from '../src/astro/planets';
import { CARDS } from '../src/data/cards';
import { CREDITS, SIMPLIFIED } from '../src/data/simplified';
import { VIEW_TEXT } from '../src/data/view-text';
import { gridFactor } from '../src/scene/spacetime-grid';

const words = (view: keyof typeof CARDS) => CARDS[view].parts.flat().join(' ').split(/\s+/);
const everything = [...SIMPLIFIED, ...CREDITS].flat().join(' ') + VIEWS.map((view) => {
  const { line, note } = VIEW_TEXT[view];
  return [words(view).join(' '), ...PLANETS.flatMap((planet) => [line(planet), note(planet)])].join(' ');
}).join(' ');

describe('the cards', () => {
  it.each(VIEWS)('%s is under 60 words', (view) => {
    expect(words(view).length).toBeLessThan(60);
  });

  it('give a claim, what it explains and what troubled it for the three older views', () => {
    for (const view of ['ptolemy', 'copernicus', 'newton'] as const) {
      expect(CARDS[view].parts.map(([heading]) => heading)).toEqual(['Claim', 'Explains', 'Trouble']);
    }
  });

  it('say that the grid is a picture and leaves out time', () => {
    expect(words('einstein').join(' ')).toContain('The grid is a picture, not the thing itself');
    expect(words('einstein').join(' ')).toContain('leaves out time');
  });

  it('state the smallest grid factor that is really used', () => {
    const smallest = Math.min(...PLANETS.map(gridFactor));
    expect(SIMPLIFIED.flat().join(' ')).toContain(`at least ${smallest / 1e6} million times`);
  });

  it('use no story marked "check" and nothing docs/history.md says not to say', () => {
    expect(everything).not.toMatch(/Alfonso|rubber|dip|stupid|overnight|clockwork/i);
    expect(everything).not.toMatch(/Uranus|Neptune/);
  });

  it('use only years that are in docs/history.md', () => {
    const years = everything.match(/\b1\d{3}\b/g) ?? [];
    for (const year of [...years, '150']) expect(facts).toContain(year);
    for (const view of VIEWS) expect(facts).toContain(VIEW_TEXT[view].year.replace('c. ', ''));
  });
});
