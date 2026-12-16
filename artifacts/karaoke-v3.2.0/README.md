# 逐字卡拉 OK 接入驗證

正式來源採用 `lyrics/timing-review/current/manifest.json` 所列快照：26 首、1,021 句，864 句有可發布字詞時間，157 句維持逐句同步；人工標記待修的資料不啟用逐字高亮。自動時間仍待逐字聽校。

- `report.json`：26 首的實際 DOM 與保存時間核對，包含前段、中段、尾段、倒退、暫停、待補句、間奏及三種讀音顯示；不呼叫外部歌詞供應商。
- `player/report.json`：播放器狀態、26 首句子跟隨與點句跳轉、響應版面及 Service Worker 驗證。
- `architecture/report.json`：實際路由、讀音延遲與失敗重試、隱藏歌曲、手機／桌面版面及 26 首首次離線載入；包含離線字詞時間數量。
- `melancholy-kitchen-mobile.png`、`melancholy-kitchen-desktop.png`：〈メランコリーキッチン〉目前演唱字詞的高亮畫面。

瀏覽器使用 Microsoft Edge 無頭隔離環境。媒體時間由受控 YouTube API 測試替身提供，外部影片串流未經實播認證；這些檢查不代表已逐字實聽通過。

```powershell
$env:SITE_URL = 'https://yonezu-kenshi-taiwan-2026.pages.dev/'
npm.cmd run build:pages
node scripts/check-public-karaoke-browser.mjs <Playwright Core ESM 路徑>
```
