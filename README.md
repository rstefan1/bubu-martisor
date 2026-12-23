# Mărțișorul lui Bubu

A browser game for children for the 1st of March: the wind steals the red and
white cord of Bubu, the plush ladybug, and stretches it over the hills. The
child flies with her along it, and where they pass winter turns into spring.

Plain HTML, CSS and JavaScript modules: no libraries, no build step, no
external requests. Runs on phones, tablets (upright or sideways) and laptops,
also old and slow ones.

## Run locally

```sh
python3 serve.py                # http://localhost:8000/
python3 serve.py 8000 0.0.0.0   # also from a phone in the same Wi-Fi network
```

| Address | What it does |
|---|---|
| `/?test` | a list of all the steps, to start from any of them (nothing is saved) |
| `/?from=<step>` | starts at a step from the tables below, at a chapter (`1`, `2`, `3`) or in the workshop (`atelier`); nothing is saved |
| `/?perf` | shows frames a second, the time spent on one and the density of the canvas |
| `/?debug` | exposes `window.martisor` |

## The story

Chapter 1, *Peste dealuri*:

| Step | What the child does | Charm |
|---|---|---|
| `braid` | finds the rule of a row of beads and braids the cord | heart |
| `flight-1` | flies along the cord and gathers beads | |
| `snowdrops` | rubs the snow away and finds snowdrops and sleeping animals | snowdrop |
| `flight-2` | flies on, around the snow clouds | |
| `dochia` | calculates to take off the nine coats of Baba Dochia | sun |

Chapter 2, *Pădurea și pârâul*:

| Step | What the child does | Charm |
|---|---|---|
| `flight-3` | flies over the forest | |
| `forest` | solves riddles to wake four animals | hedgehog |
| `flight-4` | flies along the valley | |
| `stream` | turns floes to make a way for the boat | boat |

Chapter 3, *Berzele și târgul*:

| Step | What the child does | Charm |
|---|---|---|
| `storks` | leads the storks home from Africa with the compass | stork |
| `flight-5` | flies to the village with the storks | |
| `fair` | sells mărțișoare: finds the one described, gives the change | horseshoe |
| `flight-6` | the last flight | |
| `tree` | ties the bows to a tree, counting from point to point | blossom |

Each chapter closes with an `ending`, `ending-2`, `ending-3`. In the workshop
(*Atelierul*) the child makes a card out of the charms won, and saves or
prints it; it never leaves the device.

Nothing can be lost: mistakes cost only stars. Progress and charms are kept in
the browser.

## Structure

```
index.html, css/game.css   the page: cards, buttons, bar, title
js/main.js       builds everything, runs the loop, leads through the steps
js/game/         story.js (steps and all the texts), save.js
js/scenes/       scene.js (what every scene has), flight.js, title.js
js/missions/     one file for each mission
js/art/          painters: landscape, trees, flowers, animals, yarn, charms, the map, Bubu
js/audio/        the music box, the effects, the songs (all made in code)
js/ui/           the cards, the bar and the workshop
js/core/         stage, loop, input (from bubu-train, adapted for older browsers)
assets/bubu/     Bubu's poses, made by tools/render-bubu
```

A new mission is a class that extends `Scene`, listed in `MISSIONS` in
`js/main.js`, with its texts in `js/game/story.js`.

## Old devices

- Every drawing is painted once, while the curtain is closed, and only copied
  while playing. Each hill exists twice, in winter and in spring.
- A slow device is recognised by its frames: first the background is drawn
  every third frame, then the next scene gets fewer pixels. The choice is
  remembered for a month. The first seconds after coming back from another tab
  do not count.
- No syntax or feature newer than Safari 12 without a fallback: no `?.`, no
  `??`, no flex `gap`, PNG instead of WebP, touch events where there are no
  Pointer Events.

## Credits

All the music and sounds are original, composed and synthesised in code for
this game (`js/audio/`): no recordings, no borrowed melodies. Font: Baloo 2 (SIL Open Font License).
