# Rose

[Open the heart](https://flairbop.github.io/rose/)

Drag or swipe with two fingers to turn the heart. A trackpad scroll works too. Tap the heart to scatter 150 translations of “I love you”, then open the wax seal. The envelope waits for you. Choose **Save letter** to keep a 1440 × 2016 PNG, or **Back** to gather the words again.

The first tap, click or touch gesture enables sound. Use the waveform in the lower right to mute or unmute. A browser may require a tap on that button. To intensify the burst, tap the background while the envelope is visible. Use arrow keys to orbit, Enter or Space to activate, and Escape to return.

## Give it to someone

- [Add a name](https://flairbop.github.io/rose/?to=Rose) with `?to=Rose`.
- [Write a message](https://flairbop.github.io/rose/?to=Rose&msg=I+love+you) with `&msg=I+love+you` after the name. Use `+` for a space and `%26` for an ampersand.

The greeting accepts 32 Unicode code points and the optional body accepts 300. These values appear in the URL and browser history. Keep personal secrets out of links. Edit [the default letter](src/letter.js) to change the public version.

## Development

Serve this folder over HTTP, for example with `python3 -m http.server 3000`, then open http://localhost:3000/. Native ES modules and local audio requests need an HTTP origin. There are no package installs, build steps, external runtime requests, or analytics. GitHub Pages serves the root of `main`, with Jekyll disabled by the empty `.nojekyll` file.

## Code and asset manifest

| Path | Purpose |
| --- | --- |
| [index.html](index.html), [style.css](style.css) | Page structure, three canvas layers, animated envelope folds, responsive letter, and controls |
| [src/app.js](src/app.js) | Pointer capture, two-finger centroids, trackpad rotation, inertia, cursor smoothing, heartbeat phases, and transitions |
| [src/anatomy.js](src/anatomy.js) | Tilted ventricular surface, branching sulcus, two auricles, swept Catmull–Rom vessels and texture packing |
| [src/heart.js](src/heart.js) | WebGL depth testing, surface normals, pink rim light, moving highlights, apical twist, arterial expansion and a simpler canvas fallback |
| [src/words.js](src/words.js) | 150 language and translation pairs |
| [assets/myocardium.png](assets/myocardium.png) | Precomputed 4096 × 4096 surface atlas. Red stores text, green traces coronary branches and blue stores sparkles. The shader maps these data channels to shades of pink. |
| [src/effects.js](src/effects.js) | Pink glows, floor reflection, four shock rings, 1,400 embers, 74 petals, stars and orbiting lights. The 90 Hz integrator combines short-range pressure, drag, buoyancy, soft boundaries and a pointer vortex. |
| [src/audio.js](src/audio.js), [lub](assets/lub.wav), [dub](assets/dub.wav) | Locally synthesized, 24 kHz mono pulse samples with damped harmonics and filtered noise. Web Audio schedules the pair at 69 BPM plus 11 per combo level. A master gain and compressor mix the pulses with oscillator chimes. |
| [src/letter.js](src/letter.js) | Custom lettering, randomized paper grain, vector frame, copy, and downloadable image |
| [heart.svg](assets/heart.svg), [seal.svg](assets/seal.svg), [rose.svg](assets/rose.svg) | Original vector cursor and favicon, wax seal, and stationery illustration |
| [Allura.ttf](assets/Allura.ttf), [OFL.txt](assets/OFL.txt) | [Allura Project Authors](https://github.com/googlefonts/allura), SIL Open Font License 1.1 |

### Rebuilding the surface after changing the words or mesh

In a browser console on the local site, run the following. The generated PNG uses full color precision. The checked-in version uses an indexed palette to reduce transfer size. Keep the atlas in sync with changes to the texture layout.

```js
const { anatomy } = await import('./src/anatomy.js')
const { atlas } = anatomy(true)
const link = document.createElement('a')
link.download = 'myocardium.png'
atlas.toBlob(blob => {
  link.href = URL.createObjectURL(blob)
  link.click()
})
```

### Language credits

Phrase selections were checked against [Wiktionary contributors, “I love you”, revision 95432668](https://en.wiktionary.org/w/index.php?title=I_love_you&oldid=95432668). The adapted dictionary is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes include capitalization, optional reading marks, and selection of singular or gendered variants. Vietnamese uses a speaker and addressee pair with *yêu*. Mandarin and Cantonese use simplified and traditional written forms respectively. These are examples of usage, not a native-speaker review of every dialect or relationship.
