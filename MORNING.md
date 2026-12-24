# Good morning

All 8 milestones are built and pushed to GitHub. The app works in a browser on your Mac. It has **not** been tried on a real phone, and it is not online yet. Both of those need you.

## Open it now

1. Open the Terminal app.
2. Paste these lines, pressing Return after each:

```bash
cd ~/Desktop/oldskies
npm install
npm run dev
```

3. It prints an address, usually `http://localhost:5173`. Open that in Chrome.
4. Press **Look around by hand**, then **See Mars turn back**. Let it run.
5. Press the **›** beside the big "Sky" to reach Ptolemy, then **Pull back**.
6. Drag the name "Ptolemy" slowly to the left and watch the circles become orbits. This is the moment to judge.

To stop it, press Control and C in the Terminal.

## What works

I checked these in Chrome on your Mac, mostly at phone size.

- **The real sky** for your place and time: stars, Sun, Moon and five planets. The positions match NASA's published figures.
- **Time.** Mars slows, stops and loops backwards from 10 January 2027.
- **All four views**, each drawn in its own style, and the closing question.
- **The planets stay put.** I measured Mars's dot in the drawn picture through the whole swipe. It moves by less than a tenth of a pixel. Tests also check all five planets.
- **Pulling back** to see the machine from above, with a pinch, the button or the mouse wheel.
- **Cards** for each view, using only facts from docs/history.md. Nothing marked "check" is used.
- **It opens without a connection** after the first visit. I tested this with the server switched off.
- **It copes with "no".** If you refuse the motion sensors or your location, you can still drag the sky, and it uses London.
- **Reduced motion** is respected, and buttons do everything swipes do.
- **Checks:** 200 tests, the build and `npm run verify` all pass.

## What doesn't work yet, or that I couldn't check

- **Pointing a real phone at the sky.** I tested that code with made-up sensor readings only. It may turn the wrong way, drift or shake on a real phone. The iPhone compass held nearly upright is the part I trust least.
- **Safari and Firefox.** I only used Chrome. iPhones use Safari's engine whichever browser you pick, so test there.
- **Speed on a real phone.** It ran at 60 pictures a second with your Mac's processor slowed down six times. I couldn't slow down the graphics chip. If a phone struggles, the app draws fewer pixels by itself.
- **Issues and pull requests.** The GitHub command-line tool isn't installed on your Mac, so I committed straight to `main`, as you said.

## What you need to do

### 1. Put it online with Vercel (about 5 minutes)

Phones only share their motion sensors with secure (https) sites, so this comes before testing on your phone.

1. Go to vercel.com and choose **Continue with GitHub**.
2. Choose **Add New**, then **Project**.
3. Find **oldskies** and press **Import**. If it isn't listed, press the link to adjust GitHub permissions and allow that one repository.
4. Leave every setting alone. It should say **Vite**. Press **Deploy**.
5. After a minute it gives you an address ending in `.vercel.app`. Every later push to GitHub updates it.

### 2. Test it on your phone

The Moon is full tonight, 24 December, which makes this easy. In London the Moon rises about 4 pm, Jupiter about 8:30 pm and Mars about 9:30 pm.

1. Open the address on your phone, in Safari on an iPhone or Chrome on Android.
2. Tap **Point my phone at the sky**. Allow motion, then location.
3. Point it at the real Moon. Is the drawn Moon close by?
4. Turn left, right, up and down. Does the sky move the right way?
5. If it is a few degrees off, open **Menu**, then **Line up with the Moon**. Drag until they match, then press **Save**.
6. Swipe anywhere to change view, and pinch to pull back. Is it smooth?
7. Add it to your home screen, turn on flight mode and open it again.

If something is wrong, note the phone model and what you saw, such as "the sky turns left when I turn right". That is enough for me to fix it.

### 3. Optional

- **Record the 20-second video:** **Menu**, then **Hide the controls**. Swipe anywhere, and tap to bring the controls back.
- **Read the cards.** You know this history better than I do. The words are in `src/data/cards.ts` and `src/data/view-text.ts`.

## Decisions you might want to change

The full list is in [docs/decisions.md](docs/decisions.md). These matter most:

1. **There are six stops, not four.** "Sky" comes first with no machinery, and "You" comes last with the question.
2. **Swiping by hand happens on the big names**, because dragging the sky looks around. When you point the phone or pull back, you can swipe anywhere.
3. **Einstein's card says "Take care" instead of "Trouble"**, because docs/history.md lists no trouble for him. If you have one in mind, add it there first.
4. **Time runs in star days** (23 hours 56 minutes), so the stars hold still and only the planets move.
5. **The Moon is hidden while time runs**, because it would race across every few seconds.
6. **Mercury's orbit turns 100,000 times too fast** and the grid is bent at least 20 million times too much. Both are stated on screen.
7. **North is magnetic north**, which is about a degree out in London and more in some places. Lining up with the Moon corrects it.
8. **Uranus and Neptune never appear**, even in Newton and Einstein, so that the sky is the same in all four views.
