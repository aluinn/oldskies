import { MERCURY_EXAGGERATION } from '../astro/curvature';
import type { View } from '../astro/views';
import type { Planet } from '../astro/planets';
import { isInner } from '../astro/planets';
import { gridFactor } from '../scene/spacetime-grid';

/**
 * The words shown with each view. Every historical claim here comes from docs/history.md.
 * The note says what has been simplified, fitted or exaggerated, and is always on screen.
 */
export interface ViewText {
  name: string;
  year: string;
  line: (planet: Planet) => string;
  note: (planet: Planet) => string;
  /** Takes the note's place while days are running. */
  noteWhileRunning?: string;
}

const millions = (factor: number) => `${Math.round(factor / 1e6)} million`;

export const VIEW_TEXT: Record<View, ViewText> = {
  sky: {
    name: 'Sky',
    year: '',
    line: (planet) => `The sky as it is. Swipe to see what might be moving ${planet}.`,
    note: () => 'Sun and Moon drawn 3 times too large. Always shown dark, even by day.',
    noteWhileRunning: 'The stars hold still and the Moon is hidden while time runs. Sun drawn 3 times too large.',
  },
  ptolemy: {
    name: 'Ptolemy',
    year: 'c. 150 CE',
    line: (planet) => `Earth stands still. ${planet} rides a small circle whose centre rides a big one.`,
    note: () => "Fitted to today's sky, not Ptolemy's own numbers. His eccentric and equant are left out.",
  },
  copernicus: {
    name: 'Copernicus',
    year: '1543',
    line: (planet) =>
      isInner(planet)
        ? `The Sun is near the centre. ${planet} backs up when it overtakes Earth.`
        : `The Sun is near the centre. ${planet} backs up when Earth overtakes it.`,
    note: () => "Fitted to today's sky, not Copernicus's own numbers. His small epicycles are left out.",
  },
  newton: {
    name: 'Newton',
    year: '1687',
    line: () => 'No spheres. Every mass pulls every other, weaker with the square of the distance.',
    note: (planet) =>
      "Only the Sun's pull is drawn. Arrow lengths follow 1/distance², at a size you can see." +
      (planet === 'Jupiter' || planet === 'Saturn' ? " Earth's is too long to fit." : ''),
  },
  einstein: {
    name: 'Einstein',
    year: '1915',
    line: () => 'No force. Planets follow the straightest paths there are through curved spacetime.',
    note: (planet) =>
      `The grid is a picture: bent ${millions(gridFactor(planet))} times too much, with time left out. ` +
      `Mercury's orbit turns ${MERCURY_EXAGGERATION.toLocaleString('en-GB')} times too fast.`,
  },
  you: {
    name: 'You',
    year: '',
    line: () => 'Same sky.\nWhich one did you see?',
    note: () => '',
  },
};
