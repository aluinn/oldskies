import type { View } from '../astro/views';

/**
 * One small card per view: under 60 words, headings included. Every claim comes from
 * docs/history.md, and nothing marked "check" there is used.
 */
export interface Card {
  parts: [heading: string, text: string][];
}

export const CARDS: Record<View, Card> = {
  sky: {
    parts: [
      [
        'Before the machines',
        'Babylonian astronomers recorded the planets on clay tablets. They could predict the sky without a ' +
          'geometrical model of why it moved. The Greeks added geometry and causes.',
      ],
    ],
  },
  ptolemy: {
    parts: [
      ['Claim', 'Earth is fixed. Each planet rides a small circle, the epicycle, whose centre rides a big one, the deferent.'],
      ['Explains', 'Why planets back up. It predicted usefully, and it matches what standing on Earth feels like.'],
      ['Trouble', 'The equant, a point off-centre from which motion looks uniform, bothered many later astronomers.'],
    ],
  },
  copernicus: {
    parts: [
      ['Claim', 'The Sun is near the centre, and Earth is a planet.'],
      ['Explains', 'Planets back up when Earth overtakes them, or they overtake Earth.'],
      [
        'Trouble',
        'It was not clearly more accurate, and still used small epicycles. If Earth orbits, why do the stars show ' +
          "no parallax? Kepler's ellipses and Galileo's telescope helped later.",
      ],
    ],
  },
  newton: {
    parts: [
      ['Claim', 'Every mass pulls every other, with a force that falls as the square of the distance.'],
      ['Explains', 'Why orbits are close to ellipses, and why the Moon follows Earth.'],
      [
        'Trouble',
        'What is gravity? Newton expected irregularities to build up until the system wanted a “reformation”. ' +
          "Later, Mercury's orbit turned slightly more than the theory allowed.",
      ],
    ],
  },
  einstein: {
    parts: [
      ['Claim', 'No force. Mass and energy curve spacetime, and planets follow the straightest available paths.'],
      [
        'Explains',
        "The extra turn in Mercury's orbit, about 43 arcseconds per century. A 1919 eclipse expedition measured starlight bending.",
      ],
      ['Take care', 'The grid is a picture, not the thing itself. It leaves out time, which does most of the work here.'],
    ],
  },
  you: {
    parts: [
      [
        'Seeing as',
        'Thomas Kuhn argued that the framework scientists work in shapes what they observe, like the duck-rabbit ' +
          'drawing. Critics reply that perception is not that flexible. The dots did not move. What you were looking at did. Which one did you see?',
      ],
    ],
  },
};
