# Mărțișorul lui Bubu

**A browser game for children for the 1st of March, when Romanians give each other a red and white cord.**

The wind steals the cord of Bubu, the plush ladybug, and stretches it over the hills. The child flies with her along
it, and where they pass, winter turns into spring. The game is in Romanian.

![The title screen: Bubu flies along the red and white cord, between spring and winter](docs/title.jpg)

## Highlights

- **Three chapters, eight missions**, with flights along the cord between them.
- **A charm for every mission**, to use in the workshop, where the child makes a card to save or print.
- **No way to lose.** Mistakes cost only stars.
- **Original music, made in code.** Every tune and sound was composed for this game; there are no recordings.
- **Made for old and slow devices too**: phones, tablets (upright or sideways) and laptops.
- **No dependencies and no build step.** Plain HTML, CSS and JavaScript modules.
- **Private.** No accounts, no tracking and no outside requests; progress and cards stay on the device.

## Getting started

You need Python 3, only to serve the files. There is nothing to install or build.

```sh
git clone https://github.com/rstefan1/bubu-martisor.git
cd bubu-martisor
python3 serve.py
```

Open <http://localhost:8000>. To play on a phone or tablet in the same network, run `python3 serve.py 8000 0.0.0.0`
and open `http://<your computer's address>:8000` on it.

Play with a finger or the mouse. In flight, <kbd>↑</kbd> <kbd>↓</kbd> or <kbd>W</kbd> <kbd>S</kbd> work too.

## The story

### Chapter 1: Peste dealuri

| Step | What the child does | Charm |
|---|---|---|
| `braid` | finds the rule of a row of beads and braids the cord | heart |
| `flight-1` | flies along the cord and gathers beads | |
| `snowdrops` | rubs the snow away and finds snowdrops and sleeping animals | snowdrop |
| `flight-2` | flies on, around the snow clouds | |
| `dochia` | calculates to take off the nine coats of Baba Dochia | sun |

### Chapter 2: Pădurea și pârâul

| Step | What the child does | Charm |
|---|---|---|
| `flight-3` | flies over the forest | |
| `forest` | solves riddles to wake four animals | hedgehog |
| `flight-4` | flies along the valley | |
| `stream` | turns floes to make a way for the boat | boat |

### Chapter 3: Berzele și târgul

| Step | What the child does | Charm |
|---|---|---|
| `storks` | leads the storks home from Africa with the compass | stork |
| `flight-5` | flies to the village with the storks | |
| `fair` | sells mărțișoare: finds the one described, gives the change | horseshoe |
| `flight-6` | the last flight | |
| `tree` | ties the bows to a tree, counting from point to point | blossom |

Each chapter closes with an ending: `ending`, `ending-2`, `ending-3`.

## Project structure

```text
index.html, css/      the page: cards, buttons, bar, title
js/main.js            builds everything, runs the loop, leads through the steps
js/game/              the steps and all the texts (story.js), the saved progress
js/scenes/            what every scene has (scene.js), the flights, the title
js/missions/          one file for each mission
js/art/               painters: landscape, trees, flowers, animals, yarn, charms, the map, Bubu
js/audio/             the music box, the effects, the songs
js/ui/                the cards, the bar and the workshop
js/core/              stage, loop, input (from bubu-train, adapted for older browsers)
assets/               Bubu's poses and the font
tools/render-bubu/    the script that renders Bubu's poses
```

A new mission is a class that extends `Scene`, listed in `MISSIONS` in `js/main.js`, with its texts in
`js/game/story.js`.

## Development

There is nothing to compile: edit a file and reload the page. These addresses help with testing; nothing is saved with
`?test` or `?from`.

| Address | Effect |
|---|---|
| `?test` | a list of all the steps, to start from any of them |
| `?from=<step>` | starts at a step from the tables above, at a chapter (`1`, `2`, `3`) or in the workshop (`atelier`) |
| `?perf` | shows the frame rate, the time spent on a frame and the density of the canvas |
| `?debug` | exposes the game as `window.martisor` |

### Old devices

- Every drawing is painted once, while the curtain is closed, and only copied
  while playing. Each hill exists twice, in winter and in spring.
- A slow device is recognised by its frames: first the background is drawn
  every third frame, then the next scene gets fewer pixels. The choice is
  remembered for a month. The first seconds after coming back from another tab
  do not count.
- No syntax or feature newer than Safari 12 without a fallback: no `?.`, no
  `??`, no flex `gap`, PNG instead of WebP, touch events where there are no
  Pointer Events.

## License

- **Code**, including the drawings and sound effects it makes: [MIT](LICENSE).
- **Pictures, music and texts:** [CC BY-NC-ND 4.0](LICENSE-CONTENT.txt). They may be shared with attribution, but not
  sold or published in a modified form.
- **Not covered:** the likeness of Bubu, which is based on a commercially sold plush toy, and the
  Baloo 2 font, which has [its own license](assets/fonts/OFL.txt).

Created by Robert Ștefan.
