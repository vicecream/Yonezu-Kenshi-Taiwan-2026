# Cloudflare Pages 部署指南

[專案說明](README.md) · [維護規範](AGENTS.md) · [目標儲存庫](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026)

## 目前狀態

正式網站為 https://yonezu-kenshi-taiwan-2026.pages.dev/，Cloudflare Pages 專案名稱為 yonezu-kenshi-taiwan-2026。2026-11-27 的 v3.1.0 Production 部署來源為 main 的 `4ec07dfd70b0017a03133c99cf9e71128926ccaf`，部署 ID 為 `4f1901be-d75f-40b9-8d55-015f8962e243`。當時已核對 35 個公開檔案的 SHA-256、首頁、正式網址與 SW 版本，歷史驗證見[發布驗證](artifacts/release-v3.1.0/README.md)及[部署紀錄](artifacts/release-v3.1.0/deployment.json)。後續自動部署的實際來源與結果請看 GitHub Actions 與 Cloudflare deployment 紀錄。

現有專案採 Direct Upload，沒有 Cloudflare 原生 Git connection。官方不支援將既有 Direct Upload 專案直接切換成 Git integration，因此保留現有網址，以 GitHub Actions 建置及自動上傳。檢查工作成功與部署成功分開顯示；只有 deploy 工作及公開檔案驗證都通過，才能確認網站已更新。上一版 v3.0.6 的驗收保留於[歷史正式站紀錄](artifacts/production-v3.0.6-2026-11-20/README.md)。

## GitHub 推送自動部署

[工作流程](.github/workflows/ci.yml)在 PR 執行檢查；在此倉庫的 main 推送或手動執行時，檢查通過後自動部署至既有 `yonezu-kenshi-taiwan-2026` 專案。部署工作依序執行，避免較早的部署覆蓋較新的版本；網站網址保留。

首次啟用需要兩個倉庫設定：

| 設定位置 | 名稱 | 用途 |
|---|---|---|
| Actions repository variable | `CLOUDFLARE_ACCOUNT_ID` | 既有 Pages 專案所屬帳號 |
| Actions repository secret | `CLOUDFLARE_API_TOKEN` | 對該帳號具有 Account → Cloudflare Pages → Edit 權限的長效 API token |

權杖只需限制在既有專案所屬帳號，不需要 DNS、Workers 或其他帳號的權限。請在 Cloudflare API Tokens 建立後，直接填入 GitHub Settings → Secrets and variables → Actions 的 repository secret，不要放入 Git、文件或聊天訊息。Wrangler 本機 OAuth 登入是另一種登入方式，不能把短效 OAuth token 當成長期 CI 憑證。

設定完成後，在 GitHub Actions 選擇 **Check and deploy concert guide → Run workflow → main**，即可驗證第一次部署；後續 main 推送會自動執行。缺少設定時，deploy 工作會明確失敗，不會把檢查通過誤報為網站已發布。

部署工作固定使用正式 `SITE_URL`、`.node-version` 的 Node 版本及 Wrangler `4.168.0`，並將當次 Git SHA 寫入 Cloudflare 的部署來源。上傳後以 [verify-deployed-assets.mjs](scripts/verify-deployed-assets.mjs)比對正式站全部公開建置檔案的 SHA-256，排除 `_headers` 等部署設定檔；錯誤或舊檔案會使部署驗證失敗。建置與驗證收據保存為 GitHub Actions artifact。

這項設定自動部署「建置實際引用的程式與資料」。`lyrics/timing-review/current/` 是校對備份，需另行接入正式播放器後，公開網站才會使用其中的逐字資料。

## 建置設定

| 欄位 | 值 |
|---|---|
| 產品 | Cloudflare Pages，Direct Upload |
| 來源儲存庫 | vicecream/Yonezu-Kenshi-Taiwan-2026，main |
| 部署環境 | Production |
| Project name | yonezu-kenshi-taiwan-2026 |
| 建置位置 | GitHub Actions Vite 建置；本機建置為手動備援 |
| Build command | SITE_URL 設為正式網址後執行 npm run build |
| Output directory | dist |
| Root directory | 儲存庫根目錄 |
| Node | 採 .node-version；CI 也讀取此檔 |
| Functions／資料庫 | 不需要 |

1. 依 AGENTS 檢查 Git 工作目錄、差異與 remote URL，再處理明確要求的發布。
2. 在本機將 SITE_URL 設為 https://yonezu-kenshi-taiwan-2026.pages.dev/，再執行 npm run build。
3. 將 dist 內的檔案打包成 ZIP；index.html 必須位於 ZIP 根目錄，不能再包一層 dist，也不能包含來源、node_modules 或 archive。
4. 在既有 Pages 專案選 Create deployment、Production，上傳 ZIP 並部署；或使用已授權的 Wrangler 上傳 dist 目錄。Wrangler 接受目錄，ZIP 用於控制台上傳。不要因為目前沒有 Git connection 就重複建立同名專案。
5. 等候成功後，核對 Production 部署、首頁、歌曲 hash 路由、SW 版本及實際靜態檔案。使用來源 SHA、ZIP SHA-256 及部署 ID 保存對應；Wrangler 可用 `--commit-hash` 記錄實際建置來源。

PowerShell 建置範例：

```powershell
$env:SITE_URL = "https://yonezu-kenshi-taiwan-2026.pages.dev/"
npm.cmd run build
```

本次已使用 Wrangler `4.168.0` 完成上傳；先確認既有專案及 Production branch 為 main，再以實際建置提交執行：

```powershell
npx.cmd --yes wrangler@4.168.0 pages project list
npx.cmd --yes wrangler@4.168.0 pages deploy dist --project-name yonezu-kenshi-taiwan-2026 --branch main --commit-hash 4ec07dfd70b0017a03133c99cf9e71128926ccaf --commit-message 'chore(release): publish guide v3.1.0' --commit-dirty=true
npx.cmd --yes wrangler@4.168.0 pages deployment list --project-name yonezu-kenshi-taiwan-2026
```

本次工作目錄另有未納入建置的本機校對資料，因此如實設定 `--commit-dirty=true`；上傳範圍只包含 dist。後續發布須換成當次實際來源 SHA，並依工作目錄狀態設定此旗標。

## 網址與搜尋資訊

網址優先序為 SITE_URL、CF_PAGES_URL、src/data.js 的 SITE.url。SITE.url 目前為 null；有設定時必須是無帳密、查詢及 hash 的 HTTPS 網站根目錄。

沒有網址也能本機建置，但不輸出 canonical、og:url、絕對 og:image 或 sitemap，robots 禁止索引。正式 Direct Upload 必須在本機建置時設定上述 SITE_URL；Cloudflare 不會替已上傳的靜態檔案補上建置變數。不要手動偽造 CF_PAGES_URL。

本專案不含有效 CNAME。日後有自訂網域時，先完成 Cloudflare Custom domains 與 HTTPS，再更新 SITE_URL。工作流程只部署既有 Cloudflare Pages 專案，不發布第二個 GitHub Pages 網站。

## 本機與上線驗收

```sh
npm ci
npm run check:guide
npm run check:lyrics
npm run check:karaoke
npm run check:imports
npm run check:deployment
npm run build
git diff --check
npm run preview
```

驗收首頁兩場切換、26 首可見歌曲搜尋、中文對照與完整／部分狀態、兩首隱藏歌曲的網址、重新整理歌曲頁、深淺色、手機及桌面版面。完整曲庫保留 28 首，前後換歌須跳過隱藏曲。Hash 路由使用 `/#/song/Lemon`，不需要新增伺服器路由規則。

線上開啟並等待約 8 秒註冊 SW、完成快取後，再切換離線重整；活動資訊及本地圖片應可閱讀。YouTube、外部網站及未取得的外部字型／時間資料仍需連線。恢復連線後確認播放器可手動重試。

`public/_headers` 提供 nosniff 及 strict-origin-when-cross-origin；本機 preview 不代表 Pages 回應標頭已驗證。部署後需檢查實際 HTTP 標頭、manifest 及各資源狀態。

## 更新與回復

資料維護位置見 README。發布版本需同步 package、鎖檔、BUILD、CACHE_VERSION、HTML 版本參數及 CHANGELOG。Cloudflare 回復舊 deployment 不會修改 Git；來源修正使用新提交，避免改寫歷史。回復後另驗證 SW 更新及新瀏覽器工作階段。

參考：[Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/) · [Direct Upload 與 GitHub Actions](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/) · [Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [建置設定](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/)
