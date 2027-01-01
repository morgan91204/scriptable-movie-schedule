# 自動上傳到 Google Play 內部測試

設定好之後：Android 的程式推上 `main`（或在 Actions 手動執行「Android 版」），建置成功就把**同一版**自動送到 **內部測試**和**封閉測試**（Closed testing - Alpha，API 名稱 `alpha`），不用再下載 `.aab` 手動上傳。
- 內部測試不用審核，馬上可以裝；封閉測試要等 Google 審核（更新通常比第一次快）。
- 加入內部測試的人只拿得到內部測試那一版，就算也在封閉測試的名單裡（Google 的規則）。**一般朋友請加封閉測試，內部測試只放要先試新功能的人。**
- `wip/...` 分支推上去只建置、不上傳；手動執行並勾上傳時只送**內部測試**，不送封閉測試（還沒上線的功能先自己測；使用者定的，2027-01-01）。正式版一律手動。
- 內部測試上還放著沒合併的測試版時，`main` 送版只送封閉測試，不會蓋掉它（`tools/play-tracks.mjs`；2027-01-01 影集測試版被蓋掉過）。合併進 `main` 之後的下一版就恢復兩個都送；要提早換掉，手動執行時勾「也換成這一版」。

只要設定一次。金鑰只存在 GitHub 的 secret，不要貼到任何地方（包括跟 Claude 的對話）。

## 1. 建 Google Cloud 專案、開 API

1. 打開 https://console.cloud.google.com/ ，用 Play 開發者帳號同一個 Google 帳號登入。
2. 上方「選取專案」→「新增專案」，名稱填 `pianke-play`，建立。
3. 確認上方選的是這個專案，到 https://console.cloud.google.com/apis/library/androidpublisher.googleapis.com
   （Google Play Android Developer API），按「**啟用**」。

## 2. 建服務帳戶、下載金鑰

1. 到「IAM 與管理 → **服務帳戶**」→「**建立服務帳戶**」。
2. 名稱填 `play-upload`，按「建立並繼續」。「授予這個服務帳戶專案存取權」**不用選角色**，直接按「繼續」→「完成」。
3. 記下這個服務帳戶的電子郵件（長得像 `play-upload@pianke-play.iam.gserviceaccount.com`）。
4. 點進這個服務帳戶 →「**金鑰**」分頁 →「新增金鑰 → 建立新的金鑰」→ 選 **JSON** → 建立。
   會下載一個 `.json` 檔，**這就是金鑰**，等一下要貼到 GitHub，貼完就把檔案刪掉。

> 如果建立金鑰時說「組織政策不允許建立服務帳戶金鑰」，個人帳號一般不會遇到；遇到的話截圖給 Claude。

## 3. 在 Play Console 給這個服務帳戶權限

1. Play Console 左邊「**使用者和權限**」（在最上層，不在片刻 App 裡面）→「**邀請新使用者**」。
2. 電子郵件填第 2 步記下的服務帳戶電子郵件。
3. 「**應用程式權限**」→「新增應用程式」→ 選 **片刻**，只勾這幾個：
   - 發布到測試群組（Release to testing tracks）
   - 查看應用程式資訊（View app information，唯讀）

   **不要勾**：發布正式版、管理員、管理使用者、財務。
4. 「帳戶權限」全部不要勾。
5. 按「邀請使用者」→ 確認。服務帳戶不用收信，馬上生效（偶爾要等幾分鐘到一小時）。

## 4. 把金鑰存進 GitHub

1. 打開 https://github.com/morgan91204/scriptable-movie-schedule/settings/secrets/actions
2. 「**New repository secret**」。
3. Name 填 `PLAY_SERVICE_ACCOUNT_JSON`。
4. Secret：用記事本打開第 2 步下載的 `.json`，**全部內容**複製貼上（從 `{` 到 `}`）。
5. 「Add secret」。
6. 把電腦上的 `.json` 檔刪掉（也清掉資源回收筒）。

## 5. 試一次

1. 打開 https://github.com/morgan91204/scriptable-movie-schedule/actions/workflows/android.yml
2. 右邊「**Run workflow**」→ Branch 選 `main` →「Run workflow」。
3. 大約 3～5 分鐘後完成。點進去看最後一步「送到 Google Play 內部測試」是綠勾就成功了，
   Play Console 的內部測試會多一個新版本（版本代碼＝這次的執行編號）。

失敗的話把那一步的錯誤訊息（紅字那幾行）截圖給 Claude。常見的：

| 錯誤訊息 | 原因 |
|---|---|
| `The caller does not have permission` | 第 3 步的權限還沒生效（等一小時再跑），或沒勾「發布到測試群組」 |
| `Google Play Android Developer API has not been used` | 第 1 步的 API 沒啟用，或啟用在別的專案 |
| `APK specifies a version code that has already been used` | 版本代碼重複，再跑一次就會用新的編號 |
| `Package not found` | 服務帳戶沒有加到「片刻」這個 App |

## 之後

- 改了 Android 的程式推上 `main`，就會自動送一版到內部測試和封閉測試；手機上到 Play 商店更新。
- 想看各測試軌現在是哪一版：Actions 的「Play 測試軌狀態」按 Run workflow（只讀，不改任何東西）。
- 不想再自動上傳：把 GitHub 的 `PLAY_SERVICE_ACCOUNT_JSON` 刪掉就停了。
- 金鑰外流或不放心：到 Google Cloud 的服務帳戶「金鑰」分頁把那把金鑰刪掉，再照第 2、4 步建新的。
