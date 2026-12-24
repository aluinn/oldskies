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

## Milestone 2: point your phone

- **Untested on a real phone.** The sensor code is tested with simulated readings only. See MORNING.md.
- **Two ways to aim.** With sensors on, you point the phone. Without them, you drag the sky.
- **iPhone compass.** iPhones give motion and compass separately. The app joins them, trusts the compass only while the phone is tilted like a book, and follows it slowly so it does not shake the sky.
- **Magnetic north, not true north.** Phones report magnetic north. Over London the difference is about one degree. "Line up with the Moon" corrects it anywhere.
- **If the Moon is down**, the app lines up with the brightest planet that is up. It never offers the Sun.
- **The correction is saved on the phone. Your location is not saved at all**; it is asked for each time.

## Milestone 3: time

- **Time runs in star days** (23 h 56 min), not ordinary days. After each one the stars are back in the same place, so they hold still and only the planets wander. When you pause, the app settles on a whole star day, so a paused sky is always a real one.
- **The Moon is hidden while time plays.** It would race round the sky every few seconds and pull your eye off Mars.
- **"See Mars turn back" lands on 10 January 2027** at the hour Mars is highest where you are, then plays. With reduced motion on, it does not play by itself.
- **The scrubber starts 45 days before that date**, so you can drag back and watch Mars slow down.
- **The backwards stretch of the scrubber is coloured.** The dates are worked out by the app, and a test checks them against docs/geometry.md.
- **The trail** is solid where the planet has been and dotted where it is going.
