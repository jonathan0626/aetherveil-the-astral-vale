<p align="center">
  <a href="https://jonathan0626.github.io/magic-park/?lang=en"><picture>
    <source media="(max-width: 600px)" srcset="./docs/vale-mobile.jpg">
    <img width="100%" src="./docs/vale.jpg" alt="Magic Park · The Astral Vale — a sky whale above the clock tower and Mirrorlake">
  </picture></a>
</p>

<p align="center">
  <a href="https://jonathan0626.github.io/magic-park/?lang=en"><img width="235" src="./docs/play.svg" alt="Play in English"></a><br>
  <sub><a href="./README.zh-TW.md">繁體中文說明</a>　·　<a href="https://jonathan0626.github.io/magic-park/?lang=zh">中文版遊戲</a>　·　WebGL 2　·　No sign-in</sub>
</p>

A blue spark hangs between two banners on **Mirrorlake Bridge**. Cast Resonance to see what it hides, or take flight and follow the whale over the palace. The valley is yours to explore in any order.

<p align="center">
  <a href="./docs/mirrorlake.jpg"><img width="49%" src="./docs/mirrorlake.jpg" alt="First-person view along the rain-darkened bridge"></a>
  <a href="./docs/wildbloom.jpg"><img width="49%" src="./docs/wildbloom.jpg" alt="Wildbloom summons a garden of light"></a>
  <a href="./docs/lamplight.jpg"><img width="49%" src="./docs/lamplight.jpg" alt="Timber-framed shops and lanterns on Lamplight High Street"></a>
  <a href="./docs/moonveil.jpg"><img width="49%" src="./docs/moonveil.jpg" alt="The stepping stones lead behind Moonveil Falls"></a>
</p>

## Treasure & equipment

Open the blue chest to your left on the bridge with **E** or tap **Open chest**. New gear equips immediately. Press **B** or tap the backpack to switch gear, inspect locked items or use potions while the game is paused. **M → Treasure** shows all 12 chests. Choose a chest to track it, or travel to its gate if the guardians still hold the key.

<p align="center">
  <a href="./docs/relics.png"><img width="86%" src="./docs/relics.png" alt="Phoenix broom, Moonshard wand and Tideguard armor rendered from the in-game models"></a>
</p>

| Find | Effect | Where |
| :--- | :--- | :--- |
| Tideguard | Take 25% less damage | Mirrorlake Bridge |
| Phoenix | Fly 25% faster | Emberfield · defeat all three guardians |
| Moonshard | Deal 30% more wand and spell damage | Northwatch · defeat all three guardians |

Each legendary item has one guaranteed chest. **Z** restores up to 50 HP. **X** adds 50% damage for 25 seconds, including with Moonshard. On touch, tap the red or amber bottle. Defeat a gate's guardians again after looting its chest to replenish one of each potion. Equipment, opened chests and remaining potions persist in this browser. Temporary effects end on defeat or reload.

## Battle gates

<p align="center">
  <a href="./docs/wardens.jpg"><img width="49%" src="./docs/wardens.jpg" alt="Two sentries and a crowned warden lift off over Glasswater"></a>
  <a href="./docs/flight.jpg"><img width="49%" src="./docs/flight.jpg" alt="Third-person view of the cat mage facing the guardians"></a>
</p>

Press **M → Gates → Glasswater** to start. Emberfield and Northwatch are also open from the start. Guardians pursue you on sight. You have 2.6 seconds of protection after arrival. Watch for the red charge and roll across the path of the shot.

| Action | Mouse & keyboard | Touch |
| :--- | :--- | :--- |
| Fire / aim | Hold left / right mouse button | Hold wand / crosshair |
| Dodge | Hold a movement key, tap **Ctrl** or **C** | Steer and tap the double chevron |
| Interrupt a charge | **4** · Frost lance freezes for 3 s | Combat spell bar |
| Strike nearby enemies | **5** · Chain lightning | Combat spell bar |
| Block incoming shots | **R** · Aegis lasts 2.1 s | Combat spell bar |

Defeat sends you back to the bridge. The atlas remembers which gates you have cleared.

## Beyond the bridge

**Eight destinations.** Follow the high trail behind the court, talk to the herbalist and innkeeper in Lamplight, or walk through the middle waterfall at Moonveil. The atlas unlocks return trips to the market and falls on arrival. Awaken the five crystal seals to unlock the other routes and bring a meteor shower to the northern sky.

| Spell | Effect |
| :--- | :--- |
| **1**　Starstep | Dash up to 12 m on foot or in flight. Walls stop the dash. |
| **2**　Wildbloom | Summon flowers and butterflies. Move faster for five seconds, even while sprinting. |
| **3**　Resonance | Reveal chimes within 22 m. Reach one within 25 seconds to keep it. |

Open the spellbook to track a missing chime. Collect all six to cut the Starstep cooldown from 2.4 seconds to 0.42 seconds.

<details>
<summary><strong>Controls and saves</strong></summary>

| Action | Desktop | Touch |
| :--- | :--- | :--- |
| Move / sprint | WASD / Shift | Left stick / push to edge |
| Look | Mouse, drag or arrows | Swipe |
| Talk, guide or awaken | E | Star or prompt |
| Spells / spellbook | 1–3 / G | Spell bar / book |
| Fly or land / switch view | F / V | Wing / eye |
| Jump or climb / descend | Space / Q | ↑ / ↓ |
| Atlas / pause | M / Esc, P | Map / pause |
| Change sky / hide HUD | T / H | Moon / — |

Switch languages on the title screen and choose graphics quality in the field guide. The browser saves seals, chimes, destinations and preferences locally. Reloading starts you on the bridge. If storage is unavailable, progress lasts for the session.

</details>

<details>
<summary><strong>Run locally and test</strong></summary>

Use Node.js 22+ and a WebGL 2 browser.

```sh
npm ci
npm start
```

Open [localhost:4173/magic-park/](http://localhost:4173/magic-park/). Rebuild after changes.

```sh
npm test
npm run build
npx playwright install --only-shell chromium
npm run smoke
```

Node tests cover combat, movement, collision, travel, spells and persistence. Playwright exercises the WebGL build on desktop and touch viewports. [GitHub Actions](./.github/workflows/vale.yml) publishes the verified `dist/` build to Pages from `main`.

</details>

[Find a task to contribute](https://github.com/jonathan0626/magic-park/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22)

<sub>Three.js　·　Fraunces &amp; Nunito　·　[Third-party notices](./THIRD_PARTY.md)</sub>
