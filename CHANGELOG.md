# CHANGELOG

[專案說明](README.md) · [儲存庫](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026) · [歷史封存](archive/fujii-kaze-2026/README.md)

## [**v3.3.5**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/2879dd3ba5d020f028c5a25ad47ec1e2b302d8f5)

2026-12-21 補齊〈春が灯り〉逐字卡拉 OK 時間，採 PATCH 升版。

- [PR #15](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/15) 〈春が灯り〉全曲 28 句、369 個字詞可隨播放進度反白。依官方 MV 的日文字幕與分離人聲自動對齊，保留演唱停頓與間奏，繁中字幕維持不變。逐字時間仍待人工聽校。

## [**v3.3.4**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/954c8837a74432c4f7c991e3af3209c5d8366893)

2026-12-21 更新逐字卡拉 OK 時間與雙聲部校對預覽，採 PATCH 升版。

- [PR #14](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/14) 同步 26 首、1,021 句的逐字播放時間，修正〈JANE DOE〉第 10 句首字越界與曲庫中 25 處字詞跨句，調整 6 處字詞空檔，保留其餘停頓。逐字時間仍待人工聽校。
- [PR #14](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/14) 保留〈JANE DOE〉第 9 句的主唱與回應聲部。校對工具預覽〈ゆめうつつ〉第 13、17、30、34 句時可同時反白主唱與和聲，銜接字詞時也會保留聲部交界。

## [**v3.3.3**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/1b761d4279dd3d410bb033715696b52d4d7f9f6b)

2026-12-21 補齊〈春が灯り〉繁中翻譯，採 PATCH 升版。

- [PR #13](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/13) 依 MARUMARU 雙語 PDF 補齊〈春が灯り〉全曲 28 句繁中字幕，保留兩次副歌的用字差異。日文原文、參考讀音與官方 MV 字幕時間維持不變。

## [**v3.3.2**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/8e304947dc15fe8f478af2edbfbbd7c6033dc9b5)
2026-12-21 開放〈春が灯り〉歌詞與逐句試播，屬內容更新，採 PATCH 升版。本次直接推送 main，未建立 PR，條目改連結對應提交。
- [提交 e54077d](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/e54077d5b00ba37b6b6ef2fc541dc442f8171425)：〈春が灯り〉改為顯示，播放器使用官方頻道 2026-12-14 公開的完整 MV。原文取自該 MV 已發布的日文字幕，共 28 句，啟用逐句高亮、跟隨及點句跳轉。LRC 只有開始時間，各句延續到下一句開始，末句不補結束時間，影片時差待逐句校正。
- [提交 e54077d](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/e54077d5b00ba37b6b6ef2fc541dc442f8171425)：〈春が灯り〉提供振り仮名與羅馬拼音參考讀音，其中 9 個詞彙以本曲限定修正處理。中文翻譯與逐字卡拉 OK 時間仍待補，網站顯示待補狀態。〈こんにちはごきげんよう！〉維持隱藏。
## [**v3.3.1**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/7f9f1e3865952a940af3ae18cff03e1a5f2d6a96)

2026-12-21 調整首頁海報、字體與導覽，採 PATCH 升版。

- [PR #12](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/12) 將 GHOST 海報等比例鋪滿頁寬，依螢幕比例切換橫式或直式原圖，保留人物、日期及主辦標誌。導覽與內文沿用海報黑底，移除重複的巡演標題和外框。
- [PR #12](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/12) 將場次、歌曲預習、行前資訊放進頁首。桌機並列場次與倒數，手機並排選場，放大票務、交通及入場提醒文字，整理公告、分享與歌單連結。
- [PR #12](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/12) 調整標題字體與倒數數字，加入海報淡入、導覽進場與按鈕過渡。鍵盤可直接跳到段落標題，啟用減少動態效果後會停用動畫與平滑捲動。

## [**v3.3.0**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/5c8f00e1c7fd0343f8448628f1bf0c9cfd710c90)

2026-12-21 新增歌詞字級與整合播放設定，採 MINOR 升版。

- [PR #11](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/11)：新增小／標準／大／特大／超大五種歌詞字級，同步縮放日文、假名、羅馬拼音、中文及 PiP 字幕；播放速度集中至設定，提供 x0.25～x2、每 0.25 一級，依影片支援停用不可用速度並同步實際播放值。
- [PR #11](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/11)：主題、讀音、高亮及自動捲動集中於可用鍵盤操作的設定對話框，保存偏好並於關閉後回復焦點；手機底部改為單列常用控制，未唱到的歌詞維持可讀亮度，離線通知不再遮住操作按鈕。
- [PR #11](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/11)：補上 127 項設定與字級瀏覽器檢查、PiP 與離線操作驗證及介面截圖，並通過既有 26 首播放器與 Service Worker 回歸；倍速以受控 YouTube API 驗證，不宣稱實際音訊聽校。

## [**v3.2.1**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/7a391d6d2cc1a7233d4031b752c26174849085c4)

2026-12-18 卡拉 OK 讀音填色與文字顯示修正，採 PATCH 升版。

- [PR #10](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/10)：漢字與上方振り仮名依既有字詞起訖秒數由左往右逐漸填色，羅馬拼音共用對應區間；暫停、倒退與換句同步更新，假名不再整組直接跳色。
- [PR #10](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/10)：修正〈M八七〉等歌曲填色時文字透明消失或變成色塊的樣式衝突，改以底線提示目前字詞；保留深淺色、合唱配色、高對比模式、關閉卡拉 OK 與待補字詞的正常顯示，補上 26 首與手機／桌面、三種讀音模式的計時模擬回歸檢查。

## [**v3.2.0**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/939d60b29476cd03c0a3878fb87cd9e4835f9403)

2026-12-17 正式播放器接入本機校對的逐字卡拉 OK 資料，採 MINOR 升版。

- [PR #9](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/9)：將目前保存的 26 首、1,021 句校對時間接入正式歌曲頁，包含〈メランコリーキッチン〉；句子跟隨與點句跳轉優先使用修改後的起訖，864 句提供逐字高亮，157 句缺漏或待修而維持逐句同步。
- [PR #9](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/9)：首次使用預設開啟卡拉 OK，保留手動關閉偏好；振り仮名、羅馬拼音及並列模式共用實際字詞區間，支援倒退、暫停及間奏清除，不平均補造缺少的字詞秒數，仍明示待逐字聽校。
- [PR #9](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/9)：同步納入〈Flamingo〉與〈IRIS OUT〉最新保存的修正，新增正式播放快照產生與一致性驗證；保留完整校對備份，播放資料可隨網站快取離線載入，Cloudflare 建置會阻擋過期快照。

## [**v3.1.0**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/5a05bf7c7067f822fc105027f7d5c2b971ad7bd3)

2026-11-27 新增全曲參考讀音及本機逐句／逐字校對功能，採 MINOR 升版。正式網站與 GitHub 來源分別發布及驗收。

- [PR #8](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/8)：補齊 26 首、1,021 行歌詞的參考振り仮名與羅馬拼音，支援「振り仮名 → 羅馬拼音 → 假名＋拼音」切換、偏好保存及已快取頁面的離線閱讀；提供讀音產生工具與詞彙修正，兩首隱藏曲仍維持待補。
- [PR #8](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/8)：修正讀音延遲載入與錯誤重試，載入完成後更新歌詞與無障礙標示，避免未完成資料被標成可用；切換讀音保留目前歌曲、播放進度及繁中字幕。
- [PR #8](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/8)：補回 25 首、1,003 句結構化 JSON 的來源句尾，保留原文、中譯及原始秒數，改善句尾與空檔的對照；〈1991〉末句仍明示缺少來源句尾，影片時間精校維持待確認。
- [PR #8](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/8)：納入 〈Flamingo〉 +7.760 秒、〈LADY〉 +14.073 秒與 〈さよーならまたいつか！〉 +1.041 秒的影片試播偏移，保留對照依據與原始時間，不將整曲偏移或模型候選宣稱為逐句實聽通過。
- [PR #8](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/8)：新增獨立於正式網站的本機時間軸校對頁，支援逐句／字詞試聽、循環、起訖各自 ±0.1 秒微調、全曲偏移、JSON／CSV／LRC 匯出、自動儲存、備份與跨分頁版本衝突保護。
- [PR #8](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/8)：本機字詞重新對齊優先使用目前手動起訖範圍的原音，只更新字詞時間並保留句子邊界及既有逐句通過；支援取消、失敗保留及過期結果拒絕，新字詞仍待實聽校正。原音與模型留在專案外，不加入公開網站。
- [PR #8](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/8)：本機預覽僅接續 2 秒內（含 2 秒）的句間空檔，延長上一句及有效尾字，較長空檔顯示「(~間奏♪~)」；保留人工修正與舊版備份，補上全曲讀音、音訊來源、手動區段及手機／桌面與離線回歸紀錄。

## [**v3.0.6**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/a6d0180dbded9a7c48da86c98a6ec5422dc75cde)

2026-11-20 全曲 LRC 時間啟用及影片版本修正，採 PATCH 升版。

- [PR #7](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/7)：確認 26 首可見歌曲的本機來源、LRC 與網站共 1,021 行原文一致，啟用逐句高亮、自動跟隨及點句跳轉；介面明示「LRC 逐句同步・影片待校正」，不將來源時間或播放器測試當成逐首音訊對齊驗證，兩首隱藏歌曲仍保留原始設定。
- [PR #7](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/7)：將〈死神〉播放入口由 119 秒短版 MV 改為 181 秒完整官方音源，讓整首 LRC 可播放到底；來源文件保留短版 MV 連結。
- [PR #7](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/7)：保留 987 列中文與原文、來源時間及署名，重新匯入時維持 19 首完整、7 首部分整理的翻譯狀態；補上全曲來源稽核及逐首前段、中段、尾段、倒退、點句跳轉的瀏覽器回歸檢查。

## [**v3.0.5**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/acf9e332026962df50e0f0f38ecbb73e698945ca)

2026-11-20 正式站驗收發現的離線導覽修正，採 PATCH 升版。

- [PR #6](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/6)：修正 Cloudflare 將 `/index.html` 轉址到首頁時，首次安裝後離線重整可能失敗的問題；沿用快取正文、狀態及標頭建立可用的導覽回應，保留全曲中文對照與隱藏歌曲設定。
- [PR #6](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/6)：新增真實瀏覽器、Service Worker 與 HTTP 308 轉址回歸檢查，確認首次離線重整首頁及〈Lemon〉歌曲網址可正常讀取本地內容，並保留正式站問題診斷與部署對應紀錄。

## [**v3.0.4**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/ed48431241f415edb235361a9983477a92b0fbde)

2026-11-20 歌詞、影片入口與可見曲目內容整理，採 PATCH 升版；GitHub 來源與 Cloudflare Pages 正式站分別發布及驗收。

- [PR #5](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/5)：補齊 26 首可見歌曲的官方影片／音源入口與本機日文原文；逐行讀音及影片時間對齊仍明確標示待補，不將原始來源時間當作影片同步資料。
- [PR #5](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/5)：匯入使用者提供的 25 份中文 TXT，連同〈YELLOW GHOST〉整理成 26 首中日對照，1,021 列原文中 987 列已有中文；19 首完整、7 首部分整理，缺少的哼唱、和聲及未核實片語保留待補。保留原稿、署名、人工逐列映射與雜湊檢查，補上逐首來源及待補報告。
- [PR #5](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/5)：暫時隱藏〈春が灯り〉與〈こんにちはごきげんよう！〉，完整曲庫仍保留 28 首資料；網站清單、搜尋、選歌、相鄰換歌與直接網址只開放其餘 26 首，維持原有預習編號。
- [PR #5](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/5)：修正快速切換頁面時延遲歌詞載入可能重開舊歌曲的狀態，更新中文／原文閱讀提示及文件，完成 55 項架構與對照、62 項播放器及離線瀏覽器檢查，涵蓋全部可見歌曲與手機、桌面版面；受控播放器檢查不代表即時 YouTube 串流已驗證。

## [**v3.0.3**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/02f0f30c8e1b827bf82dd4ac7767472293492077)

2026-11-20 GHOST 台北指南資料、設定及資產維護，採 PATCH 升版。保留已發布的播放器修正與正式站文件；本次更新 GitHub 來源，網站部署另行處理。

- [PR #3](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/3)：重新核對 GHOST 台北場官方公告，維持 12/26、12/27 臺北大巨蛋、預計 15:00 入場與 18:00 開演，補上主辦公告的退票期限及手續費，保留一般販售視票況決定的條件。
- [PR #3](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/3)：移除有效圖片目錄中已完整封存的舊場次海報與地圖，建置只複製活動資料指定的圖片，避免舊高雄場資產進入米津版輸出。
- [PR #3](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/3)：修正離線提示及除錯文字，明示僅能閱讀已快取的活動資訊與本地內容，不宣稱已有待補歌詞或應援提示。
- [PR #3](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/3)：更新規格設定的繁體中文與專案背景、HTML 與快取維護說明，補上全面檢查紀錄，並擴大現行來源、版本、圖片與部署產物的回歸檢查，修正 Windows 換行造成的版本檢查誤判。
- [PR #3](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/3)：新增完整本機架構驗收腳本與截圖，整合後共 56 項架構及 44 項播放器／離線檢查通過，涵蓋 28 首直接路由與首次離線載入、搜尋、排序、選歌、返回導覽、PWA 資源及響應式版面；保留未驗證 YouTube 實際串流的限制。

## [**v3.0.2**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/d8d9e992f0126b3c506cdc0656b50d4508242a8c)

2026-11-19 正式站部署與文件校正。

- [PR #4](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/4)：登錄米津版正式網站，更新 README、維護規範及 Pages Direct Upload 建置／部署流程，明示 GitHub 推送與網站部署分開處理。
- [PR #4](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/4)：以新的版本與快取編號重新建置完整網站，部署與已發布播放器修正一致的靜態檔案，並核對正式網址的分享與搜尋資訊。

## [**v3.0.1**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/72d41ee1a45fca9772d5322eaafdf9d85e833452)

2026-11-18 本機瀏覽器測試修正；正式網站仍待 Cloudflare 部署及線上驗收。

- [PR #2](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/2)：修正歌詞來源待補時誤隱藏〈Lemon〉等已有官方影片的播放器；只在影片本身待補時隱藏舊影片，並補上可見性回歸檢查。
- [PR #2](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/2)：保留 Alt＋方向鍵等瀏覽器快捷鍵，避免被上一首／下一首操作攔截。
- [PR #2](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/2)：更新 Pages 部署準備狀態與本機實際影片驗證紀錄，清楚區分已驗證項目及待確認項目。

## [**v3.0.0**](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/commit/26b325c9c735574781ed01f36cffb118faeb68a8)

2026-11-18 米津玄師台北版首次來源發布。正式網站尚待 Cloudflare 帳號登入、建立部署及線上驗收。

- [PR #1](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/1)：轉換為 KENSHI YONEZU 2026-2027 WORLD TOUR / GHOST 台北指南，收錄 12/26、12/27 臺北大巨蛋、預計 15:00 入場及 18:00 開演，更新遠大售票、實名證件、拍攝限制與交通來源。
- [PR #1](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/1)：新增雙場次選擇、保存偏好及台灣日期倒數；自動選擇當日或下一個演出日期，開演後不推算散場時間。
- [PR #1](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/1)：依使用者順序重建 28 首預習曲庫，包含〈YELLOW GHOST〉、〈春雷〉、〈Lemon〉、〈JANE DOE〉、〈IRIS OUT〉等作品；保留搜尋、名稱排序及播放器。新 ID 與舊歌曲網址分開。
- [PR #1](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/1)：核對 20 首官方影片入口，其餘曲目提供官方聆聽或作品資訊；〈春が灯り〉、〈こんにちはごきげんよう！〉標記主題歌公告／預告。原文、繁中、讀音與同步均維持待補。
- [PR #1](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/1)：使用 GHOST 台北官方海報與座位圖、冷藍深色首頁及原創「米」字幾何圖示，保留深淺色、響應式、倍速與 PiP。
- [PR #1](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/1)：網址維持未設定；移除舊網域及自動部署設定，建置可依真實部署 URL 產生分享與搜尋資訊。瀏覽器與 SW 改用 yonezu 命名空間。
- [PR #1](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/1)：修正帶有 Origin 差異的 JS／CSS 預快取比對，讓首次離線開啟歌曲仍可載入；調整已展開座位圖在視窗寬度改變時的高度，避免內容裁切。
- [PR #1](https://github.com/vicecream/Yonezu-Kenshi-Taiwan-2026/pull/1)：集中封存舊文件、歌詞、讀音、翻譯及驗收資料；更新來源紀錄、供稿與部署文件、匯入工具及回歸檢查。

## 上游歷史紀錄

以下保留原指南的版本與當時發布狀態，不代表米津版的發布成果。歷史歌名、網址、來源與提交連結依原紀錄保留。

## v2.1.2（尚未發佈）

2026-11-14 內容更新紀錄。線上入口已補為 [藤井風高雄演唱會指南](https://fujii-kaze-taiwan-2026.pages.dev/)；正式版本發佈提交依專案發版流程另行記錄。

- 同步〈真っ白〉34 行最新 LRC 時間碼，保留既有中文；〈きらり〉播放時間提前 0.1 秒、〈青春病〉延後 2 秒，並保存可重複匯入的偏移設定。
- 補齊〈It's Alright〉、〈真っ白〉、〈もうええわ〉與〈帰ろう〉共 134 行日文讀音，全 20 首含日文歌曲的 776 行均有振り仮名與羅馬拼音，並驗證假名／羅馬字／並列切換。
- 依新增照片補齊〈へでもねーよ (LASA edit)〉前段 21 行中文，完成 53／53 句 LRC 對齊；保留同字「おどれ」在不同語境的照片譯文。
- 為 LASA 新增六首的 251 行日文、194 組不重複句補齊振り仮名與羅馬拼音，啟用假名／羅馬字／並列切換，保留口語、方言及原 LRC 字句和時間。
- 新增可重做的讀音來源、來源照片雜湊與檢查；六首共 249／253 行有中文，剩下兩處原文差異及兩段無中譯哼唱維持待補。

## v2.1.1（尚未發佈）

2026-11-14 本機內容更新，尚未部署。

- 匯入使用者提供的六首日文 LRC，共 253 行原文，保留所有原檔及時間碼。
- 依照片逐句對齊 218 行中文，處理〈やば。〉拆句與重複副歌、〈燃えよ〉尾段重複、〈それでは、〉中日語序差異；啟用 LRC 逐行試播、中文跟隨與點句跳轉。
- 缺照片譯文、兩處原文差異及無中譯哼唱共 35 行保留待補，日文讀音仍待整理，未宣稱官方影片時間已校正。
- 新增逐句來源映射、原檔雜湊、待補清單與六首中日雙語／純中文 LRC 匯出。原有 23 首內容與時間不變。

## v2.1.0（尚未發佈）

2026-11-14 本機工作紀錄；尚未部署或建立 release commit。

- 加入《LOVE ALL SERVE ALL》完整 11 首曲目，新增〈へでもねーよ (LASA edit)〉、〈やば。〉、〈燃えよ〉、〈ロンリーラプソディ〉、〈それでは、〉與〈青春病〉；全站合計 29 首，原有編號與歌曲網址保留。
- 依使用者提供的 11 張照片整理 9 首譯詞，共 347 行。新增歌曲先提供 205 行中文閱讀，缺少日文原文與時間時停用同步；〈へでもねーよ (LASA edit)〉標示照片只有後段。
- 〈ガーデン〉、〈damn〉、〈旅路〉新增可展開的照片譯詞版本，保留原同步字幕。〈きらり〉、〈まつり〉照片不足，沿用既有內容。
- 保存同步歌詞來源候選與照片雜湊，未下載網路歌詞全文，也未將候選時間視為已核對影片同步。

## v2.0.0（尚未發佈）

本節為轉換版工作紀錄，尚未部署或建立 release commit；正式發佈前再依實際 PR 補上歸屬與版本提交連結。以下歷史版本保留原指南的紀錄。

- 全面轉換為藤井風 Prema World Tour 高雄演唱會指南：更新 10/31 場次、16:00 入場與 19:00 開演資訊、KKLIVE／KKTIX 票務、高雄國家體育場配置圖、地址及高捷交通來源。
- 首頁新增常駐的最新演出資訊區塊，依使用者於 10/29 直接提供的 9 張主辦公告圖補齊周邊、市集、票務服務、票區入口與世運大道管制資訊，並保留 [Instagram 貼文第 4 張](https://www.instagram.com/p/De9BM_xE9JZ/?img_index=4) 來源入口。
- 在首頁「公告與周邊」嵌入官方場地圖，保留完整比例並提供原尺寸連結，展開後載入且可離線查看。
- 精簡首頁資訊欄，移除核對日期、來源／查核註腳及重複的現場公告提醒，保留實用連結與演出資訊。
- 補充單向新左營 → 世運及返程接駁時段，明示返程營運時間不代表散場時間；整理無寄物、再入場驗票與手章、包包尺寸、手機拍攝、雨具飲水及禁止攜入物等入場提醒。
- 重建 19 首歌曲預習曲庫，依《Prema》及《Best of Fujii Kaze 2020–2024》分組，提供官方影片入口；歌詞、繁中翻譯與同步時間分別顯示整理狀態，不沿用原歌手資料。
- 移除防劇透閘門、隨機歌單及演出順序確認；歌單頁改為本場歌單待確認提示，舊歌曲連結則提供指南已轉換說明與預習入口。
- 更新官方高雄場海報、深橄欖與暖金色首頁、PWA 圖示、分享資訊及預定網域 `kaze.tiaui.co`，保留中性深淺色閱讀介面與程式來源署名。
- 統一倒數與當日行程為台灣時間；開演後不推算散場時間，隔日顯示演出日期已過。瀏覽器設定及內容快取改用藤井風命名空間，保留部署切換需要的舊資產。
- 保留歌曲播放、倍速、簡潔模式與 PiP，依英文／日文及實際歌詞資料調整讀音與同步控制；補上內容來源文件及指南回歸檢查。

## [**v1.11.1**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/f04d7385d83cd35bfa9bab359e19c812963f6215)

- [PR #10](https://github.com/watain666/Vaundy-Taiwan-2026/pull/10)：依演唱節奏拆分〈花占い〉歌詞與繁中翻譯，補齊 ruby、羅馬字及應援標記，並校正卡拉 OK 時間。
- [PR #10](https://github.com/watain666/Vaundy-Taiwan-2026/pull/10)：改善短高度橫向版面中的歌曲播放器控制列寬度、間距與安全區留白。

## [**v1.11.0**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/41974594de134229aad1d042029f38f2f07f25ee)

- [PR #9](https://github.com/watain666/Vaundy-Taiwan-2026/pull/9)：在歌曲播放器頂端加入播放進度條，並於選歌清單的歌名之前加上帶句點的編號，保留原歌名文字。
- [PR #9](https://github.com/watain666/Vaundy-Taiwan-2026/pull/9)：改版 Document PiP 浮窗，加入播放進度、返回主頁與上一首／下一首控制；歌名改為不可點擊的純文字，避免誤觸主介面的歌曲選擇。
- [PR #9](https://github.com/watain666/Vaundy-Taiwan-2026/pull/9)：歌詞隱藏時於主介面與 PiP 顯示提示，並讓主介面目前歌詞行的黃色左框與 PiP 一致。
- [PR #9](https://github.com/watain666/Vaundy-Taiwan-2026/pull/9)：校正多首歌曲的繁中翻譯、長句分行與讀音，調整同步時間，並在歌詞載入失敗時顯示提示。

## [**v1.10.8**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/f33459be1eed545241fabe311271581ad97384af)

- 更新頁尾版面：手機版文案分成兩行並移除中間分隔號；桌面版維持同一行與 `・`，並縮小頁尾連結內距，讓手機版 Footer 更緊湊。
- 修正測試環境的 Service Worker 處理，避免 Vite 開發頁面持續使用舊版快取；同步更新正式資源版本與入口 cache-buster，讓部署後能取得新畫面。

## [**v1.10.5**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/ac3abf9e99df2390fe53fe82fee7428a6d342315)

- [PR #8](https://github.com/watain666/Vaundy-Taiwan-2026/pull/8)：修正日文合唱片段在羅馬拼音模式中未標成橘色；校正〈CHAINSAW BLOOD〉的 engine 音句不揮手、後續 `Hu-Hu-Hu-Hu` 段落揮手標記。

## [**v1.10.4**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/a78f877697e9430e30515728e335206ca51a38ad)

- [PR #7](https://github.com/watain666/Vaundy-Taiwan-2026/pull/7)：保留近期首頁可能仍被 CDN 快取引用的舊版入口 JavaScript 與更新日誌分檔，避免部署切換期間產生 404、造成首頁無法啟動。

## [**v1.10.3**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/13efb9ed62d550a68db60c747e49f893a8f2e833)

- [PR #6](https://github.com/watain666/Vaundy-Taiwan-2026/pull/6)：恢復首頁完整樣式表與 HTML 平行載入，撤回前版延後套用樣式的處理，回應正式站首次載入效能分數下降。
- [PR #6](https://github.com/watain666/Vaundy-Taiwan-2026/pull/6)：保留首頁海報的 Service Worker 離線預快取，讓恢復獨立樣式表後仍可離線顯示背景。

## [**v1.10.2**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/d2370e09f2bd699d83322b62f2f85df41f070f8a)

- [PR #5](https://github.com/watain666/Vaundy-Taiwan-2026/pull/5)：建置時僅內嵌首頁首次繪製所需的樣式，讓完整樣式表在背景下載，並於首次操作時套用，改善手機版首次載入效能。
- [PR #5](https://github.com/watain666/Vaundy-Taiwan-2026/pull/5)：直接開啟指南、劇透歌單或歌曲時，待完整樣式就緒後再顯示；將首頁海報納入 Service Worker 離線預快取。

## [**v1.10.1**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/fdbc0eca3e2442c39c6450e36048c803f3241dac)

- [commit bff0cd7](https://github.com/watain666/Vaundy-Taiwan-2026/commit/bff0cd744d5f2f1af4cf36b64fef026c623e5295)：將首頁 CSS 從 HTML 內嵌樣式改為獨立雜湊資產，縮小首頁文件並讓樣式與 HTML 平行載入；Service Worker 也納入該資產的離線預快取。

## [**v1.10.0**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/12e3b27496f5f8bb47a16648fbfba973d502f2bd)

- [commit 602ef37](https://github.com/watain666/Vaundy-Taiwan-2026/commit/602ef37a8fb6a1a62981879c877b117da569595d)：改版首頁資訊區與頁尾，將首頁改為建置時預先輸出並內嵌壓縮 CSS；海報轉為 WebP、座位圖延後至展開卡片後載入，並補齊 Service Worker 對分檔資源的離線預快取。
- [commit 772be72](https://github.com/watain666/Vaundy-Taiwan-2026/commit/772be726aec60ee59da36ed91dccb5bed44a52f5)：收合中的首頁資訊卡改為首次展開時才建立內容，並延後交通卡片的地址複製事件綁定，減少首頁初始 DOM 與初始化工作。

## [**v1.9.4**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/8c5f1ce23de5a018a8b42eb68a6eaff61a769eab)

- 延後指南首屏的完整 CSS、日文字型、歌詞與 YouTube 等非必要資源，保留首次互動後的搜尋、歌曲頁與同步功能。
- 修正首屏圖示 sprite、圖例換行與圖片尺寸造成的版面位移，並改善頁尾對比度、觸控尺寸與空通知按鈕的無障礙狀態。
- 補上 production 的 canonical、`robots.txt` 與 `sitemap.xml`，同步整理 Vite 靜態資產與 Service Worker 快取版本。

## [**v1.9.3**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/6609b00c88403fb27d6746ed5d15144ff7967468)

- 修正桌面 Document Picture-in-Picture 的逐字 Karaoke 與應援動作圖示在同步更新時反覆重建，避免動畫抽蓄、過快重播或卡住。
- 保留字幕浮窗既有 DOM，只更新目前高亮與進度狀態，讓 PiP 的同步動畫更穩定。

## [**v1.9.2**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/cb06ce871a16557f3cc10ed4b70eb2c4ad98fc4d)

- 修正全 36 首歌曲、1419 行歌詞的卡拉 OK 同步，統一以日文逐字時間作為假名與羅馬字的共同基準。
- 修正 `satotte` 等促音、長音、拗音、macron 與英文／數字混排的羅馬字映射，保留自然羅馬字單字顯示，非標點單位皆有有效時間。
- 新增全曲逐行對齊檢查，並保留〈再会〉的 `夏＝ここ／koko` 讀音。

## [**v1.9.1**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/d6fe90143815f4534fbfa24e8832aee4a1741196)

- [PR #3](https://github.com/watain666/Vaundy-Taiwan-2026/pull/3)：依 UtaTen 歌詞逐行校對並修正 34 首歌曲的日文 ruby 讀音與羅馬字，保留應援標記、斷行與上下文讀法。
- [PR #3](https://github.com/watain666/Vaundy-Taiwan-2026/pull/3)：補齊〈心動〉、〈怪獣の花唄〉、〈恋風邪にのせて〉、〈踊り子〉、〈裸の勇者〉、〈不可幸力〉、〈再会〉、〈花占い〉、〈呼び声〉等歌曲的讀音資料。
- [PR #3](https://github.com/watain666/Vaundy-Taiwan-2026/pull/3)：為異讀、當て字、數字量詞與英文混合歌詞加入逐行例外處理，讓日文、ruby 與羅馬字在歌詞及應援顯示中保持一致。
- 感謝 [@narihira2000](https://github.com/narihira2000) 提供 [PR #3](https://github.com/watain666/Vaundy-Taiwan-2026/pull/3)，協助校對並補齊多首歌曲的 ruby 與羅馬字。

## [**v1.9.0**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/a619bc61c714e82eadc96bcbed7bed4bd090bb01)

- 新增桌面版 Document Picture-in-Picture 字幕浮窗，顯示目前句與下一句，並沿用日文、假名／羅馬字、繁中翻譯、ruby 讀音、應援標色與逐字 Karaoke 高亮。
- 字幕浮窗會跟隨播放、暫停、seek、換歌、倍速、顯示設定與深淺色主題，提供播放／暫停、返回主頁與關閉控制；僅在支援 Document PiP 的桌面瀏覽器顯示入口。

## [**v1.8.30**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/b109a718476b8583e3498d54c14c8c5855973a55)

- 拆分〈不可幸力〉第二段副歌的「あれ、なに」與「それ、なに」為兩個歌詞段落，並同步更新日本版合唱時間、假名與羅馬字，讓應援提示與演唱節奏一致。

## [**v1.8.29**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/3dd6f153ab539484e0f2e9fc95483ed196b2ba3e)

- [PR #2](https://github.com/watain666/Vaundy-Taiwan-2026/pull/2)：修正〈不可幸力〉、〈恋風邪にのせて〉等歌曲的過長歌詞分段，補齊對應的假名、羅馬字與應援區段。
- [PR #2](https://github.com/watain666/Vaundy-Taiwan-2026/pull/2)：移除舊韓文歌詞提示，將合唱與拍手等應援 `tag` 統一交由日文歌詞分段承載，並補齊原本缺少 `jp` 的提示行。
- [PR #2](https://github.com/watain666/Vaundy-Taiwan-2026/pull/2)：更新應援判斷、歌曲標記與歌詞讀音邏輯，避免再依賴已移除的 `ko` 歌詞資料。
- 感謝 [@wunyee](https://github.com/wunyee) 提供 [PR #2](https://github.com/watain666/Vaundy-Taiwan-2026/pull/2)，協助將應援歌詞分段與標色修正為只標示實際應援文字。

## [**v1.8.25**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/84025c84a1c31f6eff44c3151f41772ef37f2c6f) - [**v1.8.28**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/dcba472ce471bbe82d64c0b5077f6cb5917ff057)

- 調整手機版歌曲工具列的倍速與讀音控制寬度、字級和間距，讓控制項在小螢幕上更容易操作。
- 在頁尾加入「更新日誌」，以彈出視窗顯示本檔案內容；支援關閉按鈕、背景點擊、Esc 鍵與鍵盤焦點返回。
- 讓更新日誌視窗跟隨網站的深色／淺色主題，並縮小視窗尺寸、改善手機版的閱讀高度與間距。
- 調整手機版頁尾的專案連結排列，保留 GitHub 專案與原始 Seoul 指南的來源資訊。
- 新增較慢的歌曲播放倍速 `x0.25`、`x0.5`、`x0.75`；設定會保存，並依目前 YouTube 影片實際支援的倍速停用不適用選項。

## [**v1.8.20**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/84e01a8351d0e44600b182dbf127516c0af83a9c) - [**v1.8.24**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/b5df23c1f2766c8cb07af375e089d89a4a11f531)

- 新增歌曲播放倍速控制，支援 `x1`、`x1.25`、`x1.5`、`x2`，並保存使用者選擇；切換歌曲時會依 YouTube 實際支援的倍速恢復設定，同步調整 BPM 應援動畫。
- 移除不穩定的 `x1.1` 選項，停用目前影片不支援的倍速，並修正倍速控制的狀態與無障礙標籤。
- 為手機版歌曲工具列提供更短的「應援」、「日／中」、「卡拉」與「同步」標籤，以及「假／羅／假+羅」讀音縮寫，避免控制項擁擠。
- 調整手機版讀音控制的寬度、間距與倍速選單字體，讓小螢幕上的歌曲控制更容易辨識與操作。

## [**v1.8.15**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/8df2f425ce121d2edaffb4d08d7541ef790423ed) - [**v1.8.19**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/60f21277ea694244c43745b57d7949e6b6dc26af)

- 支援手機橫向分割畫面，並讓歌曲頁的「簡潔模式」（隱藏影片畫面、保留聲音與歌詞）在橫向版面使用完整寬度。
- 修正同步歌詞提示文字的對齊，完成羅馬字對照與歌詞映射稽核。
- 新增 LRCLIB `lyricsfile`／同步 LRC 的逐行時間來源；卡拉 OK 會在既有逐字來源與 AMLL TTML DB 無結果時繼續 fallback。
- 依來源實際提供逐字或逐行時間顯示狀態，並改善來源名稱、對齊行數、影片偏移與本機快取的提示。

## [**v1.7.5**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/115ecd78b3330a3f1331a0caf120b1e905f7cc66) - [**v1.8.14**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/ffd4e397bbfa4a2d9849ee3a2d211d1913011871)

- 新增日本版／韓國版應援切換，提供逐曲應援說明、差異摘要、Canva 參考來源與記憶使用者選擇。
- 移除容易混淆的韓國歌詞提示，將日本版的跟唱、動作與口號分開標示。
- 將日文應援片段拆到正確的歌詞區段，只為實際應援文字套用顏色，並修正〈Tokimeki〉、日文 motto 與其他歌曲的時間點和分段。
- 加入可收合的日文應援筆記，保留歌曲切換後的設定，並修正應援旗標、圖示顏色、行數與段數顯示。
- 更新劇透歌單的安全返回與查看模式文字，修正服務工作者在發佈後的快取更新。

## [**v1.6.19**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/1479630c5caf6ba1de149bcfb679a21ef19759d6) - [**v1.7.2**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/ffaefea4fac2c2e10669ca0cb6a492149989d8ff)

- 將介面字體改為台灣常見的系統字體，移除不必要的 Pretendard 字體檔，並在中日文與英數字之間補上顯示用半形空白。
- 將應援動作圖片改為 WebM 優先、動畫 WebP 次之、GIF 最後回退，並延後載入公告、VAWS 圖片與歌曲應援素材，減少首次開啟的下載量。
- 修正只有拍手／揮手提示的歌詞資料列不應搶走目前演唱歌詞的同步邏輯。
- 補上韓國原作者致謝，更新台灣場地圖與手機版頁尾排列，並同步 PWA 的版本與離線快取標記。

## [**v1.6.6**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/8973b38ec0fe2611fbb3fbb46b370cc06c744b4a) - [**v1.6.16**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/e0c6e9137424a91c424e48804dcd7632bc1aa126)

- 在頁尾補上原始專案、翻譯作者與回饋入口，統一歌曲資訊與卡拉 OK 說明提示，並修正台灣應援指南的標示。
- 更新主題控制與日文讀音介面，整理假名、羅馬字與合併讀音的文字；抽出可重複使用的歌詞翻譯來源資料。
- 改用日文字型顯示歌曲標題，修正回饋連結、卡拉 OK 陰影與自動捲動控制的樣式。
- 加入場館檢視參考連結，並改善手機版座位連結、Jonetsu 翻譯資料與頁尾連結的排列。

## [**v1.6.1**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/08b17fa5ff4050e702ce88a83053af79f618890e) - [**v1.6.5**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/e3998c87b399a224d051dae01fdf6f3c0a5cf126)

- 縮短歌詞同步提示，將卡拉 OK 來源狀態移入影片資訊區，並穩定 YouTube 播放器的開啟與狀態顯示。
- 修正並替換〈怪獣の花唄〉的中文歌詞翻譯。
- 使用上一首／下一首的曲目圖示改善歌曲導覽。
- 在頁尾加入中文歌詞翻譯來源與作者連結，並調整手機版翻譯署名、頁尾連結與簡潔模式播放控制的排版。

## [**cccc899**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/cccc89922ebdbb10afe57cd16e843cf1e3e0d2a8) - [**v1.6.0**](https://github.com/watain666/Vaundy-Taiwan-2026/commit/9ff8bd36561f08e8564053ef1b3965073c6f33f7)

- 將介面、PWA metadata、公告與演出資訊轉為繁體中文，並將指南從首爾場調整為台北場。
- 加入台北場座位圖，將東京／首爾歌單明確標示為非官方參考。
- 讓拍手、揮手等應援動畫依歌曲 BPM 同步，並修正歌詞圖示的動畫相位。
- 加入日文歌詞的假名 ruby、假名／羅馬字切換，以及日文與繁中歌詞的顯示切換。
- 加入卡拉 OK 逐字進度、可關閉逐字高亮的開關、開源計時歌詞來源與羅馬字模式同步修正。
- 將專案改為 Vite 靜態 PWA，拆分資料、樣式、圖示、儲存與延後載入模組，並建立 GitHub Pages 部署流程。
