# Rose

[Play Rose](https://flairbop.github.io/rose/)

Catch eight stars by tapping them or sweeping across the constellation. Each star lights a section of a heart. Once the last one lights up, choose **Unlock my heart**. The key turns in the lock and the gates swing open.

Every visible part of the anatomical heart is lettering. Drag, swipe with two fingers, or scroll on a trackpad to turn it. Tap the heart and the words scatter among rose petals and gather into an envelope. Swipe up or choose **Open my letter** to unfold the seal and read the poem under the fireworks. **Save letter** creates a 1440 × 2016 PNG. **Back** gathers the words again. Choose **Rose** in the top corner to replay the game.

Sound starts off. The waveform in the corner turns a soft heartbeat on or off. Opening the letter and saving it are silent. Tab to the first star and press Enter or Space to catch each one. The same keys activate the key, heart and envelope. Arrow keys turn the heart. Escape steps back to the heart or the key. The operating system’s reduced motion setting skips the cinematic transitions and fireworks.

## Personalize the letter

- [Add a name](https://flairbop.github.io/rose/?to=Rose) with `?to=Rose`.
- [Write a message](https://flairbop.github.io/rose/?to=Rose&msg=I+love+you) with `&msg=I+love+you` after the name. Use `+` for a space and `%26` for an ampersand.

The greeting accepts 32 Unicode code points and the optional body accepts 300. These values appear in the URL and browser history. Keep personal secrets out of links. Edit [the poem](src/letter.js) to change the public version.

## Development

Serve this folder with `python3 -m http.server 3000` and open http://localhost:3000/. The site uses browser modules with no package installs, build steps, third-party runtime requests, or analytics. GitHub Pages serves the root of `main`. The empty `.nojekyll` file disables Jekyll.

| Path | Purpose |
| --- | --- |
| [index.html](index.html), [style.css](style.css) | Page structure, native cursor, ambient light, responsive poem and reduced motion support |
| [src/app.js](src/app.js) | Pointer capture, two-finger movement, trackpad rotation, inertia, heartbeat phases and transitions. The render loop sleeps during the game, after the envelope settles, after the fireworks and when hidden. |
| [src/stars.js](src/stars.js), [src/silk.js](src/silk.js) | Star collection, keyboard support and a ribbon painted once per layout |
| [src/gateway.js](src/gateway.js), [gateway.css](gateway.css) | Key insertion, door perspective and the approach to the heart |
| [src/bloom.js](src/bloom.js), [src/fireworks.js](src/fireworks.js) | Petals, starlight and timed firework shells |
| [src/anatomy.js](src/anatomy.js) | Coordinates for the words on the ventricular wall, two auricles and swept Catmull–Rom vessels |
| [src/heart.js](src/heart.js) | Complete shaped phrases cached in nine shades of pink, projected in 3D and depth-tested. Only glyphs contribute visible pixels to the heart. |
| [src/words.js](src/words.js) | 150 language and translation pairs. Exact typography and script coverage depend on device fonts. |
| [src/effects.js](src/effects.js) | Static star field, damped particles and baselines that arrange all 150 phrases into the envelope, folds and stamp |
| [src/audio.js](src/audio.js) | An optional 64 BPM Web Audio loop made from two soft pulses with decaying harmonics |
| [src/letter.js](src/letter.js) | The poem, personalization and on-demand keepsake export |
| [heart.svg](assets/heart.svg), [rose.svg](assets/rose.svg) | Original heart cursor, favicon and keepsake illustration |
| [key.webp](assets/key.webp), [turn.webp](assets/turn.webp) | Original Blender render and 42 animation frames in a 7 × 6 sprite sheet |
| [gate.svg](assets/gate.svg), [lock.svg](assets/lock.svg) | Engraved door panels and lock |
| [Cormorant Garamond](assets/cormorant), [OFL.txt](assets/cormorant/OFL.txt) | Roman and italic subsets, [Cormorant Project Authors](https://github.com/CatharsisFonts/Cormorant), SIL Open Font License 1.1 |
| [Allura.ttf](assets/Allura.ttf), [OFL.txt](assets/OFL.txt) | [Allura Project Authors](https://github.com/googlefonts/allura), SIL Open Font License 1.1 |

### Language credits

Phrase selections were checked against [Wiktionary contributors, “I love you”, revision 95432668](https://en.wiktionary.org/w/index.php?title=I_love_you&oldid=95432668). The adapted dictionary is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes include capitalization, optional reading marks, and selection of singular or gendered variants. Vietnamese uses a speaker and addressee pair with *yêu*. Mandarin and Cantonese use simplified and traditional written forms respectively. These are examples of usage, not a native-speaker review of every dialect or relationship.
