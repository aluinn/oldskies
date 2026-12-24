# Decisions

Choices made while building, where PROMPT.md left room. Each one is easy to change.

## Milestone 1: real sky

- **Stars** come from d3-celestial (BSD-3-Clause), which allows redistribution. 1,627 stars to magnitude 5.
- **One frame for everything.** All positions are in the plane of Earth's orbit (ecliptic, J2000), centred on Earth.
- **No light-travel time.** The planets are placed by the plain sum earth→sun + sun→planet. This differs from their apparent place by under one arcminute, about the limit of the eye. A test checks it.
- **No atmospheric refraction.** Things very near the horizon really look up to half a degree higher.
- **The Sun and Moon are drawn 3 times too large**, because at true size they are only 4 pixels wide. The app says so on screen.
- **It is always dark in the app**, even in daytime, so there is always a sky to look at.
- **Known values** for the altitude and azimuth tests come from NASA JPL Horizons, not from the library the app uses.
