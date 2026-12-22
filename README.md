<p align="center">
  <a href="https://jonathan0626.github.io/magic-park/"><picture>
    <source media="(max-width: 600px)" srcset="./docs/vale-mobile.jpg">
    <img width="100%" src="./docs/vale.jpg" alt="Magic Park · The Astral Vale — a lantern-lit bridge leads to the clock tower beneath a ringed moon">
  </picture></a>
</p>

<p align="center">
  <a href="https://jonathan0626.github.io/magic-park/"><img width="246" src="./docs/play.svg" alt="Play Magic Park in your browser"></a>
  <br>
  <sub>WebGL 2　·　Keyboard, mouse or touch　·　English / 繁體中文　·　No sign-in</sub>
</p>

Start at **Mirrorlake Bridge** with a wand in hand. Walk through the palace gates, follow a woodland path or take your broom above the floating temples. Explore the half-kilometre valley at your own pace.

<p align="center">
  <a href="https://jonathan0626.github.io/magic-park/"><img width="49%" src="./docs/mirrorlake.jpg" alt="First-person view of the lanterns and wisteria on Mirrorlake Bridge"></a>
  <a href="https://jonathan0626.github.io/magic-park/"><img width="49%" src="./docs/broom.jpg" alt="Starling flies above the lake toward the Astral Court"></a>
</p>

## The Astral Vale

**Five seals, any order.** Track a landmark on the atlas. Cast to send a guiding star ahead, then cast again beside the crystal. Awaken all five seals to light up the aurora. The bridge and awakened seals become fast-travel points.

| Action | Desktop | Touch |
| :--- | :--- | :--- |
| Move / sprint | WASD / hold Shift | Left stick / push to the edge |
| Look around | Mouse, drag or arrow keys | Swipe the scene |
| Take off or land | F | Wing |
| Jump or climb / descend | Space / Q | Up / down |
| Switch flight camera | V | Eye |
| Guide or awaken | E or click with mouse captured | Star or on-screen prompt |
| Atlas / pause | M / Esc or P | Map / pause |
| Change sky | T | Moon |
| Hide or show the interface | H | — |

Open **Field guide** to change the graphics preset. Choose **Performance** on slower devices. Applying a different preset reloads the game. Seal discoveries are saved locally, so each visit can start at the bridge without losing progress.

## [Starflight races](https://jonathan0626.github.io/magic-park/starflight.html)

Fly with Starling, a young feline courier, through the clock tower gardens of **絲薇諾奇公園**. Follow the gold rings for a medal or take the afternoon off and hunt for twelve stars.

<p align="center">
  <a href="https://jonathan0626.github.io/magic-park/starflight.html"><img width="75%" src="./docs/race.webp" alt="Crescent Circuit at night with a trail of lights leading to the first ring"></a>
  <a href="https://jonathan0626.github.io/magic-park/starflight.html"><img width="22.25%" src="./docs/free.webp" alt="Daytime free flight with the touch joystick and the koi pond"></a>
</p>

<details>
<summary>Courses, controls and star hunting</summary>

### Fly your first lap

Choose a course with the arrows. The clock starts when you move. Steer toward the glowing trail and let the broom handle altitude. Boost on the straights, then roll to recover energy. Finish at your own pace.

| Course | Rings | Gold | Silver |
| :--- | ---: | ---: | ---: |
| Crescent Circuit | 5 | 9 s | 15 s |
| Fountain Weave | 8 | 13 s | 23 s |
| Comet Run | 12 | 26 s | 40 s |

**Race your best lap.** Open **Ring times** at the finish to see when you reached each ring. On the next run, each crossing shows how far ahead or behind you are. The finish table compares both runs at each ring. A negative gap means you were faster. Older records keep their times and gain splits when you match or beat them.

**Free flight** has no clock. Find the stars in any order, land beside a landmark and lift off again. Switch between day and night from the title screen or pause menu.

**Looking for the last star?** Pause and open **Star map** to see your heading, the nearest star and every spot you’ve visited. The map shows horizontal distance, so adjust your altitude if you’re directly above or below a star.

Each pickup saves your progress in this browser. Choose **Resume hunt** to start from the park entrance with your stars intact. Restarting a hunt asks for confirmation. Collect all twelve to earn a star on the title screen and start fresh on your next visit.

| Action | Keyboard | Touch or mouse |
| :--- | :--- | :--- |
| Steer | WASD or arrows | Drag anywhere on the garden |
| Boost | Hold Shift | Hold the lightning bolt |
| Rise / descend | E / Q | Hold the up / down chevrons |
| Roll in a race | Space | Circular arrow |
| Land / take off in free flight | Space | Landing / lift button |
| Pause | Esc or P | Pause button |

**Graphics** · Pause to choose **Auto**, **Smooth** or **Detail**. Auto lowers resolution during sustained slowdowns and restores it when the device catches up. Smooth keeps the pixel count low. Detail holds the highest resolution within the device budget.

</details>

## Inside the game

**The Astral Vale** · [World & controls](./src/realm)

- The same height field defines paths, the walking surface and the [illustrated atlas](./src/realm/atlas.js). A spatial grid narrows collision checks to nearby tree trunks, masonry and floating islands.
- [Three.js rendering](./src/realm/view.js) combines a procedural sky, wind-driven foliage, moving flocks and planar lake reflections. The high setting adds a half-float bloom pass on compatible GPUs. Adaptive mode adjusts resolution under load.
- [Exploration](./src/realm/observer.js) uses a first-person wand, an obstacle-aware chase camera and a world-space guiding light. Footsteps change with the ground. Listen for chimes as you approach a seal.

**Starflight** · The original floating-garden game draws on five checkpoints from my portfolio.

- [Flight model](./src/flight) runs at 120 Hz. A segment test checks for ring crossings between ticks. The broom looks ahead for obstacles and searches nearby clear ground when landing.
- [Garden](./src/garden) shares landmark footprints with the flight model. Static meshes are grouped by finish. A painted sky moves with the camera, while the floating islands and waterfalls share a single texture.
- [Camera and effects](./src/view) use damped tracking to ease between gates. The broom trail samples flight time so it stays the same length across refresh rates.
- [Rider](./src/rider) banks into turns with a moving scarf, ears under a crooked hat and a swishing tail. [Audio](./src/audio.js) synthesizes wind and chimes with Web Audio.

Best times, ring splits, star collections and preferences stay in this browser. If storage is blocked, you can still play and return to an unfinished hunt until you reload or close the tab. The game makes no calls to the original portfolio site.

## Run locally

Use **Node.js 22+** and a browser with WebGL 2.

```sh
npm ci
npm start
```

Open [localhost:4173/magic-park/](http://localhost:4173/magic-park/). Run `npm start` again after editing the source.

<details>
<summary>Tests and deployment</summary>

```sh
npm test
npm run build
npx playwright install --only-shell chromium
npm run smoke
```

Node tests cover terrain, collision, movement, animation and saves. Playwright runs both pages in Chromium. It crosses the bridge, awakens the court seal, reloads, checks atlas travel on a phone viewport, completes a five-ring race and resumes a four-star hunt. [GitHub Actions](./.github/workflows/starflight.yml) tests pull requests and deploys the verified `dist/` directory on pushes to `main`.

</details>

<sub>Built with Three.js · Fraunces and Nunito via Fontsource · [Third-party notices](./THIRD_PARTY.md)</sub>
