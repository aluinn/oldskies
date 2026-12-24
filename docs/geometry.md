# One sky, four machines

## The identity

Where a planet appears depends only on the direction from Earth to it:

    earth→planet = earth→sun + sun→planet

Copernicus reads the right-hand side as a moving Earth looking at a planet that circles the Sun. A Ptolemaic machine adds the same two arrows from a fixed Earth:

| Planet | Deferent (big circle) | Epicycle (small circle) |
|---|---|---|
| Mars, Jupiter, Saturn | sun→planet | earth→sun |
| Mercury, Venus | earth→sun | sun→planet |

The sum is the same, so the planet sits on the same line of sight. Scaling both circles together does not move it either, which is why each Ptolemaic planet can be resized to fit inside nested spheres. `npm run verify` checks this for five planets on 400 dates.

## What the app must be honest about

- Pinned planets use **modern** positions. The machines are fitted to today's sky. They are not Ptolemy's or Copernicus's own predictions, which used their own numbers and would be off.
- Using modern vectors means the "circles" are really slightly squashed and off-centre. Draw the true path, plus a faint ideal circle.
- Ptolemy also used the eccentric and the equant. Copernicus rejected the equant and still used small epicycles. Mention both; the basic view simplifies them.
- Newton and Einstein give nearly identical positions here. Their difference is in the explanation, and in effects too small to see by eye. Any exaggerated effect carries its factor on screen, such as "x100,000".

## Dates worth filming

Computed with astronomy-engine 2.1.19, geocentric, UTC.

| Planet | Goes retrograde | Opposition | Direct again |
|---|---|---|---|
| Jupiter | 13 Dec 2026 | 11 Feb 2027 | 13 Apr 2027 |
| Mars | 10 Jan 2027 | 19 Feb 2027 | 1 Apr 2027 |

Both are moving backwards from 10 January to 1 April 2027.
