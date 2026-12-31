# 網址、分享連結、預覽圖、搜尋頁、打開 App

改到分享、連結預覽、搜尋引擎頁、下載 App 提示、App 連結時讀。共通原則在 `CLAUDE.md`，兩邊有出入時先問使用者。

## 網址

- 網址（使用者定的，2026-12-11）：主要網址是 `https://movietimetw.com`（Cloudflare 買的，接在 `app` 這支 Worker 上，`www.` 也接著），舊的 `app.twmovietime.workers.dev` 一直能用、不強制轉過去（瀏覽器資料分網址存，沒登入的人轉過去會不見收藏和設定）。`SITE_URL`、預覽圖、sitemap 用新網址；資料流程、Mac、備份、部署檢查也都用新網址；評分伺服器是 `https://ratings.movietimetw.com`（使用者同意的，2026-12-30；`worker/wrangler.toml`）。舊的兩個 `workers.dev` 還有舊版 App、沒登入的舊使用者在用，不可以直接關：管理員專區「用量 → 每天的明細」有「舊網址」每天幾個請求，降到很低、也提醒過使用者之後由使用者決定。Google 登入的重新導向網址兩個網域都要登記（`/api/auth/google`）。Apple 登入也是（Services ID `com.movietimetw.web`，`/api/auth/apple`；登記步驟在 `docs/ios-testflight.md`）。
- 安全標頭（使用者同意的，2026-12-31）：不讓別的網站嵌入片刻、一律走 HTTPS（HSTS 先設 7 天，沒問題再加長；瀏覽器會記住，收不回來）、不讓瀏覽器猜檔案類型。寫在兩處要一起改：`web/worker.js` 的 `SAFE`、`build.sh` 產生的 `_headers`。以後要讓別的網站嵌入，先問使用者。

## 分享連結和預覽圖

- 分享連結一律用 `${SITE_URL}/s?…`（參數跟 `/?…` 一樣，App 照舊讀網址參數）：只有 `/s` 經過網頁伺服器，由 `web/og.js` 把那部片、影人、影城、影展片、個人頁的標題、說明、預覽圖寫進首頁開頭；平常開 App 還是直接拿靜態檔，不增加請求量。舊的 `/?…` 連結照常能用，預覽維持共用的 `og.jpg`。
  - 預覽圖由資料流程畫（`tools/og.mjs`，在 `meta.yml` 發佈資料之後，用 Actions 內建的 Chrome＋`playwright-core`，字型用思源黑體），發佈到 `og` 分支（`tools/publish-og.sh`，只留一個提交），網頁伺服器的 `/og/…` 轉送。海報、類別、片長、評分問 App 同一套資料層（`serverPoster`、`movieGenres`、`runtimeLabel`、`serverMeta`），資料沒變不重畫；下檔的片再留 30 天。影人只畫上映中、即將上映電影的導演和演員表前 3 位，照片照人物編號向 TMDB 問一次、記在 `og.json`；其他影人由 `web/og.js` 照影人頁同一份資料（`person`）寫名字和作品，圖用 TMDB 人物照的小圖。
  - 沒有畫圖的片（歷年電影、過去的影展片、片庫從 TMDB 建檔的片）也要有那部片的預覽，圖直接用海報：`web/og.js` 的 `filmPreview` 依序問畫好圖的 → `old/<編號>.json`（`tools/og.mjs` 整理的歷年電影和影展片，海報問 `serverPoster`）→ 片庫（`film-get`）→ 照 IMDb 編號問 TMDB（`genre-tt`）。連結帶了編號就只認那個編號，不用同名的別部片代替。
  - 預覽圖上的字一律用思源黑體，產圖時沒載到字型就要停、不可以用替代字交差（使用者嫌邀請預覽圖的字醜，2026-12）。邀請連結的 `invite-og.jpg` 用 `tools/invite-og.mjs` 產生，重畫後把 `web/og.js` 裡的 `?v=` 加一；網站共用的 `og.jpg` 用 `tools/site-og.mjs` 重拍手機畫面，版本號有三個檔要一起改（寫在程式開頭）。
  - 帶情境的分享連結（使用者定的）：影城單片頁 `?c=影城&d=日期&i=IMDb 編號`（沒有編號才用 `m=片名`），打開先開影城頁再開那部片（`openSharedTimes`），那天過了改開今天並說一聲、那天沒有這部片停在影城頁說一聲；電影頁只選一天（不是今天）時帶 `&d=`；貼文帶發文的人（自己的用短代號 `pc`，別人的用暱稱 `pu`）和貼文編號 `ni`，打開是那位片友的那一則（伺服器確認是這個人發的、還看得到才開；沒帶或對不上就開他這部片最新的一則）（`openSharedNote` → `postPageView`），沒登入也看得到公開帳號公開的那一筆（`web/social.js` 的 `post`），預覽照舊只寫「片友的心得」。
  - 片單（`?l=代號`，使用者定的，2026-12-31）：分享文字一定帶片單名稱，不可以只有網址——自己的「我在片刻整理了片單「…」，共 N 部」、別人的「阿哲 在片刻的片單「…」，共 N 部」。預覽寫名稱、暱稱、幾部、介紹，圖用第一部片的海報；不公開帳號、只有自己看得到、被隱藏、刪掉的一律寫「片友的片單」，不帶名稱和暱稱。不讓搜尋引擎收錄。
  - 個人頁的預覽（使用者定的）：公開帳號寫暱稱、自我介紹和數字，有大頭貼的用大頭貼當圖；不公開帳號只寫暱稱，不帶數字和內容。貼文的連結只寫「片友的心得」，不放心得內容。

## 連結直接打開 App、下載提示、測試邀請

- 連結直接打開 App（使用者要的，2026-12）：手機裝了 App 時，點片刻的連結開 App 裡的同一頁；網站和 App 兩頭都要登記，改一邊要改另一邊。
  - Android：`AndroidManifest.xml` 的 autoVerify＋`/.well-known/assetlinks.json`（`ANDROID_CERTS`，要有 Play 發給手機的簽章）。iOS：`App.entitlements` 的 applinks＋`/.well-known/apple-app-site-association`（`web/worker.js`，團隊代號用 `APNS_TEAM_ID`），App 收到網址由 `web/shim.ts` 的 `appUrlOpen` 轉給 `openAppLink`。新增可以分享的網址路徑時，這兩處都要加；登入回來的網址（`/api/auth/…`、首頁後面帶 #）不可以列進去。
  - App 裡打開的說明頁（關於、隱私權政策、服務條款、刪除帳號），頁面上連回片刻的連結要回到 App（使用者定的，2026-12；`web/pages/app-links.js`、`web/shim.ts` 的 `openUrl`）：iOS 開 `www.` 的那一份（同一個網域裡點連結 iOS 不會跳 App），連結換成 `movietimetw.com/?open=…`（App 端 `openPart`）；Android 也開 `www.` 的那一份，連結換成 `movietimetw.com/s?open=…`（Android App 不收首頁的網址：在瀏覽器登入完會回到首頁，收了登入會斷掉）。新增這類頁面要放 `app-links.js`、加進 `OWN_PAGE`。
  - 上架前的測試邀請（使用者定的，2026-12）：網頁版、主畫面版停在首頁時跳一次「片刻 App 開放測試了」（`testTip`／`testSheet`；手機是底部面板、電腦是帶 QR Code 的視窗），按「看怎麼安裝」到 `/test/`。第一次用的那一天、從連結或通知進來的、有別的視窗或示範時不跳；收起來 14 天後再問一次，最多兩次。設定「支援與關於」有「測試片刻 App」。開關是 `src/stores.ts` 的 `TESTING`，那個系統正式上架就自動停止。
    - Android 加入測試後要等 Google 生效，沒有通知也查不到：`/test/` 按「加入測試」時記在這台裝置（`ms:apptest`），3 小時後首頁出現「應該可以安裝了」（`testBar`），直到按 ✕、「裝好了」（Android App 改成獨立的 App 後，網頁認不出裝好了沒）。不另外推播。
  - 沒裝的人在網頁最上面看到「下載 App」：上架了沒只看 `src/stores.ts`，沒上架就不出現。iPhone 的 Safari 用系統自己的橫幅（`apple-itunes-app`，`build.sh` 放），其他瀏覽器用 `storeBar`（首頁和從連結進來的第一頁，按掉 30 天內不再出現）；出現時不放「加到主畫面」那一條。App 裡、主畫面版、電腦不顯示。

## 搜尋頁

- 搜尋頁（使用者定的，2026-12）：給搜尋引擎讀的網頁，每部上映中、即將上映的片（認得出 IMDb 編號的）和每間影城各一頁（`/movie/tt…`、`/cinema/代號`），加上 `/movies`、`/movies/soon`、`/cinemas`。由資料流程先做好（`tools/pages.mjs`，在 `meta.yml`，發佈到 `pages` 分支；`tools/publish-pages.sh`），網頁伺服器只轉送（`web/pages.js`），不查資料庫；App 的畫面不經過這裡。
  - 不列幾點幾分；不放片友的貼文、暱稱、照片；不標星等的結構化資料；影城和特殊廳只用各影城官網讀到的場次（`showtimes.json`、`official.json`），不用場次通整理的（使用者說先擱置），簡介也不用場次通的。
  - 海報、類別、片長、評分問 App 同一套資料層。網址不變：即將上映 → 上映中 → 已下檔都是同一頁；即將上映的片不見了（改期）標 `noindex`。新增這種頁面要進 `/sitemap-pages.xml`。
  - 分享連結（`/s?…`）的正式網址（canonical）指到那部片、那間影城的頁面。從這裡按進 App 的網址帶 `sp=1`，計次 `spage`。
