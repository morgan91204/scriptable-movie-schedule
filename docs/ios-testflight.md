# iOS App：TestFlight 測試版

做法照 `docs/app-store-plan.md`：`ios-app/` 是一個 Capacitor 專案，把網頁版（`web/public/` 的首頁和 `app.js`）打包進 App，在 App 裡的網頁畫面執行；資料照舊向 `https://movietimetw.com` 拿。編譯、簽署、上傳都在 GitHub Actions 的 Mac 機器做（工作流程「iOS App」，`.github/workflows/ios-app.yml`）。

- App 代號（Bundle ID）：`com.movietimetw.app`（跟 Android 版同一個）。
- 推到 `main` 或 `wip/**` 且動到 `ios-app/` 會自動編譯一次、在模擬器打開截圖（發佈到 `ios-shots` 分支），**不會上傳**。
- 要上傳到 TestFlight：Actions → iOS App → Run workflow，勾「上傳到 TestFlight」。這個按鈕要等這支工作流程合併到 `main` 之後才會出現（GitHub 的規定）；出現後可以選要用哪個分支建置。

## 第一次要設定的（只做一次）

### 1. 登記 App 代號
[Certificates, Identifiers & Profiles → Identifiers](https://developer.apple.com/account/resources/identifiers/list) → ＋ → App IDs → App：

- Description：`Pianke`（只能用英數）
- Bundle ID：選 Explicit，填 `com.movietimetw.app`
- Capabilities 先都不用勾（之後做「用 Apple 登入」、推播時再開）

### 2. 在 App Store Connect 建立 App
[App Store Connect → App](https://appstoreconnect.apple.com/apps) → ＋ → 新增 App：

- 平台：iOS
- 名稱：`片刻－電影場次・評分`（被用掉就換一個，之後可以改）
- 主要語言：繁體中文
- 套件識別碼：選剛剛登記的 `com.movietimetw.app`
- SKU：`pianke-ios`（自己看的代號，不公開）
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

### 5. 上傳、安裝
1. Actions → iOS App → Run workflow → 勾「上傳到 TestFlight」→ Run。
   - 如果簽署那一步失敗、訊息提到 team has no devices：到 [Devices](https://developer.apple.com/account/resources/devices/list) 登記一台自己的 iPhone（UDID 在 Finder／iTunes 接上手機時點序號那一行可以看到），再跑一次。
2. 跑完後等 Apple 處理（約 10～30 分鐘），App Store Connect → 你的 App → TestFlight 會出現這個建置。
3. TestFlight → 內部測試 → ＋ 建立群組，把自己（和最多 100 位有 App Store Connect 帳號的人）加進去；內部測試不用審核。
4. iPhone 裝 [TestFlight](https://apps.apple.com/app/testflight/id899247664)，用同一個 Apple 帳號登入就看得到「片刻」。

要給沒有 App Store Connect 帳號的朋友試（外部測試，最多 10,000 人），第一個建置要先過 Apple 的 Beta 審核（通常一天內）。

## 這一版能做什麼、還不能做什麼

可以：查場次、電影、影城、影展、票房、評分、收藏、匿名評分、看貼文、定位找附近影城、分享連結和圖卡（走系統分享選單）、加入行事曆（會跳到 Safari 的加入畫面）。

還不行（第 2 階段接著做）：

- **登入**：Google 不讓 App 裡的網頁直接登入，要改用系統登入視窗；App Store 規定有第三方登入就要同時提供一種重視隱私的登入方式（一般就是「用 Apple 登入」）。現在按登入只會說明還在準備中。
- **通知**：網頁推播在 App 裡不能用，要改接 Apple 推播（APNs）。
- 下載檔案（匯出 CSV）在 App 裡沒有反應，要改成走分享選單。
- 從 `movietimetw.com/s?…` 連結直接開 App（通用連結）。

## 更新 App 裡的網頁

網頁程式打包在 App 裡：網站更新後，App 要重新上傳一版才會跟著更新（第 2 階段會做「打開時自動換成新版網頁程式」）。`ios-app/prepare.mjs` 每次建置都從 `web/public/` 拿最新的。

## 專案怎麼改

- `ios-app/ios/` 是 Capacitor 產生後再調整過的 Xcode 專案（圖示、啟動畫面、`Info.plist` 的權限說明、`PrivacyInfo.xcprivacy`），直接改、照常提交。
- 網頁端認 App 的旗標是 `window.__shell`（`web/shim.ts`：有設 `__API_BASE` 而且網址是 `capacitor://localhost`）。
- 舊的 `ios/`（SwiftUI 版）和它的工作流程（「iOS 編譯與測試」、「（舊）SwiftUI 版上傳 TestFlight」）不再使用，留著參考。
