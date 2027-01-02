# 預告、TMDB 資料、影人、哪裡可以線上看

改到預告、TMDB 評分、簡介、演職員、影人頁、TMDB 重查、串流平台時讀。共通原則在 `CLAUDE.md`，兩邊有出入時先問使用者。

## 預告

- **預告跟著電影編號走、寧缺勿錯（2026-12-28）：** 資料流程照認定的 IMDb 編號向 TMDB 拿台灣版預告（`tools/meta.mjs` 的 `idTrailer`，存在 `tv`，一週問一次），用片名找到、標題寫明是台灣正式預告的留著（`sureTrailer`），都沒有才用 TMDB 其他語言的；黑白版不套。標題看得出是別部片、影集、電玩的不採用（`trailerOther`，`src/core.ts`），資料流程已經存下的也會拿掉重找。改規則後拿 `meta.json` 全部的預告標題跑一遍。測試 `test/trailer.mjs`。

## 評分、簡介

- **TMDB 評分只由資料流程查，跟著同一個認定走。** 上映中存在 `meta.json` 的 `r.tmdb`、歷年存在年度總表的 `m`／`mn`／`tm`；手機不自己查，App 端由 `withTmdb` 補到評分裡（手上的 IMDb 編號跟伺服器認定的不同就不補）。顏色門檻照 TMDB 官網（`tmdbTier`：7.0 綠、4.0 黃），跟 IMDb 的門檻不同是使用者決定的。
- **劇情簡介也跟著同一個認定走，盡量不留空。** 上映中：管理員認定（`meta.json` 的 `ab`）→ 場次通 → 官網來源的認定（`official.json` 的 `o`）→ `intro-now.json`（`tools/meta.mjs` 照 `e.im` 的編號向 TMDB 拿，`introNow`）；即將上映：TMDB → 開眼那部片自己的介紹頁（`parseAtIntro`，片單本來就從那一頁來，不會配錯）→ TMDB 外文；歷年：年度簡介檔，沒有繁中的再問一次其他語言（`oq`）。TMDB 的順序一律用 `tools/intro-text.mjs` 的 `introAny`：繁中 → 港繁 → 英文 → 原文；簡體不收。外文的存語言代號（`l`／`il`／`lang`），電影頁寫「目前只有英文」並附「翻譯成繁體中文」（`aboutBody`，跟影人頁同一種做法）。

## 演職員和影人

- **演職員和影人也跟著同一個認定走。** 導演、演員（完整名單，不設上限；人名索引也全收，但先讀的 `people.json` 只放兩部以上擔任要角的人，其餘在 `people-more.json`）、監製（TMDB 的 Producer，3 位）、編劇（3 位）只由資料流程查（`tools/intro-text.mjs` 的 `creditsOf`），名字旁邊存 TMDB 人物編號（歷年 `intro-<年>.json` 的 `i`、上映中 `meta.json` 的 `pe`（App 讀的是分出來的 `cast-now.json`，見 `data-publish.md`）、即將上映 `upcoming.json` 的 `pi`）；電影頁點名字用編號認人，沒有編號的才用名字找。影展官網的演職員只有文字（`festCreditLines` 拆名字）：點了一律列出同名的影人給使用者自己認，不自動挑一位。
  - 人名索引（`people.json`＋`people-more.json`）由 `tools/people.mjs` 每次整份重組（在 `ratings.yml` 最後一步），不另外向 TMDB 抓一整批；只在搜尋時下載、只放記憶體。
  - 某個人的完整作品和 TMDB 人物搜尋由網頁伺服器用到才查、查了才存（`web/social.js` 的 `person`、`person-find`，有每日上限）。影人頁的片先用 TMDB 電影編號接回台灣資料（`personPage`），接得上的沿用片刻的片名、海報，同一部片的首映、重映版只列一筆。作品只有一份清單，接得上的標「上映中／即將上映／已下檔」，接不上的不標。影人簡介（生日、出生地、生平）跟作品同一次查詢拿到：繁中優先，沒有就顯示 TMDB 上有的語言，並給「翻譯成繁體中文」（只帶簡介文字，一律用 `toZh`；使用者定的，2026-12-25：iPhone App 跳 Apple 的翻譯面板、Android App 跳 Google 翻譯的小視窗，開不了的和網頁版開 Google 翻譯的網頁，`web/shim.ts` 的 `__translate`）。
  - 影人的圓形頭貼一律用 `personImg`（TMDB 照臉裁好的正方形 `_face`），載不出來由 `FACE_ERR` 退回整張照片；不要自己固定裁同一個位置（臉的高低每張不同）。檢查用 `tools/design-check.mjs` 的 `person`、`person2`、`favPeople`。影人頁的頭貼跟頁面一起出現（`warmFace`：點下去就先載、最多多等 0.3 秒，慢的先放灰底再淡入，載不到才顯示名字的第一個字；測試 `test/person-face.mjs`）。
  - 清單上的影人（首頁、我的收藏、搜尋影人的結果）和影人頁要是同一張照片（使用者要的，2026-12-30）：TMDB 會換照片，收藏時記下的、人名索引裡的都會變舊。清單一律用 `faceOf` 拿照片；看得到的影人在背景問現在是哪一張（`faceAsk`，每位 7 天一次、一次最多 12 位；搜尋停手 0.7 秒才問），打開影人頁也會更新；測試 `test/fav-face.mjs`。

## TMDB 資料半年內重查

- **TMDB 的資料不可以存超過 6 個月（條款 1.C；使用者定的，2026-12-28）：背景定期照原本的編號重查，使用者看不出差別。** 規則都在 `tools/tmdb-fresh.mjs`（測試 `test/tmdb-fresh.mjs`，試跑不寫檔 `tools/tmdb-try.mjs`），用在評分總表＋簡介（`ratings-years.mjs`）、海報（`posters.mjs`）、影展片用 TMDB 補的海報（`fest-poster.mjs`，在 `festival.mjs`）、片長（`streams.mjs`）、片庫（`web/social.js` 的 `filmFresh`，夜間）。
  - 查詢日跟更新分數的日期 `a` 分開記：`tmdb-at.json`、`posters-miss.json` 的 `tm`、`festival.json` 的 `tmdbPosters[].at`、`streams-at.json` 的 `rtAt`、`films.qa`。舊的先，每筆都在滿 150 天前輪到。App 會下載的檔（評分、簡介、海報、片長）一週集中查一批（`WEEK`；使用者定的，2026-12-28），免得天天變、手機一直重抓；沒查完的下一輪接著查。片庫在伺服器上，每天夜間查一點。
  - 片庫裡缺海報的新片（還沒上映、去年以後的、不知道年份的；使用者同意的，2026-12-28）不等定期重查：有人打開就照編號重查，一部片一天一次（`filmCatch`），原本沒有的 IMDb 編號一起補、片友紀錄上的 `tm…` 一起改記；手機存的那一份缺海報時一天再問一次（`catalogBare`）。測試 `test/film-catch.mjs`。
  - 不用片名重猜；原海報還在 TMDB 就不換，唯一的例外是原本的不是台灣版、TMDB 現在的主海報是台灣版（標 zh-TW）就換過去（使用者同意的，2027-01-02；`checkPoster`，上映中的片在 `tools/meta.mjs` 的 `twPoster` 一天問一次，歷年海報表裡同一部在 `tools/posters.mjs` 跟著對一次：App 先看歷年海報表，只改一邊畫面不會換）；新的是空白就留舊的、隔 3 天再試；管理員的認定（編號、年份）不動。
  - 影展海報抄在每一年的影展檔裡：換掉、拿掉的先記在 `tmdbFresh.swap`，每一年的檔都換好才清掉。以前沒記編號的，要「存的那張海報就在那一部底下」才補記編號。測試 `test/fest-poster.mjs`。
  - 滿 150 天還沒成功的列在「確認電影」的「統計和明細」並通知管理員；滿 175 天拿掉 TMDB 內容，票房、IMDb 和爛番茄分數、片刻評分、貼文、編號都留著。
  - 每月片單的海報、片長、平台（`theme-<代號>-x.json`，`tools/month-extra.mjs`，在 `meta.yml`；2026-12-31）：一天照編號問一次，每部記查詢日 `d`。平台滿 3 天沒更新就不顯示，整筆滿 150 天拿掉。平台來自 JustWatch（TMDB）和 `streams-tw.json`，頁尾要標明。測試在 `test/month.mjs`。
  - 新增會長期存 TMDB 內容的地方，要一起記查詢日、排進重查，或設定半年內刪掉。

## 哪裡可以線上看

- **「哪裡可以線上看」只照電影編號查，所有平台排在同一份清單（使用者定的，2026-12）**：分「訂閱就能看／免費看／租借或購買」，不另外分「其他平台」。只列台灣的：各國上架差很多，TMDB 一律取 `TW`，Hami、friDay 本來就只在台灣服務。只列平台和怎麼付費，不寫價格。
  - 國際和部分台灣平台：TMDB（來源是 JustWatch，畫面和關於頁一定要標明），伺服器用到才查、存一天（`web/social.js` 的 `filmStreams`）。JustWatch 本身不直接讀。
  - Hami Video、friDay 影音、LiTV：資料流程讀公開的頁面（`tools/streams.mjs`，在 `meta.yml`；`streams-tw.json`，App 開面板才讀；進度在 `streams-at.json`，App 不讀）。使用者同意不等對方回覆先做：只存有沒有上架、付費方式、片號，不存簡介、圖片、價格；一次一頁、間隔 1 秒；被擋（403、429）那一輪就停、不繞過；對方要求停就停。超過三天讀不到的平台整個不顯示。
  - 認片寧缺勿錯：片名鍵完全相同，再比片長（Hami，差 5 分鐘內）或年份＋片長（friDay、LiTV），對到兩部以上就放棄，黑白版不收。目前只涵蓋歷年評分裡的片。Hami 的價格 0 = 影劇館⁺（訂閱）、有價格 = 單次付費；friDay 看單片頁的「適用方案」；LiTV 看單片頁，標免費的以免費為準（訂閱欄位照樣寫 SVOD），過了下架日的不列。三家的條款都寫未經同意不得使用、不得商用：要加廣告之前先重新評估、取得同意。
  - 每一列都可以點（使用者要的，2026-12-27），開哪裡一律問 `streamUrl`（`src/core.ts`）：有片號的直接開那部片（手機裝了那家的 App 由系統開 App）→ Netflix、Prime Video 帶片名搜尋 → 其他開 TMDB 的播放頁。Netflix、Disney+、Apple TV、MUBI 的片號是 `stream-ids.json`（`tools/stream-ids.mjs`，在 `meta.yml`，一天一次），只從維基數據照 IMDb 編號查，不猜片名、不讀那些平台的網站；同一家查到兩個不同片號就不用。
  - 條款明文禁止擷取或自動讀取的（MyVideo、Giloo、愛奇藝、CATCHPLAY+）、擋連線的（動畫瘋、KKTV、Google Play）沒有對方同意不做；試讀結果在 `docs/streams-plan.md`。
  - 測試 `test/streams.mjs`。
