# Cloudflare Pages 部署指南

[專案說明](README.md) · [維護規範](AGENTS.md) · [目標儲存庫](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026)

## 目前設定

正式網址為 https://yonezu-kenshi-taiwan-2026.pages.dev/，沿用既有 `yonezu-kenshi-taiwan-2026` 專案。Cloudflare 專案的實際 API 設定已為 `source.type: github`，連接 `vicecream/Yonezu-Kenshi-Taiwan-2026`，正式分支為 `main`，自動正式部署已開啟。

| 欄位 | 值 |
|---|---|
| 部署方式 | Cloudflare Pages 原生 GitHub 整合 |
| 來源倉庫 | vicecream/Yonezu-Kenshi-Taiwan-2026 |
| Production branch | main |
| Build command | `npm run build:pages` |
| Build output directory | `dist` |
| Root directory | 儲存庫根目錄，留空 |
| Production `SITE_URL` | `https://yonezu-kenshi-taiwan-2026.pages.dev/` |
| Production `NODE_VERSION` | 與 `.node-version` 一致 |
| Functions／資料庫 | 不需要 |

推送 main 後，Cloudflare 會自行取得來源、安裝依賴並執行建置。`build:pages` 包含指南、歌詞、卡拉 OK、匯入、校對資料、完整備份及部署驗證工具的檢查；任一檢查失敗，建置即停止。建置成功後只發布 `dist`，不發布來源目錄、原音、模型或人工校對備份。

GitHub Actions 的 [Check concert guide](.github/workflows/ci.yml)獨立驗證程式。部署由 Cloudflare 原生連線負責，不需要額外的 `CLOUDFLARE_API_TOKEN` repository secret。先前因缺少權杖而失敗的 GitHub Actions 部署工作已移除，避免同一專案有兩條部署流程。

PR／其他分支的預覽行為以 Cloudflare 的 Git branch controls 為準，不影響 main 的 Production 設定。網站網址保留，無需重建專案。

## 確認網站已更新

1. 確認 GitHub main 已包含預期提交。
2. 到 Cloudflare 專案的 Deployments，確認 Production 部署為成功，分支是 main，來源 SHA 與預期提交一致。GitHub 檢查成功和 Cloudflare 部署成功是分開的狀態。
3. 核對公開首頁、歌曲 hash 路由、canonical、robots、Service Worker 與建置資源。

如需比對全部公開檔案，先以同一提交與正式網址建置：

```powershell
$env:SITE_URL = "https://yonezu-kenshi-taiwan-2026.pages.dev/"
npm.cmd run build:pages
node scripts/verify-deployed-assets.mjs --report artifacts/cloudflare-deployment.json
```

驗證工具會比較正式站與本機建置檔案的 SHA-256，排除 `_headers` 等部署設定檔；舊首頁、缺漏資源或其他內容不一致會使驗證失敗。工具使用實際檔案網址與 no-cache 請求，不加入可能被站點路由改寫的查詢參數。

驗收兩場切換、26 首可見歌曲、待補歌曲的網址、手機／桌面版面及離線閱讀。歌曲使用 `/#/song/MelancholyKitchen` 等 hash 路由，不需要新增伺服器路由規則。合成播放器測試不代表實際 YouTube 串流或人工聽校已完成。

## 網址與資料來源

Production 的 `SITE_URL` 固定為正式網址，避免 canonical 指到單次部署的預覽網址。Node 版本須與 `.node-version` 一致。`SITE.url` 維持 null；沒有部署網址的本機建置會省略 canonical／sitemap，並使用 noindex。

目前的 `lyrics/timing-review/current/` 是人工校對備份。自動部署會發布建置實際引用的資料；逐字資料需接入正式播放器後，公開頁面才會顯示對應的逐字進度。

## 歷史與手動備援

過去曾以 Direct Upload 發布。2026-11-27 的 v3.1.0 Production 部署來源為 `4ec07dfd70b0017a03133c99cf9e71128926ccaf`，部署 ID 為 `4f1901be-d75f-40b9-8d55-015f8962e243`；歷史資料見[發布驗證](artifacts/release-v3.1.0/README.md)及[部署紀錄](artifacts/release-v3.1.0/deployment.json)。[v3.0.6 正式站紀錄](artifacts/production-v3.0.6-2026-11-20/README.md)亦保留。

需要人工備援時，可用已授權的 Wrangler 將同一提交、正式 SITE_URL 建置的 dist 部署到既有專案，並記錄實際來源 SHA；之後仍須核對 Production 部署。不要建立同名專案或改寫 Git 歷史。Cloudflare 回復 deployment 不會回復 Git，來源修正應使用新提交。

參考：[Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [建置設定](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [更新專案 API](https://developers.cloudflare.com/api/pages/methods/edit/) · [Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)
