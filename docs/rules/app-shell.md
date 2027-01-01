# 手機 App 外殼、換新版、登入

改到 ios-app、android、web/shim.ts 的外殼部分、換新版、登入時讀。共通原則在 `CLAUDE.md`，兩邊有出入時先問使用者。

## 手機 App

- 手機 App 是網頁版的外殼，不另外寫功能：iOS（`ios-app/`）和 Android（`android/`，2026-12-24 從 TWA 改過來，使用者要的）都是 Capacitor，把 `web/public/` 打包進去（同一支 `ios-app/prepare.mjs`），改到原生的才要重新上傳一版 App（只改網頁程式的見下一點；iOS `docs/ios-testflight.md`；Android 手動執行 `android.yml` 並勾「送到 Google Play」，會先過模擬器測試 `android/test/run.mjs`）。`ios/` 是暫停開發的原生版。只跟外殼有關的判斷放 `web/shim.ts`：`__shell` = 兩種 App、`__droid` = Android App；`__twa` 是還沒更新的舊版 Android App，新程式一律問 `inDroid()`（`src/main.tsx`）。
  - App 自己換新版網頁程式（使用者定的，2026-12-25）：每天清晨 5 點自動放一次（使用者定的，2026-12-25）：App 用到的程式有變、而且在網站上跑滿 6 小時才放（`tools/live-auto.mjs`，測試 `test/live-auto.mjs`），沒成功早上 8 點通知管理員；管理員專區「手機 App」可以暫停、手動放、收回，收回時自動放出一起暫停。App 打開時在背景下載有變的檔、核對指紋，下次打開才換上，或使用者按「現在換」；換上後 20 秒沒畫出來（`web/shim.ts` 的 `liveReady` 沒有回報）就退回上一版、不再裝那一版。說明 `docs/app-live.md`。
    - 規則在 `LiveCore.java`（Android）、`LiveCore.swift`（iOS），改一邊要改另一邊，兩邊跑同一份 `test/live.mjs`；`test/live-boot.mjs` 是放出前一定跑的檢查。
    - 網頁程式用到新的原生功能時，沒有那個外掛也要能用（`capPlugin` 拿不到就走原本的做法）；真的非有不可才把 `LEVEL`／`level` 和 `ios-app/live-need.json` 一起加一，這樣舊的 App 就不會換到。
    - 測試版不自動換（使用者定的，2027-01-01）：從 `wip/` 分支建的 App，內建的 `live.json` 帶 `hold`（建置時 `LIVE_HOLD=1`，`ios-app/prepare.mjs`），`LiveCore` 看到就不問、不下載。原因：測試版裡有正式站還沒有的功能，正式站一放出比較新的程式就會把它換掉。帶 `hold` 的清單不可以放出（`tools/live-release.mjs` 會擋）。
    - Apple 規定（審核規範 2.5.2、開發者合約的 Executable Code 一節）：下載的網頁程式不可以改變 App 的主要用途。修正、調整用這個放；大的新功能送商店審核。
    - 進度（`.lv`，浮在頁籤列上方）：0.3 秒內下載完不顯示、下載失敗不出聲、沒有頁籤列的頁和示範時不出現。
  - Google Play 的兩個測試軌（使用者要的，2027-01-01）：封閉測試＝`main` 的正式版，內部測試＝有還沒上線的 `wip/` 測試版時放測試版。`main` 送版不可以蓋掉還沒合併的測試版，由 `tools/play-tracks.mjs` 判斷（測試 `test/play-tracks.mjs`）。使用者說「兩個都推到最新」而內部測試上有測試版時，先說明測試中的功能會消失，再問要不要換。查審核進度：執行 `play-status.yml`。
  - iPhone App 底部的頁籤列是系統的 `UITabBar`（iOS 26 以上；`GlassTabsPlugin.swift`，使用者選的，2026-12）：網頁那一條照舊畫、只是變透明（`html.ntab`），系統那一條照它的狀態顯示、被別的東西蓋住就收起來（`web/shim.ts` 的 `__ntab` 那一段）。網頁的 `.tabbar` 不可以拿掉或改成不佔位置。測試 `test/ntab.mjs`、模擬器實際點的 `ios-app/uitest`。
  - Android 自己寫的外掛在 `android/app/src/main/java/`，名稱、方法跟 iOS 的一樣，網頁那一端共用同一段。通知由 App 自己顯示（`Notes.java`：電影通知、社群通知、片刻公告三類；伺服器 `fcmSend`／`fcmChannel`，新增通知的 `tag` 時看一下會分到哪一類），走 Google 推播，設定步驟 `docs/play-store/push.md`。分享、存圖用 `ShareOut`（WebView 沒有 `navigator.share`、不能下載檔案）；返回鍵由 `web/shim.ts` 的 `backButton` 處理，新增蓋在畫面上的東西時要讓它收得起來。整頁照舊捲（不加 `html.boxed`）。
  - 登入：Google、Apple 都在瀏覽器分頁裡登入（`state=droid`），伺服器用指名給片刻的 `intent:` 網址交回（`web/worker.js` 的 `DROID_JS`），不可以改成一般的自訂網址（別的 App 接得到）。
  - 舊版的資料（收藏、設定、草稿、登入）留在手機的瀏覽器裡：第一次打開新版時問一次要不要帶過來（`web/shim.ts` 的 `movePage`、`MovePlugin.java`），要帶哪些列在 `MOVE_KEYS`。桌面圖示的入口名稱 `com.google.androidbrowserhelper.trusted.LauncherActivity` 不可以改，改了已經放在桌面的圖示會失效。

## 換新版（網頁）

- 換新版（使用者定的）：不在打字、有沒送出的字、跳出確認框時重新載入，等離開那一頁再換；換的時候記下頁籤＋頁面（每種頁面在畫面裡設 `pageRoute`，格式跟分享連結參數一樣，由 `openBack` 用 `openShared` 開回去）、捲動位置、輸入框的字，重新載入後還原（`web/shim.ts` 的 `reloadKeep`／`__afterRender`，10 分鐘內有效）。新增可以從連結打開的頁面時一起設 `pageRoute`；設不了的頁面重新載入後回到那個頁籤的第一頁。手機上的資料快取只有 `CACHE_FORMAT`（`web/shim.ts`）改了才整批清：改了快取資料的格式（欄位、意思）時，把它改成當天日期。資料快取 2 萬字以上的放 IndexedDB（`ms-cache`，開機時由 `__cacheReady` 整批讀進記憶體，App 照舊同步讀寫），小的留在 localStorage：iPhone 的 localStorage 只放得下約 260 萬字，大份的資料放不進去（2026-12）。新增快取一律經過 `platform().cacheGet／cacheSet`，不要直接寫 localStorage。

## 用手機登入電腦

- 用手機登入電腦（使用者同意的，2026-12-28）：電腦的登入頁顯示 QR Code（`/s?ql=8 個數字`），已經登入的手機用相機掃、選電腦上顯示的兩位數字、按「登入」，電腦就登入同一個帳號；掃不了的在手機「同步與登出 → 登入電腦」輸入代碼（iPhone 主畫面版掃了會開 Safari，登入狀態不通）。規則在 `web/pair.js`、`web/push.js` 的 `/sync/qr-…`，畫面在 `src/main.tsx` 的 `qrBox`（電腦）、`qrOkView`／`qrTypeView`（手機）；測試 `test/qr-login.mjs`、`test/qr-login-page.mjs`。
  - 防騙：代碼 2 分鐘失效、只能用一次、只放記憶體；QR Code 裡不放憑證；一定要在手機上同意、數字選錯就作廢。這幾項不可以拿掉。
  - 這樣登入的電腦（登入憑證記 `qr: 1`）不能改登入方式、不能再同意別台。
  - 管理員權限預設不給；管理員在手機的同意畫面打開「電腦也可以用管理員專區」才給（使用者定的，2026-12-31）：開關只有管理員看得到、每次都從關開始，12 小時後失效（`admTill`），帳號還登入著；被移出管理員名單就立刻失效。這種電腦不能增減管理員名單（不然被騙一次，對方加了自己就永遠有權限）。判斷權限一律問 `adminSess`，不直接看 `adm`。
  - App 裡和手機、平板的登入頁不放 QR Code；過期不自動換新的（省請求）。
  - 「登出其他裝置」（`out-others`）：這個帳號其他的登入憑證全部作廢、推播解開，這一台留著。
