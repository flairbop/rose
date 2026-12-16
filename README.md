# Rose

An anatomical heart made of 150 ways to say “I love you”.

Open [Rose](https://flairbop.github.io/rose/) or open `index.html` directly in a modern browser. No packages, build step, or internet connection are needed.

- Drag to orbit. Tap the heart or press Enter to scatter the words.
- Move through the words to stir them. Tap again to intensify the pulse.
- Toggle sound with the corner speaker. Audio starts muted.
- Personalize the reveal with [a message in the URL](https://flairbop.github.io/rose/?msg=Forever+%26+Always). Use `+` for a space and `%26` for an ampersand. Anyone with the link can read the message.

## Publishing

In GitHub Pages settings, choose **Deploy from a branch**, **main**, and **/(root)**. The empty `.nojekyll` file requests static hosting. All runtime code and data live in `index.html`.

## Internal asset manifest

The repository contains just `index.html`, `README.md`, and the zero-byte `.nojekyll`. No fonts, models, recordings, images, analytics, or third-party scripts are fetched. Browser fonts supply the glyphs, so script coverage and appearance vary by device.

| Asset | Implementation in index.html |
| --- | --- |
| Dictionary | [150 UTF-8 language and phrase pairs](index.html#L83-L236), one per line. Complete runs are shaped in a serif font with system fallback, then tinted in ten offscreen canvases. |
| Color | Berry `#7a0944`, rosewood `#ad1457`, rose `#e91e63`, hot pink `#ff1e8a`, flamingo `#ff3385` and `#f06292`, sakura `#ff85b3`, blush `#ffb3d1`, `#ffd6e7`, and `#fff0f6`. The burst adds `#ff007f`, `#ffc2d9`, and `#fff0f5`. |
| Heart | A tapered ventricular surface leans 18° left. Its front groove separates the two walls. Two ellipsoidal auricles, Catmull–Rom tubes with transported frames, open vessel rims, and branching coronary highlights complete the shape. Each label has 3D coordinates, a tangent, and a surface normal. The canvas projects and depth-sorts these every frame. |
| Cycle | 69 beats per minute. Atrial contraction peaks at 10.5% of the cycle, ventricular squeeze and apical twist at 32%, and aortic expansion at 40.5%. This is an artistic interpretation of motion, unsuitable for clinical use. |
| Lighting | A 128×128 radial sprite lights the floor, vessel details, motes, cursor, embers, and reveal. A 200×200 downsample adds bloom. The background fades from a `#2b0518` halo to black. |
| Pointer | A [Bézier heart](index.html#L814-L816) follows the mouse. Eight additive strokes fade over 380 ms. One translation appears per 50 CSS pixels and drifts for 1.5 seconds. Touch gestures omit the cursor. |
| Burst | A radial ring, edge flash, 510 embers, and one free phrase per language. Repeated taps add up to six levels of shake, brightness, impulse, and 12 BPM per level. |
| Currents | A Gaussian wake has a radius of 32% of viewport width capped at 185 px. Motion couples at 14, transverse swirl at 6 and outward pressure at 3. Velocity decays exponentially at 4.8 then 1.6 per second. Sine and cosine forces, row separation, boundary damping, and springs keep the phrases moving. After 7.25 seconds a 2.1-second spiral returns them to their moving origins. |
| Dedication | Plain text from `?msg=`, limited to 180 Unicode code points. The default is “Forever & Always”. URL content is visible in browser history. |
| Audio | Each sine oscillator feeds an envelope GainNode, a shared master gain, then the AudioContext destination. Heart tones sweep 94→37 and 106→49 Hz. Six staggered notes from 261.63 to 783.99 Hz make the burst chord. |
| Controls | Inline SVG speaker, sound waves, and mute cross. There is no start screen. Arrow keys also rotate the heart, and Space or Enter activates the focused canvas. |

### Language credits

Phrase selections were checked against [Wiktionary contributors, “I love you”, revision 95432668](https://en.wiktionary.org/w/index.php?title=I_love_you&oldid=95432668). The adapted dictionary is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes include capitalization, optional reading marks, and selection of singular or gendered variants. Vietnamese uses a speaker and addressee pair with *yêu*. Mandarin and Cantonese use simplified and traditional written forms respectively. These are examples of usage, not a native-speaker review of every dialect or relationship.
