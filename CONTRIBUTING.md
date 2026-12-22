# Contributing to Magic Park

[Pick a small task](https://github.com/jonathan0626/magic-park/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) or describe a problem you encountered in the valley. Include the nearest landmark, the controls you used and what you expected. English and Traditional Chinese are both welcome.

## Run the valley

Use Node.js 22 or newer. From the project root, run `npm ci` and `npm start`. Open [the local game](http://localhost:4173/magic-park/). Rebuild after edits. The site runs under `/magic-park/` on Pages, so keep asset paths relative.

| Area | Where to start in `src/realm/` |
| --- | --- |
| Controls and screens | `controls.js`, `realm.js`, `realm.html`, `copy.js` |
| Terrain and map | `valley.js`, `land.js`, `atlas.js` |
| Battles and loot | `combat.js`, `duel.js`, `treasure.js` |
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

Open a focused pull request against `main`. Link the issue if there is one, explain what a player can do differently and list the checks you ran. For an incomplete check, mention what stopped you so someone else can reproduce it.
