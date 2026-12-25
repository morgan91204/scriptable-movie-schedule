# iOS App：TestFlight 測試版

做法照 `docs/app-store-plan.md`：`ios-app/` 是一個 Capacitor 專案，把網頁版（`web/public/` 的首頁和 `app.js`）打包進 App，在 App 裡的網頁畫面執行；資料照舊向 `https://movietimetw.com` 拿。編譯、簽署、上傳都在 GitHub Actions 的 Mac 機器做（工作流程「iOS App」，`.github/workflows/ios-app.yml`）。

- App 代號（Bundle ID）：`com.movietimetw.app`（跟 Android 版同一個）。
- 推到 `main` 或 `wip/**` 且動到 `ios-app/` 會自動編譯一次、在模擬器打開截圖（發佈到 `ios-shots` 分支），**不會上傳**。
- 要上傳到 TestFlight：Actions → iOS App → Run workflow，勾「上傳到 TestFlight」。這個按鈕要等這支工作流程合併到 `main` 之後才會出現（GitHub 的規定）；出現後可以選要用哪個分支建置。

## 第一次要設定的（只做一次）

### 1. 登記 App 代號
[Certificates, Identifiers & Profiles → Identifiers](https://developer.apple.com/account/resources/identifiers/list) → ＋ → App IDs → App：

- Description：`Movie Time TW`（只能用英數）
- Bundle ID：選 Explicit，填 `com.movietimetw.app`
- Capabilities 勾 **Push Notifications**（通知要用；Broadcast Capability 不用勾）和 **Sign In with Apple**（「用 Apple 登入」要用，沒勾的話簽署會失敗；有 Edit／Configure 的話選 Enable as a primary App ID，通知網址留空）。定位、相機不用在這裡開。已經登記過、當時沒勾的：在 Identifiers 點開它，勾起來按 Save。

### 2. 在 App Store Connect 建立 App
[App Store Connect → App](https://appstoreconnect.apple.com/apps) → ＋ → 新增 App：

- 平台：iOS
- 名稱：`片刻－電影場次・評分`（被用掉就換一個，之後可以改）
- 主要語言：繁體中文
- 套件識別碼：選剛剛登記的 `com.movietimetw.app`
- SKU：`movietimetw-ios`（自己看的代號，不公開）
- 使用者存取權限：完整存取權限

### 3. 建立上傳用的金鑰
[App Store Connect → 使用者與存取權限 → 整合 → App Store Connect API](https://appstoreconnect.apple.com/access/integrations/api) → 團隊金鑰 → ＋：

- 名稱：`GitHub Actions`
- 存取權限：**管理**（Admin；要能自動建立簽署憑證，權限較低的金鑰會簽署失敗）
- 建立後下載 `.p8` 檔（**只能下載一次**），記下「金鑰 ID」和頁面上方的「Issuer ID」

Team ID 在 [developer.apple.com/account](https://developer.apple.com/account) → 會員資格詳細資訊 →「團隊 ID」（10 碼英數）。

### 4. 存到 GitHub
repo 的 Settings → Secrets and variables → Actions → New repository secret，存四筆（只貼在這裡，不要貼到聊天或其他地方）：

| 名稱 | 內容 |
|---|---|
| `ASC_KEY_ID` | 金鑰 ID |
| `ASC_ISSUER_ID` | Issuer ID |
| `ASC_KEY_P8` | `.p8` 檔用文字編輯器打開後的全文（含 `-----BEGIN PRIVATE KEY-----` 那幾行） |
| `APPLE_TEAM_ID` | 團隊 ID |

### 5. 通知、Apple 登入用的金鑰
App 的通知由片刻的伺服器直接交給 Apple 推播，需要另一把金鑰（跟第 3 步上傳用的不是同一把）：

1. [Certificates, Identifiers & Profiles → Keys](https://developer.apple.com/account/resources/authkeys/list) → ＋
   - Key Name：`Movie Time TW APNs`
   - 勾 **Apple Push Notifications service (APNs)**；有 Configure 的話，Environment 選 Sandbox & Production、Key Restriction 選 Team Scoped
   - 同一把再勾 **Sign In with Apple** → Configure → Primary App ID 選 `com.movietimetw.app`（刪除帳號時要用它向 Apple 撤銷授權，App Store 的規定）
   - Continue → Register → 下載 `.p8`（**只能下載一次**），記下 Key ID（10 碼）
2. 在 GitHub 的 Secrets 再存兩筆（`APPLE_TEAM_ID` 第 4 步已經存過，共用）：

| 名稱 | 內容 |
|---|---|
| `APNS_KEY_P8` | 這把 `.p8` 檔的全文 |
| `APNS_KEY_ID` | 這把金鑰的 Key ID |

3. Actions →「把 Apple 推播金鑰交給網頁版伺服器」→ Run workflow（這支流程合併到 `main` 之後才會出現）。它會先向 Apple 試一次這把金鑰收不收，再存到伺服器；金鑰不會顯示在紀錄裡。

沒做這一步：App 裡可以按「開啟通知」，但伺服器送不出去（測試通知會失敗）；登入照常能用，但刪除帳號時不會向 Apple 撤銷授權（**正式上架前一定要做**；做好之前用 Apple 登入過的人，要再登入一次才撤銷得到）。

伺服器只送 Apple 的正式推播環境：TestFlight 和 App Store 裝的 App 收得到；從 Xcode 直接裝到手機的開發版用的是另一個環境，收不到。

### 6. 上傳、安裝
1. Actions → iOS App → Run workflow → 勾「上傳到 TestFlight」→ Run。同一個提交剛在這支流程測過、全部通過的，可以再勾「跳過模擬器測試」，約省 15 分鐘；沒測過的會自己停下來，不會上傳。
   - 如果簽署那一步失敗、訊息提到 team has no devices：到 [Devices](https://developer.apple.com/account/resources/devices/list) 登記一台自己的 iPhone（UDID 在 Finder／iTunes 接上手機時點序號那一行可以看到），再跑一次。
2. 跑完後等 Apple 處理（約 10～30 分鐘），App Store Connect → 你的 App → TestFlight 會出現這個建置。
3. TestFlight → 內部測試 → ＋ 建立群組，把自己（和最多 100 位有 App Store Connect 帳號的人）加進去；內部測試不用審核。
4. iPhone 裝 [TestFlight](https://apps.apple.com/app/testflight/id899247664)，用同一個 Apple 帳號登入就看得到「片刻」。

要給沒有 App Store Connect 帳號的朋友試（外部測試，最多 10,000 人），第一個建置要先過 Apple 的 Beta 審核（通常一天內）。

## 這一版能做什麼、還不能做什麼

可以：通知（Apple 推播；收藏電影、每週新片、站長公告、回覆和追蹤）、登入（用 Apple、用 Google，可以把兩種連結到同一個帳號）、查場次、電影、影城、影展、票房、評分、收藏、匿名評分、看貼文、定位找附近影城（系統原生的位置詢問）、分享連結和圖卡（走系統分享選單）、加入行事曆（iOS 17 起跳出系統的「新增行程」畫面，`CalendarPlugin.swift`，不用權限；iOS 16 會跳到 Safari 的加入畫面）。

還不行（第 2 階段接著做）：

- 目前沒有已知的缺項。App 裡不能用下載連結（WKWebView 不處理）：要給使用者檔案時走分享選單（`web/shim.ts` 的 `sendFile`、`sendImage`）。

## 更新 App 裡的網頁

只改網頁程式的，不用重新上傳：在管理員專區按「手機 App 換新版」（見 `docs/app-live.md`）。改到原生（`ios-app/ios/`）的才要上傳新的一版。`ios-app/prepare.mjs` 每次建置都從 `web/public/` 拿最新的，當成 App 內建的那一份。

## 專案怎麼改

- `ios-app/ios/` 是 Capacitor 產生後再調整過的 Xcode 專案（圖示、啟動畫面、`Info.plist` 的權限說明、`PrivacyInfo.xcprivacy`），直接改、照常提交。
- 網頁端認 App 的旗標是 `window.__shell`（`web/shim.ts`：有設 `__API_BASE` 而且網址是 `capacitor://localhost`）。
- 舊的 `ios/`（SwiftUI 版）和它的工作流程（「iOS 編譯與測試」、「（舊）SwiftUI 版上傳 TestFlight」）不再使用，留著參考。
- 登入：原生那一端是 `SignInPlugin.swift`（系統登入視窗、用 Apple 登入），只負責拿身分憑證；驗證、帳號連結在 `web/push.js` 的 `identity`／`link`／`unlink`。Google 登入完由 `/api/auth/google`（`state=app`）用自訂網址 `com.movietimetw.app:/auth` 交回 App。

## 網頁版的「用 Apple 登入」要登記什麼（一次就好）

網頁版不能直接用 App 的代號登入，要另外登記一個 Services ID，掛在 App 底下（同一個人在 App 和網頁版才會是同一個帳號）。不用新的金鑰。

1. 打開 https://developer.apple.com/account/resources/identifiers/list/serviceId ，按 **＋** → 選 **Services IDs** → Continue。
2. Description 填 `Movie Time TW Web`（使用者登入時可能看得到），Identifier 填 `com.movietimetw.web`（要跟 `web/push.js`、`web/shim.ts` 的 `APPLE_WEB_ID` 一樣）→ Continue → Register。
3. 回到清單點剛建好的那一筆，勾 **Sign In with Apple** → **Configure**。
4. Primary App ID 選 `com.movietimetw.app` 那一個。
5. Domains and Subdomains 填 `movietimetw.com,www.movietimetw.com,app.twmovietime.workers.dev`。
6. Return URLs 填 `https://movietimetw.com/api/auth/apple,https://www.movietimetw.com/api/auth/apple,https://app.twmovietime.workers.dev/api/auth/apple`。
7. Next → Done → Continue → **Save**（最後這一下沒按就不會存）。

## 點連結直接打開 App、下載提示

- 點 `movietimetw.com` 的分享連結會打開 App：App 那一頭是 `App.entitlements` 的 Associated Domains，網站那一頭是 `/.well-known/apple-app-site-association`。自動簽署通常會自己把這個能力加到 App ID；上傳流程如果說缺少權限，到 [Identifiers](https://developer.apple.com/account/resources/identifiers/list) → `com.movietimetw.app` 勾 **Associated Domains** → Save，再上傳一次。
- App Store 正式上架後：App Store Connect → App 資訊 →「Apple ID」（一串數字），填進 `src/stores.ts` 的 `ios`；Google Play 正式版上架後把 `play` 改成 `true`。推上 `main` 後手機網頁就會出現下載提示。
