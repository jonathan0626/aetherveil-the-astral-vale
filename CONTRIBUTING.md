# Contributing to Magic Park

Players, artists and developers are welcome. [Play in your browser](https://jonathan0626.github.io/magic-park/) and pick one moment you would like to improve. English and Traditional Chinese are both welcome.

歡迎玩家、美術與開發者加入。從一個遊戲片段、一張草圖或一段讓手機變慢的路線開始就好。可以用繁中填寫下方表單，也可以直接參與[開發任務](https://github.com/jonathan0626/magic-park/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22)。

## Start with a moment from the game

| Bring | A useful first contribution |
| --- | --- |
| [Gameplay idea · 玩法](https://github.com/jonathan0626/magic-park/issues/new?template=gameplay.yml) | What choice should a player get? Try describing one encounter, a spell and its trade-off. |
| [Art or UI · 美術](https://github.com/jonathan0626/magic-park/issues/new?template=art.yml) | Mark the silhouette, effect or control that is hard to read. A written note, sketch or annotated screenshot works. |
| [Performance · 效能](https://github.com/jonathan0626/magic-park/issues/new?template=performance.yml) | Name a landmark, camera and quality setting. Describe the route and when it slows down. FPS is optional. |
| [Bug · 問題](https://github.com/jonathan0626/magic-park/issues/new?template=bug.yml) | Include the smallest set of steps that triggers the problem and what you expected instead. |

[Search existing issues](https://github.com/jonathan0626/magic-park/issues?q=is%3Aissue) first and add evidence to a matching thread. Leave out private data. For art, credit the creator and explain what permissions cover use in the game.

## Pick a development task

- **First change** — try the [map legend](https://github.com/jonathan0626/magic-park/issues/14) or [cooldown labels](https://github.com/jonathan0626/magic-park/issues/8). Check both English and Traditional Chinese in a narrow viewport.
- **Controls and interaction** — try [gamepad movement](https://github.com/jonathan0626/magic-park/issues/9) or [hold to compare photo filters](https://github.com/jonathan0626/magic-park/issues/15). Test the release action as well as the press.

Check that the task is still open. For a large change, share a short plan in the thread so others can build on it.

## Run the valley

Use Node.js 22 or newer. From the project root, run `npm ci` and `npm start`. Open [the local game](http://localhost:4173/magic-park/). Rebuild after edits. The site runs under `/magic-park/` on Pages, so keep asset paths relative.

| Area | Where to start in `src/realm/` |
| --- | --- |
| Controls and screens | `controls.js`, `realm.js`, `realm.html`, `copy.js` |
| Terrain and map | `valley.js`, `land.js`, `atlas.js` |
| Combat and loot | `combat.js`, `cast-input.js`, `duel.js`, `treasure.js` |
| Creatures and materials | `battle-wardens.js`, `ground-art.js`, `wildlife.js` |
| Field guide and progression | `fieldbook.js`, `spell-pages.js`, `bestiary.js`, `achievements.js` |
| Lumen | `bond.js`, `familiar.js`, `sanctum.js` |
| Photography | `photo.js`, `photo.css`, `view.js` |

## Check your change

- Put game rules in testable functions and add a regression case in `tests/`. Keep old saves readable.
- For controls, try a keyboard and a touch viewport. Check both languages with `?lang=en` and `?lang=zh`. Screenshots at 390 × 844 and 740 × 360 are useful for interface changes.
- For rendering, include the browser, quality preset and landmark. Compare the same view on both branches. Keep the low preset usable without remote assets.

```sh
npm test
npm run build
npx playwright install --only-shell chromium
npm run smoke
```

When a creature's appearance changes, run `node scripts/portraits.mjs` after installing Chromium. Inspect the affected portraits in `src/realm/portraits/` and rebuild before opening the bestiary with **I**. Keep unrelated render differences out of the PR.

For performance work, compare the same route, quality and camera after a warm-up. Note the device and viewport. If possible, include a frame-time trace alongside your before and after observations.

Open a focused pull request against `main`. Link the issue if there is one, explain what a player can do differently and list the checks you ran. For an incomplete check, mention what stopped you so someone else can reproduce it.
