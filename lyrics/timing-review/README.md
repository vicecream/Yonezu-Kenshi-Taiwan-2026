# 目前卡拉 OK 與人工校對備份

[目前快照](current/manifest.json)收錄 26 首目前保存的逐句起訖、字詞時間、模型來源、備註及人工通過紀錄。匯出時間、各曲保存版本、筆數與 SHA-256 都保存在 manifest；時間以目前指定影片為基準。字詞時間完整與人工聽校通過分開統計，自動候選維持待聽校。

- `current/records/<歌曲 ID>.json`：原本機紀錄的完整位元組，包含 `revision` 與 `draft`，可供整體還原與版本核對。
- `current/drafts/<歌曲 ID>.json`：可直接匯入本機校對頁的草稿，保留句尾、字詞、備註與通過紀錄。
- [逐首摘要](current/songs.csv) · [逐句 CSV](current/line-timing.csv) · [逐字／詞 CSV](current/word-timing.csv) · [字詞時間待補清單](current/pending-lines.csv)。CSV 是閱讀與核對用途，完整還原請使用 JSON。

## 備份與驗證

在專案根目錄執行：

```powershell
npm.cmd run timing:backup
npm.cmd run check:timing-backup
node scripts/backup-timing-review.mjs --check-live
```

備份預設讀取專案外 `D:\Codex\.yonezu-timing-review/`，可用 `YONEZU_TIMING_STORAGE` 或 `--storage <資料夾>` 指定其他儲存位置。`--output` 可另存快照目錄。備份只讀取目前保存的 26 份紀錄，不改本機校對資料。

`check:timing-backup` 不需要本機原音、模型或外部儲存目錄：它會核對目前曲庫的來源指紋、兩份 JSON 的內容與雜湊、逐句／字詞通過簽章、統計及 CSV。`--check-live` 再比對本機紀錄，確認上傳快照與當時保存的資料逐位元組一致；分析或編輯期間有新保存時，請重新備份。

## 從 GitHub 接續校對

取得最新原始碼後，依[本機校對頁說明](../../docs/timing-review.md)啟動服務。選擇相同歌曲，再匯入 `current/drafts/<歌曲 ID>.json`。匯入時會檢查來源指紋與通過紀錄，並先備份頁面原有草稿。

若要一次載入整批，可把 `current/records/` 中的 26 份 JSON 複製到一個新的空資料夾，將 `YONEZU_TIMING_STORAGE` 設為該資料夾，再啟動服務。使用新的儲存位置可保留原本機紀錄；不要用 GitHub 快照直接覆蓋較新的人工修改。

這份快照與[初始音訊候選](../timing-candidates/README.md)、[歷史批次分析](../../artifacts/timing-review/README.md)分開保存。後續本機修改需重新匯出並提交，才會更新 GitHub；這些草稿不會自動成為正式網站的同步認證，也不包含原音或模型。

## 更新正式播放器

```powershell
npm.cmd run timing:publish
npm.cmd run check:public-karaoke
```

`timing:publish` 先擷取目前保存的本機資料，再從備份產生 `src/generated/review-timing.json`。正式播放器延後載入這份播放用快照，優先使用人工修改的句子起訖與完整字詞時間；原文、繁中與來源秒數不變。本機後續修改需再次執行、提交並完成部署才會上線。Cloudflare 原生 GitHub 建置會核對快照一致性，過期時停止發布。

目前快照提供 26 首、1,021 句，864 句可逐字試播，157 句缺漏或待修而維持逐句同步。自動時間仍待聽校，介面不宣稱逐字通過。字詞時間不完整、超出句子、原文不符或人工標成待修時，不發布該句的字詞時間；缺少句尾則保持待補。振り仮名或羅馬拼音單位跨越模型字詞時沿用實際區間，不平均補造秒數；未能對應的拼音不套估算時間。

首次使用預設開啟卡拉 OK，手動關閉的偏好會保存。句子跟隨、點句跳轉及高亮均讀同一份校對時間；已快取的時間資料可離線載入，影片仍需網路。完整備註與校對簽章保留在備份，播放用檔案僅包含必要欄位。
