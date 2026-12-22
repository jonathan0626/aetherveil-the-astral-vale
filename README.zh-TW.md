<p align="center">
  <a href="https://jonathan0626.github.io/magic-park/?lang=zh"><picture>
    <source media="(max-width: 600px)" srcset="./docs/vale-mobile.jpg">
    <img width="100%" src="./docs/vale.jpg" alt="Magic Park 星穹秘境，星鯨游過王庭上空，湖面倒映著長橋燈火">
  </picture></a>
</p>

<p align="center">
  <a href="https://jonathan0626.github.io/magic-park/?lang=zh"><img width="235" src="./docs/play-zh.svg" alt="用繁體中文遊玩"></a><br>
  <sub><a href="./README.md">English guide</a>　·　<a href="https://jonathan0626.github.io/magic-park/?lang=en">Play in English</a>　·　WebGL 2　·　免登入</sub>
</p>

**湖光長橋**的兩面旗幟之間，閃著一點藍光。施展星鈴共鳴，看看那裡藏了什麼。也可以直接起飛，跟著星鯨越過王庭。整座山谷都能自由探索。

<p align="center">
  <a href="./docs/mirrorlake.jpg"><img width="49%" src="./docs/mirrorlake.jpg" alt="第一人稱視角下的長橋與星鐘王庭"></a>
  <a href="./docs/wildbloom.jpg"><img width="49%" src="./docs/wildbloom.jpg" alt="繁花之息在腳邊綻放"></a>
  <a href="./docs/lamplight.jpg"><img width="49%" src="./docs/lamplight.jpg" alt="暮燈市集街道兩旁的燈火與木造小店"></a>
  <a href="./docs/moonveil.jpg"><img width="49%" src="./docs/moonveil.jpg" alt="通往月瀑洞窟的踏石"></a>
</p>

## 長橋彼端

**八處地標**　沿王庭背後的稜線小徑遠行，在暮燈市集拜訪藥草師茴香與旅店主人梟爺，或穿過月瀑中央的水簾。市集與月瀑抵達後就能從地圖傳送。靠近其餘五座水晶施法，會逐一開啟傳送點，並在全部點亮後喚來流星雨。

| 法術 | 效果 |
| :--- | :--- |
| **1**　星隙瞬移 | 向前瞬移最多 12 公尺，遇牆停下。飛行中也能使用。 |
| **2**　繁花之息 | 喚出花叢與蝴蝶，加速 5 秒。衝刺時也有效。 |
| **3**　星鈴共鳴 | 使 22 公尺內的星鈴現形，在 25 秒內靠近即可拾取。 |

翻開魔法書即可追蹤遺落的星鈴。集滿六枚，星隙瞬移的冷卻時間會從 2.4 秒縮短為 0.42 秒。

<details>
<summary><strong>操作與存檔</strong></summary>

| 操作 | 電腦 | 觸控 |
| :--- | :--- | :--- |
| 移動／衝刺 | WASD / Shift | 左搖桿／推到底 |
| 轉動視角 | 滑鼠、拖曳或方向鍵 | 滑動場景 |
| 交談、引路或喚醒星印 | E | 星芒或互動提示 |
| 施法／魔法書 | 1–3 / G | 法術列／書本 |
| 起飛降落／切換視角 | F / V | 羽翼／眼睛 |
| 跳躍或爬升／下降 | Space / Q | ↑ / ↓ |
| 地圖／暫停 | M / Esc, P | 地圖／暫停 |
| 切換天色／隱藏介面 | T / H | 月亮／— |

主選單可切換語言，探索指南可調整畫質。星印、星鈴、已解鎖地標及偏好設定會儲存在目前的瀏覽器。重新載入時從長橋出發。若瀏覽器封鎖儲存空間，進度只會保留到本次遊戲結束。

</details>

<details>
<summary><strong>本機執行與測試</strong></summary>

需要 Node.js 22 以上版本和支援 WebGL 2 的瀏覽器。

```sh
npm ci
npm start
```

開啟 [localhost:4173/magic-park/](http://localhost:4173/magic-park/)。修改原始碼後請重新建置。

```sh
npm test
npm run build
npx playwright install --only-shell chromium
npm run smoke
```

Node 測試涵蓋移動、碰撞、傳送、法術與存檔。Playwright 以桌機和觸控尺寸驗證 WebGL 遊戲。[GitHub Actions](./.github/workflows/vale.yml) 會將 `main` 通過檢查的 `dist/` 部署到 Pages。

</details>

<sub>Three.js　·　Fraunces &amp; Nunito　·　[第三方授權](./THIRD_PARTY.md)</sub>
