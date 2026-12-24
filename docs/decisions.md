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

## Milestone 4: Ptolemy and Copernicus

- **The swipe slides two arrows past each other.** Each arrow keeps its length and direction the whole way. They only change order, so their sum, the planet, cannot move. A test measures this on a 390 px screen for all five planets.
- **There are two extra stops.** "Sky" at the start has no machinery. "You" at the end asks the closing question.
- **Where you swipe.** When you point the phone, swipe anywhere. When you aim by hand, dragging the sky looks around, so swipe on the big names instead. The names, the ‹ › buttons and the arrow keys do the same job.
- **You can hold a swipe half way** and look at it. Letting go settles on the nearest view.
- **With reduced motion**, a view changes with a short fade instead of a slide.
- **For Mercury and Venus** the arrows are already in Copernicus's order, so only the big circle moves. It slides over to become Earth's orbit.
- **The circles are true paths** from modern positions, slightly off-centre, with a faint dotted ideal circle behind.

## Milestone 5: pull back

- **A pinch in either direction does it.** From the ground a pinch lifts you; from above a pinch brings you home. "Pinching out" means opposite things to different people, and there is only one thing the gesture can do each time. The button and the mouse wheel do the same.
- **From above, drag sideways to swipe and up or down to tilt.**
- **The planet you watch is always drawn at true size**, so it stays still when you swipe. In Ptolemy the others are shrunk or grown to nest one outside the next, and they slide along their own lines of sight to true size as Copernicus arrives. Their dots on the sky never move.
- **The ring of sky is drawn close in**, just outside the machine. The real stars are immensely farther. A planet whose machine would not fit inside the ring is left out until you watch it.
- **The camera moves with time, not with swipes.** In Ptolemy it stays with Earth. In Copernicus it stays with the Sun, so Earth is the one you see travelling.
- **It rises to the side that is already up for you**: north from London, south from Sydney. From the south everything goes round the other way, which is what you would really see.
- **The orange path through space** loops in Ptolemy and opens into a plain orbit in Copernicus. It is one path, measured first from Earth and then from the Sun.
- **Tap any planet to watch it.**

## Milestone 6: Newton and Einstein

- **The two lines become two pulls.** The line from the Sun to the planet shrinks back to the planet and grows again as an arrow towards the Sun. Earth gets one too.
- **Only the Sun's pull is drawn.** Newton said everything pulls everything, but the other pulls are far too small to see at the same scale. The app says so.
- **All arrows in one picture share one scale**, so you can compare them. At Jupiter's or Saturn's scale, Earth's arrow would reach past the Sun, so it is left out and the note says why.
- **From above there are twelve faint extra arrows** round the orbit, to show the pull growing and shrinking with distance.
- **The perfect circles fade out** as Newton arrives, because he explained ellipses.
- **The grid has no dip.** Its lines draw in towards the Sun within their own flat sheet, so nothing looks as if it rolls downhill. From the ground you see one sheet above and one below, because a sheet level with your eye would be only a line.
- **How the grid's factor is worked out.** The Sun's true effect on lengths near it is about 1.5 km. The drawn bend is measured against that, which gives 20 to 200 million depending on the planet you watch.
- **Mercury's turning orbit** shows 14 past trips, each turned back by 43 arcseconds a century times 100,000. That is about 3 degrees a trip. Mercury itself stays on its true orbit.
- **Uranus and Neptune are never drawn**, in any view. They cannot be seen with the naked eye, and leaving them out everywhere keeps the sky the same in all four views.

## Milestone 7: cards

- **"More" opens the card in place** of the line and the time controls, so the sky stays in sight. It stays open while you swipe, so you can compare one card with the next.
- **The note about what is simplified stays on screen** under the card.
- **Einstein's third heading is "Take care", not "Trouble"**, because docs/history.md lists no trouble for him. It uses that slot to say the grid is only a picture.
- **The start and the end have cards too.** "Sky" is about the Babylonians and the Greeks. "You" is about Kuhn and his critics.
- **The last stop hides everything except the question** and four names. Picking a name takes you back to that view. No answer is marked as right.
- **Left out:** the story about Alfonso the Wise, which is marked **check** in docs/history.md.

## Milestone 8: shipping

- **Offline.** After the first visit the app keeps a copy of itself on the phone. `scripts/offline.mjs` writes the small file that does this, instead of adding a library.
- **A new version shows up the second time you open the app**, because the first opening uses the kept copy while it fetches the new one.
- **Installed, the app stays upright**, so that tilting the phone at the sky does not flip the screen.
- **Clean mode is called "Hide the controls"** in the menu. It keeps the view's name and its honest note. A tap brings everything back.
- **On a wide screen the controls stand at the left**, so the picture keeps its height.
- **The share picture needs the site's full address.** Vercel provides that while it builds, so nothing has to be typed in.
- **If a phone cannot keep up**, the app draws fewer pixels. It never gets sharper again until you reload.

## After milestone 8: the swipe and the pull-back

- **A new drawing style sweeps along each line, starting at the planet**, instead of fading in everywhere. Part way through a swipe every bit of a circle is either brass or ink, never a muddy mixture.
- **Four dotted rails appear while the arrows slide.** They are the sides the arrows run along. Two corners are Earth and the planet, which is why neither moves.
- **A circle keeps its name tag as it travels**, and the name changes half way: "epicycle" becomes "Earth's orbit".
- **The other planets step back** while the arrows change places.
- **The view from above fits itself** into the space beside the controls on any screen. It uses a fixed allowance, so it cannot shift when the words change.
- **One hint, said once**, tells you to pull back the first time you see a machine from inside.
