import { describe, expect, it } from 'vitest';
import { PLANETS } from '../src/astro/planets';
import { VIEWS } from '../src/astro/views';
import { VIEW_TEXT } from '../src/data/view-text';

describe('the notes that keep each view honest', () => {
  it('every view with something simplified, fitted or exaggerated says so, for every planet', () => {
    for (const planet of PLANETS) {
      for (const view of VIEWS) {
        if (view !== 'you') expect(VIEW_TEXT[view].note(planet).length).toBeGreaterThan(20);
      }
      expect(VIEW_TEXT.ptolemy.note(planet)).toMatch(/Fitted.*equant are left out/);
      expect(VIEW_TEXT.copernicus.note(planet)).toMatch(/Fitted.*epicycles are left out/);
      expect(VIEW_TEXT.newton.note(planet)).toContain('1/distance²');
      expect(VIEW_TEXT.einstein.note(planet)).toMatch(/\d+ million times.*100,000 times/);
    }
  });

  it('stays up while time runs, except on the bare sky, where nothing is fitted', () => {
    for (const view of VIEWS) if (view !== 'sky') expect(VIEW_TEXT[view].noteWhileRunning).toBeUndefined();
    expect(VIEW_TEXT.sky.noteWhileRunning).toMatch(/Moon is hidden.*3 times/);
  });
});
