# AETHERVEIL · The Astral Vale

[Play in English](https://jonathan0626.github.io/aetherveil-the-astral-vale/?lang=en)　·　[繁體中文遊戲](https://jonathan0626.github.io/aetherveil-the-astral-vale/?lang=zh)　·　[Share a sketch or idea](https://github.com/jonathan0626/aetherveil-the-astral-vale/discussions/27)

## Design and development

I’m [Jonathan Peng](https://github.com/jonathan0626), the creator and design lead of AETHERVEIL. I directed the world, gameplay and visual style. **OpenAI Codex wrote most of the game’s code under my direction**, including the Three.js world, combat, companion progression and interface. The game runs in the browser with WebGL 2.

我是 Jonathan Peng，負責《星穹秘境》的世界觀、玩法與美術方向。**我主導遊戲設計，OpenAI Codex 依照我的設計撰寫了大部分程式碼**，包括 Three.js 場景、戰鬥、星伴養成與操作介面。

## Following the kite road · 沿著風箏燈走

Sunfall now leads to a mill and a tower, about 1.18 km by road. The three bells carry their own sheet music in the stars on their bases. The two rays share a mesh, but the smaller one follows the leader at a different height. The new road has its own random seed so the old forests keep their trees.

從曦瀑天階沿路走約 1.18 公里，就能抵達雲織天塔。風鈴底座的星星藏著敲鈴順序。雙魟共用模型，小魟在不同高度跟著大魟轉彎。地圖半徑從 1,914 增至 2,087 公尺，遠處地形改用七格寬的分組，保留近景網格與接縫。

| Route · 路線 | FPS | p95 (ms) | Draws/frame · 平均繪製次數 |
| --- | ---: | ---: | ---: |
| Desktop high · 桌機高畫質 | 59.94 → 59.94 | 16.9 → 16.9 | 209.7 → 212.6 |
| Touch emulation low · 觸控模擬低畫質 | 59.89 → 59.94 | 16.9 → 16.9 | 121.3 → 124.4 |
| Cloudloom only · 天塔高畫質 | 59.94 | 16.8 | 94.9 |
| Cloudloom only · 天塔觸控模擬 | 59.94 | 16.8 | 55.3 |

Compared with [0b62a1b](https://github.com/jonathan0626/aetherveil-the-astral-vale/commit/0b62a1b0aeff81a585c5e2dee15c6c93a4c81eca) on the same Radeon 840M in Chrome 158. Both builds used seed `0x6eff61d` and native `requestAnimationFrame` at 1280 × 720 or 390 × 844. After warm-up, each pass sampled gate combat, the market, flight, the eastern ridge and the mill location for four seconds each. Results pool two passes. Cloudloom falls outside the old map and was measured separately with both residents present.

兩輪都使用同一台電腦，觸控模擬無法代表實體手機。測試涵蓋城門戰鬥、市集、飛行、東側山脊及風磨所在位置，每處每輪量四秒。新天塔在舊版邊界外，另行列出。Chrome 回收後的緩衝區用量（`backingStorageSize`）在桌機由 264.7 增至 295.9 MiB，觸控模擬由 139.3 增至 154.6 MiB。新版兩輪此數值相同，長時間遊玩與實機耗電仍待驗證。

## The lake behind the hill · 山後的鏡湖

From Nori’s lantern at Lotusmere you can see the water under the boardwalk. Mirrorlake, more than a kilometre away, is hidden by a ridge. The renderer used to refresh that second body of water even when the entire lake was out of sight. The game now checks the lowest point along each intervening ridge. Fly high enough to see through a gap and the reflection returns on the first exposed frame.

站在蓮舟的工坊前，棧道下有一池蓮花。一公里外的鏡湖藏在山後，過去仍會定期重畫倒影。現在引擎會沿著山稜找出最低處，確認整座鏡湖都被擋住才省下這次繪製。騎掃帚升空，視野一露出缺口，湖面就會在同一幀恢復。

| Workshop · 工坊 | Mean triangles per frame · 每幀平均三角形 | p95 frame time · 幀時間 |
| --- | ---: | ---: |
| Vesper Arch · 暮星月門 | 401,711 → 398,373 | 17.0 → 16.8 ms |
| Glasswing Conservatory · 琉光花房 | 206,200 → 202,062 | 16.8 → 16.8 ms |
| Lotusmere Pavilion · 蓮燈水庭 | 673,461 → 546,011 | 16.9 → 16.9 ms |

Compared with [648b835](https://github.com/jonathan0626/aetherveil-the-astral-vale/commit/648b8355c1916f2e9286ddfc12ebecf4b48174d3) in Chrome on Radeon 840M graphics. High preset, 1280 × 720, seed `0x6eff61d`. Each site had a warm-up, then two four-second passes with gentle camera motion and an instrument interaction, once by day and once by night. Timing used native `requestAnimationFrame`. Six separate fixed-time canvas captures matched byte for byte.

同一台電腦、相同種子與高畫質，在三處各預熱後，日夜各量四秒，移動視角並操作器具。這次重測時，舊版並未穩定重現先前的掉幀。表中的數字比較本次前後兩版。另用固定時間拍下六組畫面，逐一比對，影像完全相同。

## A minute in the Vale · 星穹秘境的一分鐘

The [4K trailer](https://jonathan0626.github.io/aetherveil-the-astral-vale/trailer.html?lang=en) opens on the clock face at the Astral Court. At 00:39 the same shape returns on the amber sluice. Open all three sluices at Prism Aqueduct to see the central cascade turn the wheel.

[新版預告](https://jonathan0626.github.io/aetherveil-the-astral-vale/trailer.html?lang=zh) 從星鐘王庭的鐘面開始。第 39 秒，琥珀閘的手輪呼應了開場的圓形輪廓。沿著地圖上的金線走到虹泉水廊，開啟三道水閘，就能看到中央瀑布帶動水輪。

The 20 shots use the live Three.js world and fixed-step gameplay. Each of the 1,440 frames combines eight exposures at 3840 × 2160. The original orchestral score accompanies the same door, creature and spell sounds you hear in the game. The film plays at 24 fps independently of gameplay performance.

20 個鏡頭都在 Three.js 遊戲世界中拍攝。錄製時以固定時間步長推進，每幀取樣 8 次，合成 1,440 幀原生 4K 畫面。原創管弦樂搭配遊戲裡的城門、怪物與施法音效。影片每秒播放 24 幀，遊戲效能另行實測。

## Turning old journeys into stars · 把旅程畫成星圖

The eight artisans read progress from the same 31 places you can visit on the map. A bell you rang before meeting Nori still lights a star. The instrument, map and riddle all show the same progress, so returning players can start with the one stop they missed.

八位工匠會讀取地圖上 31 處地標各自的紀錄。即使先敲了潮音鐘，後來才認識摺燈師蓮舟，星圖也會記得那一響。器具、地圖和星謎共用相同的進度，讀取舊存檔就能接著走。

[Follow the Lotus Tide](./guide.md#star-trails) · [從青蓮座出發](./guide.zh-TW.md#星路手札) · [Prism Aqueduct at 00:39](https://jonathan0626.github.io/aetherveil-the-astral-vale/trailer.html?lang=en&t=39)

## Frostveil Cloister · 霜蝶迴廊

![A close view of the aurora moth and the stained-glass aisle](./aurora-moth.jpg)

The first clue is visible from a broom. Three trails converge on a row of stained-glass windows in the northwest snowfields. On foot, the pattern in the glass repeats under your boots. Step on both wings to wake the moth.

- The valley radius grew from 1,208 m to 1,328 m. The new paths cover 2.27 km, marked by 69 moth lamps.
- From a distance, the arches and glass keep their silhouette. Up close, the moth moves its wings independently and the floor lights up one seal at a time. The inlay loads within 96 m.
- On a narrow phone, the first-person view widens gradually near the seal so the wings fit on screen. Aiming returns the lens to its usual range.

從空中看，西北雪山的三條小徑在彩窗前會合。落地後，窗上的蝶翼紋樣又出現在腳下。沿著迴廊踏亮兩枚翼印，就能喚醒霜蝶。

山谷半徑從 1,208 公尺擴至 1,328 公尺，新山徑共 2.27 公里，沿途設有 69 盞霜蝶燈。遠處保留拱門與彩窗的輪廓，靠近至 96 公尺內才載入地面鑲紋。手機直向遊玩時，走近蝶印會逐漸拉廣第一人稱視野，瞄準時則回到原本的視角。

## One lake, two cameras · 遠景與倒影

[Meet Lumen](https://jonathan0626.github.io/aetherveil-the-astral-vale/spirit-lumen.html) · [星伴圖鑑](https://jonathan0626.github.io/aetherveil-the-astral-vale/spirit-lumen-zh.html)

From Mirrorlake Bridge, a distant hill can cost more draw calls than the castle. Each tiny terrain tile used to submit its own geometry, sometimes twice when the water reflected it.

Up to nine distant tiles now share one draw. A patch splits back into individual tiles as soon as one edge needs more detail. The lake and main camera each choose their own visible range. The height field, trail shading and fine borders stay the same.

| Terrain only · 64 views per tier | Draws per view | Triangles per view | Extra geometry buffers |
| --- | ---: | ---: | ---: |
| Low | 282 → 127 | 28,912 → 29,225 | 0.86 MB |
| High | 282 → 134 | 57,737 → 58,148 | 1.30 MB |

Run `node scripts/sample-terrain.mjs` after `npm ci` to compare the same camera positions with and without batching. The figures count submitted terrain geometry. Frame time depends on the device and the rest of the scene.

從湖光長橋看遠山時，主鏡頭和湖面倒影都要繪製地形。現在遠方最多九塊地形合併繪製，靠近時會在需要細節之前拆開。代價是少量額外記憶體與邊緣三角形。表格只計算地形，不代表整體幀率。

## Lotusmere Pavilion · The southern shallows

[![The tiled pavilion and the plank walk across the southern marsh](./lotusmere.jpg)](./lotusmere.jpg)

- The playable radius grew from 1,084 m to 1,208 m. Three branches add 1.86 km of paths to the south. The water intersects the same height field used by walkers and the atlas.
- Opposing grain projections keep steep rock faces legible. Silt, pink petals and shallow ruts follow the banks. The ground shader still takes four filtered samples.
- The pavilion uses eight render objects. All 28 or 62 airborne lanterns share one instanced draw and only their time and release uniforms change in flight.

南側新增蓮燈水庭。堤道與兩側山徑接回原有環道，沿岸可看到泥地、苔石與花瓣。亭前的祈願燈會隨旅程保存。

## Sunfall Terraces · The eastern ridge

[![A sun wheel hangs in front of four streams between ochre cliffs and maples](./sunfall.jpg)](./sunfall.jpg)

- The valley radius grew from 966 m to 1,084 m. Three paths join the eastern loop to the terraces, adding about 1.30 km of trails. Copper maples, a cinder hound and sun lamps mark the approach.
- A single filtered tile carries leaf shapes, veins, contact shadows and shale fractures. It repeats in world space across terrain seams. Mobile uses a 256 × 256 version and the high tier uses 512 × 512.
- The springs reuse the terrain texture for flowing highlights. The wheel, water and ledges share nine render objects. At 260 m only the rock silhouette remains. The sun wheel’s state is saved separately from the three original signal rewards.

東側山脊新增三條通往曦瀑天階的山徑。沿著日輪燈走過楓林，能看見路旁的落葉、岩壁裂紋和池邊的睡蓮。喚醒日輪後，夜裡也能看見瀑布中的金光。

## The south doors

[![Looking into Starclock Hall from the courtyard, with the clock and the blue runner in line](./through-the-arch.jpg)](./through-the-arch.jpg)

Turn around at the starting point. As the oak doors swing out, watch the courtyard through the opening. Walk to one side and the near tower slides across the distant bridge. Keep walking to the seal, then look back at the clock.

從起點轉身走向南門。等門扇打開，試著橫移幾步，看近處的塔樓掠過遠方的長橋。沿地毯走到庭院星印，再回頭望向大殿的星鐘。

[![The courtyard beneath the northern lights, seen from inside the hall](./south-doors.jpg)](./south-doors.jpg)

The hall and valley keep their original save coordinates. At the doorway, the two cameras share a lens and a line of sight. A depth mask keeps the hall inside the opening when looking in. An angled clipping plane cuts away the outer shell when looking out. Both views share the final lighting pass. A closed door or a doorway behind the camera usually takes just one scene draw.

門內外沿用舊存檔的座標。兩側鏡頭共用視角與視線，朝內看時用深度遮罩框住門洞，朝外看時沿著門檻裁掉城堡外殼。兩側共用最後一道光影處理，門關上或離開視野時可以省下另一側的繪製。

On the valley paths, grass tufts now follow the triangles under their roots. The mineral texture holds blades in its fourth channel. Mipmaps soften them into the distance while worn tracks, loose gravel and bands of rock remain visible.

山谷裡的草叢依照地形三角面的坡度扎根。草葉紋理收進原本礦石貼圖的第四個通道，遠處的細草逐漸柔化，土路上的車轍、碎石與山坡的岩層仍然分明。

## Starwhale Bay · The southwest highlands

[Play a song](https://jonathan0626.github.io/aetherveil-the-astral-vale/starwhale.html?lang=en) · [繁體中文演奏](https://jonathan0626.github.io/aetherveil-the-astral-vale/starwhale.html?lang=zh) · [Full-size capture](./starwhale.jpg)

Three new paths meet at a compass stage between two sails. The longest sightline runs from the southern approach through the crystal rings to the whale. Its body and the bridge whale share mesh data, while their swimming poses, light patterns and rendering distances remain independent.

- The valley radius grew from 879 m to 966 m. Three approaches add about 1.22 km of trails and 59 whale-tail lights.
- The harbor whale draws in two batches. The close mesh uses 11,836 triangles on mobile and 25,018 on high. The terrain now checks nearby tiles and their seam neighbors as the camera moves. These counts describe geometry, not frame rates.
- The playable link uses the same score, stage, camera and audio as the in-world instrument. The URL carries five notes and a language. Only a journey records the whale’s answer.

西南方三條岔路在雙帆下的羅盤舞台交會。星鯨與長橋上空的鯨共用模型資料，各自游動。沿著 59 盞鯨尾燈走到海灣，即可演奏、作曲。獨立演奏頁只傳遞語言與五個音，旅程進度留在原本的瀏覽器。

## Starclock Hall · GitHub Pages

New journeys begin behind the great clock of the Astral Court. The game builds the hall on first entry and records whether you saved indoors or out in the valley. The three residents use the same materials as the villagers. At Lamplight, the renderer draws the bottles and crystals with each stall, avoiding separate draw calls for individual items.

城門上的星鐘背後，如今有了一座可以走進去的大殿。新旅程從這裡開始，首次進入時才載入室內場景。存檔會區分大殿與戶外的位置。三位住民沿用村民的材質，暮燈市集的藥瓶和晶石則與攤位一起繪製，省去逐件繪製的開銷。

In the [bestiary](./guide.md#field-guide), compare a windup with the strike it warns you about. In combat, **3** sends a pulse in every direction. Both wands draw their waves using the same buffers as other spells. **Q** casts the ward from either spell bar.

在[怪獸圖鑑](./guide.zh-TW.md#探索指南)裡，可以先聽蓄力聲，再聽出招聲。進入戰鬥後，按 **3** 震擊周圍敵人。兩種魔杖的震波共用現有法術的繪圖緩衝區。護盾獨立改到 **Q**，探索與戰鬥都能使用。

## Past the lanterns · [v1.4.0](https://github.com/jonathan0626/aetherveil-the-astral-vale/releases/tag/v1.4.0)

A blue light leads into an observatory in the northwest. A line of orange lamps ends in a working glass studio. Follow the pale gold lights southwest to play a pipe organ. All three interiors occupy the same terrain as the paths outside. The player can walk through the doorway, look up at the ceiling and return by the same path.

從環山道出發，冰藍燈火通往西北的觀星台，橙紅色指向玻璃工坊，西南方的淡金燈火則引向管風琴。三座建築與室外共用地形和碰撞判定。走過門檻時，室外日光會逐漸轉為室內的彩窗反光。

### A voice for each creature

All 20 bestiary entries have a distinct call. Listen for a rising breath before a strike, then a separate release. Interrupt the attack and the second sound never comes. The mix follows the camera, fades with distance and reserves voices for incoming attacks.

圖鑑中的 20 種敵人各有叫聲。蓄力時能聽見上揚的吸氣聲，成功打斷攻擊就不會有接下來的出招聲。轉動鏡頭，左右聲道也會跟著改變。遠處的叫聲會逐漸淡出。

The original trailer paired a flight across Mirrorlake with a wand duel and a visit to the three hidden halls.

第一版宣傳片收錄了飛越鏡湖、魔杖對決和探訪三座秘殿的畫面。

### Rendering a 674 m radius

A fourth terrain band reduces detail between the middle distance and the horizon. All four meshes retain identical edges. Three normalized bytes per vertex encode the trail, slope and baked shade. The new rooms reuse the existing lights and change their tint and intensity near the doorway. Glass, candles and constellations use local effects. Each hall falls back to two draws in the distance before disappearing beyond 330 m.

| Quality | Before tuning | After tuning | Change | Terrain buffer bytes after tuning |
| --- | ---: | ---: | ---: | ---: |
| Low | 29,586 | 26,450 | −10.6% | 10,499,400 |
| High | 62,192 | 52,851 | −15.0% | 22,905,636 |

Both columns use the expanded map and the same 64 views. Run [`node scripts/sample-terrain.mjs`](../scripts/sample-terrain.mjs) after `npm ci` for the current sample. Only the main camera’s terrain triangles are counted. Other models, reflections and frame times are outside this measurement.

本輪將地圖半徑從 570 公尺增加到 674 公尺。上表在同一張 674 公尺地圖上取 64 個視角，列出調整前後的平均地形三角形數。實際幀率取決於裝置、解析度和視野中的其他物件。

## Beyond the high road · v1.3.0

The path through the mill frames the moving sails between two timber roofs. In the library, the brightest point is the rose window. At Silverveil, the stones draw the eye toward the water. A different exploration spell wakes each place. Seven new paths add about 1.35 km of walking, including a detour that ends somewhere the atlas doesn’t name.

地圖半徑從 474 增至 570 公尺。走進磨坊時，木屋之間會先露出轉動的風帆。往北走，書殿的玫瑰窗在書架上方亮起。到了西邊，水面上的踏石把視線帶向瀑布。七條新徑合計約 1.35 公里，有一條通往地圖上沒寫出名字的地方。

### Terrain on the 570 m map

The camera keeps the fine mesh close to the player. The outer tiles use fewer interior vertices and retain their shared boundary samples. The three components of the trail attribute now use half precision. Distant buildings use simplified silhouettes, while nearby ones animate in detail. The scene loader yields between sites.

| Quality | Before tuning | After tuning | Change | Terrain buffer bytes after tuning |
| --- | ---: | ---: | ---: | ---: |
| Low | 31,491 | 24,894 | −20.9% | 9,696,498 |
| High | 65,760 | 54,609 | −17.0% | 18,969,612 |

Both columns use the same 570 m world and 64 camera views. See the [v1.3.0 sampler](https://github.com/jonathan0626/aetherveil-the-astral-vale/blob/v1.3.0/scripts/sample-terrain.mjs) for the earlier build. The counts cover mean visible terrain triangles in the main pass. They exclude vegetation, buildings, reflections and frame times.

近景保留精細網格，遠方地塊減少內部頂點，接縫維持相同的取樣密度。上表使用同一張擴建地圖和 64 個視角，只統計主鏡頭平均選入繪製的地形三角形。樹木、建物、倒影與每幀耗時另計，不能直接推算 FPS。

## Two trails, two portraits

![The Crownfire phoenix at Cloudspire Roost](./rookery.jpg)

The map radius grew from 402 to 474 metres. I wanted a reason to walk the new ridges. Look for the silhouette on each trail sign. The feathers lead to a phoenix whose wings open in layers. On the other trail, the shape of a butterfly repeats in the markings along the path.

地圖半徑從 402 公尺擴到 474 公尺。我想讓玩家願意放慢腳步，看看山路上的細節。循著羽翼圖案走到雲冠棲峰，可以看見鳳凰的飛羽逐層展開。另一條小徑上的蝴蝶圖騰，則預告了花房裡的住客。

![Glasswing in the conservatory](./glasshouse.jpg)

Photo mode checks the animal’s position in the frame and the line of sight from the camera. The conservatory doorway was a useful test. A ray can pass through a gap too small for a player to walk through. The camera now checks the ray itself. Each save records which animals you photographed, while the PNG stays on your device.

花房門框讓我們發現一個細節。玩家走不過去的縫隙，鏡頭仍然看得穿。拍照時會沿鏡頭到生物的視線檢查遮擋，並判斷牠在畫面中的位置。存檔只記錄拍過的生物，PNG 由玩家自己保留。

## Keeping the foreground sharp

![Wildflowers and an open sightline along the high road](./circuit.jpg)

The 2.6 km ridge trail joins the two lookouts and links back to the valley through five spurs. You can follow it in either direction. A few things just off the road are deliberately missing from the map.

Two papers informed the rendering choices in this build.

- [Lindstrom et al., SIGGRAPH 1996](https://www.cs.princeton.edu/courses/archive/spring2001/cs598b/papers/lindstrom96.pdf) use projected error to guide terrain detail. The Vale uses a simpler approximation. A narrower field of view extends the range for detailed trees and terrain. Adjacent terrain tiles retain the same vertex spacing along their shared edges.
- [Funkhouser and Séquin, SIGGRAPH 1993](https://www.cs.princeton.edu/courses/archive/spring01/cs598b/papers/funkhouser93.pdf) describe adapting detail to a frame budget. Auto quality samples groups of 16 frames. It reduces detail on the horizon first, then scales the drawing buffer if the load persists. Photo mode restores the device’s normal render size for the shot.

環山步道全長約 2.6 公里，沿途有五條支線通往山谷。瞄準或拉近鏡頭時，系統會擴大樹木與地形的高細節範圍。自動畫質每 16 幀檢查一次負載，先簡化遠景，持續吃重才降低渲染解析度。進入拍照模式時會恢復裝置原先的渲染尺寸。

## Terrain detail at a distance · v1.2.0

The terrain renderer varies mesh detail with distance. The comparison below uses the **same expanded map** for both versions, with eight camera headings at each of eight locations. Each value is the mean terrain triangle count selected for drawing across 64 views.

| Terrain quality | Previous renderer | Updated renderer | Reduction |
| --- | ---: | ---: | ---: |
| Low | 40,290 | 24,762 | 38.5% |
| High | 81,060 | 53,067 | 34.5% |

The [v1.2.0 sampler](https://github.com/jonathan0626/aetherveil-the-astral-vale/blob/v1.2.0/scripts/sample-terrain.mjs) uses the 474 m map at that tag. This counts the main camera’s terrain geometry only. Reflections, props, vegetation and frame times are outside the measurement.

同一張擴建後的地圖，選取八處地點、各八個方向，比較兩版地形渲染器。表中是每個視角平均選入繪製範圍的地形三角形數量。實際幀率仍會受到裝置、解析度和其他場景物件影響。

[Trail guide](./guide.md#photograph-the-highland-wildlife)　·　[繁中攻略](./guide.zh-TW.md#高山生態攝影)　·　[License](../LICENSE)
