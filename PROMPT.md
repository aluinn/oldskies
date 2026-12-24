# Build prompt for Claude Code

Open this folder in Claude Code and paste everything below the line.

---

Build Old Skies, a mobile web app. You point your phone at the night sky and swipe between four explanations of what you see: Ptolemy, Copernicus, Newton, Einstein. The planets do not move when you swipe. The machinery behind them does. That moment is the whole product, so spend your effort there.

Read CLAUDE.md, docs/geometry.md and docs/history.md first. Then give me a short plan and start on milestone 1 without waiting.

## The 20 seconds it has to win

1. A dark, quiet sky. Mars glows, labelled.
2. Time runs forward. Mars slows, stops and loops backwards.
3. Swipe. Brass circles fade in behind it: Ptolemy's epicycle, turning.
4. Swipe. Mars has not moved, but the circles unfold into orbits and Earth is overtaking it.
5. Swipe: the lines become pulls. Swipe: the pulls vanish and space bends.
6. One line of text: "Same sky. Which one did you see?"

## Stack

Vite, TypeScript, three.js, astronomy-engine (already installed), Vitest. Static site on Vercel, no backend. Choose a bright-star catalogue whose licence allows redistribution, bundle only stars to about magnitude 5, and credit it in the README.

## Milestones

**1. Real sky.** Sun, Moon, five naked-eye planets and stars, correctly placed for a location and time. Default to London if location is refused. Drag to look around on desktop. Test altitude and azimuth against known values.

**2. Point your phone.** Use device orientation. iPhones need a tap before `DeviceOrientationEvent.requestPermission()` and give heading as `webkitCompassHeading`; Android differs, so handle both. Phone compasses are often several degrees out, so add "line up with the Moon": drag until it matches, then save the offset. If sensors are missing or refused, fall back to dragging. Don't use the camera feed: it is mostly black at night.

**3. Time.** A scrubber from days to two years, with play, and a button that jumps to Mars turning backwards on 10 January 2027. Draw the planet's trail so the loop is visible.

**4. Ptolemy and Copernicus.** Build both from the two vectors in docs/geometry.md. The swipe morphs one into the other by re-ordering the same arrows, with Mars fixed on screen. Test that screen position changes by less than a pixel during the whole morph.

**5. Pull back.** Looking up from Earth, circles are seen nearly edge-on and are hard to read. Pinching out lifts the camera above the system to show the full machine, with a line of sight from Earth through the planet to its dot on the sky. Pinching in returns to your real view. This is what makes the idea understandable, so do it well.

**6. Newton and Einstein.** Newton: ellipses, with arrows scaled by inverse square. Einstein: a curved grid, no arrows, and Mercury's turning orbit with its exaggeration factor shown. State on the card that the grid is a picture, not the thing itself.

**7. Cards.** A small card per view: the claim, what it explains, what troubled it. Under 60 words each, from docs/history.md only. Finish with the Kuhn question.

**8. Ship.** Installable PWA that works offline, a clean mode that hides the interface for screen recording, a share image, and a README with a GIF and a "what is simplified" section.

## Look

Each view has its own drawing style, like a page from its own century:

- **Ptolemy:** brass instrument lines, warm
- **Copernicus:** ink woodcut on dark paper
- **Newton:** fine copperplate engraving
- **Einstein:** thin cold light, almost nothing there

The sky underneath is identical in all four. One typeface with character for names, one plain one for text. No purple gradients, glass cards or neon.

## Done means

- Tests, build and `npm run verify` pass.
- Smooth on a mid-range phone; test at 390 px wide.
- Works with sensors refused, location refused, and offline after first load.
- Respects reduced motion, and buttons do everything swipes do.
- Uranus and Neptune do not appear in the Ptolemy or Copernicus views, because neither astronomer knew of them.

If something can't be made accurate, simplify it and say so on screen rather than faking it. Tell me when a milestone needs testing on my actual phone, because you can't check sensors yourself.
