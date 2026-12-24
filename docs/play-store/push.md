# Android App 的通知：設定 Google 推播（Firebase）

Android App 的通知走 Google 的推播服務。要做一次設定，全部免費、不用綁信用卡。
兩份檔案只貼進 GitHub 的 Secrets，不要貼到別的地方（包括跟 Claude 的對話）；貼完把下載的檔案刪掉。

## 1. 建立 Firebase 專案、加入 App

1. 打開 https://console.firebase.google.com/ ，用 Play 開發者帳號同一個 Google 帳號登入 →「建立專案」（Create a project）。
2. 名稱填 `movietimetw`。問要不要開 **Google Analytics 時關掉**（片刻不用使用分析）→ 建立。
3. 專案首頁按 **Android 圖示**（新增應用程式）：
   - 套件名稱填 `com.movietimetw.app`（要一模一樣），其他留空 →「註冊應用程式」。
   - 按「**下載 google-services.json**」。後面的步驟都按「下一步」跳過。

## 2. 下載送通知用的金鑰

1. 左上角齒輪 →「**專案設定**」→「**服務帳戶**」分頁。
2. 按「**產生新的私密金鑰**」→「產生金鑰」，會下載另一個 `.json`。

## 3. 貼進 GitHub

打開 https://github.com/morgan91204/scriptable-movie-schedule/settings/secrets/actions ，按「New repository secret」兩次（用記事本打開檔案，整份內容貼上）：

| Name | 貼什麼 |
| --- | --- |
| `GOOGLE_SERVICES_JSON` | 第 1 步下載的 `google-services.json` |
| `FCM_SERVICE_ACCOUNT_JSON` | 第 2 步下載的金鑰 |

## 4. 之後由 Claude 做

1. 執行「把 Google 推播金鑰交給網頁版伺服器」（`set-fcm-key.yml`）：先向 Google 試一次金鑰能不能用，再存成 Cloudflare 的加密設定 `FCM_SA`。
2. 執行「Android 版」（`android.yml`）並勾「送到 Google Play」。沒有 `GOOGLE_SERVICES_JSON` 的話會停下來、不上傳，免得測試的人收不到通知。

## 程式在哪裡

- 伺服器送出：`web/push.js` 的 `fcmSend`（只送資料；測試 `test/fcm.mjs`）。
- App 顯示：`android/app/src/main/java/com/movietimetw/app/Notes.java`（三種類別：電影通知、社群通知、片刻公告）。
