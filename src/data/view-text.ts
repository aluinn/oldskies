import type { View } from '../astro/views';
import type { Planet } from '../astro/planets';
import { isInner } from '../astro/planets';

/**
 * The words shown with each view. Every historical claim here comes from docs/history.md.
 * The note says what has been simplified, fitted or exaggerated, and is always on screen.
 */
export interface ViewText {
  name: string;
  year: string;
  line: (planet: Planet) => string;
  note: string;
}

export const VIEW_TEXT: Record<View, ViewText> = {
  sky: {
    name: 'Sky',
    year: '',
    line: (planet) => `The sky as it is. Swipe to see what might be moving ${planet}.`,
    note: 'Sun and Moon drawn 3 times too large. Always shown dark, even by day.',
  },
  ptolemy: {
    name: 'Ptolemy',
    year: 'c. 150 CE',
    line: (planet) => `Earth stands still. ${planet} rides a small circle whose centre rides a big one.`,
    note: "Fitted to today's sky, not Ptolemy's own numbers. His eccentric and equant are left out.",
  },
  copernicus: {
    name: 'Copernicus',
    year: '1543',
    line: (planet) =>
      isInner(planet)
        ? `The Sun is near the centre. ${planet} backs up when it overtakes Earth.`
        : `The Sun is near the centre. ${planet} backs up when Earth overtakes it.`,
    note: "Fitted to today's sky, not Copernicus's own numbers. His small epicycles are left out.",
  },
  newton: {
    name: 'Newton',
    year: '1687',
    line: () => 'No spheres. Every mass pulls every other, weaker with the square of the distance.',
    note: 'Not drawn yet.',
  },
  einstein: {
    name: 'Einstein',
    year: '1915',
    line: () => 'No force. Planets follow the straightest paths there are through curved spacetime.',
    note: 'Not drawn yet.',
  },
  you: {
    name: 'You',
    year: '',
    line: () => 'Same sky. Which one did you see?',
    note: '',
  },
};
