# 上架 App Store 規劃

方向：**不重寫**，用原生殼（Capacitor）把網頁版包起來，同一份程式給網頁版和 App；只有登入、推播、行事曆、分享這類跟系統有關的地方換成原生的。平台判斷只放在 `web/shim.ts`。

## 已決定（2026-12-11，使用者定的）

1. 開發者帳號用**個人**身分（App Store 賣家顯示本名）。
2. **先換自己的網域再上架**。
3. App 名稱用「**片刻**」，App Store 上的名稱和副標題補上用途（見下）。
4. **先只做 iPhone**（iPad 用相容模式，但送審前要在 iPad 上看過不跑版）。
5. 第一版**不做**主畫面小工具。
6. **Android 也上架**（2026-12-11 加的）：用 TWA（Google 官方把網站包成 App 的做法，推播、登入、分享照網頁版），先開始，讓 Google Play 個人帳號規定的「12 位測試者連續 14 天封閉測試」跟 iOS 開發同時跑。
7. iOS 在 **GitHub Actions 的 Mac 機器**編譯、上傳 TestFlight，不動站長的 Mac Mini。

## 已完成（第 1 階段）

- 伺服器網址改成一個設定：殼的首頁先設 `window.__API_BASE`（正式站網址），`web/shim.ts` 把 `/api/`、`/img/`、`/og/`、`/version.json`、`/s` 改打那裡；網頁版不設，照舊打自己。
- 伺服器只對 App 的來源（`capacitor://localhost`、`https://localhost`）開放跨網域（`web/worker.js` 的 `corsOf`）。
- 評分來源可以單獨不顯示：殼設 `window.__HIDE_RATINGS`（`core.rateShown`），網頁版不受影響。
- 封鎖使用者、關於頁 TMDB 標誌、服務條款的零容忍與 24 小時內處理檢舉。
- 第 2 階段開始（2026-12-15）：`ios-app/`（Capacitor 殼）可以編譯、上傳 TestFlight，設定步驟在 `docs/ios-testflight.md`；網頁端用 `window.__shell` 認 App（不提醒加到主畫面、不檢查新版、登入和通知先說明還在準備中）。App 代號 `com.movietimetw.app`。
- 通知（2026-12-15）：App 用 Capacitor 的推播外掛拿 Apple 的裝置代號，當成「推送位址」（`https://api.push.apple.com/3/device/<代號>`）交給同一個 `/api/push/subscribe`；伺服器看到這種位址改用 Apple 推播送（`web/push.js` 的 `apnsSend`，金鑰 `APNS_KEY_P8`／`APNS_KEY_ID`／`APNS_TEAM_ID` 用 `set-apns-key.yml` 設定），其他（種類、勿擾、夜間不發、失效處理）跟網頁推播同一套。定位改走原生外掛。
- 登入（2026-12-23）：App 可以用 Apple、Google 登入，兩種可以手動連結到同一個帳號（使用者定的：另一種已經有自己的紀錄就擋下來，不自動合併）。還沒做：網頁版的「用 Apple 登入」（正式上架前完成，使用者定的）。

## App Store 上的名稱

主畫面圖示底下只顯示「片刻」；App Store 的名稱（最多 30 字）和副標題（最多 30 字）會出現在搜尋結果，用來說清楚用途：

- 名稱：`片刻－電影場次・評分`
- 副標題：`查場次、看影展、寫影評、記錄特典`
- 關鍵字（100 字元）：用一般詞（電影、場次、時刻表、影城、IMAX、評分、影評、特典、票房、影展…），**不放影城或其他 App 的品牌名**（審核規定不能用別人的商標當關鍵字）。

## 階段

### 0. 決定與申請（使用者）
- 買網域、綁到 Cloudflare（之後換 `SITE_URL`、Google 登入網址、舊網域永久轉址）。
- 申請 Apple 開發者帳號（個人）。
- App Store Connect 預留名稱、識別碼。

### 1. 網頁版先改成「可以被包」（網頁版也一起上線）
- 伺服器網址改成一個設定（`API_BASE`），伺服器開放 App 來源跨網域呼叫。
- 封鎖使用者（App Store 對社群內容的要求）。
- 用 Apple 登入（有 Google 登入就必須提供）。
- 服務條款補「對不當內容零容忍、怎麼處理」；隱私權政策補 App 版。
- 「關於」頁放 TMDB 標誌和聲明。
- 評分來源可以單獨關掉（萬一審核要求，App 版不顯示 IMDb／爛番茄，不影響網頁版）。

### 2. 原生殼（Capacitor）
- 登入：系統登入視窗（Google）＋原生「用 Apple 登入」。
- 推播：Apple 推播（APNs），`web/push.js` 多一種發送方式，夜間規則照舊。
- 行事曆直接寫入、原生分享面板、外部連結用 App 內瀏覽器。
- 登入憑證存鑰匙圈；通用連結（`/s/…` 直接開 App）。
- `app.js` 打包在 App 裡，打開時檢查伺服器有沒有新版、下載後下次生效（只改網頁程式不用重新送審）。

### 3. 測試
- iPhone 375／390／393／430／440 寬、iPad 相容模式、深色模式、沒網路、背景回來、登入過期、推播、通用連結。
- GitHub Actions 的 Mac 機器自動建置、上傳 TestFlight；先給自己和幾位朋友試 1–2 週。

### 4. 上架素材與送審
- 6.9 吋 iPhone 截圖（已產生：`docs/app-store/screens/`，`tools/promo.mjs`）、介紹文案（照 CLAUDE.md 用詞）。
- App 隱私照實填（帳號 email、使用者內容、匿名代號；不追蹤、不用於廣告），更新 `PrivacyInfo.xcprivacy`。
- 年齡分級約 12+／13+；只用 HTTPS，加密出口申報免申報。
- 給審核員：測試帳號、資料來源說明、檢舉與封鎖的位置。

## 上架後
- 只改網頁程式的，App 下次打開自動更新；動到原生（新權限、新外掛）才重新送審。
- 當機與效能只看 Apple 自己的報告，不接第三方追蹤。
- 舊的 `ios/` SwiftUI 版不再延續，留著參考。

> 2026-12-24 起 Android 改成跟 iOS 一樣的獨立 App（Capacitor），下面 TWA 的做法已經不用；現在的做法見 docs/rules/app-shell.md「手機 App 是網頁版的外殼」和 `docs/play-store/push.md`。

## Android 版（2026-12-11 開始）

- 做法：`android/` 是一個很小的 Android 專案，用 Google 的 androidbrowserhelper（Trusted Web Activity）開 `https://movietimetw.com/`。畫面、登入、推播、分享都是網頁版那一份，網站更新 App 就跟著更新，不用重新上架。
- App 代號：`com.movietimetw.app`。圖示、啟動畫面從 `web/public/icon-512.png` 產生。
- 建置：GitHub Actions「Android 版」（`.github/workflows/android.yml`），推到 `main` 或 `wip/**` 且動到 `android/` 才跑；產出 `.aab`（上傳 Google Play）和 `.apk`（直接裝到手機試），在那次執行的 Artifacts 下載。
- 簽名：上傳金鑰在 Actions secret（`ANDROID_KEYSTORE_B64`、`ANDROID_KEY_PASS`）；Google Play 會再用自己的金鑰簽一次（Play 應用程式簽署），上傳金鑰遺失可以向 Google 申請重設。
- 網站那一頭：`/.well-known/assetlinks.json`（`web/worker.js` 的 `ANDROID_CERTS`）。上架後要把 Play Console「應用程式完整性」裡的「應用程式簽署金鑰 SHA-256」補進 `ANDROID_CERTS`，不然從 Play 裝的 App 上面會出現網址列。
- 網頁端用 `document.referrer`（`android-app://com.movietimetw.app`）認出是 App 裡開的（`web/shim.ts` 的 `__twa`），App 裡不提醒「加到主畫面」。
- 還要做：Play Console 的商店資訊（簡介、截圖、宣傳圖 1024×500）、內容分級問卷、資料安全表單、帳號刪除網址；12 位測試者連續 14 天的封閉測試。
