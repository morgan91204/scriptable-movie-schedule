// 片刻：帳號的片單、公開個人頁、追蹤（跟通知、同步用同一個 Durable Object 的 SQLite）
// 身分：用 Google 登入後拿到的登入憑證（見 push.js 的 sync）。伺服器只認「帳號識別碼的雜湊」（uid），不存 email、姓名、大頭貼。
// 評分、標籤、貼文的正本還是在評分伺服器（一部片一份，跟匿名的人一起統計）；這裡另外記一份「這個帳號評過哪些片」，
// 個人頁、動態才列得出來。兩邊透過服務綁定（env.RATE → 評分伺服器的 AccountRpc）同步，外面的網路碰不到那個入口。
//
// API：POST /api/social/<動作>，內容是 JSON；要登入的動作帶 token（登入憑證）。
//   me            自己的個人檔案和數字
//   profile-set   設定暱稱、顏色、公開與否           name 唯一（不分大小寫），14 天內只能改一次
//   adopt         登入後把這台裝置原本匿名的評分併進帳號（一次最多 20 部，App 分批送）
//   stats／vote／tags／note／report／notes   跟評分伺服器同名的動作，改用帳號身分
//   entry         片單上的一筆：看過的日期、只有自己看得到、或是只標「看過」不評分
//   mine          自己的片單（全部，含不公開的）
//   profile       某個人的公開個人頁（看別人的不用登入）
//   follow        追蹤／取消追蹤
//   feed          我追蹤的人最近的紀錄
//   people        找人（暱稱開頭），或最近有動靜的公開帳號
//   friends       這部片我追蹤的人怎麼評
//   report-user   檢舉帳號（暱稱不雅、冒名）
//   invite        自己邀請了誰、幾位、是不是會員
//   invite-who    邀請代號是誰的（不用登入；只給邀請人的暱稱、頭像和幾位，不說其他被邀請的是誰）
//   meet-…        揪人看電影（web/meet.js）：meet-put 建立、meet-get 看、meet-ans／meet-unans 回覆和刪掉、meet-kick／meet-pick／meet-del 揪的人用、meet-mine 我的
//   lists、list-… 片單（web/lists.js）：lists 一個人的／喜歡的、list-get 一份、list-save 新增或編輯、list-del、list-like 喜歡、list-report 檢舉
//   year-list     今年（或某一年）看過的片，照月份排
//   wipe          刪掉帳號的片單和社交資料（一次處理 20 筆，回傳還剩幾筆，App 送到 0 為止）
import { monthInit, monthIds, monthCount, monthNow, monthGot, monthTodo, monthAdmin, monthWipe, monthOf, monthAdd, monthStart } from "./month.js";
import { MONTHS, WEEKS } from "./month-plan.js";
import { meet, meetCount, meetInit, meetWipe } from "./meet.js";
import { lists, listsInit, listsWipe, listsCut, listsRetag, listsAdmin, listCount, listCards, likeNote, thisYear } from "./lists.js";
import { tv, tvInit, tvSweep } from "./tv.js";
import { FILM_SQL, isTv, twProviders } from "../tools/tv-core.mjs";
import { cleanIntro, creditsOf, introAny } from "../tools/intro-text.mjs";
import { askFilm, checkPoster, freshRun, overdue, putIntro, today as dayNum } from "../tools/tmdb-fresh.mjs";
const sha256hex = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((x) => x.toString(16).padStart(2, "0")).join("");

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const COLORS = ["blue", "green", "orange", "red", "purple", "pink", "teal", "gray"];
const RESERVED = /^(admin|administrator|root|system|official|moderator|片刻|站長|管理員|官方|客服|匿名)$/i;
const NAME_RE = /^[\p{L}\p{N}_]{2,16}$/u;
const RENAME_EVERY = 14 * 86400e3;
const QUICK_DAY = 500; // 快速紀錄：一個帳號一天最多新增幾部
const WRITES_MAX = 150, WRITES_WINDOW = 600e3; // 一個帳號 10 分鐘最多 150 次寫入（擋程式灌資料，一般人碰不到）
const okKey = (m) => typeof m === "string" && m.length >= 1 && m.length <= 120;
const okDate = (d) => d === "" || (typeof d === "string" && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)) && Date.parse(d) < Date.now() + 86400e3 && d >= "1900-01-01");
// 邀請朋友：朋友從連結進來、第一次登入（Google 或 Apple）並取好暱稱就算一位；滿 INVITE_GOAL 位成為會員（永久），滿 INVITE_THEME 位先送主題色
const INVITE_GOAL = 10, INVITE_THEME = 3, INVITE_DAY = 30; // INVITE_DAY：一個人一天最多算幾位（擋程式灌人數）
const okCode = (c) => /^[a-z0-9]{7}$/.test(String(c || ""));
const okDev = (d) => typeof d === "string" && /^[A-Za-z0-9-]{16,64}$/.test(d);
const cleanTitle = (t) => String(t || "").replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
const udev = (uid) => "u_" + uid.slice(0, 40);

/** 資料表的版本：直接從建表的程式算出來，所以改了下面任何一段（加欄位、加索引）版本就會變，不用另外記得改號碼 */
let schemaMem = "";
function schemaVer() {
  if (schemaMem) return schemaMem;
  const src = [schemaAll, monthInit, meetInit, listsInit, tvInit].map(String).join("\n");
  let a = 0x811c9dc5, b = 5381;
  for (let i = 0; i < src.length; i++) { const c = src.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; }
  return (schemaMem = `${src.length}-${(a >>> 0).toString(36)}-${(b >>> 0).toString(36)}`);
}
/** 每次資料庫醒來都會跑（閒置十幾秒就會睡著，人少時幾乎每個請求都要醒一次）。以前每次都把全部欄位檢查一遍，一次讀 600 多列；
 *  免費方案一天只能讀 500 萬列，所以檢查完記下版本，版本沒變就只讀這一列。全部做完才記，中途出錯或還有索引沒建好，下次照樣再檢查 */
export function socialInit(sql) {
  sql.exec("CREATE TABLE IF NOT EXISTS schema_ver (id INTEGER PRIMARY KEY, v TEXT NOT NULL)");
  const now = schemaVer(), old = sql.exec("SELECT v FROM schema_ver WHERE id = 1").toArray()[0];
  if (old && old.v === now) return;
  if (schemaAll(sql)) sql.exec("INSERT OR REPLACE INTO schema_ver (id, v) VALUES (1, ?)", now);
}
/** 建表、補欄位、建索引（要能重複跑）。回 true = 全部都好了。新增建表的函式時，也要放進上面的 schemaVer */
function schemaAll(sql) {
  // users.pub：1 = 個人頁公開；hidden：站長把這個帳號的個人頁藏起來。entries.priv：1 = 這一筆只有自己看得到
  sql.exec("CREATE TABLE IF NOT EXISTS users (uid TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, color TEXT NOT NULL DEFAULT 'blue', pub INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, named INTEGER NOT NULL DEFAULT 0)");
  sql.exec("CREATE TABLE IF NOT EXISTS entries (uid TEXT NOT NULL, k TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', s INTEGER NOT NULL DEFAULT 0, x TEXT NOT NULL DEFAULT '', sp INTEGER NOT NULL DEFAULT 0, seen TEXT NOT NULL DEFAULT '', priv INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (uid, k))");
  // 徽章（見下面的 BADGES）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'bn'").toArray().length) for (const c of ["bn INTEGER NOT NULL DEFAULT 0", "bt INTEGER NOT NULL DEFAULT 0", "bd TEXT NOT NULL DEFAULT ''", "bs TEXT NOT NULL DEFAULT ''"]) sql.exec("ALTER TABLE users ADD COLUMN " + c);
  monthInit(sql); // 每月限定（web/month.js）
  meetInit(sql); // 揪人看電影（web/meet.js）
  listsInit(sql); // 片單（web/lists.js）
  tvInit(sql); // 影集的資料（web/tv.js）
  // how = 觀影方式（後來才加的欄位）：cinema 電影院／second 二輪電影院／stream 串流，可以複選，用逗號接
  if (!sql.exec("SELECT 1 FROM pragma_table_info('entries') WHERE name = 'how'").toArray().length) sql.exec("ALTER TABLE entries ADD COLUMN how TEXT NOT NULL DEFAULT ''");
  // more = 同一部片看了不只一次時，較早的那幾次（JSON：[{ seen, loc, wth }]）；seen／loc／wth 這三欄永遠是最近的那一次
  if (!sql.exec("SELECT 1 FROM pragma_table_info('entries') WHERE name = 'more'").toArray().length) sql.exec("ALTER TABLE entries ADD COLUMN more TEXT NOT NULL DEFAULT ''");
  // loc = 在哪裡看的（發文時填的）：c|影城名、s|串流平台、o|其他；wth = 跟誰一起看（帳號，用逗號接；只能標互相追蹤的人，對方可以自己拿掉）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('entries') WHERE name = 'loc'").toArray().length) { sql.exec("ALTER TABLE entries ADD COLUMN loc TEXT NOT NULL DEFAULT ''"); sql.exec("ALTER TABLE entries ADD COLUMN wth TEXT NOT NULL DEFAULT ''"); }
  // ed = 片單上記的那一則貼文改過內容（畫面標「已編輯」）
  // tm = 那一次的場次時間（HH:MM，只有在影城看的才有；較早的幾次放在 more 裡）；nt = 1：有哪一次是午夜場（徽章「午夜藍」）。ng = 拿到午夜藍的時間（0 = 沒有）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('entries') WHERE name = 'tm'").toArray().length) { sql.exec("ALTER TABLE entries ADD COLUMN tm TEXT NOT NULL DEFAULT ''"); sql.exec("ALTER TABLE entries ADD COLUMN nt INTEGER NOT NULL DEFAULT 0"); }
  sql.exec("CREATE INDEX IF NOT EXISTS entries_nt ON entries (uid) WHERE nt = 1");
  if (!sql.exec("SELECT 1 FROM pragma_table_info('entries') WHERE name = 'ed'").toArray().length) sql.exec("ALTER TABLE entries ADD COLUMN ed INTEGER NOT NULL DEFAULT 0");
  // pn = 這部片我發了幾則貼文（片單上的小標記用；發文、刪文、列貼文清單時更新，舊紀錄是 0 = 還沒算過）
  // sn = 影集看完的是哪一季（最近那一次；0 = 沒選，較早的幾次在 more 裡）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('entries') WHERE name = 'sn'").toArray().length) sql.exec("ALTER TABLE entries ADD COLUMN sn INTEGER NOT NULL DEFAULT 0");
  if (!sql.exec("SELECT 1 FROM pragma_table_info('entries') WHERE name = 'pn'").toArray().length) sql.exec("ALTER TABLE entries ADD COLUMN pn INTEGER NOT NULL DEFAULT 0");
  // fid = 電影編號（後來才加的欄位）：tt… IMDb、tm… 只有 TMDB、k:片名鍵|年 = 還沒有編號。App 寫入時帶上來；舊的紀錄是空的
  // 片名鍵 → 電影編號的對照（管理員把舊紀錄補上編號時記下來的；之後伺服器要用編號找片時查這裡）
  sql.exec("CREATE TABLE IF NOT EXISTS film_keys (k TEXT PRIMARY KEY, fid TEXT NOT NULL, at INTEGER NOT NULL)");
  // 管理員核可的合併／分開（跟評分伺服器發佈的那一份相同；這裡留一份是為了 App 還沒拿到新表的那段時間，寫進來的照樣放到對的位置）
  //   key_fw：這個片名鍵的資料已經搬到 t 底下（合併）；film_alias：這個電影編號的資料存在 k 底下（同名的片分開）
  sql.exec("CREATE TABLE IF NOT EXISTS key_fw (k TEXT PRIMARY KEY, t TEXT NOT NULL, at INTEGER NOT NULL)");
  sql.exec("CREATE TABLE IF NOT EXISTS film_alias (fid TEXT PRIMARY KEY, k TEXT NOT NULL, at INTEGER NOT NULL)");
  //   move_log：每次合併搬了哪些（誰的片單、哪幾件特典、誰的收藏、評分伺服器上哪幾個人的評分和哪幾則貼文），復原合併時照這份搬回去；復原之後刪掉
  sql.exec("CREATE TABLE IF NOT EXISTS move_log (id INTEGER PRIMARY KEY AUTOINCREMENT, k_from TEXT NOT NULL, k_to TEXT NOT NULL, fid TEXT NOT NULL DEFAULT '', data TEXT NOT NULL, at INTEGER NOT NULL)");
  // users.emoji = 頭像用的表情符號（後來才加的欄位）；沒有就用暱稱的第一個字
  if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'emoji'").toArray().length) sql.exec("ALTER TABLE users ADD COLUMN emoji TEXT NOT NULL DEFAULT ''");
  // 從 Letterboxd 匯入時查過的片名對照（英文片名｜年份 → 台灣片名、IMDb 編號），查過的不再問 TMDB
  sql.exec("CREATE TABLE IF NOT EXISTS bonus_posts (y INTEGER NOT NULL, w INTEGER NOT NULL, v INTEGER NOT NULL, url TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (y, w, v))"); // 海報特典：管理員貼的 Threads 文章連結（哪一年第幾週、第幾版）。只存連結，不存文章內容
  // 特典收藏：使用者自己記「哪部片拿到哪一張特典」。img = TMDB 的海報路徑（只收那部片海報清單裡有的，不收其他網址）；沒有對應的圖就是空的
  sql.exec("CREATE TABLE IF NOT EXISTS gifts (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, k TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', kind TEXT NOT NULL, name TEXT NOT NULL DEFAULT '', cinema TEXT NOT NULL DEFAULT '', d TEXT NOT NULL DEFAULT '', img TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)");
  for (const t of ["entries", "gifts"]) if (!sql.exec("SELECT 1 FROM pragma_table_info('" + t + "') WHERE name = 'fid'").toArray().length) sql.exec("ALTER TABLE " + t + " ADD COLUMN fid TEXT NOT NULL DEFAULT ''");
  sql.exec("CREATE INDEX IF NOT EXISTS gifts_uid ON gifts (uid, at)");
  // 使用者自己上傳的特典照片（存在 ImgBB）：url = 圖片網址，del = ImgBB 的刪除頁（只有管理員看得到；ImgBB 沒有刪圖的 API），gone = 管理員從紀錄拿掉了
  sql.exec("CREATE TABLE IF NOT EXISTS uploads (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, url TEXT NOT NULL, del TEXT NOT NULL DEFAULT '', gone INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)");
  sql.exec("CREATE INDEX IF NOT EXISTS uploads_uid ON uploads (uid, at)");
  // 上傳時是哪一部片（片名鍵）、要不要讓別人記錄這部片時也能選用（之前上傳的沒有這兩欄：不分享）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('uploads') WHERE name = 'share'").toArray().length) { sql.exec("ALTER TABLE uploads ADD COLUMN m TEXT NOT NULL DEFAULT ''"); sql.exec("ALTER TABLE uploads ADD COLUMN share INTEGER NOT NULL DEFAULT 0"); }
  sql.exec("CREATE INDEX IF NOT EXISTS uploads_m ON uploads (m, share)");
  // kind = 這張照片的用途：'' 特典照片／'post' 貼文圖片（發文時附的）。貼文的照片另外記在 post_imgs：哪個人、哪部片、哪一則貼文、第幾張
  if (!sql.exec("SELECT 1 FROM pragma_table_info('uploads') WHERE name = 'kind'").toArray().length) sql.exec("ALTER TABLE uploads ADD COLUMN kind TEXT NOT NULL DEFAULT ''");
  sql.exec("CREATE TABLE IF NOT EXISTS post_imgs (url TEXT PRIMARY KEY, uid TEXT NOT NULL, k TEXT NOT NULL, note INTEGER NOT NULL, pos INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)");
  sql.exec("CREATE INDEX IF NOT EXISTS post_imgs_who ON post_imgs (uid, k, at)");
  sql.exec("CREATE INDEX IF NOT EXISTS post_imgs_k ON post_imgs (k, note)");
  // h = 圖片內容的指紋：同一個人再傳同一張就直接用上次那個網址，不會在 ImgBB 和後台多一筆
  if (!sql.exec("SELECT 1 FROM pragma_table_info('uploads') WHERE name = 'h'").toArray().length) sql.exec("ALTER TABLE uploads ADD COLUMN h TEXT NOT NULL DEFAULT ''");
  // rm = ImgBB 上的檔案刪了沒：0 還在、1 刪掉了、2 要刪但自動刪除沒成功（管理員到刪除頁手動刪）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('uploads') WHERE name = 'rm'").toArray().length) sql.exec("ALTER TABLE uploads ADD COLUMN rm INTEGER NOT NULL DEFAULT 0");
  // used = 大頭貼最後一次真的用上（存進個人檔案）的時間：0 = 傳了沒用。用過的留最近 AVATAR_KEEP 張讓本人選回來；加這欄時，大家現在用的那張先算用過
  if (!sql.exec("SELECT 1 FROM pragma_table_info('uploads') WHERE name = 'used'").toArray().length) {
    sql.exec("ALTER TABLE uploads ADD COLUMN used INTEGER NOT NULL DEFAULT 0");
    if (sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'photo'").toArray().length) sql.exec("UPDATE uploads SET used = at WHERE kind = 'avatar' AND gone = 0 AND url IN (SELECT photo FROM users WHERE photo != '')");
  }
  // 照片被檢舉：一個人對一張只算一次；管理員按「沒問題」或「拿掉」就清掉
  sql.exec("CREATE TABLE IF NOT EXISTS upload_reports (url TEXT NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (url, by))");
  // 紀念票：回報「這間影城的票不是長這樣」。url = 附的那張票根照片（uploads 的 kind = 'stub'，只有管理員看得到；處理完或滿 30 天就從 ImgBB 刪掉）
  sql.exec("CREATE TABLE IF NOT EXISTS stub_reports (id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL, cinema TEXT NOT NULL, paper TEXT NOT NULL, dir TEXT NOT NULL, color TEXT NOT NULL, year INTEGER NOT NULL DEFAULT 0, note TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0)");
  // 上傳失敗的紀錄（只留最近 30 筆，給管理員看 ImgBB 回了什麼；不存圖、不存金鑰）
  sql.exec("CREATE TABLE IF NOT EXISTS upload_fail (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, st INTEGER NOT NULL, msg TEXT NOT NULL, kb INTEGER NOT NULL)");
  // 後來把「是什麼（海報／小卡）」和「哪種影廳的版本（IMAX、4DX…）」拆成兩欄：size = 海報尺寸，hall = 影廳版本。
  // 舊紀錄照搬：a3 → 海報＋A3；imax、4dx、dolby、screenx → 海報＋那個影廳版本（尺寸沒記）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('gifts') WHERE name = 'hall'").toArray().length) {
    sql.exec("ALTER TABLE gifts ADD COLUMN size TEXT NOT NULL DEFAULT ''");
    sql.exec("ALTER TABLE gifts ADD COLUMN hall TEXT NOT NULL DEFAULT ''");
    sql.exec("UPDATE gifts SET hall = kind, kind = 'poster' WHERE kind IN ('imax', '4dx', 'dolby', 'screenx')");
    sql.exec("UPDATE gifts SET size = 'a3', kind = 'poster' WHERE kind = 'a3'");
  }
  sql.exec("CREATE TABLE IF NOT EXISTS film_pick (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)"); // 待看清單「幫我挑一部」要的片長、分級、類別、平台（見 filmPicks）
  sql.exec("CREATE TABLE IF NOT EXISTS genre_find (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)"); // 回報類別時的 TMDB 搜尋結果（7 天內不重查）
  // 片庫：使用者從 TMDB 搜尋結果點開的片，用到才建檔，建了就固定（片名 → TMDB／IMDb 的哪一部）。片名一律是 TMDB 那一部的台灣片名，不收使用者自己打的
  sql.exec("CREATE TABLE IF NOT EXISTS films (tmdb INTEGER PRIMARY KEY, title TEXT NOT NULL UNIQUE, imdb TEXT NOT NULL DEFAULT '', o TEXT NOT NULL DEFAULT '', y INTEGER NOT NULL DEFAULT 0, p TEXT NOT NULL DEFAULT '', g TEXT NOT NULL DEFAULT '[]', intro TEXT NOT NULL DEFAULT '', dir TEXT NOT NULL DEFAULT '', cast TEXT NOT NULL DEFAULT '', rt INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0)");
  // cv = 2：演員是完整的名單（之前建檔的只收了 10 位，打開時重查一次）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('films') WHERE name = 'cv'").toArray().length) sql.exec("ALTER TABLE films ADD COLUMN cv INTEGER NOT NULL DEFAULT 0");
  // il = 簡介的語言（TMDB 沒有中文簡介時用港繁、英文、原文；中文不寫）；iq = 1：其他語言問過了
  if (!sql.exec("SELECT 1 FROM pragma_table_info('films') WHERE name = 'il'").toArray().length) { sql.exec("ALTER TABLE films ADD COLUMN il TEXT NOT NULL DEFAULT ''"); sql.exec("ALTER TABLE films ADD COLUMN iq INTEGER NOT NULL DEFAULT 0"); }
  // qa = 哪一天向 TMDB 重查過（1970 起的天數；0 = 建檔之後還沒重查過，看 at）。TMDB 的資料不可以存超過 6 個月，見 filmFresh
  if (!sql.exec("SELECT 1 FROM pragma_table_info('films') WHERE name = 'qa'").toArray().length) sql.exec("ALTER TABLE films ADD COLUMN qa INTEGER NOT NULL DEFAULT 0");
  sql.exec("UPDATE films SET title = substr(title, 1, length(title) - 6) || '〔' || substr(title, -5, 4) || '〕' WHERE title LIKE '%（____）'"); // 剛上線那一版用（年份）分開同名片，片名鍵其實分不開：改成〔年份〕
  sql.exec("CREATE TABLE IF NOT EXISTS lbx_map (k TEXT PRIMARY KEY, zh TEXT NOT NULL DEFAULT '', imdb TEXT NOT NULL DEFAULT '', y INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL DEFAULT 0)");
  // users.th、users.ig = 個人頁上的 Threads、Instagram 帳號（只存帳號名稱，不存網址）
  for (const c of ["th", "ig", "tw"]) if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = ?", c).toArray().length) sql.exec(`ALTER TABLE users ADD COLUMN ${c} TEXT NOT NULL DEFAULT ''`);
  // users.code = 分享個人頁用的短代號（網址裡放中文暱稱會變成一長串 %E5…，改放這個）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'code'").toArray().length) sql.exec("ALTER TABLE users ADD COLUMN code TEXT NOT NULL DEFAULT ''");
  sql.exec("CREATE UNIQUE INDEX IF NOT EXISTS users_code ON users (code) WHERE code != ''");
  // users.bio = 個人頁上的一行自我介紹（後來才加的欄位）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'photo'").toArray().length) sql.exec("ALTER TABLE users ADD COLUMN photo TEXT NOT NULL DEFAULT ''");
  if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'bio'").toArray().length) sql.exec("ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT ''");
  sql.exec("CREATE INDEX IF NOT EXISTS entries_at ON entries (at)");
  sql.exec("CREATE INDEX IF NOT EXISTS entries_k ON entries (k)");
  // 年度前十：使用者自己排過的名單（哪一年、哪幾部片的鍵、順序）。沒排過就沒有這一列，App 照分數自動排
  // 邀請：who = 被邀請的帳號識別碼再雜湊一次（刪除帳號後只剩這個，用來避免同一個帳號刪掉重來又算一次）；uid = 還在的帳號（刪掉就清空）；by = 邀請人（刪掉帳號也清空）
  sql.exec("CREATE TABLE IF NOT EXISTS invites (who TEXT PRIMARY KEY, uid TEXT NOT NULL DEFAULT '', by TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)");
  sql.exec("CREATE INDEX IF NOT EXISTS invites_by ON invites (by, at)");
  sql.exec("CREATE INDEX IF NOT EXISTS invites_uid ON invites (uid)");
  // users.mem = 成為會員的時間（0 = 還不是）。存起來才是永久：之後朋友刪帳號也不會掉
  if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'mem'").toArray().length) sql.exec("ALTER TABLE users ADD COLUMN mem INTEGER NOT NULL DEFAULT 0");
  // users.mh = 1：本人關掉會員外框（別人看不到他是會員）
  if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'mh'").toArray().length) sql.exec("ALTER TABLE users ADD COLUMN mh INTEGER NOT NULL DEFAULT 0");
  if (!sql.exec("SELECT 1 FROM pragma_table_info('users') WHERE name = 'ng'").toArray().length) sql.exec("ALTER TABLE users ADD COLUMN ng INTEGER NOT NULL DEFAULT 0");
  sql.exec("CREATE TABLE IF NOT EXISTS year_tops (uid TEXT NOT NULL, y INTEGER NOT NULL, list TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, y))");
  // 年度 16 格：16 個題目各填一部片（cells = [{ t: 題目, k: 片名鍵或空字串 }]，固定 16 格）
  sql.exec("CREATE TABLE IF NOT EXISTS year_grids (uid TEXT NOT NULL, y INTEGER NOT NULL, cells TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, y))");
  // 個人頁顯示的收藏（本人在編輯個人檔案打開才有；關掉就刪）：kind = m 電影／c 影城／i 發行商／p 影人，data = 那一種的清單（JSON）
  sql.exec("CREATE TABLE IF NOT EXISTS fav_pub (uid TEXT NOT NULL, kind TEXT NOT NULL, data TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, kind))");
  sql.exec("CREATE TABLE IF NOT EXISTS follows (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (a, b))");
  // 追蹤要求：a 想追蹤 b（b 是不公開帳號，要 b 同意才會變成 follows 裡的一筆）
  sql.exec("CREATE TABLE IF NOT EXISTS follow_reqs (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (a, b))");
  sql.exec("CREATE INDEX IF NOT EXISTS follows_b ON follows (b)");
  sql.exec("CREATE TABLE IF NOT EXISTS user_reports (uid TEXT NOT NULL, by TEXT NOT NULL, why TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, by))");
  // 通知頁的紀錄：to = 收通知的帳號（識別碼的前 40 個字，跟評分伺服器用的代號一樣）；kind = up 推／down 噓／reply 回覆／follow 追蹤；
  // actor = 做這件事的人（帳號識別碼，或 d:裝置代號；畫面上不會顯示代號）；k、title = 哪部片；note = 哪一則；x = 回覆的內容；px = 被推噓或被回覆的那一則的開頭
  sql.exec("CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY AUTOINCREMENT, \"to\" TEXT NOT NULL, kind TEXT NOT NULL, actor TEXT NOT NULL, k TEXT NOT NULL DEFAULT '', title TEXT NOT NULL DEFAULT '', note INTEGER NOT NULL DEFAULT 0, x TEXT NOT NULL DEFAULT '', px TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)");
  sql.exec("CREATE INDEX IF NOT EXISTS activity_to ON activity (\"to\", at)");
  // sp = 那則貼文、留言整則標了有雷（通知頁不露出內容）；rn = 內容是哪一則來的（回覆、提到我：對方寫的那一則的編號；新貼文看 note），那一則刪掉、改掉時跟著處理
  if (!sql.exec("SELECT 1 FROM pragma_table_info('activity') WHERE name = 'sp'").toArray().length) {
    sql.exec("ALTER TABLE activity ADD COLUMN sp INTEGER NOT NULL DEFAULT 0");
    sql.exec("ALTER TABLE activity ADD COLUMN rn INTEGER NOT NULL DEFAULT 0");
    // 以前沒記有沒有雷：新貼文的照片單上那一筆補；設成只有自己看得到的拿掉（回覆、提到我的舊紀錄看不出來，不動）
    sql.exec("UPDATE activity SET sp = 1 WHERE kind = 'post' AND EXISTS (SELECT 1 FROM entries e WHERE e.uid = activity.actor AND e.k = activity.k AND e.sp = 1)");
    sql.exec("DELETE FROM activity WHERE kind IN ('post', 'tag') AND EXISTS (SELECT 1 FROM entries e WHERE e.uid = activity.actor AND e.k = activity.k AND e.priv = 1)");
  }
  sql.exec("CREATE TABLE IF NOT EXISTS activity_seen (\"to\" TEXT PRIMARY KEY, at INTEGER NOT NULL)");
  // dev = 上次在「有開通知的裝置」打開通知頁的時間：推播紀錄存在各台裝置上，別台看過的這台也算看過。沒開通知的裝置看不到那些推播，不算
  if (!sql.exec("SELECT 1 FROM pragma_table_info('activity_seen') WHERE name = 'dev'").toArray().length) sql.exec("ALTER TABLE activity_seen ADD COLUMN dev INTEGER NOT NULL DEFAULT 0");
  sql.exec("CREATE TABLE IF NOT EXISTS feed_seen (uid TEXT PRIMARY KEY, at INTEGER NOT NULL, prev INTEGER NOT NULL DEFAULT 0)"); // 社群「為你推薦」：這次、上次打開的時間（分出新內容和看過的）
  // 動態上對「只有分數、沒發文」的紀錄按的讚（有貼文的讚就是那則貼文的推，存在評分伺服器）。uid = 那筆紀錄是誰的、by = 誰按的
  sql.exec("CREATE TABLE IF NOT EXISTS entry_likes (uid TEXT NOT NULL, k TEXT NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, k, by))");
  if (!sql.exec("SELECT 1 FROM pragma_table_info('entry_likes') WHERE name = 'v'").toArray().length) sql.exec("ALTER TABLE entry_likes ADD COLUMN v INTEGER NOT NULL DEFAULT 1"); // v：1 推、-1 噓
  sql.exec("CREATE TABLE IF NOT EXISTS quick_day (uid TEXT PRIMARY KEY, day INTEGER NOT NULL, n INTEGER NOT NULL)"); // 快速紀錄今天新增了幾部
  sql.exec("CREATE TABLE IF NOT EXISTS write_quota (uid TEXT PRIMARY KEY, start INTEGER NOT NULL, n INTEGER NOT NULL)");
  // 找場次的短連結（/s/代號）：只存查詢條件和勾的場次（nowlink 的參數），不存是誰分享的；同一份條件只給一個代號
  sql.exec("CREATE TABLE IF NOT EXISTS now_links (id TEXT PRIMARY KEY, q TEXT NOT NULL UNIQUE, at INTEGER NOT NULL)");
  // 封鎖：a 封鎖了 b（完整識別碼）。封鎖的人看不到對方的貼文（留言收成一行）；兩邊不能互相追蹤、標記、推、通知；被封鎖的人看不到 a 的個人頁
  sql.exec("CREATE TABLE IF NOT EXISTS blocks (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (a, b))");
  sql.exec("CREATE INDEX IF NOT EXISTS blocks_b ON blocks (b)");
  // 鈴鐺：a 想在 b 發新貼文時收到通知（要先追蹤 b；取消追蹤、封鎖時一起拿掉）
  sql.exec("CREATE TABLE IF NOT EXISTS bells (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (a, b))");
  sql.exec("CREATE INDEX IF NOT EXISTS bells_b ON bells (b)");
  sql.exec("CREATE TABLE IF NOT EXISTS lesses (a TEXT NOT NULL, b TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (a, b))"); // 少看這位片友：a 在「為你推薦」不想常看到 b（只有 a 自己看得到）
  sql.exec("CREATE TABLE IF NOT EXISTS push_hold (key TEXT PRIMARY KEY, \"to\" TEXT NOT NULL, kind TEXT NOT NULL, k TEXT NOT NULL, note INTEGER NOT NULL, actor TEXT NOT NULL, last INTEGER NOT NULL, due INTEGER NOT NULL, one TEXT NOT NULL DEFAULT '')"); // 推播合併：剛送過的那一串到 due 之前先不再響（見 pushTo）
  // 社群「為你推薦」、動態、找片友用的索引：免費方案算的是一天讀了幾列，沒有這幾個就是每次整張表掃一遍。
  // activity_actor：我最近對誰推過、留言過；activity_at：最近 2 天的互動熱度；entries_uid_at：某個人最近的紀錄（priv 放進去，算公開的有幾筆、最近一筆是哪時候就不用回頭讀整列）
  // 建索引要把整張表寫一遍，免費方案一天只能寫 10 萬列：表還不大（要寫的不到 3 萬列）就一次建完；
  // 很大才一天建一個（照日期輪，UTC 換日），免得同一天把額度用完、之後的評分、發文、追蹤寫不進去。還沒建好的查詢照樣能跑，只是多讀一些列。
  // 三個都建好之後這裡只問一次索引清單，不再數列數
  const IDX = { activity_at: "activity (at)", entries_uid_at: "entries (uid, at, priv)", activity_actor: "activity (actor, at)" };
  const have = new Set(sql.exec("SELECT name FROM sqlite_master WHERE type = 'index' AND name IN ('activity_at','entries_uid_at','activity_actor')").toArray().map((r) => r.name));
  const todo = Object.keys(IDX).filter((n) => !have.has(n));
  const day = Math.floor(Date.now() / 864e5) % 3;
  // 今天輪到的那個已經建好、還有別的沒建：一定是「一天建一個」那條路，今天不用再數一次列數（數一次就是整張表讀一遍）
  if (todo.length && !(todo.length < 3 && have.has(Object.keys(IDX)[day]))) {
    const cost = sql.exec("SELECT (SELECT COUNT(*) FROM entries) + 2 * (SELECT COUNT(*) FROM activity) AS c").toArray()[0].c;
    Object.keys(IDX).forEach((n, i) => { if (!have.has(n) && (cost < 30000 || i === day)) { sql.exec(`CREATE INDEX IF NOT EXISTS ${n} ON ${IDX[n]}`); have.add(n); } });
  }
  return Object.keys(IDX).every((n) => have.has(n));
}

/** 主動推一則（只有回覆、追蹤會推；推噓只記在通知頁）。對方沒開通知、沒登入裝置就什麼都不會發；推不出去不影響原本的操作。
 *  名字只有公開個人頁的人才帶，其他一律「有人」 */
async function pushTo(hub, sql, to, kind, actor, make, named = false, nid = 0, group = null, ids = null) {
  try {
    if (actor && blockedEither(sql, to, actor)) return; // 封鎖的兩個人之間不推播
    const a = actor ? sql.exec("SELECT name, pub, hidden FROM users WHERE uid = ?", actor).toArray()[0] : null;
    // named = 追蹤、追蹤要求這類：不公開的帳號也帶名字（暱稱和個人頁本來就看得到）；貼文相關的只有公開的人才帶
    const who = a && (a.pub || named) && !a.hidden && a.name ? a.name + " " : "有人";
    // badge = 對方還沒看的通知數（顯示在主畫面圖示上）
    const seen = (sql.exec('SELECT at FROM activity_seen WHERE "to" = ?', to).toArray()[0] || { at: 0 }).at;
    const badge = sql.exec('SELECT COUNT(*) AS c FROM activity WHERE "to" = ? AND at > ?', to, seen).toArray()[0].c;
    // nid = 通知清單裡的那一則：點推播直接開它（追蹤的開對方個人頁、回覆的開那則貼文），跟在通知頁點那一則一樣
    const made = ids ? noteOf(sql, to, ids) : make(who);
    if (!made) return;
    const note = { url: "/?tab=activity" + (nid ? "&nid=" + nid : ""), badge, ...made };
    if (group && nid) {
      // 同一串（同一則貼文的回覆、同一位片友的新貼文）：第一則馬上送；HOLD_MS 內再來的先記著，時間到了合成一則（holdFlush）
      const key = [to, kind, group.k || "", group.note || 0, group.actor || ""].join("\n"), now = Date.now();
      const h = one(sql, "SELECT due FROM push_hold WHERE key = ?", key);
      if (h && h.due > now) {
        sql.exec("UPDATE push_hold SET one = ? WHERE key = ?", JSON.stringify({ nid }), key); // 內容不記，送的時候再照通知紀錄寫
        await hub.wakeAt(h.due);
        return;
      }
      if (!h || !(await holdSend(hub, sql, key, nid))) { // 到期了還沒清、裡面有記著的：連這一則一起合成一則
        sql.exec('INSERT INTO push_hold (key, "to", kind, k, note, actor, last, due) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(key) DO UPDATE SET last = excluded.last, due = excluded.due, one = \'\'', key, to, kind, group.k || "", group.note || 0, group.actor || "", nid, now + HOLD_MS);
      } else return;
    }
    await hub.socialPush(to, kind, note, ids);
  } catch (_) {}
}
const SPOIL = "（有雷，點進去看）";
/** 只有自己看得到的那一筆：在那部片寫的貼文、留言別人看是匿名的，通知也不可以說是誰 */
const isPriv = (sql, uid, k) => !!one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ? AND priv = 1", uid, k);
/** 「新貼文、回覆、提到我」這三種推播的文字：一律照通知紀錄現在的內容寫，不可以先把內容存起來晚點送。
 *  要等的（合併、夜間、勿擾時段）送出前用編號再問一次：這段時間刪掉、改成只有自己看得到、被封鎖的就不送（回 null），改過的照新的寫 */
export function noteOf(sql, to, ids) {
  const l = ids.slice(-60);
  const rows = l.length ? all(sql, `SELECT id, kind, actor, k, title, x, sp FROM activity WHERE "to" = ? AND kind IN ('post', 'reply', 'mention') AND id IN (${l.map(() => "?").join(",")}) ORDER BY at, id`, to, ...l).filter((r) => !blockedEither(sql, to, r.actor)) : [];
  if (!rows.length) return null;
  const last = rows[rows.length - 1], kind = last.kind, film = cleanTitle(last.title) || last.k;
  // 開了鈴鐺的新貼文：要先追蹤才開得了，不公開的帳號也帶名字；其他的只有公開的人才帶
  const name = (r) => { const u = one(sql, "SELECT name, pub, hidden FROM users WHERE uid = ?", r.actor); return u && !u.hidden && u.name && (kind === "post" || (u.pub && !isPriv(sql, r.actor, r.k))) ? u.name : ""; };
  const nid = "/?tab=activity&nid=" + last.id;
  if (rows.length === 1) {
    const who = name(last), by = who ? who + " " : "有人";
    const title = kind === "post" ? `${by}發了《${film}》的貼文` : kind === "reply" ? `${by}回覆了你在《${film}》的貼文` : `${by}在《${film}》的貼文提到你`;
    return { title, body: last.sp ? SPOIL : last.x.slice(0, 100), tag: kind + ":" + last.k, url: nid };
  }
  if (kind === "post") {
    const films = [...new Set(rows.map((r) => cleanTitle(r.title) || r.k))];
    return { title: `${name(last) || "有人"} 又發了 ${rows.length} 則貼文`, body: films.slice(-3).map((f) => `《${f}》`).join("、") + (films.length > 3 ? ` 等 ${films.length} 部` : ""), tag: "social:post", url: "/?tab=activity" };
  }
  const who = [...new Set(rows.map((r) => r.actor))], first = rows.map(name).find(Boolean) || "";
  const by = who.length === 1 ? (first ? first + " " : "有人") : first ? `${first} 和另外 ${who.length - 1} 人` : `${who.length} 個人`;
  return { title: `${by}回覆了你在《${film}》的貼文`, body: `有 ${rows.length} 則新回覆`, tag: "reply:" + last.k, url: nid };
}
/** 我在這部片寫的某一則刪掉了：別人通知頁上的那一筆也拿掉。id 不給 = 取消評分，我在這部片的貼文整個沒了（留言還在）。
 *  提到我的 note 有值 = 在貼文裡提到的（留言裡提到的是 0） */
function actDrop(sql, uid, k, id = 0) {
  if (id) sql.exec("DELETE FROM activity WHERE actor = ? AND k = ? AND ((kind = 'post' AND note = ?) OR (kind IN ('reply', 'mention') AND rn = ?))", uid, k, id, id);
  else sql.exec("DELETE FROM activity WHERE actor = ? AND k = ? AND (kind = 'post' OR (kind = 'mention' AND note > 0))", uid, k);
}
/** 改了內容、補標或取消有雷：通知上的跟著改 */
function actEdit(sql, uid, k, id, sp, x) {
  const w = " WHERE actor = ? AND k = ? AND ((kind = 'post' AND note = ?) OR (kind IN ('reply', 'mention') AND rn = ?))";
  sql.exec("UPDATE activity SET sp = ?" + w, sp ? 1 : 0, uid, k, id, id);
  if (x === undefined) return;
  const t = cleanTitle(plainNote(x));
  sql.exec("UPDATE activity SET x = ?" + w, t.slice(0, 140), uid, k, id, id);
  sql.exec("UPDATE activity SET px = ?" + w + " AND kind != 'reply'", Array.from(t).slice(0, 40).join(""), uid, k, id, id); // 回覆的 px 是被回的那一則，不是這一則
}
// ── 推播合併（使用者同意的，2026-12；參考 Meta 公開的做法：跟剛送過的太像就少響）──
// 只合併「同一則貼文的回覆」和「同一位片友（開了鈴鐺）的新貼文」；提到我、追蹤照舊每一則馬上送。
// 要寫什麼到時候才照通知紀錄算：等的這段時間裡已經看過通知頁、對方刪掉或被封鎖的就不送
const HOLD_MS = 30 * 60e3, HOLD_MAX = 10; // 合併多久、一次最多處理幾串
/** 送出一串記著的：回傳對外送了幾次；沒有要送的回 0 並清掉 */
async function holdSend(hub, sql, key, extra = 0) {
  const h = one(sql, "SELECT * FROM push_hold WHERE key = ?", key);
  if (!h) return 0;
  const seen = (one(sql, 'SELECT at FROM activity_seen WHERE "to" = ?', h.to) || { at: 0 }).at;
  const rows = h.one ? all(sql, 'SELECT id, actor, k, note, title FROM activity WHERE "to" = ? AND at > ? AND id > ? AND kind = ? ORDER BY at, id', h.to, seen, h.last, h.kind)
    .filter((r) => (h.kind === "post" ? r.actor === h.actor : r.k === h.k && r.note === h.note) && !blockedEither(sql, h.to, r.actor)) : [];
  if (!rows.length) { sql.exec("DELETE FROM push_hold WHERE key = ?", key); return 0; }
  if (extra && rows.length === 1 && rows[0].id === extra) { sql.exec("DELETE FROM push_hold WHERE key = ?", key); return 0; } // 只剩剛來的這一則：照平常那樣送
  const last = rows[rows.length - 1], badge = one(sql, 'SELECT COUNT(*) AS c FROM activity WHERE "to" = ? AND at > ?', h.to, seen).c;
  const ids = rows.map((r) => r.id), made = noteOf(sql, h.to, ids);
  if (!made) { sql.exec("DELETE FROM push_hold WHERE key = ?", key); return 0; }
  sql.exec("UPDATE push_hold SET last = ?, due = ?, one = '' WHERE key = ?", last.id, Date.now() + HOLD_MS, key);
  return (await hub.socialPush(h.to, h.kind, { badge, ...made }, ids)) || 1;
}
/** 時間到了的都送出去。next = 下一串什麼時候到期（沒有就是 0；只看有記著東西的） */
export async function holdFlush(hub, sql) {
  let sent = 0;
  const now = Date.now();
  sql.exec("DELETE FROM push_hold WHERE due <= ? AND one = ''", now);
  for (const h of all(sql, "SELECT key FROM push_hold WHERE due <= ? ORDER BY due LIMIT " + HOLD_MAX, now)) {
    try { sent += await holdSend(hub, sql, h.key); } catch (_) { sql.exec("DELETE FROM push_hold WHERE key = ?", h.key); }
  }
  const n = one(sql, "SELECT MIN(due) AS d FROM push_hold WHERE one != ''");
  return { sent, next: (n && n.d) || 0 };
}
/** 回報類別用：拿片名去 TMDB 搜尋，回傳候選（片名、原文片名、年份、海報、類別代號）。有給英文片名時兩種都搜、合在一起；跟這部片同一年的排前面。
 *  金鑰是伺服器的加密設定，不會給 App；查過的記 7 天；全站一天最多新查 GENRE_FIND_DAY 次（擋程式亂打） */
const GENRE_FIND_DAY = 3000;
const GRID_N = 16, GRID_TOPIC_MAX = 8; // 年度 16 格：幾格、題目最多幾個字
const LINKY = /https?:|www\.|\.(com|net|org|tw|cc|io|me|ly)\b|@\w/i; // 看起來像連結、網域、帳號的字
// 個人頁顯示的收藏：每一種最多幾筆
const FAV_PUB = { m: 200, c: 80, i: 100, p: 200 };
const favTxt = (v, n) => Array.from(String(v || "").replace(/[\s<>]+/g, " ").trim()).slice(0, n).join("");
/** App 送來的收藏清單：只留顯示要用的欄位；海報只收 TMDB 的圖、影人照片只收 TMDB 的路徑 */
function favPubClean(kind, list) {
  const out = [], seen = {};
  for (const x of Array.isArray(list) ? list : []) {
    let o = null;
    if (kind === "m") { const k = favTxt(x && x.k, 200), t = favTxt(x && x.t, 120); const p = String((x && x.p) || ""); if (k && t) o = { k, t, ...(/^https:\/\/image\.tmdb\.org\/t\/p\/\w+\/[\w-]+\.(jpg|png)$/.test(p) ? { p } : {}), ...(Number.isInteger(x.y) && x.y > 1880 && x.y < 2100 ? { y: x.y } : {}), ...(/^tt\d{6,10}$/.test(String(x.i || "")) ? { i: x.i } : {}) }; }
    else if (kind === "c") { const id = favTxt(x && x.id, 60), n = favTxt(x && x.n, 60); if (id && n) o = { id, n }; }
    else if (kind === "i") { const n = favTxt(x, 60); if (n) o = n; }
    else if (kind === "p") { const id = Number(x && x.id) | 0, n = favTxt(x && x.n, 60), img = String((x && x.img) || ""); if (id > 0 && n) o = { id, n, ...(/^\/[\w-]+\.(jpg|png)$/.test(img) ? { img } : {}) }; }
    const key = o && JSON.stringify(kind === "m" ? o.k : kind === "i" ? o : o.id);
    if (!o || seen[key] || LINKY.test(JSON.stringify(kind === "m" ? o.t : kind === "i" ? o : o.n))) continue;
    seen[key] = 1; out.push(o);
    if (out.length >= FAV_PUB[kind]) break;
  }
  return out;
}
/** 某個人開放在個人頁的收藏：{ m: [...], c: [...] }（沒開的那一種不會有） */
function favPubOf(sql, uid) {
  const out = {};
  for (const r of all(sql, "SELECT kind, data FROM fav_pub WHERE uid = ?", uid)) { try { out[r.kind] = JSON.parse(r.data); } catch (_) {} }
  return out;
}
/** 特典的類型（固定清單）；想寫更細的（「威秀限定第二彈」）填在名稱 */
const UPLOAD_DAY = 20; // 特典照片＋貼文圖片：每人每天最多上傳幾張
// 紀念票的票根樣式回報（選項跟 src/stub.ts 的 STUB_PAPER／STUB_DIR／STUB_COLORS 一樣）：每人每天最多幾則、照片留幾天
const STUB_DAY = 5, STUB_KEEP = 30 * 864e5;
const STUB_PAPER = ["card", "thermal", "other"], STUB_DIR = ["v", "h"];
const STUB_COLORS = ["#FAFAF7", "#F3DE8A", "#E7B479", "#D58EA1", "#C8372D", "#998EB4", "#71BBE5", "#2F2F7A", "#A3C9A4", "#B9A3B8", "#9A9A9A", "#1C1C1E"];
const AVATAR_DAY = 5; // 大頭貼：每人每天最多換幾次（自己算，不佔上面的額度）
const AVATAR_KEEP = 6; // 大頭貼：用過的照片留最近幾張（含現在用的）讓本人選回來，更舊的從 ImgBB 刪掉
const POST_IMGS = 4; // 一則貼文最多幾張照片
const GIFT_KINDS = ["poster", "card", "other"], GIFT_SIZES = ["", "a3", "a4", "a5", "b2", "b3", "b4", "b5", "other", "unknown"], GIFT_HALLS = ["", "std", "imax", "4dx", "dolby", "screenx", "other"];
const GIFT_MAX = 500, GIFT_WALL_DAY = 1500;
/** 片庫的一部片照原本的 TMDB 編號重查一次、寫回去；新的是空白就留舊的。out = ok／blank（有幾項留舊的，不記成今天查過）／gone（TMDB 沒有這一部）。
 *  片名和 IMDb 編號不動（imdb = TMDB 現在記的編號，給 filmCatch 用）。force = 太舊了，空白也照新的 */
async function filmAgain(sql, id, day, ask, force = false) {
  const { d } = await askFilm(ask, id, "", "credits,translations");
  if (!d || d.adult) return { out: "gone", imdb: "" };
  const r = one(sql, "SELECT * FROM films WHERE tmdb = ?", id), g = (Array.isArray(d.genres) ? d.genres : []).map((x) => x && x.id).filter((x) => Number.isInteger(x)).slice(0, 8);
  const { e, blank } = await putIntro(force ? null : { ...(r.intro ? { t: r.intro } : {}), ...(r.il ? { l: r.il } : {}), ...(r.dir ? { d: r.dir } : {}), ...(r.cast ? { c: r.cast } : {}) }, d);
  const cast = creditsOf(d.credits).cast || e.c || ""; // 演員整份都收（簡介檔那邊有長度上限，這裡沒有）
  let p = await checkPoster(ask, d, r.p);
  if (r.p && !p && !force) { p = r.p; blank.push("海報"); }
  const rt = Number.isInteger(d.runtime) && d.runtime > 0 && d.runtime < 1000 ? d.runtime : force ? 0 : r.rt, il = e.l || "";
  if (r.g !== "[]" && !g.length && !force) blank.push("類別");
  sql.exec("UPDATE films SET o = ?, y = ?, p = ?, g = ?, intro = ?, il = ?, iq = 1, dir = ?, cast = ?, rt = ?, cv = 2" + (blank.length ? "" : ", qa = " + day) + " WHERE tmdb = ?",
    String(d.original_title || r.o).slice(0, 100), Number(String(d.release_date || "").slice(0, 4)) || r.y, p, g.length || force ? JSON.stringify(g) : r.g, e.t || "", il, e.d || "", cast, rt, id);
  return { out: blank.length ? "blank" : "ok", imdb: /^tt\d{6,10}$/.test(String(d.imdb_id || "")) ? d.imdb_id : "" };
}
/** 片庫的定期重查（每天夜間分幾次，由 push.js 的 run 呼叫）：照原本的 TMDB 編號，舊的先；規則跟資料流程同一套（tools/tmdb-fresh.mjs）。
 *  片名和 IMDb 編號不動（片友的評分、貼文、片單用它們認片）；新的是空白就留舊的再試，滿 175 天還查不到就清掉海報、簡介這些內容，只留片名和編號。
 *  狀態放在 genre_find 的「#ff」（試過的日子、今天查了幾筆）。ask 給測試用 */
export async function filmFresh(env, sql, now = Date.now(), ask = (p) => tmAsk(env, sql, p), gap = 100) {
  const day = dayNum(now), rows = new Map(sql.exec("SELECT tmdb, imdb, y, at, qa FROM films").toArray().map((r) => [String(r.tmdb), r]));
  if (!rows.size) return null;
  let st = {}; try { st = JSON.parse(one(sql, "SELECT v FROM genre_find WHERE k = '#ff'").v); } catch (_) {}
  st.at = {}; st.t ||= {}; st.x ||= {};
  const atOf = (k) => { const r = rows.get(k); return r.qa || dayNum(r.at); };
  const out = await freshRun(st, [...rows.keys()], atOf, day, {
    gap, parts: 8,
    one: async (k, force) => {
      const { out } = await filmAgain(sql, Number(k), day, ask, force);
      if (out === "ok") rows.get(k).qa = day;
      return out;
    },
    drop: (k) => sql.exec("UPDATE films SET o = '', y = 0, p = '', g = '[]', intro = '', il = '', dir = '', cast = '', rt = 0, iq = 1, cv = 2, qa = " + day + " WHERE tmdb = ?", Number(k)),
  });
  findPut(sql, "#ff", JSON.stringify({ t: st.t, x: st.x, run: st.run }));
  return out;
}
/** 建檔時 TMDB 還沒有海報的新片（還沒上映、去年以後的、或還不知道哪一年）：有人打開時就重查，不等定期重查；一部片一天一次，連不上的隔 1 小時再試。
 *  原本沒有 IMDb 編號、現在有了的一起補，片友紀錄上記的 tm… 也改成正式編號（管理員合併／分開時用 tm… 記了例外的不補，免得對不回去）。
 *  回傳最新的那一筆；不用查、查不到就是原本的 */
export async function filmCatch(env, sql, row, now = Date.now(), ask = (p) => tmAsk(env, sql, p)) {
  if (!catchDue(sql, row, now)) return row;
  const ck = "fp:" + row.tmdb, mark = (at) => sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, '', ?) ON CONFLICT(k) DO UPDATE SET at = excluded.at", ck, at);
  mark(now); // 先記再查：同時好幾個人打開也只查一次
  try {
    const { imdb } = await filmAgain(sql, row.tmdb, dayNum(now), ask), tm = "tm" + row.tmdb;
    if (imdb && !row.imdb && !one(sql, "SELECT 1 AS x FROM film_alias WHERE fid = ?", tm)) {
      sql.exec("UPDATE films SET imdb = ? WHERE tmdb = ?", imdb, row.tmdb);
      for (const tb of ["entries", "gifts"]) sql.exec("UPDATE " + tb + " SET fid = ? WHERE fid = ?", imdb, tm); // 一部片只會做一次
    }
  } catch (_) { mark(now - 23 * 36e5); return row; }
  return one(sql, "SELECT * FROM films WHERE tmdb = ?", row.tmdb) || row;
}
/** 這部片現在該不該重查（缺海報的新片、一天內沒查過） */
function catchDue(sql, r, now = Date.now()) {
  if (r.p || (r.y && r.y < new Date(now).getUTCFullYear() - 1)) return false;
  const t = one(sql, "SELECT at FROM genre_find WHERE k = ?", "fp:" + r.tmdb);
  return !t || now - t.at >= 864e5;
}
/** 片庫裡滿 150 天還沒重查成功的（片名），給管理員看 */
export function filmLate(sql, now = Date.now()) {
  const rows = new Map(sql.exec("SELECT tmdb, title, at, qa FROM films").toArray().map((r) => [String(r.tmdb), r]));
  return overdue({}, [...rows.keys()], (k) => rows.get(k).qa || dayNum(rows.get(k).at), dayNum(now)).late.map((k) => rows.get(k).title);
}
/** 只是暫存的 TMDB 查詢結果：滿 150 天的清掉，用到時會再查（以前編號對照表 lbx_map、genre_find 的 id: 一直留著） */
export function tmdbSweep(sql, now = Date.now()) {
  tvSweep(sql, now);
  const old = now - 150 * 864e5;
  sql.exec("DELETE FROM genre_find WHERE at < ?", old); sql.exec("DELETE FROM lbx_map WHERE at < ?", old); sql.exec("DELETE FROM film_pick WHERE at < ?", now - PICK_DROP);
}
/** 這部片（IMDb 編號）在 TMDB 上的全部海報：中文、無字、英文排前面，最多 150 張。查過的記 7 天；每天全站最多查 GIFT_WALL_DAY 部新的 */
/** 電影頁「相關電影」：這部片在 TMDB 屬於哪個系列、系列裡有哪幾部（片名、年份、海報、IMDb 編號）。用到才查、查了存起來：
 *  一部片屬於哪個系列存 30 天，系列的內容存 7 天（新的一集公布後一週內會跟上）。沒有系列回傳 null。一天最多向 TMDB 查 REL_DAY 部片 */
/** 問 TMDB 一次（算進每天的上限）。出錯丟 no tmdb／busy／tmdb … */
async function tmAsk(env, sql, path) {
  const token = String(env.TMDB_TOKEN || "").trim();
  if (!token) throw new Error("no tmdb");
  const day = "#" + new Date().toISOString().slice(0, 10), n = Number((sql.exec("SELECT v FROM genre_find WHERE k = ?", day).toArray()[0] || {}).v) || 0;
  if (n >= GENRE_FIND_DAY) throw new Error("busy");
  findPut(sql, day, String(n + 1));
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3", v3 = /^[0-9a-f]{32}$/i.test(token);
  const r = await fetch(base + path + (v3 ? (path.includes("?") ? "&" : "?") + "api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("tmdb " + r.status);
  return r.json();
}
/** 待看清單「幫我挑一部」：一批電影編號（tt… 或 tm…）→ 片長、類別、台灣分級、訂閱或免費就能看的平台、簡介。一部片只問 TMDB 一次，全部一起拿。
 *  用到才查、查了才存（所有人共用；PICK_KEEP 內不重查，最久留 PICK_DROP——TMDB 的條款規定不可以存超過 6 個月）。
 *  每天的上限 PICK_DAY 自己算，不佔找電影、認片的 GENRE_FIND_DAY。查不到、額度滿了：有舊的用舊的，沒有就不回這一部（App 會說讀不到，不當成「沒有平台」） */
export const PICK_ASK = 40; // 一次最多幾部（免費方案一個請求最多對外連 50 次）
const PICK_DAY = 3000, PICK_KEEP = 3 * 864e5, PICK_DROP = 120 * 864e5;
const PICK_AT = { 8: "nf", 1796: "nf", 337: "dp", 159: "cp", 119: "pv", 9: "pv", 2100: "pv", 1899: "hb", 350: "ap", 2800: "pt" }; // TMDB 的平台編號 → 代號（跟 src/pick.ts 的 PICK_PLACES 一樣；含廣告的方案算同一家）
export async function filmPicks(env, sql, ids) {
  const now = Date.now(), out = {}, old = {}, need = [];
  for (const id of ids) {
    const r = sql.exec("SELECT v, at FROM film_pick WHERE k = ?", id).toArray()[0];
    if (r) old[id] = JSON.parse(r.v);
    if (r && now - r.at < PICK_KEEP) out[id] = old[id]; else need.push(id);
  }
  if (!need.length) return out;
  const token = String(env.TMDB_TOKEN || "").trim(), base = env.TMDB_BASE || "https://api.themoviedb.org/3", v3 = /^[0-9a-f]{32}$/i.test(token);
  const day = "#pick" + new Date().toISOString().slice(0, 10), n = Number((sql.exec("SELECT v FROM film_pick WHERE k = ?", day).toArray()[0] || {}).v) || 0;
  const go = token ? need.slice(0, Math.max(0, PICK_DAY - n)) : [];
  const put = (k, v) => sql.exec("INSERT INTO film_pick (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, v, Date.now());
  if (go.length) { if (!n) sql.exec("DELETE FROM film_pick WHERE at < ?", now - PICK_DROP); put(day, String(n + go.length)); }
  await Promise.all(go.map(async (id) => {
    try {
      const r = await fetch(base + "/movie/" + (id.startsWith("tm") ? id.slice(2) : id) + "?language=zh-TW&append_to_response=watch/providers,release_dates" + (v3 ? "&api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) }, signal: AbortSignal.timeout(10000) });
      if (!r.ok && r.status !== 404) return;
      const d = r.ok ? await r.json() : null;
      const v = d && Number.isInteger(d.id) && !d.adult && (id.startsWith("tm") || d.imdb_id === id) ? pickOf(d) : {}; // {} = TMDB 沒有這部片
      out[id] = v; put(id, JSON.stringify(v));
    } catch (_) { /* 這一部沒讀到：下面用舊的 */ }
  }));
  for (const id of need) if (!out[id] && old[id]) out[id] = old[id];
  return out;
}
/** TMDB 的一部片 → { tm, y 年份, rt 片長, g 類別代號, c 台灣分級的最低年齡, s 訂閱就能看的平台代號, f 免費看的, o 1＝沒列在選項裡的平台有, i 簡介 }，沒有的不帶 */
function pickOf(d) {
  const tw = (d["watch/providers"] && d["watch/providers"].results && d["watch/providers"].results.TW) || {}, s = [], f = [];
  let o = 0;
  for (const k of ["flatrate", "free", "ads"]) for (const x of Array.isArray(tw[k]) ? tw[k] : []) {
    const c = PICK_AT[x && x.provider_id];
    if (!c) o = 1; else if (!s.includes(c) && !f.includes(c)) (k === "flatrate" ? s : f).push(c);
  }
  const rel = (((d.release_dates && d.release_dates.results) || []).find((x) => x && x.iso_3166_1 === "TW") || {}).release_dates || [];
  const ages = rel.map((x) => certAge(x && x.certification)).filter((x) => x >= 0), y = Number(String(d.release_date || "").slice(0, 4)) || 0;
  const g = (d.genres || []).map((x) => x && x.id).filter((x) => Number.isInteger(x)).slice(0, 10), i = cleanIntro(d.overview).slice(0, 160);
  return { tm: d.id, ...(y ? { y } : {}), ...(Number.isInteger(d.runtime) && d.runtime >= 20 && d.runtime <= 900 ? { rt: d.runtime } : {}), ...(g.length ? { g } : {}), ...(ages.length ? { c: Math.max(...ages) } : {}), ...(s.length ? { s } : {}), ...(f.length ? { f } : {}), ...(o ? { o } : {}), ...(i ? { i } : {}) };
}
/** TMDB 上台灣分級的寫法（「0+」「12+」「輔12級」「普遍級」…）→ 最低年齡；看不懂回 -1。同一部片有好幾個時取最嚴的 */
function certAge(t) {
  const s = String(t || "").trim();
  if (!s) return -1;
  const n = (s.match(/\d+/) || [])[0];
  return n !== undefined ? [18, 15, 12, 6, 0].find((a) => Number(n) >= a) : /限|^R$/.test(s) ? 18 : /輔/.test(s) ? 12 : /護|^P$/.test(s) ? 6 : /普|^G$/.test(s) ? 0 : -1;
}
const findPut = (sql, k, v) => sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, v, Date.now());
const tmErr = (e) => { const m = String((e && e.message) || e); return m === "no tmdb" ? json({ error: m }, 503) : m === "busy" ? json({ error: "too many" }, 429) : json({ error: "tmdb failed" }, 502); };
/** IMDb 編號 → TMDB 電影編號（0 = TMDB 沒有，7 天後再問）。用到才查、查了才存，跟片長共用同一份對照（tmid:…） */
export async function tmidOf(env, sql, imdb) {
  const get = (k) => sql.exec("SELECT v, at FROM genre_find WHERE k = ?", k).toArray()[0];
  const had = Number((get("tmid:" + imdb) || {}).v) || 0;
  if (had) return had;
  const miss = get("tmno:" + imdb);
  if (miss && Date.now() - miss.at < 7 * 864e5) return 0;
  const mv = (((await tmAsk(env, sql, "/find/" + imdb + "?external_source=imdb_id")) || {}).movie_results || [])[0];
  const id = mv && Number.isInteger(mv.id) ? mv.id : 0;
  findPut(sql, (id ? "tmid:" : "tmno:") + imdb, String(id));
  return id;
}
/** 台灣的串流平台：{ tm, list: [[平台, 圖示路徑, 方式…]] }，方式是 sub 訂閱、free 免費、rent 租借、buy 購買。TMDB 一時連不上就用舊的那一份 */
export async function filmStreams(env, sql, tm) {
  if (!tm) return { tm: 0, list: [] };
  const k = "wp:" + tm, old = sql.exec("SELECT v, at FROM genre_find WHERE k = ?", k).toArray()[0];
  if (old && Date.now() - old.at < 864e5) return { tm, list: JSON.parse(old.v) };
  let tw;
  try { const d = await tmAsk(env, sql, "/movie/" + tm + "/watch/providers"); tw = (d && d.results && d.results.TW) || {}; }
  catch (e) { if (old) return { tm, list: JSON.parse(old.v) }; throw e; }
  const list = twProviders(tw);
  findPut(sql, k, JSON.stringify(list));
  return { tm, list };
}
const REL_DAY = 3000;
async function filmRelated(env, sql, token, imdb) {
  const put = (k, v) => sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, v, Date.now());
  const hit = (k, days) => { const r = sql.exec("SELECT v, at FROM genre_find WHERE k = ?", k).toArray()[0]; return r && Date.now() - r.at < days * 864e5 ? r.v : null; };
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3", v3 = /^[0-9a-f]{32}$/i.test(token);
  const get = async (path) => {
    const r = await fetch(base + path + (v3 ? (path.indexOf("?") >= 0 ? "&" : "?") + "api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
    if (!r.ok) throw new Error("tmdb " + r.status);
    return r.json();
  };
  const spend = () => {
    const day = new Date().toISOString().slice(0, 10), n = Number(hit("#rel:" + day, 2)) || 0;
    if (n >= REL_DAY) throw new Error("busy");
    put("#rel:" + day, String(n + 1));
  };
  let cid = hit("rel:" + imdb, 30);
  if (cid === null) {
    spend();
    const mv = ((await get("/find/" + imdb + "?external_source=imdb_id")).movie_results || [])[0];
    const d = mv && mv.id ? await get("/movie/" + mv.id + "?language=zh-TW") : null;
    cid = String((d && d.belongs_to_collection && d.belongs_to_collection.id) || 0);
    put("rel:" + imdb, cid);
  }
  if (!Number(cid)) return null;
  const saved = hit("col:" + cid, 7);
  if (saved) return JSON.parse(saved);
  spend();
  const c = await get("/collection/" + cid + "?language=zh-TW");
  const parts = (c.parts || []).filter((x) => x && x.id).sort((a, b) => String(a.release_date || "9999").localeCompare(String(b.release_date || "9999"))).slice(0, 24);
  const ids = await Promise.all(parts.map((x) => get("/movie/" + x.id + "/external_ids").then((r) => (/^tt\d{6,10}$/.test(String(r.imdb_id || "")) ? r.imdb_id : ""), () => "")));
  const out = {
    name: String(c.name || "").replace(/\s*[（(]\s*系列\s*[)）]\s*$|\s*系列\s*$|\s+Collection\s*$/i, "").slice(0, 60),
    parts: parts.map((x, i) => ({ id: x.id, t: String(x.title || "").slice(0, 120), o: String(x.original_title || "").slice(0, 120), y: Number(String(x.release_date || "").slice(0, 4)) || 0, p: /^\/[\w.-]+$/.test(String(x.poster_path || "")) ? x.poster_path : "", imdb: ids[i] })),
  };
  put("col:" + cid, JSON.stringify(out));
  return out;
}
/** 影人頁：這個人（TMDB 人物編號）的名字、照片和全部電影作品（演員、導演、監製、編劇）。用到才查、查了存 7 天；一天最多向 TMDB 查 PERSON_DAY 次（找影人另外算，也是 PERSON_DAY 次）。
 *  r = 身分（1 演員、2 導演、4 監製、8 編劇，可以相加），跟人名索引（tools/people.mjs）同一套 */
const PERSON_DAY = 3000;
function personTools(env, sql, token, cap = "#per:") {
  const put = (k, v) => sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, v, Date.now());
  const hit = (k, days) => { const r = sql.exec("SELECT v, at FROM genre_find WHERE k = ?", k).toArray()[0]; return r && Date.now() - r.at < days * 864e5 ? r.v : null; };
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3", v3 = /^[0-9a-f]{32}$/i.test(token);
  const get = async (path) => {
    const r = await fetch(base + path + (v3 ? (path.indexOf("?") >= 0 ? "&" : "?") + "api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error("tmdb " + r.status);
    return r.json();
  };
  const spend = () => {
    const day = new Date().toISOString().slice(0, 10), n = Number(hit(cap + day, 2)) || 0;
    if (n >= PERSON_DAY) throw new Error("busy");
    put(cap + day, String(n + 1));
  };
  return { put, hit, get, spend };
}
const tmdbImg = (s) => (/^\/[\w.-]+$/.test(String(s || "")) ? String(s) : "");
async function personFilms(env, sql, token, id) {
  const { put, hit, get, spend } = personTools(env, sql, token);
  const saved = hit("per2:" + id, 7);
  if (saved) return JSON.parse(saved);
  spend();
  const d = await get("/person/" + id + "?language=zh-TW&append_to_response=movie_credits,translations");
  if (!d || !d.id) { put("per2:" + id, "null"); return null; }
  // 簡介：有繁體中文的用繁中；沒有就依序用其他中文、英文、或 TMDB 上有的任何一種（bl = 是哪一種語言，App 據此決定要不要給「翻譯」鈕）
  const bioOf = () => {
    const cut = (t) => String(t || "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2000);
    const own = cut(d.biography);
    const tr = ((d.translations && d.translations.translations) || []).map((x) => ({ l: String(x.iso_639_1 || ""), c: String(x.iso_3166_1 || ""), t: cut(x.data && x.data.biography) })).filter((x) => x.t);
    const tw = tr.find((x) => x.l === "zh" && x.c === "TW");
    if (tw) return { b: tw.t, bl: "zh-TW" };
    const zh = tr.find((x) => x.l === "zh" && x.c === "HK") || tr.find((x) => x.l === "zh"), en = tr.find((x) => x.l === "en"), any = zh || en || tr[0];
    if (any) return { b: any.t, bl: any.l === "zh" ? "zh-" + any.c : any.l };
    return own ? { b: own, bl: "" } : {};
  };
  const day = (v) => (/^\d{4}-\d\d-\d\d$/.test(String(v || "")) ? String(v) : "");
  const about = { ...bioOf(), ...(day(d.birthday) ? { bd: day(d.birthday) } : {}), ...(day(d.deathday) ? { dd: day(d.deathday) } : {}), ...(d.place_of_birth ? { pl: String(d.place_of_birth).slice(0, 80) } : {}) };
  const films = new Map();
  const add = (x, bit) => {
    if (!x || !x.id || x.adult) return;
    const f = films.get(x.id) || { id: x.id, t: String(x.title || "").slice(0, 120), o: String(x.original_title || "").slice(0, 120), d: /^\d{4}-\d\d-\d\d$/.test(String(x.release_date || "")) ? x.release_date : "", p: tmdbImg(x.poster_path), r: 0 };
    f.r |= bit; films.set(x.id, f);
  };
  const mc = d.movie_credits || {};
  for (const x of mc.cast || []) add(x, 1);
  for (const x of mc.crew || []) { const bit = x.job === "Director" ? 2 : x.job === "Producer" ? 4 : x.job === "Screenplay" || x.job === "Writer" ? 8 : 0; if (bit) add(x, bit); }
  const list = [...films.values()].filter((f) => f.t && (f.d || f.p)).sort((a, b) => (b.d || "0").localeCompare(a.d || "0")).slice(0, 300)
    .map((f) => ({ id: f.id, t: f.t, ...(f.o && f.o !== f.t ? { o: f.o } : {}), y: Number(f.d.slice(0, 4)) || 0, p: f.p, r: f.r }));
  const out = { id: d.id, name: String(d.name || "").slice(0, 60), p: tmdbImg(d.profile_path), ...about, films: list };
  put("per2:" + id, JSON.stringify(out));
  return out;
}
/** 找影人（片刻的人名索引裡沒有的人）：TMDB 的人物搜尋，最多 8 位。同一個字查過的存 1 天 */
async function personFind(env, sql, token, q) {
  const { put, hit, get, spend } = personTools(env, sql, token, "#pfind:"); // 找影人另外算額度（首頁搜尋會自動查，不要吃掉影人頁的）
  const k = "pq:" + q.toLowerCase();
  const saved = hit(k, 1);
  if (saved) return JSON.parse(saved);
  spend();
  const d = await get("/search/person?language=zh-TW&include_adult=false&query=" + encodeURIComponent(q));
  const list = ((d && d.results) || []).filter((x) => x && x.id && x.name && !x.adult).slice(0, 8)
    .map((x) => ({ id: x.id, name: String(x.name).slice(0, 60), ...(x.original_name && x.original_name !== x.name ? { o: String(x.original_name).slice(0, 60) } : {}), p: tmdbImg(x.profile_path), k: String(x.known_for_department || "").slice(0, 20) }));
  put(k, JSON.stringify(list));
  return list;
}
/** 把一張上傳的照片從 ImgBB 刪掉（刪除帳號、管理員拿掉照片時）。ImgBB 沒有刪除用的 API，只有上傳時發給我們的「刪除頁」網址：
 *  這裡做的就是打開那一頁、按下它的刪除鈕（送出頁面上的表單）。回傳 true = ImgBB 回覆刪除成功；其他情況一律 false，由管理員到刪除頁手動刪。
 *  請求不帶使用者或片刻的任何識別資料 */
/** 這個人上傳過、現在沒在用的大頭貼：從 ImgBB 刪掉（沒刪成功的標 rm = 2，由管理員手動刪）。keep = 現在用的那一張 */
/** 大頭貼從 ImgBB 刪掉：傳了沒用的（used = 0），和用過的照片裡比最近 AVATAR_KEEP 張還舊的；現在用的那張（keep）不動 */
async function dropAvatars(hub, sql, uid, keep) {
  const keepUsed = all(sql, "SELECT id FROM uploads WHERE uid = ? AND kind = 'avatar' AND gone = 0 AND used > 0 ORDER BY used DESC LIMIT ?", uid, AVATAR_KEEP).map((r) => r.id);
  const drop = sql.exec("SELECT id, url, del FROM uploads WHERE uid = ? AND kind = 'avatar' AND gone = 0 AND url != ?", uid, keep || "").toArray().filter((u) => keepUsed.indexOf(u.id) < 0).slice(0, 12);
  await dropUploads(hub, sql, drop);
}
/** 票根回報的照片：處理完的、滿 30 天的，和傳了沒送出回報的（超過一天），從 ImgBB 刪掉（一次最多 4 張） */
async function stubSweep(hub, sql) {
  const now = Date.now();
  const rows = all(sql, "SELECT u.id, u.url, u.del FROM uploads u LEFT JOIN stub_reports r ON r.url = u.url WHERE u.kind = 'stub' AND u.gone = 0 AND (r.done = 1 OR u.at < ? OR (r.id IS NULL AND u.at < ?)) LIMIT 4", now - STUB_KEEP, now - 864e5);
  for (const u of rows) sql.exec("UPDATE stub_reports SET url = '' WHERE url = ?", u.url);
  await dropUploads(hub, sql, rows);
}
async function dropUploads(hub, sql, list) {
  for (const u of list) {
    sql.exec("DELETE FROM upload_reports WHERE url = ?", u.url);
    const ok = await imgbbRemove(hub.env, u.del).catch(() => false);
    sql.exec("UPDATE uploads SET gone = 1, share = 0, rm = ? WHERE id = ?", ok ? 1 : 2, u.id);
  }
}
async function imgbbRemove(env, del) {
  const m = /^https:\/\/ibb\.co\/([A-Za-z0-9]{3,20})\/([A-Za-z0-9]{8,80})$/.exec(String(del || ""));
  if (!m) return false;
  const base = env.IBB_BASE || "https://ibb.co";
  try {
    const page = await fetch(`${base}/${m[1]}/${m[2]}`, { signal: AbortSignal.timeout(15000) });
    if (!page.ok) return false;
    const tok = (/auth_token["']?\s*[=:]\s*["']([0-9a-f]{16,80})["']/.exec(await page.text()) || [])[1];
    if (!tok) return false;
    const cookie = (page.headers.getSetCookie ? page.headers.getSetCookie() : []).map((c) => c.split(";")[0]).join("; ");
    const body = new URLSearchParams({ auth_token: tok, pathname: `/${m[1]}/${m[2]}`, action: "delete", delete: "image", from: "resource", "deleting[id]": m[1], "deleting[hash]": m[2] });
    const r = await fetch(base + "/json", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded; charset=UTF-8", accept: "application/json", ...(cookie ? { cookie } : {}) }, body: body.toString(), signal: AbortSignal.timeout(15000) });
    const d = await r.json().catch(() => null);
    return !!(r.ok && d && (d.status_code === 200 || (d.success && d.success.code === 200)));
  } catch (_) { return false; }
}
async function giftWall(env, sql, token, imdb, fresh) {
  const k = "img4:" + imdb; // img2 = 多記了海報的地區（中文要分得出臺灣版）；img3 = 不再只留前 240 張；img4 = 多了背景圖（橫的，b: 1）
  const hit = sql.exec("SELECT v, at FROM genre_find WHERE k = ?", k).toArray()[0];
  // fresh：使用者剛到 TMDB 補了海報，要重抓；同一部片五分鐘內抓過就不再抓（免得被拿來一直打 TMDB）
  if (hit && Date.now() - hit.at < (fresh ? 5 * 60e3 : 7 * 864e5)) return JSON.parse(hit.v);
  const day = new Date().toISOString().slice(0, 10);
  const used = sql.exec("SELECT v FROM genre_find WHERE k = ?", "#img:" + day).toArray()[0];
  const n = used ? Number(used.v) || 0 : 0;
  if (n >= GIFT_WALL_DAY) throw new Error("busy");
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "#img:" + day, String(n + 1), Date.now());
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3";
  const v3 = /^[0-9a-f]{32}$/i.test(token);
  const get = async (path) => {
    const r = await fetch(base + path + (v3 ? (path.indexOf("?") >= 0 ? "&" : "?") + "api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
    if (!r.ok) throw new Error("tmdb " + r.status);
    return r.json();
  };
  const mv = ((await get("/find/" + imdb + "?external_source=imdb_id")).movie_results || [])[0];
  let list = [];
  if (mv && mv.id) {
    // 順便記下這部片在 TMDB 的編號（給「到 TMDB 上傳海報」的連結用）
    sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "tmid:" + imdb, String(mv.id), Date.now());
    const rank = (l, r) => (l === "zh" && r === "TW" ? -1 : (() => { const i = ["zh", "", "en", "ja", "ko"].indexOf(l); return i < 0 ? 9 : i; })());
    const imgs = await get("/movie/" + mv.id + "/images");
    list = (imgs.posters || [])
      .filter((p) => p && /^\/[\w.-]+$/.test(p.file_path || ""))
      .map((p, i) => ({ p: p.file_path, l: String(p.iso_639_1 || "").replace(/[^a-z]/gi, "").slice(0, 2).toLowerCase(), r: String(p.iso_3166_1 || "").replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase(), i }))
      .sort((a, b) => rank(a.l, a.r) - rank(b.l, b.r) || a.i - b.i).slice(0, 3000).map((x) => ({ p: x.p, l: x.l, r: x.r })); // TMDB 有幾張就給幾張（3000 只是保險，實際最多幾百張）
    // 背景圖（TMDB 的 backdrops，橫的）：橫式海報、橫幅這類特典可以從這裡挑。排在海報後面，自己一組
    list = list.concat((imgs.backdrops || [])
      .filter((p) => p && /^\/[\w.-]+$/.test(p.file_path || ""))
      .map((p, i) => ({ p: p.file_path, l: String(p.iso_639_1 || "").replace(/[^a-z]/gi, "").slice(0, 2).toLowerCase(), r: String(p.iso_3166_1 || "").replace(/[^a-z]/gi, "").slice(0, 2).toUpperCase(), i }))
      .sort((a, b) => rank(a.l, a.r) - rank(b.l, b.r) || a.i - b.i).slice(0, 1000).map((x) => ({ p: x.p, l: x.l, r: x.r, b: 1 })));
  }
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, JSON.stringify(list), Date.now());
  return list;
}
/** 給 App 的電影編號：只給正式的（tt… IMDb、tm… TMDB）；暫時編號和空的不給，App 就照舊用片名找 */
const fidOut = (r) => (/^(tt|tm)\d+$/.test(r.fid || "") ? { fid: r.fid } : {});
const giftOut = (r) => ({ ...fidOut(r), id: r.id, k: r.k, title: r.title, kind: r.kind, size: r.size || "", hall: r.hall || "", name: r.name, cinema: r.cinema, d: r.d, img: r.img, at: r.at });
const filmOut = (r) => ({ tmdb: r.tmdb, title: r.title, id: r.imdb, o: r.o, y: r.y, p: r.p, g: (() => { try { return JSON.parse(r.g) || []; } catch (_) { return []; } })(), intro: r.intro, ...(r.il ? { il: r.il } : {}), director: r.dir, cast: r.cast, rt: r.rt });
/** 片庫建檔：TMDB 的這一部還沒建過就向 TMDB 查一次、存下來；建過的直接回傳（片名、對應從此固定）。
 *  dis = App 發現片名跟場次／票房資料裡另一部不同年的片相同：片名後面加上〔年份〕分開。片庫裡已經有同名的別部片時也會加 */
async function filmDetail(env, sql, token, id) {
  const ck = "fd3:" + id; // fd3：沒有中文簡介時多問其他語言（fd2：演員整份都收）
  const c = sql.exec("SELECT v, at FROM genre_find WHERE k = ?", ck).toArray()[0];
  if (c && Date.now() - c.at < 7 * 864e5) return JSON.parse(c.v);
  const day = new Date().toISOString().slice(0, 10);
  const used = sql.exec("SELECT v FROM genre_find WHERE k = ?", "#" + day).toArray()[0];
  const n = used ? Number(used.v) || 0 : 0;
  if (n >= GENRE_FIND_DAY) throw new Error("busy");
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "#" + day, String(n + 1), Date.now());
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3";
  const v3 = /^[0-9a-f]{32}$/i.test(token);
  const path = "/movie/" + id + "?language=zh-TW&append_to_response=credits";
  const r = await fetch(base + path + (v3 ? "&api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("tmdb " + r.status);
  const d = await r.json();
  if (!d || d.id !== id || d.adult) return null;
  const cr = creditsOf(d.credits);
  // 只留建檔要用的欄位（整包演職員表很大）
  // 沒有繁中簡介：照資料流程同一個順序問港繁 → 英文 → 原文（introAny；簡體不收），外文的記語言代號。問不到就留空，不擋建檔
  let io = { t: cleanIntro(d.overview) };
  if (!io.t) {
    const tget = async (p2) => { const r2 = await fetch(base + p2 + (v3 ? (p2.includes("?") ? "&" : "?") + "api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } }); if (!r2.ok) throw new Error("tmdb " + r2.status); return r2.json(); };
    io = await introAny(tget, id, "", String(d.original_language || "")).catch(() => ({}));
  }
  const keep = { id, title: d.title, original_title: d.original_title, release_date: d.release_date, imdb_id: d.imdb_id, poster_path: d.poster_path, genres: (Array.isArray(d.genres) ? d.genres : []).map((x) => ({ id: x && x.id })), overview: io.t || "", ...(io.t && io.l ? { il: String(io.l).slice(0, 5) } : {}), runtime: d.runtime, dir: cr.director, cast: cr.cast };
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", ck, JSON.stringify(keep), Date.now());
  return keep;
}
/** filmDetail 存的簡介：外文的建檔時已經整理過（cleanForeignIntro），不能再過一次中文用的 cleanIntro */
const introText = (d) => (d.il ? String(d.overview || "").slice(0, 1300) : cleanIntro(d.overview));
/** 之前建檔的片只存了 10 位演員：用到的時候重查一次，換成完整的名單（片名、對應不動）。查不到、今天額度用完就先維持原樣，下次再試 */
async function filmCastFull(env, sql, token, row) {
  if (!row) return row;
  if (row.cv !== 2) {
    try {
      const d = await filmDetail(env, sql, token, row.tmdb);
      if (d) { row.dir = d.dir || row.dir; row.cast = d.cast || row.cast; sql.exec("UPDATE films SET dir = ?, cast = ?, cv = 2 WHERE tmdb = ?", row.dir, row.cast, row.tmdb); row.cv = 2; }
    } catch (_) {}
  }
  // 之前建檔時沒有中文簡介的：用到的時候問一次其他語言（iq = 1 問過了；查不到、額度用完下次再試）
  if (!row.intro && !row.iq) {
    try {
      const d = await filmDetail(env, sql, token, row.tmdb);
      if (d) { row.intro = introText(d); row.il = row.intro ? d.il || "" : ""; row.iq = 1; sql.exec("UPDATE films SET intro = ?, il = ?, iq = 1 WHERE tmdb = ?", row.intro, row.il, row.tmdb); }
    } catch (_) {}
  }
  return row;
}
/** 先看一眼這一部是 IMDb 的哪一部（還不建檔）：App 要先比對場次、票房資料裡有沒有同一部，有就開那一頁、不另外建檔 */
async function filmPeek(env, sql, token, id) {
  const hit = sql.exec("SELECT * FROM films WHERE tmdb = ?", id).toArray()[0];
  if (hit) { const f = await filmCatch(env, sql, hit); return { id: f.imdb, y: f.y, film: filmOut(f) }; }
  const d = await filmDetail(env, sql, token, id);
  if (!d) return null;
  return { id: /^tt\d+$/.test(String(d.imdb_id || "")) ? d.imdb_id : "", y: Number(String(d.release_date || "").slice(0, 4)) || 0, film: null };
}
async function filmOpen(env, sql, token, id, dis) {
  const hit = sql.exec("SELECT * FROM films WHERE tmdb = ?", id).toArray()[0];
  if (hit) return filmOut(await filmCastFull(env, sql, token, await filmCatch(env, sql, hit)));
  const d = await filmDetail(env, sql, token, id);
  if (!d) return null;
  const y = Number(String(d.release_date || "").slice(0, 4)) || 0;
  const name = String(d.title || d.original_title || "").replace(/\s+/g, " ").trim().slice(0, 100);
  if (!name) return null;
  const taken = (t) => sql.exec("SELECT 1 FROM films WHERE title = ?", t).toArray().length > 0;
  // 年份用〔〕包：App 算片名鍵時會把結尾的（）當成版本註記去掉，〔〕不會，兩部同名片的評分、貼文才分得開
  let title = (dis || taken(name)) && y ? name + "〔" + y + "〕" : name;
  if (taken(title)) title = name + "〔" + (y || "") + "・" + id + "〕"; // 同名又同年的另一部（極少）：再加 TMDB 編號分開
  const cr = { director: d.dir || "", cast: d.cast || "" };
  const row = {
    tmdb: id, title, imdb: /^tt\d+$/.test(String(d.imdb_id || "")) ? d.imdb_id : "", o: String(d.original_title || "").slice(0, 100), y,
    p: /^\/[\w.-]+$/.test(d.poster_path || "") ? d.poster_path : "", g: JSON.stringify((Array.isArray(d.genres) ? d.genres : []).map((x) => x && x.id).filter((x) => Number.isInteger(x)).slice(0, 8)),
    intro: introText(d), il: introText(d) ? d.il || "" : "", dir: cr.director, cast: cr.cast, rt: Number.isInteger(d.runtime) && d.runtime > 0 && d.runtime < 1000 ? d.runtime : 0,
  };
  sql.exec("INSERT INTO films (tmdb, title, imdb, o, y, p, g, intro, il, iq, dir, cast, rt, cv, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 2, ?)", row.tmdb, row.title, row.imdb, row.o, row.y, row.p, row.g, row.intro, row.il, row.dir, row.cast, row.rt, Date.now());
  return filmOut(row);
}
/** 在所有電影裡找：年份用原本的首映年（y）；TMDB 另外記的台灣上映年不一樣時放在 ty（重映片對台灣的場次、票房資料時用）。查過的記 7 天 */
async function filmFind(env, sql, token, q) {
  const k = "ff:" + q.toLowerCase();
  const hit = sql.exec("SELECT v, at FROM genre_find WHERE k = ?", k).toArray()[0];
  if (hit && Date.now() - hit.at < 7 * 864e5) return JSON.parse(hit.v);
  const day = new Date().toISOString().slice(0, 10);
  const used = sql.exec("SELECT v FROM genre_find WHERE k = ?", "#" + day).toArray()[0];
  const n = used ? Number(used.v) || 0 : 0;
  if (n >= GENRE_FIND_DAY) throw new Error("busy");
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "#" + day, String(n + 1), Date.now());
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3";
  const v3 = /^[0-9a-f]{32}$/i.test(token);
  const get = async (path) => {
    const r = await fetch(base + path + (v3 ? "&api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
    if (!r.ok) throw new Error("tmdb " + r.status);
    return r.json();
  };
  const path = "/search/movie?language=zh-TW&include_adult=false&query=" + encodeURIComponent(q);
  const [a, tw] = await Promise.all([get(path), get(path + "&region=TW").catch(() => ({ results: [] }))]);
  const yearOf = (m) => Number(String((m && m.release_date) || "").slice(0, 4)) || 0;
  const twY = {};
  for (const m of tw.results || []) if (m && m.id) twY[m.id] = yearOf(m);
  const out = (a.results || []).filter((m) => m && m.id && !m.adult).slice(0, 20).map((m) => {
    const y = yearOf(m), ty = twY[m.id] || 0;
    return { id: m.id, t: String(m.title || "").slice(0, 80), o: String(m.original_title || "").slice(0, 80), y, ...(ty && ty !== y ? { ty } : {}),
      p: /^\/[\w.-]+$/.test(m.poster_path || "") ? m.poster_path : "", g: (Array.isArray(m.genre_ids) ? m.genre_ids : []).filter((x) => Number.isInteger(x)).slice(0, 8) };
  });
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, JSON.stringify(out), Date.now());
  return out;
}
async function genreFind(env, sql, token, q, en, year) {
  const k = (q + "|" + en + "|" + year).toLowerCase();
  const hit = sql.exec("SELECT v, at FROM genre_find WHERE k = ?", k).toArray()[0];
  if (hit && Date.now() - hit.at < 7 * 864e5) return JSON.parse(hit.v);
  const day = new Date().toISOString().slice(0, 10);
  const used = sql.exec("SELECT v FROM genre_find WHERE k = ?", "#" + day).toArray()[0];
  const n = used ? Number(used.v) || 0 : 0;
  if (n >= GENRE_FIND_DAY) throw new Error("busy");
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "#" + day, String(n + 1), Date.now());
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3";
  const v3 = /^[0-9a-f]{32}$/i.test(token);
  const get = async (path) => {
    const r = await fetch(base + path + (v3 ? (path.indexOf("?") >= 0 ? "&" : "?") + "api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
    if (!r.ok) throw new Error("tmdb " + r.status);
    return r.json();
  };
  const find = async (name) => (name ? ((await get("/search/movie?language=zh-TW&region=TW&include_adult=false&query=" + encodeURIComponent(name))).results || []) : []);
  const [a, c] = await Promise.all([find(q), en && en.toLowerCase() !== q.toLowerCase() ? find(en).catch(() => []) : []]);
  const seen = {}, y = Number(year) || 0;
  const list = a.concat(c).filter((m) => m && m.id && !seen[m.id] && (seen[m.id] = 1)).map((m) => ({
    id: m.id, t: String(m.title || "").slice(0, 80), o: String(m.original_title || "").slice(0, 80), y: Number(String(m.release_date || "").slice(0, 4)) || 0,
    p: /^\/[\w.-]+$/.test(m.poster_path || "") ? m.poster_path : "", g: (Array.isArray(m.genre_ids) ? m.genre_ids : []).filter((x) => Number.isInteger(x)).slice(0, 8),
  }));
  // 同一年（重映的片差很多年，所以只是排前面、不濾掉）→ 其餘照 TMDB 原本的順序
  const near = (m) => (y && m.y ? (Math.abs(m.y - y) <= 1 ? 0 : 1) : 1);
  const out = list.map((m, i) => ({ m, i })).sort((x, z) => near(x.m) - near(z.m) || x.i - z.i).map((x) => x.m).slice(0, 10);
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, JSON.stringify(out), Date.now());
  sql.exec("DELETE FROM genre_find WHERE at < ? AND k NOT LIKE 'id:%'", Date.now() - 8 * 864e5);
  return out;
}
/** TMDB 的這一部對應 IMDb 的哪一部；null = TMDB 沒有記 IMDb 編號。查到的記 30 天；沒有的只記一天（新片常常晚一點才補上） */
async function identOfTm(env, sql, token, tid) {
  const hit = one(sql, "SELECT v, at FROM genre_find WHERE k = ?", "id:" + tid), had = hit ? JSON.parse(hit.v) : null;
  if (hit && Date.now() - hit.at < (had ? 30 : 1) * 864e5) return had;
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3", v3 = /^[0-9a-f]{32}$/i.test(token);
  const r = await fetch(base + "/movie/" + tid + "?language=en-US&append_to_response=external_ids" + (v3 ? "&api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
  if (!r.ok) throw new Error("tmdb " + r.status);
  const d = await r.json(), id = String((d.external_ids && d.external_ids.imdb_id) || d.imdb_id || "");
  const ident = /^tt\d{6,10}$/.test(id) ? { id, name: String(d.title || d.original_title || "").slice(0, 120), year: Number(String(d.release_date || "").slice(0, 4)) || 0 } : null;
  sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "id:" + tid, JSON.stringify(ident), Date.now());
  return ident;
}
/** 「確認電影」：這幾個片名在 TMDB 上可能是哪幾部、各自有沒有 IMDb 編號（im）。list = [{ k 代號, t 要試的寫法 }]，一次最多 3 部。
 *  查不成的那一部是 null（不當成沒有） */
export async function filmCan(env, sql, list) {
  const token = String(env.TMDB_TOKEN || "").trim(), found = {};
  for (const x of (Array.isArray(list) ? list : []).slice(0, 3)) {
    if (!x || typeof x.k !== "string" || !x.k || x.k.length > 200 || !Array.isArray(x.t)) continue;
    try {
      if (!token) throw new Error("no tmdb");
      let c = [];
      for (const q of x.t.filter((t) => typeof t === "string" && t.trim()).slice(0, 4)) { c = await genreFind(env, sql, token, q.trim().slice(0, 80), "", ""); if (c.length) break; }
      found[x.k] = await Promise.all(c.slice(0, 8).map(async (m) => ({ ...m, im: !!(await identOfTm(env, sql, token, m.id)) })));
    } catch (_) { found[x.k] = null; }
  }
  return { ok: true, found };
}
/** 問 TMDB：一部片的台灣片名和 IMDb 編號。先找同一年的，找不到再放寬到前後一年。查過的記在 lbx_map，一個月內不重查 */
async function lbxMatch(env, sql, token, name, year) {
  if (!name) return null;
  const k = "2|" + name.toLowerCase() + "|" + year; // 2 = 比對規則的版本（2027-01-02 起）：改了規則就加一，舊的結果不再用
  const hit = sql.exec("SELECT zh, imdb, y, at FROM lbx_map WHERE k = ?", k).toArray()[0];
  if (hit && Date.now() - hit.at < 30 * 864e5) return hit.zh ? { zh: hit.zh, imdb: hit.imdb, y: hit.y } : null;
  const base = env.TMDB_BASE || "https://api.themoviedb.org/3";
  const v3 = /^[0-9a-f]{32}$/i.test(token);
  const get = async (path) => {
    const r = await fetch(base + path + (v3 ? (path.indexOf("?") >= 0 ? "&" : "?") + "api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
    if (!r.ok) throw new Error("tmdb " + r.status);
    return r.json();
  };
  // Letterboxd 的片名就是 TMDB 的英文片名：用英文查才比得到同名的（用中文查，結果的片名是中文，會對到別部片）
  const q = "/search/movie?language=en-US&include_adult=false&query=" + encodeURIComponent(name);
  const y = /^\d{4}$/.test(year) ? Number(year) : 0;
  const yearOf = (m) => Number(String(m.release_date || "").slice(0, 4)) || 0;
  const norm = (t) => String(t || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, "and").replace(/[^\p{L}\p{N}]+/gu, "");
  const near = (m) => !y || Math.abs(yearOf(m) - y) <= 1, same = (m) => norm(m.title) === norm(name) || norm(m.original_title) === norm(name);
  let found = y ? ((await get(q + "&primary_release_year=" + y)).results || []) : [], hits = found.filter(same);
  if (!hits.length) { const more = ((await get(q)).results || []).filter(near); hits = more.filter(same); if (!found.length) found = more; }
  // 寧缺勿錯：同名同年有好幾部時，投票人數明顯多的那部才算；沒有同名的，只有一個結果、年份又一樣才算
  const gap = (m) => (y ? Math.abs(yearOf(m) - y) : 0), votes = (m) => Number(m.vote_count) || 0;
  hits.sort((a, b) => gap(a) - gap(b) || votes(b) - votes(a));
  const [h, h2] = hits;
  const pick = h ? (h2 && gap(h2) === gap(h) && votes(h) < 20 + votes(h2) * 5 ? null : h) : found.length === 1 && y && yearOf(found[0]) === y ? found[0] : null;
  let out = null;
  if (pick) {
    const d = await get("/movie/" + pick.id + "?language=zh-TW");
    out = { zh: String(d.title || pick.title || "").slice(0, 120), imdb: /^tt\d+$/.test(String(d.imdb_id || "")) ? d.imdb_id : "", y: yearOf(d) || yearOf(pick) || y };
  }
  sql.exec("INSERT INTO lbx_map (k, zh, imdb, y, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET zh = excluded.zh, imdb = excluded.imdb, y = excluded.y, at = excluded.at", k, out ? out.zh : "", out ? out.imdb : "", out ? out.y : 0, Date.now());
  return out && out.zh ? out : null;
}
/** 處理一筆追蹤要求（from 想追蹤 me）：ok = 同意。同意的話 me 的通知裡會變成「from 開始追蹤你」，from 會收到「me 接受了你的追蹤要求」 */
function acceptReq(sql, from, me, ok) {
  sql.exec("DELETE FROM follow_reqs WHERE a = ? AND b = ?", from, me);
  sql.exec('DELETE FROM activity WHERE "to" = ? AND actor = ? AND kind = \'request\'', me.slice(0, 40), from);
  if (!ok) return;
  sql.exec("INSERT OR IGNORE INTO follows (a, b, at) VALUES (?, ?, ?)", from, me, Date.now());
  notify(sql, me.slice(0, 40), "follow", from);
  return notify(sql, from.slice(0, 40), "accepted", me); // 給推播用：點通知直接開這一則
}
const FEED_PAGE = 20; // 動態一次給幾筆（每一筆有貼文的片要向評分伺服器問一次讚和回覆）
const ACT_KEEP = 300; // 一個人最多留幾筆通知
/** 記一筆通知。自己對自己的不記；同一個人對同一則的推噓只留最新的一筆（改來改去不會洗版）。
 *  回傳這一筆的編號（推播帶著它，點通知就開這一則；沒記就是 0） */
/** 封鎖（使用者定的規則，2026-12-11）：x、y 之間有沒有任何一邊封鎖了另一邊。可以傳完整識別碼或前 40 字（通知、貼文用的是前 40 字）；沒登入的（d:…）一律不算 */
const BLOCK_MAX = 1000, LESS_MAX = 300;
function blockedEither(sql, x, y) {
  if (!x || !y || String(x).startsWith("d:") || String(y).startsWith("d:")) return false;
  const p = String(x).slice(0, 40), q = String(y).slice(0, 40);
  return !!one(sql, "SELECT 1 AS x FROM blocks WHERE (substr(a, 1, 40) = ? AND substr(b, 1, 40) = ?) OR (substr(a, 1, 40) = ? AND substr(b, 1, 40) = ?) LIMIT 1", p, q, q, p);
}
/** owner 封鎖了 viewer 嗎（被封鎖的人看不到 owner 的個人頁） */
const blockedBy = (sql, owner, viewer) => !!(owner && viewer && one(sql, "SELECT 1 AS x FROM blocks WHERE a = ? AND b = ?", owner, viewer));
/** 我封鎖的人（前 40 字）；both = 連封鎖我的人也算 */
function blockSet(sql, uid, both = false) {
  if (!uid) return new Set();
  const rows = all(sql, "SELECT substr(b, 1, 40) AS p FROM blocks WHERE a = ?", uid);
  if (both) rows.push(...all(sql, "SELECT substr(a, 1, 40) AS p FROM blocks WHERE b = ?", uid));
  return new Set(rows.map((r) => r.p));
}
/** 封鎖時兩邊斷乾淨：追蹤、追蹤要求、互相標記的「一起看」、對只有分數的紀錄按的推、兩邊之間的通知 */
function blockCut(sql, a, b) {
  sql.exec("DELETE FROM follows WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)", a, b, b, a);
  sql.exec("DELETE FROM follow_reqs WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)", a, b, b, a);
  sql.exec("DELETE FROM bells WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)", a, b, b, a);
  untagAll(sql, b, a);
  untagAll(sql, a, b);
  sql.exec("DELETE FROM entry_likes WHERE (uid = ? AND by = ?) OR (uid = ? AND by = ?)", a, b, b, a);
  listsCut(sql, a, b);
  sql.exec('DELETE FROM activity WHERE ("to" = ? AND actor = ?) OR ("to" = ? AND actor = ?)', a.slice(0, 40), b, b.slice(0, 40), a);
}
const BELL_MAX = 200, BELL_DAY = 3; // 最多開幾個人的鈴鐺；同一個人一天最多通知幾則新貼文
/** uid 發了一則新貼文（不是回覆）：開了鈴鐺、還在追蹤他的人收到通知（只有自己看得到的紀錄、封鎖的不通知；同一個人一天最多 BELL_DAY 則） */
async function bellRing(hub, sql, uid, m, title, id, x, sp) {
  const e = one(sql, "SELECT priv FROM entries WHERE uid = ? AND k = ?", uid, m);
  if (e && e.priv) return;
  const me = one(sql, "SELECT hidden FROM users WHERE uid = ?", uid);
  if (!me || me.hidden) return;
  const day = Date.now() - 864e5, px = cleanTitle(plainNote(x));
  for (const r of all(sql, "SELECT l.a FROM bells l JOIN follows f ON f.a = l.a AND f.b = l.b WHERE l.b = ? LIMIT 2000", uid)) {
    const to = r.a.slice(0, 40);
    if (blockedEither(sql, to, uid)) continue;
    if (one(sql, 'SELECT COUNT(*) AS c FROM activity WHERE "to" = ? AND actor = ? AND kind = \'post\' AND at > ?', to, uid, day).c >= BELL_DAY) continue;
    const nid = notify(sql, to, "post", uid, { k: m, title, note: id, sp, x: px.slice(0, 140), px: Array.from(px).slice(0, 40).join("") });
    if (nid) await pushTo(hub, sql, to, "post", uid, null, true, nid, { actor: uid }, [nid]);
  }
}
function notify(sql, to, kind, actor, more = {}) {
  if (!to || !actor || actor.slice(0, 40) === to) return 0;
  if (kind === "up" || kind === "down" || kind === "unvote") sql.exec('DELETE FROM activity WHERE "to" = ? AND actor = ? AND k = ? AND note = ? AND kind IN (\'up\', \'down\')', to, actor, more.k || "", more.note || 0); // 貼文編號每部片各自從 1 算：要連片名鍵一起比，不然會刪到別部片的通知
  if (kind === "follow" || kind === "unfollow") sql.exec('DELETE FROM activity WHERE "to" = ? AND actor = ? AND kind IN (\'follow\', \'request\')', to, actor);
  if (kind === "request" || kind === "accepted") sql.exec('DELETE FROM activity WHERE "to" = ? AND actor = ? AND kind = ?', to, actor, kind);
  if (kind === "tag") sql.exec('DELETE FROM activity WHERE "to" = ? AND actor = ? AND k = ? AND kind = \'tag\'', to, actor, more.k || "");
  if (kind === "like" || kind === "unlike") sql.exec('DELETE FROM activity WHERE "to" = ? AND actor = ? AND k = ? AND kind = \'like\'', to, actor, more.k || "");
  if (kind === "unvote" || kind === "unfollow" || kind === "unlike") return 0;
  if (blockedEither(sql, to, actor)) return 0; // 封鎖的兩個人之間不通知
  sql.exec('INSERT INTO activity ("to", kind, actor, k, title, note, x, px, sp, rn, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', to, kind, actor, more.k || "", cleanTitle(more.title) || more.k || "", more.note || 0, String(more.x || "").slice(0, 200), String(more.px || "").slice(0, 80), more.sp ? 1 : 0, Number(more.rn) || 0, Date.now());
  const id = sql.exec("SELECT last_insert_rowid() AS id").toArray()[0].id;
  // 太多了就把最舊的清掉
  const n = sql.exec('SELECT COUNT(*) AS c FROM activity WHERE "to" = ?', to).toArray()[0].c;
  if (n > ACT_KEEP + 50) sql.exec('DELETE FROM activity WHERE "to" = ? AND id NOT IN (SELECT id FROM activity WHERE "to" = ? ORDER BY at DESC LIMIT ?)', to, to, ACT_KEEP);
  return id;
}
/** 這個人在這部片最新一則有照片的貼文的照片（片單、動態上那一筆顯示的） */
function entryImgs(sql, uid, k) {
  const last = sql.exec("SELECT note FROM post_imgs WHERE uid = ? AND k = ? ORDER BY at DESC LIMIT 1", uid, k).toArray()[0];
  return last ? sql.exec("SELECT url FROM post_imgs WHERE uid = ? AND k = ? AND note = ? ORDER BY pos", uid, k, last.note).toArray().map((r) => r.url) : [];
}
/** 貼文的照片不用了（那則貼文刪掉、取消評分、換了照片）：從貼文拿掉；沒有特典在用的話 ImgBB 上的檔案一併刪掉（沒刪成功的標給管理員手動刪） */
async function dropPostImgs(hub, sql, rows) {
  for (const r of rows) {
    sql.exec("DELETE FROM post_imgs WHERE url = ?", r.url);
    const up = sql.exec("SELECT * FROM uploads WHERE url = ? AND gone = 0", r.url).toArray()[0];
    if (!up || sql.exec("SELECT 1 FROM gifts WHERE img = ? LIMIT 1", r.url).toArray().length) continue;
    sql.exec("DELETE FROM upload_reports WHERE url = ?", r.url);
    const ok = await imgbbRemove(hub.env, up.del).catch(() => false);
    sql.exec("UPDATE uploads SET gone = 1, share = 0, rm = ? WHERE id = ?", ok ? 1 : 2, up.id);
  }
}
/** 分享的特典照片現在能不能給別人看到、選用：上傳的人把那部片設成「只有自己看得到」就不行（改回公開就恢復）。
 *  那部片 = 上傳時的片名鍵，加上他自己用這張照片記的特典現在在哪個鍵（管理員分開同名的片時，特典會搬、上傳紀錄不搬）。t = 查詢裡 uploads 的名字 */
const upOpen = (t) => `NOT EXISTS (SELECT 1 FROM entries e WHERE e.uid = ${t}.uid AND e.k = ${t}.m AND e.priv = 1) AND NOT EXISTS (SELECT 1 FROM gifts g JOIN entries e ON e.uid = g.uid AND e.k = g.k WHERE g.uid = ${t}.uid AND g.img = ${t}.url AND e.priv = 1)`;
/** 刪除帳號：社群資料表裡跟這個帳號識別碼有關的列全部清掉（片單、上傳的照片要先問評分伺服器和 ImgBB，在 wipe 那裡一批一批做）。新增資料表時記得加進來 */
export function wipeRows(sql, uid) {
  sql.exec("DELETE FROM stub_reports WHERE uid = ?", uid);
  sql.exec("DELETE FROM follows WHERE a = ? OR b = ?", uid, uid);
  sql.exec("DELETE FROM follow_reqs WHERE a = ? OR b = ?", uid, uid);
  sql.exec("DELETE FROM blocks WHERE a = ? OR b = ?", uid, uid);
  sql.exec("DELETE FROM bells WHERE a = ? OR b = ?", uid, uid);
  sql.exec("DELETE FROM lesses WHERE a = ? OR b = ?", uid, uid);
  sql.exec('DELETE FROM push_hold WHERE "to" = ? OR actor = ?', uid.slice(0, 40), uid);
  sql.exec('DELETE FROM activity WHERE "to" = ? OR actor = ?', uid.slice(0, 40), uid);
  sql.exec('DELETE FROM activity_seen WHERE "to" = ?', uid.slice(0, 40));
  sql.exec("DELETE FROM feed_seen WHERE uid = ?", uid);
  sql.exec("DELETE FROM user_reports WHERE uid = ? OR by = ?", uid, uid);
  sql.exec("DELETE FROM upload_reports WHERE by = ?", uid);
  sql.exec("UPDATE invites SET uid = '' WHERE uid = ?", uid); // 邀請：拿掉帳號識別碼，只留再雜湊過的那一段（邀請我的人人數不倒扣、同一個帳號重來不會再算一次）；我邀請過誰則清掉
  sql.exec("UPDATE invites SET by = '' WHERE by = ?", uid);
  sql.exec("DELETE FROM users WHERE uid = ?", uid);
  monthWipe(sql, uid);
  meetWipe(sql, uid);
  listsWipe(sql, uid);
  sql.exec("DELETE FROM write_quota WHERE uid = ?", uid);
  sql.exec("DELETE FROM quick_day WHERE uid = ?", uid);
  sql.exec("DELETE FROM gifts WHERE uid = ?", uid);
  sql.exec("DELETE FROM year_tops WHERE uid = ?", uid);
  sql.exec("DELETE FROM year_grids WHERE uid = ?", uid);
  sql.exec("DELETE FROM fav_pub WHERE uid = ?", uid);
  sql.exec("DELETE FROM entry_likes WHERE uid = ? OR by = ?", uid, uid);
  sql.exec("DELETE FROM post_imgs WHERE uid = ?", uid);
  untagAll(sql, uid);
}
/** 把某個帳號從所有人的「一起看」裡拿掉（刪除帳號時）。取消追蹤不拿掉：名字留著，只是不能點（見 entryFull 的 go） */
function untagAll(sql, uid, owner) {
  for (const r of sql.exec("SELECT uid, k, wth, more FROM entries WHERE (instr(wth, ?) > 0 OR instr(more, ?) > 0)" + (owner ? " AND uid = ?" : ""), uid, uid, ...(owner ? [owner] : [])).toArray())
    sql.exec("UPDATE entries SET wth = ?, more = ? WHERE uid = ? AND k = ?", untagStr(r.wth, uid), moreStr(moreOf(r).map((v) => ({ ...v, wth: untagStr(v.wth, uid) }))), r.uid, r.k);
}
const untagStr = (wth, uid) => String(wth || "").split(",").filter((x) => x && x !== uid).join(",");
/** 觀影紀錄：一部片可以看很多次。最近的一次放在 seen／loc／wth 三欄（其他地方照舊讀這三欄），較早的放在 more */
const VIEWS_MAX = 20;
const moreOf = (r) => { try { const a = JSON.parse((r && r.more) || "[]"); return Array.isArray(a) ? a.filter((v) => v && typeof v === "object").map((v) => ({ seen: String(v.seen || "?"), loc: String(v.loc || ""), wth: String(v.wth || ""), tm: String(v.tm || ""), sn: Number(v.sn) || 0 })) : []; } catch (_) { return []; } };
const moreStr = (list) => (list.length ? JSON.stringify(list.map((v) => ({ seen: v.seen, ...(v.loc ? { loc: v.loc } : {}), ...(v.wth ? { wth: v.wth } : {}), ...(v.tm ? { tm: v.tm } : {}), ...(v.sn ? { sn: v.sn } : {}) }))) : "");
/** 這一筆的每一次觀影，最近的在前（沒記日期的排最後）；第 0 筆就是三欄上的那一次 */
export const viewsOf = (r) => (r && (r.seen || r.loc || r.wth) ? [{ seen: r.seen || "?", loc: r.loc || "", wth: r.wth || "", tm: r.tm || "", sn: Number(r.sn) || 0 }].concat(moreOf(r)) : []);
/** 場次時間：HH:MM；空的 = 沒填；格式不對回 null */
const cleanTm = (x) => { const v = String(x == null ? "" : x); return !v || /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : null; };
/** 午夜場（使用者定的，2026-12）：在影城看、23:00 到 05:00 前開演的（App 端 src/badge.ts 的 isNight 一樣，改一邊要改另一邊） */
const isNight = (v) => /^c\|/.test(v.loc || "") && !!v.tm && (v.tm >= "23:00" || v.tm < "05:00");
/** 排好、去掉空的，拆回「三欄＋more」 */
export function viewsPut(list) {
  const vs = list.filter((v) => v && (v.seen || v.loc || v.wth)).map((v) => ({ seen: v.seen || "?", loc: v.loc || "", wth: v.wth || "", tm: /^c\|/.test(v.loc || "") ? v.tm || "" : "", sn: Number(v.sn) || 0 }));
  vs.sort((a, b) => (a.seen === "?" ? 1 : 0) - (b.seen === "?" ? 1 : 0) || (a.seen < b.seen ? 1 : a.seen > b.seen ? -1 : 0)); // 穩定排序：同一天的維持原本順序
  const top = vs.slice(0, VIEWS_MAX);
  return { seen: top[0] ? top[0].seen : "", loc: top[0] ? top[0].loc : "", wth: top[0] ? top[0].wth : "", tm: top[0] ? top[0].tm : "", sn: top[0] ? top[0].sn || 0 : 0, more: moreStr(top.slice(1)) };
}
const one = (sql, q, ...a) => sql.exec(q, ...a).toArray()[0] || null;
const all = (sql, q, ...a) => sql.exec(q, ...a).toArray();
/** 我們清單上的串流平台 → TMDB 平台名稱（去掉空白符號、＋換成 plus 之後）長什麼樣 */
const STREAM_RE = [["Netflix", /^netflix$/], ["Disney+", /^disneyplus$/], ["HBO Max", /^(hbo)?max$/], ["Apple TV+", /^appletv(plus)?$/], ["Prime Video", /^amazon(prime)?video$/], ["CATCHPLAY+", /^catchplay/], ["MyVideo", /myvideo/], ["friDay 影音", /friday/], ["Hami Video", /hami/], ["公視+", /公視|^ptsplus/]];
const HOW = ["cinema", "second", "stream"];
const entryOut = (r) => ({ ...fidOut(r), k: r.k, title: r.title, s: r.s, x: r.x, sp: r.sp ? 1 : 0, seen: r.seen, at: r.at, ...(r.priv ? { priv: 1 } : {}), ...(r.how ? { how: String(r.how).split(",").filter(Boolean) } : {}), ...(r.loc ? { loc: r.loc } : {}), ...(r.sn ? { sn: r.sn } : {}), ...(r.ed && r.x ? { ed: 1 } : {}), ...(r.more && moreOf(r).length ? { vn: moreOf(r).length + 1 } : {}), ...(r.x ? { pn: Math.max(1, r.pn || 0) } : {}) });
/** 在哪裡看：c|影城名、s|串流平台、o|其他，名稱最多 30 字；格式不對回 null，空的回 "" */
const LOC_MAX = 30, WITH_MAX = 8;
const cleanLoc = (x) => {
  if (x == null || x === "") return "";
  const m = /^([cso])\|(.+)$/.exec(String(x).normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, " ").replace(/\s+/g, " ").trim());
  const t = m ? m[2].trim() : "";
  return !t || Array.from(t).length > LOC_MAX || bioHasContact(t) ? null : m[1] + "|" + t;
};
/** 一筆紀錄加上「跟誰一起看」：w = 看得到名字的人（公開帳號、我有追蹤的、我自己），wn = 其餘幾位（不公開的不列名字） */
function entryFull(sql, viewer, r) {
  const out = entryOut(r);
  // 這部片記了幾件特典（片單上的小標記）；別人看的時候，設成只有自己看得到的那一筆本來就不會給
  const gn = one(sql, "SELECT COUNT(*) AS c FROM gifts WHERE uid = ? AND k = ?", r.uid, r.k).c;
  if (gn) out.gn = gn;
  if (r.x) { const ph = entryImgs(sql, r.uid, r.k); if (ph.length) out.ph = ph; }
  // 每一次觀影的日期、地點、同行的人：只給本人（別人只看得到「看過幾次」和最近一次）
  if (viewer && r.uid === viewer) {
    const vs = viewsOf(r);
    if (vs.length) out.vs = vs.map((v) => ({ seen: v.seen, ...(v.loc ? { loc: v.loc } : {}), ...(v.tm ? { tm: v.tm } : {}), ...(v.sn ? { sn: v.sn } : {}), w: v.wth.split(",").filter(Boolean).map((id) => one(sql, "SELECT * FROM users WHERE uid = ? AND hidden = 0", id)).filter(Boolean).map(userOut) }));
  }
  return withOut(sql, viewer, r, out);
}
/** 「今年看過」一次列一整年：只給片名、日期、分數、地點、跟誰看、看過幾次，不帶貼文內容、照片和特典件數 */
const entrySlim = (sql, viewer, r) => { const { x, sp, pn, ed, ...out } = entryOut(r); return withOut(sql, viewer, r, { ...out, x: "", sp: 0 }); };
function withOut(sql, viewer, r, out) {
  const ids = String(r.wth || "").split(",").filter(Boolean);
  if (!ids.length) return out;
  const w = []; let wn = 0;
  for (const id of ids) {
    const u = one(sql, "SELECT * FROM users WHERE uid = ? AND hidden = 0", id);
    if (!u) continue;
    if (u.pub || u.uid === viewer || r.uid === viewer || (viewer && one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", viewer, u.uid))) w.push({ ...userOut(u), ...(u.uid === viewer ? { me: 1 } : {}), ...(one(sql, "SELECT 1 AS x FROM follows f1 JOIN follows f2 ON f2.a = f1.b AND f2.b = f1.a WHERE f1.a = ? AND f1.b = ?", r.uid, u.uid) ? { go: 1 } : {}) }); // go = 他和發文的人還互相追蹤：名字可以點去個人頁；不再互相追蹤的只留名字
    else wn++;
  }
  if (w.length) out.w = w;
  if (wn) out.wn = wn;
  return out;
}
/** ph = 自己上傳的大頭貼（ImgBB 的網址；沒有或被拿掉就照舊顯示底色＋表情符號） */
/** 徽章（使用者定的，2026-12）：寫過貼文的不同電影滿幾部就有。id 跟 src/badge.ts 的 BADGES 一樣，改一邊要改另一邊。
 *  users.bn = 算數的片數、bt = 上次算的時間（0 = 要重算）、bd = 放在暱稱旁邊的那一枚（空的 = 最新拿到的、off = 不放）、bs = 已經跳過「解鎖」的（box = 收藏盒打開過了：以前就有徽章的人第一次打開時補播一次；own3 = 看過立體的收音機） */
const BADGES = [["first", 1], ["moon", 5]];
const badgesGot = (n) => BADGES.filter((x) => (n || 0) >= x[1]).map((x) => x[0]);
/** 常設的全部：寫滿幾部的＋午夜藍（ng = 拿到的時間） */
const gotAll = (u) => badgesGot(u.bn).concat(u.ng ? ["night"] : []);
const badgeShown = (u) => { const got = badgesGot(u.bn); return u.bd === "off" ? "" : /^(m2|night$)/.test(u.bd || "") || got.indexOf(u.bd) >= 0 ? u.bd : u.bl || got[got.length - 1] || ""; }; // m… = 每月限定（bd 指的那一枚收回時由 badgeCount 清掉）；bl = 最近拿到的是每月限定時是哪一枚
/** 個人頁列的全部徽章（常設＋每月限定） */
const bgsOut = (sql, u) => { const l = gotAll(u).concat(monthIds(sql, u.uid)); return l.length ? { bgs: l } : {}; };
/** 不公開帳號給沒追蹤的人看：不帶徽章 */
const noBadge = (u) => ({ ...u, bn: 0, ng: 0, bd: "off", bl: "" });
/** 給別人看的名片：不公開帳號的徽章只有追蹤者（和自己）看得到。viewer 空的 = 沒登入 */
const cardOut = (sql, viewer, u) => userOut(canSee(sql, viewer, u) ? u : noBadge(u));
const badgeOut = (u) => { const b = badgeShown(u); return b ? { bg: b } : {}; };
/** 重算這個帳號的片數（只在本人發文、刪文、打開個人頁這類時候算；不掃整張表）。回傳算數的片（照順序）、這個月主題算數的片（hits）、最近的貼文（posts）；評分伺服器連不上回 null */
async function badgeCount(hub, sql, rate, uid) {
  if (!rate) return null;
  let r = null;
  try { r = await rate.badgeFilms(udev(uid), all(sql, "SELECT k FROM entries WHERE uid = ? AND priv = 1", uid).map((x) => x.k), monthStart(monthAdd(monthOf(Date.now()), -1))); } catch (_) { return null; }
  if (!r || r.error || !Array.isArray(r.films)) return null;
  sql.exec("UPDATE users SET bn = ?, bt = ? WHERE uid = ?", r.films.length, r.done ? Date.now() : 0, uid);
  const hits = await monthCount(hub, sql, uid, r.posts, viewsOf); // r.posts：評分伺服器還是舊版時沒有，這次先不算
  // 午夜藍：有一次在影城看午夜場的紀錄（只有自己看得到的不算）；紀錄刪掉、改掉就收回
  const nt = !!one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND nt = 1 AND priv = 0 LIMIT 1", uid), ng0 = (one(sql, "SELECT ng FROM users WHERE uid = ?", uid) || {}).ng || 0, ng = nt ? ng0 || Date.now() : 0;
  if (ng !== ng0) sql.exec("UPDATE users SET ng = ? WHERE uid = ?", ng, uid);
  const got = monthGot(sql, uid).concat(ng ? [{ id: "night", at: ng }] : []), last = got.reduce((a, x) => (!a || x.at > a.at ? x : a), null), base = badgesGot(r.films.length), baseAt = base.length ? r.films[BADGES[base.length - 1][1] - 1].at : 0;
  sql.exec("UPDATE users SET bl = ? WHERE uid = ?", last && last.at >= baseAt ? last.id : "", uid);
  const u = one(sql, "SELECT bd FROM users WHERE uid = ?", uid);
  if (u && /^(m2|night$)/.test(u.bd) && !got.some((x) => x.id === u.bd)) sql.exec("UPDATE users SET bd = '' WHERE uid = ?", uid);
  return { films: r.films, hits, posts: r.posts || [] };
}
/** 用量頁：邀請和徽章的成果、各種紀錄有幾個帳號在用（只有管理員讀得到；照資料庫現在的內容算，只列數字和邀請人的暱稱） */
export function growth(sql) {
  const days = {}, from = new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10); // 跟用量頁其他圖一樣照世界標準時間分日
  let n = 0;
  const by = {};
  for (const x of all(sql, "SELECT by, at FROM invites")) {
    n++;
    const d = new Date(x.at).toISOString().slice(0, 10); if (d >= from) days[d] = (days[d] || 0) + 1;
    if (x.by) { const o = by[x.by] || (by[x.by] = { n: 0, at: 0 }); o.n++; o.at = Math.max(o.at, x.at); }
  }
  const who = Object.entries(by).sort((a, b) => b[1].n - a[1].n || b[1].at - a[1].at);
  const top = who.slice(0, 50).map(([uid, o]) => { const u = one(sql, "SELECT name, mem FROM users WHERE uid = ?", uid); return { name: u ? u.name : "", n: o.n, at: o.at, ...(u && u.mem ? { mem: 1 } : {}) }; });
  const u = one(sql, `SELECT SUM(mem > 0) AS mem, SUM(bn >= 1 OR ng > 0 OR uid IN (SELECT uid FROM month_got)) AS badge, ${BADGES.map(([id, need]) => `SUM(bn >= ${need}) AS b_${id}`).join(", ")}, SUM(ng > 0) AS b_night, SUM(bd = 'off') AS off FROM users`) || {};
  const e = one(sql, "SELECT COUNT(DISTINCT CASE WHEN seen != '' THEN uid END) AS su, SUM(seen != '') AS sn, COUNT(DISTINCT CASE WHEN tm != '' THEN uid END) AS tu, SUM(tm != '') AS tn FROM entries") || {};
  const cnt = (q) => { const x = one(sql, q); return [x.u || 0, x.n || 0]; };
  return {
    invite: { n, days, by: who.length, theme: who.filter(([, o]) => o.n >= INVITE_THEME).length, mem: u.mem || 0, use: one(sql, "SELECT COUNT(*) AS c FROM invites i WHERE i.uid != '' AND EXISTS (SELECT 1 FROM entries e WHERE e.uid = i.uid)").c, top },
    badge: { any: u.badge || 0, off: u.off || 0, got: Object.fromEntries([...BADGES.map((x) => x[0]), "night"].map((id) => [id, u["b_" + id] || 0])), months: all(sql, "SELECT m, th, COUNT(*) AS n FROM month_got GROUP BY m, th ORDER BY m DESC").map((x) => ({ id: `m${x.m}:${x.th}`, n: x.n })) },
    rec: { // [幾個帳號, 幾筆]
      seen: [e.su || 0, e.sn || 0], time: [e.tu || 0, e.tn || 0],
      gift: cnt("SELECT COUNT(DISTINCT uid) AS u, COUNT(*) AS n FROM gifts"),
      photo: cnt("SELECT COUNT(DISTINCT uid) AS u, COUNT(*) AS n FROM uploads WHERE gone = 0 AND kind != 'stub'"),
      top: cnt("SELECT COUNT(DISTINCT uid) AS u, COUNT(*) AS n FROM year_tops"), grid: cnt("SELECT COUNT(DISTINCT uid) AS u, COUNT(*) AS n FROM year_grids"),
      list: cnt("SELECT COUNT(DISTINCT uid) AS u, COUNT(*) AS n FROM lists"), llike: cnt("SELECT COUNT(DISTINCT by) AS u, COUNT(*) AS n FROM list_likes"),
      bell: cnt("SELECT COUNT(DISTINCT a) AS u, COUNT(*) AS n FROM bells"),
    },
  };
}
/** 用量頁點進某個數字的明細（只有管理員讀得到，點了才算）：[{ id: 哪一段, l: [[名稱, 數量, 附加]] }]，段名、單位由 App 寫。
 *  排行只有名稱和人數；看過的片不算「只有自己看得到」的紀錄。回 null = 沒有這一種 */
export function usageMore(sql, kind) {
  const q = (s, ...a) => all(sql, s, ...a), row = (r) => [String(r.t ?? ""), Number(r.n) || 0, ...(r.x ? [r.x] : [])];
  const films = (id, s) => ({ id, l: q(s).map((r) => [r.t || r.k, r.n, { k: r.k, ...(r.f === r.g && /^(tt|tm)\d/.test(r.f || "") ? { f: r.f } : {}) }]) });
  const FID = "MIN(NULLIF(fid, '')) AS f, MAX(NULLIF(fid, '')) AS g";
  const nm = (uid) => { const u = uid ? one(sql, "SELECT name FROM users WHERE uid = ?", uid) : null; return u ? u.name : ""; };
  const list = (id, s, ...a) => ({ id, l: q(s, ...a).map(row) });
  // 年度前十、16 格裡放了哪些片：內容是 JSON，自己數（一個帳號一部只算一次）
  const picks = (rows) => {
    const by = {};
    for (const r of rows) { let v = []; try { v = JSON.parse(r.v); } catch (_) {} for (const k of new Set((Array.isArray(v) ? v : []).map((x) => (typeof x === "string" ? x : (x && x.k) || "")).filter(Boolean))) (by[k] || (by[k] = new Set())).add(r.uid); }
    return Object.entries(by).map(([k, u]) => [k, u.size]).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, n]) => { const e = one(sql, "SELECT title FROM entries WHERE k = ? LIMIT 1", k); return [(e && e.title) || k, n, { k }]; });
  };
  const WHO = "FROM users u WHERE u.name != ''";
  const M = {
    seen: () => [films("films", `SELECT k, MAX(title) AS t, COUNT(*) AS n, ${FID} FROM entries WHERE seen != '' AND priv = 0 AND ${FILM_SQL()} GROUP BY k ORDER BY n DESC, MAX(at) DESC LIMIT 30`), list("months", "SELECT substr(seen, 1, 7) AS t, COUNT(*) AS n FROM entries WHERE seen GLOB '[12][0-9][0-9][0-9]-*' GROUP BY t ORDER BY t DESC LIMIT 12")],
    time: () => [list("hours", "SELECT substr(tm, 1, 2) AS t, COUNT(*) AS n FROM entries WHERE tm != '' GROUP BY t ORDER BY n DESC, t"), list("cinemas", "SELECT substr(loc, 3) AS t, COUNT(DISTINCT uid) AS n FROM entries WHERE loc LIKE 'c|_%' AND priv = 0 GROUP BY t ORDER BY n DESC LIMIT 30")],
    gift: () => [list("kinds", "SELECT kind AS t, COUNT(*) AS n FROM gifts GROUP BY kind ORDER BY n DESC"), films("films", `SELECT k, MAX(title) AS t, COUNT(DISTINCT uid) AS n, ${FID} FROM gifts GROUP BY k ORDER BY n DESC, MAX(at) DESC LIMIT 30`), list("cinemas", "SELECT cinema AS t, COUNT(*) AS n FROM gifts WHERE cinema != '' GROUP BY cinema ORDER BY n DESC LIMIT 30")],
    photo: () => [list("kinds", "SELECT kind AS t, COUNT(*) AS n FROM uploads WHERE gone = 0 AND kind != 'stub' GROUP BY kind ORDER BY n DESC")],
    top: () => [list("years", "SELECT y AS t, COUNT(*) AS n FROM year_tops GROUP BY y ORDER BY y DESC"), { id: "films", l: picks(q("SELECT uid, list AS v FROM year_tops")) }],
    grid: () => [list("years", "SELECT y AS t, COUNT(*) AS n FROM year_grids GROUP BY y ORDER BY y DESC"), { id: "films", l: picks(q("SELECT uid, cells AS v FROM year_grids")) }],
    bell: () => [{ id: "people", l: q("SELECT b, COUNT(*) AS n FROM bells GROUP BY b ORDER BY n DESC LIMIT 30").map((r) => [nm(r.b), r.n]) }],
    follows: () => [{ id: "people", l: q("SELECT b, COUNT(*) AS n FROM follows GROUP BY b ORDER BY n DESC LIMIT 30").map((r) => [nm(r.b), r.n]) }, { id: "wait", l: q("SELECT b, COUNT(*) AS n FROM follow_reqs GROUP BY b ORDER BY n DESC LIMIT 30").map((r) => [nm(r.b), r.n]) }],
    activity: () => [list("kinds", "SELECT kind AS t, COUNT(*) AS n FROM activity GROUP BY kind ORDER BY n DESC")],
    entries: () => { const e = one(sql, "SELECT COUNT(*) AS a, SUM(s > 0) AS s, SUM(x != '') AS x, SUM(seen != '') AS seen, SUM(tm != '') AS tm, SUM(loc != '') AS loc, SUM(wth != '') AS wth, SUM(priv = 1) AS priv, SUM(fid = '' OR fid LIKE 'k:%') AS nofid FROM entries") || {}; return [{ id: "has", l: ["s", "x", "seen", "loc", "tm", "wth", "priv", "nofid"].map((k) => [k, e[k] || 0]) }, list("days", "SELECT date(at / 1000 + 28800, 'unixepoch') AS t, COUNT(*) AS n FROM entries WHERE at >= ? GROUP BY t ORDER BY t DESC", Date.now() - 13 * 864e5)]; },
    size: () => [{ id: "tables", l: q("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite%' AND name NOT LIKE '\\_%' ESCAPE '\\'").map((t) => [t.name, one(sql, `SELECT COUNT(*) AS c FROM "${String(t.name).replace(/"/g, "")}"`).c]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]) }],
    invite: () => [{ id: "joined", l: q("SELECT i.uid, i.by, i.at, EXISTS (SELECT 1 FROM entries e WHERE e.uid = i.uid) AS used FROM invites i ORDER BY i.at DESC LIMIT 200").map((r) => [r.uid ? nm(r.uid) : "", 0, { at: r.at, by: nm(r.by), ...(r.uid ? {} : { gone: 1 }), ...(r.used ? { used: 1 } : {}) }]) }],
    badge: () => [...BADGES.map(([id, need]) => list(id, `SELECT u.name AS t ${WHO} AND u.bn >= ${need} ORDER BY u.name LIMIT 300`)), list("night", `SELECT u.name AS t ${WHO} AND u.ng > 0 ORDER BY u.ng DESC LIMIT 300`), list("off", `SELECT u.name AS t ${WHO} AND u.bd = 'off' ORDER BY u.name LIMIT 300`),
      ...q("SELECT DISTINCT m, th FROM month_got ORDER BY m DESC LIMIT 12").map((x) => list(`m${x.m}:${x.th}`, "SELECT u.name AS t FROM month_got g JOIN users u ON u.uid = g.uid WHERE g.m = ? AND g.th = ? ORDER BY g.at DESC LIMIT 300", x.m, x.th))],
  };
  return Object.prototype.hasOwnProperty.call(M, kind) ? M[kind]() : null;
}
/** 帳號頁要的名片（頭像、公開、停用、被檢舉的原因），一個帳號一筆 */
export function adminCards(sql) {
  const rep = {};
  for (const r of all(sql, "SELECT uid, why, COUNT(*) AS c FROM user_reports GROUP BY uid, why")) (rep[r.uid] || (rep[r.uid] = {}))[r.why] = r.c;
  return all(sql, "SELECT * FROM users").map((u) => ({ uid: u.uid, card: { ...userOut(u), pub: !!u.pub, hidden: !!u.hidden, ...(rep[u.uid] ? { reports: rep[u.uid] } : {}) } }));
}
/** 明細裡只有片名鍵的，補上紀錄裡寫的片名 */
export function filmNames(sql, list) { for (const x of list) { const e = one(sql, "SELECT title FROM entries WHERE k = ? AND title != '' LIMIT 1", x.k); if (e) x.t = e.title; } }
const badgeDirty = (sql, uid) => sql.exec("UPDATE users SET bt = 0 WHERE uid = ? AND bt != 0", uid);
/** 會員外框：公開顯示，本人可以關（users.mh）。mb = 成為會員的年份（台灣時間） */
const memberOut = (u) => (u.mem && !u.mh ? { mb: new Date(u.mem + 288e5).getUTCFullYear() } : {});
const userOut = (u) => ({ ...badgeOut(u), ...memberOut(u), name: u.name, color: u.color, ...(u.emoji ? { emoji: u.emoji } : {}), ...(u.photo || u.ph ? { ph: u.photo || u.ph } : {}) });
/** 頭像顏色：內建的幾種，或自訂的色號（#rrggbb） */
const okColor = (c) => typeof c === "string" && (COLORS.indexOf(c) >= 0 || /^#[0-9a-f]{6}$/i.test(c));
/** 頭像的表情符號：只收「一個」表情符號（含膚色、組合的家人／職業、國旗），不收文字 */
const EMOJI_RE = /^(?:[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?)(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?){0,6})$/u;
const BIO_MAX = 80;
/** 自我介紹：去掉控制字元、換行併成空白；不收連結和聯絡方式（跟貼文同一套規則） */
const BIO_LINES = 4;
/** 自我介紹：可以換行（最多 BIO_LINES 行，再多的併進最後一行）；每一行裡的控制字元、連續空白併成一個空格，空行拿掉 */
const cleanBio = (x) => {
  const lines = String(x == null ? "" : x).normalize("NFC").replace(/\r\n?/g, "\n").split("\n")
    .map((l) => l.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  return (lines.length > BIO_LINES ? lines.slice(0, BIO_LINES - 1).concat(lines.slice(BIO_LINES - 1).join(" ")) : lines).join("\n");
};
const bioHasContact = (x) => /https?:|www\.|[a-z0-9-]+\.(com|net|org|tw|cc|io|me|ly|gg|xyz|shop|top)\b|\d{8,}|(?:line|telegram|tg|賴)\s*(?:id)?\s*[:：@]/i.test(x);
/** 社群帳號：只收帳號名稱（貼整個網址或前面有 @ 會自動去掉）；格式不對回 null */
const cleanHandle = (x) => {
  const v = String(x == null ? "" : x).trim().replace(/^https?:\/\/(www\.|mobile\.)?(threads\.(net|com)|instagram\.com|x\.com|twitter\.com)\//i, "").replace(/[/?#].*$/, "").replace(/^@/, "");
  return v === "" ? "" : /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : null;
};
const linksOut = (u) => ({ ...(u.th ? { th: u.th } : {}), ...(u.ig ? { ig: u.ig } : {}), ...(u.tw ? { tw: u.tw } : {}) });
/** 貼文清單（精確版）：向評分伺服器要「這個人發過哪些貼文」的索引（照每一則自己的發文時間排、篩），再一部一部拿內容。
 *  索引還不能用（評分伺服器是舊版、舊貼文還沒補登完）回傳 null，由呼叫的人照舊的做法。回傳的 exact: 1 讓 App 知道數字是「幾則」、可以篩有雷 */
async function postsExact(hub, sql, rate, b, uid, target, self) {
  if (!rate || typeof rate.postsBy !== "function") return null;
  const dev = udev(target), offset = Math.max(0, Number(b.offset) || 0), byTitle = b.sort === "title+";
  const not = self ? [] : all(sql, "SELECT k FROM entries WHERE uid = ? AND priv = 1", target).map((r) => r.k); // 設成只有自己看得到的那幾部：別人看不到
  const only = b.ph ? all(sql, "SELECT DISTINCT k, note FROM post_imgs WHERE uid = ?", target).map((r) => [r.k, r.note]) : null;
  let got = null;
  try { got = await rate.postsBy(dev, { sort: byTitle ? "add-" : String(b.sort || ""), sc: String(b.sc || ""), yr: String(b.yr || ""), ...(b.spf === 1 || b.spf === 0 ? { sp: b.spf } : {}), hid: self, not, ...(b.tv ? {} : { film: 1 }), ...(only ? { only } : {}), offset: byTitle ? 0 : offset, limit: byTitle ? 5000 : FEED_PAGE }); } catch (_) { return null; }
  if (!got || got.error || !got.ready) return null;
  const titles = {};
  let idx = got.rows;
  if (byTitle) { // 片名排序：索引裡沒有片名，整份拿回來照片單上的片名排，再切這一批
    for (const r of all(sql, "SELECT k, title FROM entries WHERE uid = ?", target)) titles[r.k] = r.title;
    idx = idx.slice().sort((x, y) => String(titles[x.k] || x.k).localeCompare(String(titles[y.k] || y.k), "zh-Hant") || y.at - x.at).slice(offset, offset + FEED_PAGE);
  }
  const viewer = uid ? udev(uid) : "", a = target.slice(0, 40), byFilm = {};
  await Promise.all([...new Set(idx.map((r) => r.k))].map(async (k) => {
    try { const r = await rate.notes(k, viewer); if (r && !r.error) byFilm[k] = r.notes || []; } catch (_) {}
  }));
  const posts = [], own = one(sql, "SELECT pub, hidden FROM users WHERE uid = ?", target), open = !!(own && own.pub && !own.hidden); // open：大家看得到是誰寫的，才標「本片第一則」
  for (const r of idx) {
    const notes = byFilm[r.k], n = notes && notes.find((x) => x.id === r.id && x.a === a && !x.r && !x.del);
    if (!n || (!self && n.hidden)) continue; // 索引比實際慢一步（剛刪掉、剛被隱藏）：跳過
    const e = one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ?", target, r.k) || { k: r.k, title: r.k, s: 0, priv: 0 };
    if (!self && e.priv) continue;
    const imgs = all(sql, "SELECT url FROM post_imgs WHERE uid = ? AND k = ? AND note = ? ORDER BY pos", target, r.k, r.id).map((x) => x.url);
    const under = new Set([n.id]); let c = 0; // 底下的留言數（留言的留言也算；刪掉、被隱藏的不算）
    for (const x of notes.slice().sort((p, q) => p.at - q.at)) if (x.r && under.has(x.r)) { under.add(x.id); if (!x.del && !x.hidden) c++; }
    posts.push({ ...fidOut(e), k: r.k, title: e.title, id: n.id, x: n.x, sp: n.sp ? 1 : 0, s: n.s || e.s, at: n.at, p: n.p || 0, c, ...(n.ed ? { ed: 1 } : {}), ...(n.hidden ? { hidden: 1 } : {}), ...(n.f1 && open && !e.priv ? { f1: 1 } : {}), ...(e.priv ? { priv: 1 } : {}), ...(imgs.length && !n.hidden ? { ph: imgs } : {}) });
  }
  const end = offset + idx.length;
  return { posts, more: end < got.total, next: end, total: got.total, all: got.all, years: got.years, exact: 1 };
}
/** 貼文或回覆裡的 @暱稱：通知被提到的人（最多 3 個；只有公開個人頁的人收得到，自己和 skip 裡的人不算）。回傳被通知的帳號 */
function mentioned(sql, text, uid, skip = []) {
  const out = [];
  for (const m of String(text || "").matchAll(/@([\p{L}\p{N}_]{2,16})/gu)) {
    if (out.length >= 3) break;
    const u = sql.exec("SELECT uid FROM users WHERE name = ? AND pub = 1 AND hidden = 0", m[1].normalize("NFC")).toArray()[0];
    const to = u ? u.uid.slice(0, 40) : "";
    if (!to || u.uid === uid || skip.indexOf(to) >= 0 || out.indexOf(to) >= 0) continue;
    out.push(to);
  }
  return out;
}
/** 貼文、留言的文字拿掉格式記號（**粗體**、*斜體*、~~刪除線~~、行首的 > 和 -），併成一行；>!防雷!< 的那一段不露出來。通知、摘要用 */
const plainNote = (x) => String(x == null ? "" : x).replace(/>!.+?!</g, "（防雷）").replace(/\*\*(.+?)\*\*/g, "$1").replace(/~~(.+?)~~/g, "$1").replace(/\*(.+?)\*/g, "$1").replace(/^[ \t]*(?:>|-)[ \t]?/gm, "").replace(/\s*\n\s*/g, " ").trim();
/** 我在這部片最新的一則是第幾則（reply = 要留言，不要貼文） */
const newest = (notes, reply) => ((notes || []).filter((n) => n.mine && !n.del && !!n.r === reply).sort((x, y) => y.at - x.at || y.id - x.id)[0] || { id: 0 }).id;
async function notifyMentions(hub, sql, text, uid, more, skip) {
  if (!uid) return; // 沒登入的人不能 @（免得被拿來洗別人的通知）
  const x = cleanTitle(plainNote(text));
  for (const to of mentioned(sql, x, uid, skip)) {
    const nid = notify(sql, to, "mention", uid, { ...more, x: x.slice(0, 140), px: Array.from(x).slice(0, 40).join("") });
    if (nid) await pushTo(hub, sql, to, "reply", uid, null, false, nid, null, [nid]);
  }
}
const okEmoji = (e) => e === "" || (typeof e === "string" && e.length <= 32 && EMOJI_RE.test(e));

/** 這個帳號的數字：片單幾部、貼文幾則、追蹤幾人、被幾人追蹤 */
/** 這個帳號分享用的短代號：第一次要用的時候才產生（7 個小寫英數，去掉容易看錯的字），之後不變（改暱稱也不變） */
function codeOf(sql, u) {
  if (u.code) return u.code;
  const A = "abcdefghjkmnpqrstuvwxyz23456789";
  for (let i = 0; i < 6; i++) {
    const code = Array.from(crypto.getRandomValues(new Uint8Array(7)), (b) => A[b % A.length]).join("");
    try { sql.exec("UPDATE users SET code = ? WHERE uid = ? AND code = ''", code, u.uid); } catch (_) { continue; } // 撞到別人的：再抽一次
    return (u.code = (sql.exec("SELECT code FROM users WHERE uid = ?", u.uid).toArray()[0] || {}).code || "");
  }
  return "";
}
const inviteN = (sql, uid) => one(sql, "SELECT COUNT(*) AS c FROM invites WHERE by = ?", uid).c;
/** 第一次取好暱稱時算一位邀請。算進去回傳 { by 邀請人那一列, n 第幾位, now 這次剛成為會員 }；不算回傳 null。
 *  不算的情況：代號不對、邀請自己、邀請人被停用、其中一方封鎖了對方、這個帳號以前算過（包括刪掉帳號重來） */
async function inviteCount(sql, uid, code) {
  if (!okCode(code)) return null;
  const who = await sha256hex("invite|" + uid); // 先算好再查，下面到寫入之間不再等待，兩個請求同時來也只會算一次
  const by = one(sql, "SELECT * FROM users WHERE code = ?", String(code));
  if (!by || by.uid === uid || by.hidden || blockedEither(sql, uid, by.uid)) return null;
  if (one(sql, "SELECT 1 AS x FROM invites WHERE who = ?", who)) return null;
  if (one(sql, "SELECT COUNT(*) AS c FROM invites WHERE by = ? AND at > ?", by.uid, Date.now() - 86400e3).c >= INVITE_DAY) return null;
  sql.exec("INSERT INTO invites (who, uid, by, at) VALUES (?, ?, ?, ?)", who, uid, by.uid, Date.now());
  const n = inviteN(sql, by.uid), now = n >= INVITE_GOAL && !by.mem;
  if (now) sql.exec("UPDATE users SET mem = ? WHERE uid = ?", Date.now(), by.uid);
  return { by, n, now };
}
/** viewer 看得到 u 的片單、貼文、粉絲和追蹤名單嗎：公開帳號誰都可以；不公開的只有本人和他同意追蹤的人 */
const canSee = (sql, viewer, u) => !!u.pub || u.uid === viewer || !!(viewer && one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", viewer, u.uid));
/** full = 個人頁的五個數字連同「今年」「片單」；不公開帳號沒追蹤的人看不到那兩個。今年：別人只算每部片最近一次觀影，自己的每一次都算 */
function counts(sql, uid, onlyPublic, full = false) {
  const w = onlyPublic ? " AND priv = 0" : "", y = String(thisYear());
  const f = FILM_SQL(); // 看過、今年只算電影；貼文連影集一起算（docs/rules/tv.md）
  const e = one(sql, "SELECT SUM(" + f + ") AS films, SUM(NOT " + f + ") AS tv, SUM(x != '') AS notes, SUM(" + f + " AND (seen GLOB ?" + (onlyPublic ? "" : " OR more GLOB ?") + ")) AS year FROM entries WHERE uid = ?" + w, y + "-[0-9][0-9]*", ...(onlyPublic ? [] : [`*"seen":"${y}-[0-9][0-9]*`]), uid);
  return {
    films: e.films || 0,
    ...(e.tv ? { tv: e.tv } : {}), // 記過影集的才有：個人頁才出現「電影｜影集」
    notes: e.notes || 0,
    // shown = 別人看得到的數字（分享出去的圖卡用這個，跟對方點進個人頁看到的一樣；不含只有自己看得到的）
    ...(full && !onlyPublic ? { shown: (({ films, notes, year, lists, gifts }) => ({ films, notes, year, lists, gifts }))(counts(sql, uid, true, true)) } : {}),
    ...(full ? { year: e.year || 0, lists: listCount(sql, uid, onlyPublic) } : {}),
    // giftsPub = 別人看得到的張數（舊版 App 分享出去的名片用這個，不把「只有自己看得到」的片算進去）
    ...(onlyPublic ? {} : { giftsPub: one(sql, "SELECT COUNT(*) AS c FROM gifts WHERE uid = ? AND k NOT IN (SELECT k FROM entries WHERE uid = ? AND priv = 1)", uid, uid).c }),
    gifts: one(sql, "SELECT COUNT(*) AS c FROM gifts WHERE uid = ?" + (onlyPublic ? " AND k NOT IN (SELECT k FROM entries WHERE uid = ? AND priv = 1)" : ""), ...(onlyPublic ? [uid, uid] : [uid])).c,
    following: one(sql, "SELECT COUNT(*) AS c FROM follows WHERE a = ?", uid).c,
    followers: one(sql, "SELECT COUNT(*) AS c FROM follows WHERE b = ?", uid).c,
  };
}
/** App 帶上來的電影編號：格式對才收；暫時編號（k:）一定要是這個片名鍵自己的 */
export function okFid(fid, k) {
  const f = String(fid || "");
  if (/^tt\d{6,10}$/.test(f) || /^tm\d{1,9}$/.test(f)) return f;
  return f === "k:" + k || (f.startsWith("k:" + k + "|") && /^\|\d{4}$/.test(f.slice(k.length + 2))) ? f : "";
}
/** 原本的和新帶來的編號留哪一個：新的沒有就留舊的；舊的已經是正式編號、新的只是暫時編號，也留舊的 */
export const betterFid = (old, next) => (!next ? old : old && !old.startsWith("k:") && next.startsWith("k:") ? old : next);
/** 評分伺服器回的那一筆（分數、貼文）寫進片單；沒有分數、沒有貼文、也沒標看過，就不留 */
function upsertEntry(sql, uid, k, title, patch) {
  const old = one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ?", uid, k);
  const e = { title: cleanTitle(title) || (old ? old.title : k), s: old ? old.s : 0, x: old ? old.x : "", sp: old ? old.sp : 0, seen: old ? old.seen : "", priv: old ? old.priv : 0, how: old ? old.how || "" : "", loc: old ? old.loc || "" : "", wth: old ? old.wth || "" : "", more: old ? old.more || "" : "", tm: old ? old.tm || "" : "", sn: old ? old.sn || 0 : 0, ed: old ? old.ed || 0 : 0, at: old ? old.at : Date.now(), ...patch };
  e.fid = betterFid(old ? old.fid || "" : "", patch.fid || ""); // 電影編號：這次有帶才更新；正式編號不會被暫時編號蓋掉
  if ((e.how || e.loc || e.wth) && !e.seen) e.seen = "?"; // 填了觀影方式、地點或片友就算看過（沒記日期）
  if (!e.seen && !e.loc && !e.wth) e.more = "";
  if (!e.seen || !isTv(k)) e.sn = 0;
  if (!/^c\|/.test(e.loc || "") || isTv(k)) e.tm = ""; // 不是在影城看的沒有場次時間
  // 這部片記了特典：看過那一列留著（沒有日期），「只有自己看得到」才不會跟著消失、特典變成公開
  if (old && !e.s && !e.x && !e.seen && one(sql, "SELECT 1 AS x FROM gifts WHERE uid = ? AND k = ? LIMIT 1", uid, k)) e.seen = "?";
  if (!e.s && !e.x && !e.seen) { sql.exec("DELETE FROM entries WHERE uid = ? AND k = ?", uid, k); sql.exec("DELETE FROM entry_likes WHERE uid = ? AND k = ?", uid, k); return null; }
  if (patch.at) e.at = patch.at;
  else if (!old || patch.touch) e.at = Date.now();
  sql.exec("INSERT INTO entries (uid, k, title, s, x, sp, seen, priv, how, loc, wth, more, fid, ed, at, tm, nt, sn) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(uid, k) DO UPDATE SET title = excluded.title, s = excluded.s, x = excluded.x, sp = excluded.sp, seen = excluded.seen, priv = excluded.priv, how = excluded.how, loc = excluded.loc, wth = excluded.wth, more = excluded.more, fid = excluded.fid, ed = excluded.ed, at = excluded.at, tm = excluded.tm, nt = excluded.nt, sn = excluded.sn", uid, k, e.title, e.s, e.x, e.sp ? 1 : 0, e.seen, e.priv ? 1 : 0, e.how || "", e.loc || "", e.wth || "", e.more || "", e.fid, e.x && e.ed ? 1 : 0, e.at, e.tm || "", viewsOf(e).some(isNight) ? 1 : 0, e.sn || 0);
  return e;
}
function quotaOk(sql, uid) {
  const now = Date.now();
  const q = one(sql, "SELECT start, n FROM write_quota WHERE uid = ?", uid);
  if (!q || now - q.start > WRITES_WINDOW) { sql.exec("INSERT INTO write_quota (uid, start, n) VALUES (?, ?, 1) ON CONFLICT(uid) DO UPDATE SET start = excluded.start, n = 1", uid, now); return true; }
  if (q.n >= WRITES_MAX) return false;
  sql.exec("UPDATE write_quota SET n = n + 1 WHERE uid = ?", uid);
  return true;
}

// ── 社群「為你推薦」的排序（參考 Meta 的動態：收集候選 → 打分數 → 多樣性規則）。只用這台伺服器現有的資料，不另外向評分伺服器問 ──
// 候選：追蹤的人和自己最近 14 天的公開紀錄；加上沒追蹤、但公開個人頁的人最近 14 天寫的心得（推薦）。
// 分數 =（內容份量＋熟悉度或口味＋互動熱度＋跟你有關）× 新舊折扣（一天打對折）；噓的人比較多、選了「少看」的再打折。上次打開「為你推薦」之後的新內容照分數排在前面，
// 之前就有的放在「你已經看完新動態了」下面、照時間排。同一個人最多連續 2 則；推薦的最多三分之一；自己 2 小時內發的固定在最上面
const FEED_DAYS = 14, FEED_MAX = 400, FEED_LATE = 3, COLD_EVERY = 5; // FEED_LATE = 沒滑到的，上次打開之前就有、超過 3 天的也當看過（不翻太舊的出來）
// ── 跟「誰在看」無關的那幾份，算一次放在記憶體共用 10 分鐘（掛在 hub 上；伺服器被收回就沒了，下次重算，不寫進資料庫）──
// 免費方案一天只能讀 500 萬列：互動熱度、公開帳號的名單原本每個人每次打開都重掃一遍。
// 這裡只放帳號編號和數字；名字、頭像、還是不是公開一律在輸出前向 users 再問一次（liveUser），
// 剛改成不公開、被藏起來、刪掉、改名的人不會從舊的這一份露出來。追蹤、追蹤要求、封鎖照舊每次現查。
// 另外每個人自己一份的只有「跟我看過同樣的片幾部」（sameOf，也是 10 分鐘）
const SHARE_MS = 10 * 60e3;
const SUG_POOL = 600, SUG_SCAN = 300; // 你可能想追蹤：共用的名單留最早建立的 600 個公開帳號，每個人從裡面挑前 300 個還沒追蹤的來排（原本就是前 300 個）
const ACTIVE_KEEP = 40, ACTIVE_SHOW = 30; // 找片友（沒打字）：最近有紀錄的 30 位；多留 10 位，有人剛改成不公開時補上
function shareOf(hub, key, make) {
  const box = hub.socShare || (hub.socShare = {}), now = Date.now(), hit = box[key];
  if (hit && now >= hit.at && now - hit.at < SHARE_MS) return hit.v;
  const v = make(now);
  box[key] = { at: now, v };
  return v;
}
/** 互動熱度：每一則最近 2 天的互動（收到的人前 40 字＋片名鍵）。v = 熱度：同一則、同一個人只算一次（回覆 1、推或讚 0.5，取高的）；
 *  n = 幾個人有互動；d = 幾個人噓。一個人連回好幾則、又推又回都不會多算 */
const heatShare = (hub, sql) => shareOf(hub, "heat", (now) => {
  const who = {};
  // 不在查詢裡 GROUP BY：那樣資料庫會挑 activity_to 把整張表掃一遍；只拿最近 2 天的（activity_at），自己數
  for (const r of all(sql, "SELECT \"to\" AS t, k, actor, kind FROM activity WHERE at > ? AND kind IN ('up','like','reply','down')", now - 2 * 864e5)) {
    const key = r.t + "\n" + r.k, m = who[key] || (who[key] = new Map()), had = m.get(r.actor) || { v: 0, d: 0 };
    if (r.kind === "down") had.d = 1; else had.v = Math.max(had.v, r.kind === "reply" ? 1 : 0.5);
    m.set(r.actor, had);
  }
  const heat = {};
  for (const key in who) { const h = { v: 0, n: 0, d: 0 }; for (const x of who[key].values()) { h.v += x.v; if (x.v) h.n++; h.d += x.d; } heat[key] = h; }
  return heat;
});
const COLD = { v: 0, n: 0, d: 0 };
/** 一筆紀錄的短代號（App 記「滑到過哪些」用，src/main.tsx 的 feedMark 要一樣）：同一筆改過、寫了新貼文（時間變了）就是新的 */
export function feedMark(name, k, at) {
  let h = 2166136261;
  for (const c of [...`${name}\n${k}\n${at}`]) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return h.toString(36);
}
/** 公開、沒被藏起來的帳號：pool = 最早建立的 SUG_POOL 個（照建立順序；last = 最近一筆公開紀錄的時間、n = 公開的紀錄幾筆，只數到 15：
 *  排序的分數到 15 筆就封頂，匯入幾千筆的人不用整個數完），active = 最近有公開紀錄的 ACTIVE_KEEP 個。
 *  真的要顯示「幾部」的那幾位才數完整的（pubCount），數過的記在 ns、跟這一份一起過期 */
const pubShare = (hub, sql) => shareOf(hub, "pub", () => {
  const us = all(sql, "SELECT u.uid, (SELECT e.at FROM entries e WHERE e.uid = u.uid AND e.priv = 0 ORDER BY e.at DESC LIMIT 1) AS last FROM users u WHERE u.pub = 1 AND u.hidden = 0 ORDER BY u.rowid");
  return {
    ns: {},
    pool: us.slice(0, SUG_POOL).map((u) => ({ uid: u.uid, last: u.last || 0, n: u.last ? one(sql, "SELECT COUNT(*) AS c FROM (SELECT 1 FROM entries WHERE uid = ? AND priv = 0 LIMIT 15)", u.uid).c : 0 })),
    active: us.filter((u) => u.last).sort((x, y) => y.last - x.last).slice(0, ACTIVE_KEEP).map((u) => u.uid),
  };
});
const pubCount = (sh, sql, uid) => (uid in sh.ns ? sh.ns[uid] : (sh.ns[uid] = one(sql, "SELECT COUNT(*) AS c FROM entries WHERE uid = ? AND priv = 0 AND " + FILM_SQL(), uid).c));
/** 共用名單裡的人輸出前再問一次：帳號還在、還是公開、沒被藏起來、還有公開的紀錄（剛把紀錄全改成只有自己看得到、全刪掉的不列）才回那一列（現在的名字、頭像） */
const liveUser = (sql, uid) => one(sql, "SELECT * FROM users WHERE uid = ? AND pub = 1 AND hidden = 0 AND EXISTS (SELECT 1 FROM entries e WHERE e.uid = users.uid AND e.priv = 0)", uid);
/** 跟我看過同樣的片幾部（只算對方公開的）：這個人 10 分鐘內算過的候選人不重算（一個人查一次要讀幾千列，重新整理、切回來不用再讀）；
 *  只查名單上的候選人（最多 SUG_SCAN 位），讀的列數不跟著全站人數、熱門片的人數長：
 *  我記的片少 → 一位候選人 × 一部片各找一次（列數 = 人數 × 片數）；片多 → 把候選人公開的紀錄走一遍。最多記 SAME_KEEP 個人，滿了整批清掉 */
const SAME_KEEP = 200, SAME_PAIRS = 6000;
function sameOf(hub, sql, uid, myK, cands) {
  const sh = hub.socShare || (hub.socShare = {}), box = sh.same || (sh.same = new Map()), now = Date.now();
  let hit = box.get(uid);
  if (!hit || now < hit.at || now - hit.at >= SHARE_MS) { if (box.size >= SAME_KEEP) box.clear(); box.set(uid, hit = { at: now, c: {} }); }
  const need = cands.filter((u) => !(u.uid in hit.c)).map((u) => u.uid);
  if (need.length && myK.size) {
    const rows = need.length * myK.size <= SAME_PAIRS && myK.size <= 2000 // 片很多的不走這條：整串片名鍵當一個參數帶進去，太長資料庫不收
      ? all(sql, "SELECT e.uid, COUNT(*) AS c FROM json_each(?) c CROSS JOIN json_each(?) m CROSS JOIN entries e WHERE e.uid = c.value AND e.k = m.value AND e.priv = 0 GROUP BY e.uid", JSON.stringify(need), JSON.stringify([...myK]))
      : all(sql, "SELECT e.uid, COUNT(*) AS c FROM json_each(?) c CROSS JOIN entries e WHERE e.uid = c.value AND e.priv = 0 AND EXISTS (SELECT 1 FROM entries m WHERE m.uid = ? AND m.k = e.k) GROUP BY e.uid", JSON.stringify(need), uid);
    for (const id of need) hit.c[id] = 0;
    for (const r of rows) hit.c[r.uid] = r.c;
  }
  return hit.c;
}
function rankFeed(hub, sql, uid, b) {
  const now = Date.now(), since = now - FEED_DAYS * 864e5;
  const page = (list) => ({ rows: list.slice(0, FEED_PAGE), rest: list.slice(FEED_PAGE) });
  // 往下捲：照第一頁給的順序拿下一批（名字＋片名鍵；名字本來就看得到，不給帳號編號）
  if (Array.isArray(b.ids)) {
    const ids = b.ids.slice(0, FEED_MAX), rows = [], why = [], old = [];
    let used = 0;
    for (const it of ids) {
      used++;
      if (!it || typeof it.n !== "string" || typeof it.k !== "string") continue;
      const u = one(sql, "SELECT * FROM users WHERE name = ? AND hidden = 0", it.n);
      if (!u || !(u.uid === uid || u.pub || one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", uid, u.uid))) continue; // 後來改成不公開、被停用的：跳過
      if (blockedEither(sql, uid, u.uid)) continue; // 後來封鎖的
      const e = one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ? AND priv = 0", u.uid, it.k);
      if (!e) continue;
      rows.push({ ...e, name: u.name, color: u.color, emoji: u.emoji, photo: u.photo, bn: u.bn, bd: u.bd, bl: u.bl, mem: u.mem, mh: u.mh, pub: u.pub }); why.push(typeof it.r === "string" ? it.r.slice(0, 20) : ""); old.push(it.o ? 1 : 0);
      if (rows.length >= FEED_PAGE) break;
    }
    const rest = ids.slice(used);
    return { rows, rest, extra: { why, old, rest } };
  }
  const fol = new Set(all(sql, "SELECT b FROM follows WHERE a = ?", uid).map((r) => r.b));
  const fan = new Set(all(sql, "SELECT a FROM follows WHERE b = ?", uid).map((r) => r.a));
  const sel = "SELECT e.*, u.name, u.color, u.emoji, u.photo, u.bn, u.bd, u.bl, u.mem, u.mh, u.pub FROM users u JOIN entries e ON e.uid = u.uid AND e.priv = 0 WHERE u.hidden = 0 AND e.at > ? AND " + (b.tv ? "" : FILM_SQL("e.k") + " AND ");
  const mineAndFol = all(sql, sel + "(u.uid = ? OR u.uid IN (SELECT b FROM follows WHERE a = ?)) ORDER BY e.at DESC LIMIT " + FEED_MAX, since, uid, uid);
  const bs = blockSet(sql, uid, true); // 封鎖的兩邊（我封鎖的、封鎖我的）不推薦
  const recs = all(sql, sel + "u.pub = 1 AND u.uid != ? AND u.uid NOT IN (SELECT b FROM follows WHERE a = ?) AND e.x != '' ORDER BY e.at DESC LIMIT 150", since, uid, uid).filter((r) => !bs.has(r.uid.slice(0, 40)));
  // 跟你有關：自己記過的片、這台收藏的片（App 帶來的片名鍵，只拿來比對、不存）、有標你一起看的
  const myK = new Set(all(sql, "SELECT k FROM entries WHERE uid = ?", uid).map((r) => r.k));
  const favK = new Set((Array.isArray(b.fav) ? b.fav : []).slice(0, 200).filter((x) => typeof x === "string").map((x) => x.slice(0, 200)));
  // 熟悉度：最近 60 天我對這個人推、留言、按讚、標記的次數（通知紀錄裡 actor = 我、to = 對方）
  const aff = {};
  for (const r of all(sql, "SELECT \"to\" AS t, COUNT(*) AS c FROM activity WHERE actor = ? AND at > ? AND kind IN ('up','like','reply','mention','tag') GROUP BY \"to\"", uid, now - 60 * 864e5)) aff[r.t] = r.c;
  // 互動熱度：這一則最近 2 天被推、按讚、留言的次數（大家共用的那一份，最多慢 10 分鐘）
  const heat = heatShare(hub, sql);
  const hot = (r) => heat[r.uid.slice(0, 40) + "\n" + r.k] || COLD;
  // 我選了少看的：沒追蹤的不推薦、追蹤的往後排
  const less = new Set(all(sql, "SELECT b FROM lesses WHERE a = ?", uid).map((r) => r.b));
  for (let i = recs.length - 1; i >= 0; i--) if (less.has(recs[i].uid)) recs.splice(i, 1);
  // 口味：推薦的作者跟我看過幾部同樣的片（跟「你可能想追蹤」共用 10 分鐘內算過的）
  const taste = recs.length ? sameOf(hub, sql, uid, myK, [...new Set(recs.map((r) => r.uid))].map((x) => ({ uid: x }))) : {};
  const pics = new Set(all(sql, "SELECT DISTINCT uid, k FROM post_imgs WHERE at > ?", since).map((r) => r.uid + "\n" + r.k));
  const fs = one(sql, "SELECT at, prev FROM feed_seen WHERE uid = ?", uid);
  // 「上次看到哪裡」：離上次打開超過 10 分鐘才往前推（同一次使用裡重新整理，新內容不會馬上變成看過的）
  const seenAt = fs ? (now - fs.at > 10 * 60e3 ? fs.at : fs.prev) : 0;
  if (!fs || now - fs.at > 10 * 60e3) sql.exec("INSERT INTO feed_seen (uid, at, prev) VALUES (?, ?, ?) ON CONFLICT(uid) DO UPDATE SET prev = excluded.prev, at = excluded.at", uid, now, seenAt);
  const score = (r, rec) => {
    const me = r.uid === uid, key = r.uid + "\n" + r.k;
    let v = r.x ? 3 : r.s ? 1 : 0.5;
    if (pics.has(key)) v += 1;
    if (!rec && !me) v += (fan.has(r.uid) ? 1.5 : 1) + Math.min(2, 0.4 * (aff[r.uid.slice(0, 40)] || 0));
    if (rec) v += Math.min(2, 0.3 * (taste[r.uid] || 0));
    const h = hot(r);
    v += Math.min(3, h.v);
    if (myK.has(r.k)) v += 1.2;
    if (favK.has(r.k)) v += 1;
    if (String(r.wth || "").split(",").indexOf(uid) >= 0) v += 3;
    if (me) v *= 0.5;
    if (h.d >= 2 && h.d > h.n) v *= 0.5; // 噓的人比互動的多（至少 2 個人）：往後排，不藏起來
    if (less.has(r.uid)) v *= 0.2;
    return v * Math.pow(0.5, Math.max(0, now - r.at) / 864e5);
  };
  const why = (r) => (myK.has(r.k) ? "你也看過這部" : favK.has(r.k) ? "你收藏的片" : hot(r).n >= 2 ? "熱烈討論中" : "公開的心得");
  const cand = [...mineAndFol.map((r) => ({ r, rec: false })), ...recs.map((r) => ({ r, rec: true }))].map((c) => ({ ...c, v: score(c.r, c.rec) }));
  const pinned = cand.filter((c) => c.r.uid === uid && now - c.r.at < 2 * 3600e3).sort((a, b2) => b2.r.at - a.r.at);
  const rest0 = cand.filter((c) => pinned.indexOf(c) < 0);
  // 看過了沒：新版 App 帶「滑到過的那幾筆」的短代號（只存在手機，這裡只拿來比對、不存）；舊版沒帶，照上次打開的時間分
  const marks = Array.isArray(b.seen) ? new Set(b.seen.slice(0, FEED_MAX).filter((x) => typeof x === "string").map((x) => x.slice(0, 8))) : null;
  const isOld = (r) => (marks ? marks.has(feedMark(r.name, r.k, r.at)) || (r.at <= seenAt && now - r.at > FEED_LATE * 864e5) : r.at <= seenAt);
  const fresh = rest0.filter((c) => !isOld(c.r)).sort((a, b2) => b2.v - a.v);
  const stale = rest0.filter((c) => isOld(c.r)).sort((a, b2) => b2.r.at - a.r.at);
  // 多樣性：同一個人最多連續 2 則；推薦的最多三分之一（多出來的往後挪）
  // 還沒人互動的新貼文固定留位置：每 COLD_EVERY 則放一則（最新的先），讓剛開始寫的人也有人看到
  const cold = (c) => c.r.x && c.r.uid !== uid && !less.has(c.r.uid) && !hot(c.r).n && !hot(c.r).d && now - c.r.at < 3 * 864e5;
  const diverse = (list, room = false) => {
    const out = [], wait = list.slice();
    while (wait.length) {
      const recN = out.filter((c) => c.rec).length;
      const ok = (c) => !(out.length >= 2 && out[out.length - 1].r.uid === c.r.uid && out[out.length - 2].r.uid === c.r.uid) && !(c.rec && (recN + 1) * 3 > out.length + 1 + 2);
      let i = -1;
      if (room && out.length % COLD_EVERY === COLD_EVERY - 1) wait.forEach((c, j) => { if (cold(c) && ok(c) && (i < 0 || c.r.at > wait[i].r.at)) i = j; });
      if (i < 0) i = wait.findIndex(ok);
      out.push(wait.splice(i < 0 ? 0 : i, 1)[0]);
    }
    return out;
  };
  const ordered = [...pinned, ...diverse(fresh, true), ...diverse(stale).map((c) => ({ ...c, old: 1 }))];
  const p = page(ordered);
  // 你可能想追蹤：公開、有紀錄、還沒追蹤的人，跟你看過同樣的片越多越前面（最多 8 位）
  let sug = null;
  if (!b.nosug) {
    // 名單是共用的那一份（pubShare）；自己、已經追蹤、送過追蹤要求、封鎖的（兩邊）每次現查
    const asked = new Set(all(sql, "SELECT b FROM follow_reqs WHERE a = ?", uid).map((r) => r.b));
    const sh = pubShare(hub, sql);
    const cands = sh.pool.filter((u) => u.uid !== uid && !fol.has(u.uid) && !asked.has(u.uid) && !less.has(u.uid)).slice(0, SUG_SCAN).filter((u) => u.n > 0 && !bs.has(u.uid.slice(0, 40)));
    // 跟我看過同樣的片幾部：一次查完（原本一個人查一次），10 分鐘內不重查
    const same = sameOf(hub, sql, uid, myK, cands);
    sug = [];
    for (const x of cands.map((u) => ({ u, same: same[u.uid] || 0 })).map((x) => ({ ...x, v: x.same * 2 + Math.min(3, x.u.n / 5) + (now - x.u.last < 7 * 864e5 ? 1 : 0) })).sort((a, b2) => b2.v - a.v)) {
      const u = liveUser(sql, x.u.uid); // 剛改成不公開、被藏起來、刪掉的：跳過，換下一位
      if (u) sug.push({ ...userOut(u), n: pubCount(sh, sql, u.uid), ...(x.same ? { same: x.same } : {}) });
      if (sug.length >= 8) break;
    }
    if (!sug.length) sug = null;
  }
  const tag = (c) => ({ n: c.r.name, k: c.r.k, ...(c.rec ? { r: why(c.r) } : {}), ...(c.old ? { o: 1 } : {}) });
  return { rows: p.rows.map((c) => c.r), rest: p.rest, extra: { why: p.rows.map((c) => (c.rec ? why(c.r) : "")), old: p.rows.map((c) => c.old || 0), rest: p.rest.map(tag), sug } };
}

/** hub = PushHub（要用它的儲存空間和 env）。path 例如 /social/vote */
/** Threads 短連結 → 文章網址（https://www.threads.com/@帳號/post/代號）。只看轉址的 Location，最多跟三次、只跟 Threads 自己的網域；找不到回空字串 */
export async function expandThreads(url, fetcher) {
  const get = fetcher || fetch;
  const POST = /^https:\/\/(?:www\.|m\.)?threads\.(?:com|net)\/(@[\w.]+\/post\/[\w-]+)/i;
  let cur = url;
  for (let i = 0; i < 3; i++) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 6000);
    let r;
    // 一定要帶 User-Agent：Workers 預設不帶，Threads 會把沒帶的轉去「不支援的瀏覽器」頁
    try { r = await get(cur, { method: "GET", redirect: "manual", signal: ctl.signal, headers: { accept: "text/html", "user-agent": "link-expander/1.0" } }); } finally { clearTimeout(timer); }
    const loc = r.status >= 300 && r.status < 400 ? r.headers.get("location") || "" : "";
    try { if (r.body && r.body.cancel) await r.body.cancel(); } catch (_) {}
    if (!loc) return "";
    let next;
    try { next = new URL(loc, cur); } catch (_) { return ""; }
    if (next.protocol !== "https:" || !/^(www\.|m\.)?threads\.(com|net)$/i.test(next.hostname)) return "";
    const m = next.href.match(POST);
    if (m) return "https://www.threads.com/" + m[1];
    cur = next.href;
  }
  return "";
}
const NOW_LINK_DAY = 3000; // 找場次短連結：全站一天最多新開幾個（防灌爆；正常用量遠低於這個數）
export async function social(hub, path, b, ip = "") {
  const sql = hub.state.storage.sql;
  const rate = hub.env.RATE;
  const op = path.replace("/social/", "");
  // 用量統計：各種動作今天各幾次（只有次數）
  { const c = { vote: "act-vote", note: "act-note", "note-add": "act-note", "note-reply": "act-note", "note-vote": "act-updown", report: "act-report", "report-user": "act-report", "lbx-match": "act-import", "lbx-import": "act-import" }[op] || (op === "follow" && b.on ? "act-follow" : ""); if (c) hub.bump(c); }
  // 登入的人是誰（沒帶憑證就是 null；憑證不對回 401）
  let uid = "", isAdmin = false;
  if (b.token) {
    if (!/^[0-9a-f]{64}$/.test(String(b.token))) return json({ error: "not signed in" }, 401);
    const sess = await hub.state.storage.get("t:" + (await sha256hex(String(b.token))));
    if (!sess) return json({ error: "not signed in" }, 401);
    uid = sess.uid;
    isAdmin = await hub.adminSess(sess); // 設定頁要不要多出「管理員專區」那一列
    if (isAdmin && op === "me") await hub.adminSeen(uid, sess.adm); // 之後有新的檢舉、回饋才通知得到他
    if (op === "me") hub.usageAccount(uid); // 用量統計：今天有幾個登入的帳號打開過（過了當天只留人數）
  }
  const me = uid ? one(sql, "SELECT * FROM users WHERE uid = ?", uid) : null;
  const need = () => (uid ? null : json({ error: "not signed in" }, 401));
  const m = typeof b.m === "string" && b.m ? keyNow(sql, b.m, b.fid) : b.m; // 管理員合併／分開過的片：換成現在存放的那個鍵
  // 沒登入的人（裝置代號可以隨便編）照來源 IP 限次數：kind = talk 留言、act 推噓、rep 檢舉，上限在評分伺服器的 ANON_IP。登入的走 quotaOk。
  // 問不到（評分伺服器還沒換新版、暫時連不上）就放行，不擋正常的人
  const tooFast = async (kind) => (uid ? !quotaOk(sql, uid) : !!ip && !!rate && (await Promise.resolve().then(() => rate.anonOk(ip, kind)).catch(() => true)) === false);
  const fail = (r) => (r && r.error ? json({ error: r.error }, r.error === "too many" ? 429 : r.error === "vote first" ? 409 : ["too long", "no links", "too many notes", "too many replies", "parent gone", "duplicate", "gone"].indexOf(r.error) >= 0 ? 422 : 400) : null);

  if (typeof m === "string" && /^tv:/i.test(m) && !isTv(m)) return json({ error: "bad request" }, 400); // 影集的鍵只有一種寫法
  const FILMS = b.tv ? "" : " AND " + FILM_SQL(); // 舊版 App（沒帶 tv）不認得影集：清單只給電影

  // ── 不用登入也能做的 ──
  if (op.startsWith("tv-")) return tv(hub, sql, op, b, tmErr); // 影集：搜尋、影集頁、清單的海報（規則都在 web/tv.js）
  if (op.startsWith("meet-")) return meet(hub, sql, op, b, { uid, me, need, userOut, noBadge, notify, pushTo, blockedEither, codeOf, okDev, hash: sha256hex }); // 揪人看電影：揪的人要登入、朋友不用（規則都在 web/meet.js）
  if (op === "nowlink-put") {
    // 找場次的短連結：App 把連結的參數（src/nowlink.ts 的 nowLinkQuery）送來，換一個 6 個字的代號。不用登入、不記是誰；
    // 只收 nw=1 開頭、照 nowLinkQuery 寫法的參數；一天最多新開 NOW_LINK_DAY 個（同一份條件重用舊代號，不算）
    const q = String(b.q || "");
    if (q.length > 2400 || !/^nw=1(&[a-z]{2,3}=[\w%.,|~!'()*-]*)*$/.test(q)) return json({ error: "bad request" }, 400);
    const had = one(sql, "SELECT id FROM now_links WHERE q = ?", q);
    if (had) return json({ ok: true, id: had.id });
    const day0 = Date.now() - 86400e3;
    if ((one(sql, "SELECT COUNT(*) AS n FROM now_links WHERE at > ?", day0) || { n: 0 }).n >= NOW_LINK_DAY) return json({ error: "too many" }, 429);
    const ABC = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 拿掉容易看錯的 0 O o 1 l I
    for (let i = 0; i < 6; i++) {
      const r = crypto.getRandomValues(new Uint8Array(6));
      const id = Array.from(r, (x) => ABC[x % ABC.length]).join("");
      if (one(sql, "SELECT 1 AS x FROM now_links WHERE id = ?", id)) continue;
      sql.exec("INSERT INTO now_links (id, q, at) VALUES (?, ?, ?)", id, q, Date.now());
      return json({ ok: true, id });
    }
    return json({ error: "busy" }, 503);
  }
  if (op === "nowlink-get") {
    const id = String(b.id || "");
    if (!/^[A-Za-z0-9]{6}$/.test(id)) return json({ error: "bad request" }, 400);
    const row = one(sql, "SELECT q FROM now_links WHERE id = ?", id);
    return row ? json({ ok: true, q: row.q }) : json({ error: "not found" }, 404);
  }
  if (op === "bonus") {
    // 海報特典文章的連結（最近 30 週；不用登入）
    return json({ ok: true, list: all(sql, "SELECT y, w, v, url FROM bonus_posts ORDER BY y DESC, w DESC, v DESC LIMIT 200") });
  }
  if (op === "bonus-fix") {
    // 管理員打開海報特典頁時：以前照短連結存的（/share/…、/t/…）補展開成文章網址，一次最多 8 筆；展不開的留著
    if (!isAdmin) return json({ error: "forbidden" }, 403);
    const rows = all(sql, "SELECT y, w, v, url FROM bonus_posts WHERE url LIKE '%/share/%' OR url LIKE '%threads.com/t/%' LIMIT 8");
    let fixed = 0;
    for (const r of rows) {
      const full = await expandThreads(r.url).catch(() => "");
      if (full) { sql.exec("UPDATE bonus_posts SET url = ? WHERE y = ? AND w = ? AND v = ?", full, r.y, r.w, r.v); fixed++; }
    }
    return json({ ok: true, fixed });
  }
  if (op === "bonus-set" || op === "bonus-del") {
    // 只有管理員能新增、刪除；網址只收 Threads 的文章連結（不讓這裡變成任意外連）
    if (!isAdmin) return json({ error: "forbidden" }, 403);
    const y = Number(b.y), w = Number(b.w), v = Number(b.v);
    if (!(Number.isInteger(y) && y >= 2020 && y <= 2100 && Number.isInteger(w) && w >= 1 && w <= 53 && Number.isFinite(v) && v >= 0 && v <= 99 && Math.round(v * 100) / 100 === v)) return json({ error: "bad week" }, 400);
    if (op === "bonus-del") { sql.exec("DELETE FROM bonus_posts WHERE y = ? AND w = ? AND v = ?", y, w, v); return json({ ok: true }); }
    // 乾淨連結：從貼上的內容裡找出 Threads 文章網址（前後夾著分享文字也可以），只留到文章代號為止——
    // 後面的追蹤碼（?xmt=…、?igshid=…）、/media 之類的尾巴都不留；m.、threads.net 一律改成 www.threads.com
    const tm = String(b.url || "").match(/https:\/\/(?:www\.|m\.)?threads\.(?:com|net)\/(@[\w.]+\/post\/[\w-]+|(?:share|t)\/[\w-]+)/i);
    if (!tm) return json({ error: "bad url" }, 400);
    let url = "https://www.threads.com/" + tm[1], short = false;
    if (!/^@/.test(tm[1])) {
      // 短連結（/share/…、/t/…）：跟「乾淨連結」捷徑一樣先展開成真正的文章網址。只跟著轉址走、不讀文章內容；
      // 展不開（Threads 沒回轉址、連不上）就照短連結存，回報 short 讓管理員知道
      const full = await expandThreads(url).catch(() => "");
      if (full) url = full; else short = true;
    }
    sql.exec("INSERT INTO bonus_posts (y, w, v, url, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (y, w, v) DO UPDATE SET url = excluded.url, at = excluded.at", y, w, v, url, Date.now());
    return json({ ok: true, url, short });
  }
  if (op === "genre-find") {
    // 回報類別：用片名找 TMDB 上是哪一部，讓使用者確認後帶入類別（不用登入；只回片名、年份、海報、類別）
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    const q = String(b.q || "").trim().slice(0, 80), en = String(b.en || "").trim().slice(0, 80), y = String(b.y || "").slice(0, 4);
    if (!q) return json({ ok: true, list: [] });
    try { return json({ ok: true, list: await genreFind(hub.env, sql, token, q, en, /^\d{4}$/.test(y) ? y : "") }); }
    catch (e) { return json({ error: String((e && e.message) || e) === "busy" ? "too many" : "tmdb failed" }, String((e && e.message) || e) === "busy" ? 429 : 502); }
  }
  if (op === "film-get") {
    // 這幾個片名是不是片庫裡建過檔的片（不用登入；只回建檔時向 TMDB 查到的公開資料）
    const ts = (Array.isArray(b.ts) ? b.ts : []).filter((t) => typeof t === "string" && t.length >= 1 && t.length <= 120).slice(0, 60);
    const rows = ts.length ? sql.exec("SELECT * FROM films WHERE title IN (" + ts.map(() => "?").join(",") + ")", ...ts).toArray() : [];
    // 還是舊的 10 位演員的：順手換成完整名單（一次最多 2 部，其餘下次）
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    let fixed = 0;
    for (let i = 0; i < rows.length && token && fixed < 2; i++) if (catchDue(sql, rows[i])) { fixed++; rows[i] = await filmCatch(hub.env, sql, rows[i]); } // 缺海報的新片：順手重查（連不上也算一部，不一直試）
    for (const r of rows) { if (token && (r.cv !== 2 || (!r.intro && !r.iq)) && fixed < 2) { fixed++; await filmCastFull(hub.env, sql, token, r).catch(() => r); } }
    const list = [];
    for (const r of rows) { try { list.push(filmOut(r)); } catch (_) {} } // 一筆有問題不拖累整批
    return json({ ok: true, list });
  }
  if (op === "film-tmid") {
    // 這個 IMDb 編號在 TMDB 是哪一部（舊版 App 的「哪些串流可以看」連結用）
    const imdb = String(b.imdb || "");
    if (!/^tt\d{6,10}$/.test(imdb)) return json({ error: "bad request" }, 400);
    try { return json({ ok: true, tmdb: await tmidOf(hub.env, sql, imdb) }); }
    catch (e) { return tmErr(e); }
  }
  if (op === "film-streams") {
    // 這部片在台灣哪些串流看得到（TMDB 的 watch/providers，來源是 JustWatch）：不用登入，只照電影編號查，一天內不重查
    const imdb = String(b.imdb || ""), tm = Number(b.tm) || 0;
    if (!(Number.isInteger(tm) && tm > 0 && tm < 1e9) && !/^tt\d{6,10}$/.test(imdb)) return json({ error: "bad request" }, 400);
    try { return json({ ok: true, ...(await filmStreams(hub.env, sql, tm > 0 ? tm : await tmidOf(hub.env, sql, imdb))) }); }
    catch (e) { return tmErr(e); }
  }
  if (op === "film-picks") {
    // 待看清單「幫我挑一部」：這幾部的片長、分級、類別、平台。不用登入；只送電影編號，選了哪些條件留在手機上
    const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).filter((x) => typeof x === "string" && /^(tt\d{6,10}|tm[1-9]\d{0,8})$/.test(x)))].slice(0, PICK_ASK);
    if (!ids.length) return json({ error: "bad request" }, 400);
    return json({ ok: true, films: await filmPicks(hub.env, sql, ids) });
  }
  if (op === "genre-tt") {
    // 修正資料：從 IMDb 找到的那一部，TMDB 上是不是也有（同一個 IMDb 編號）。有的話讓人選「照 TMDB」或「只用 IMDb」。
    // 不用登入；只回片名、年份、海報、類別、片長。用到才查、查了才存（跟 film-rt 共用編號對照）
    const tt = String(b.tt || "");
    if (!/^tt\d{6,10}$/.test(tt)) return json({ error: "bad request" }, 400);
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    try {
      const mk = one(sql, "SELECT v, at FROM genre_find WHERE k = ?", "tmid:" + tt);
      let id = mk ? Number(mk.v) || 0 : 0;
      if (!mk || (!id && Date.now() - mk.at > 7 * 864e5)) {
        const day = new Date().toISOString().slice(0, 10), used = one(sql, "SELECT v FROM genre_find WHERE k = ?", "#" + day), n = used ? Number(used.v) || 0 : 0;
        if (n >= GENRE_FIND_DAY) throw new Error("busy");
        sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "#" + day, String(n + 1), Date.now());
        const base = hub.env.TMDB_BASE || "https://api.themoviedb.org/3", v3 = /^[0-9a-f]{32}$/i.test(token);
        const r = await fetch(base + "/find/" + tt + "?external_source=imdb_id" + (v3 ? "&api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
        if (!r.ok) throw new Error("tmdb " + r.status);
        const mv = ((await r.json()).movie_results || [])[0];
        id = mv && Number.isInteger(mv.id) ? mv.id : 0;
        sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "tmid:" + tt, String(id), Date.now()); // 0 = TMDB 沒有（7 天後再問）
      }
      const d = id ? await filmDetail(hub.env, sql, token, id) : null;
      if (!d || d.imdb_id !== tt) return json({ ok: true, hit: null });
      const hit = { id, t: String(d.title || "").slice(0, 80), o: String(d.original_title || "").slice(0, 80), y: Number(String(d.release_date || "").slice(0, 4)) || 0,
        p: /^\/[\w.-]+$/.test(d.poster_path || "") ? d.poster_path : "", g: (d.genres || []).map((x) => x && x.id).filter((x) => Number.isInteger(x)).slice(0, 8),
        rt: Number.isInteger(d.runtime) && d.runtime >= 1 && d.runtime <= 600 ? d.runtime : 0, d: String(d.dir || "").slice(0, 80) };
      return json({ ok: true, hit });
    } catch (e) { return json({ error: String((e && e.message) || e) === "busy" ? "too many" : "tmdb failed" }, String((e && e.message) || e) === "busy" ? 429 : 502); }
  }
  if (op === "genre-rt") {
    // 修正資料：選的那一部（TMDB 編號）的片長，先帶進表單讓人確認；導演給回報審核頁比對是不是同一部。不用登入；只回片長、導演。用到才查、查了才存（filmDetail，跟其他查詢共用每日上限）
    const tid = Number(b.tid);
    if (!Number.isInteger(tid) || tid <= 0 || tid > 1e9) return json({ error: "bad request" }, 400);
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    try {
      const d = await filmDetail(hub.env, sql, token, tid);
      return json({ ok: true, rt: d && Number.isInteger(d.runtime) && d.runtime >= 1 && d.runtime <= 600 ? d.runtime : 0, d: String((d && d.dir) || "").slice(0, 80) });
    } catch (e) { return json({ error: String((e && e.message) || e) === "busy" ? "too many" : "tmdb failed" }, String((e && e.message) || e) === "busy" ? 429 : 502); }
  }
  if (op === "film-rt") {
    // 片長：照 IMDb 編號向 TMDB 查（用到才查、查了才存；有查到記 90 天，沒有的 7 天後再問）。跟著編號走，不用片名猜
    const imdb = String(b.imdb || "");
    if (!/^tt\d{6,10}$/.test(imdb)) return json({ error: "bad request" }, 400);
    const ck = "rt:" + imdb;
    const hit = one(sql, "SELECT v, at FROM genre_find WHERE k = ?", ck);
    if (hit && Date.now() - hit.at < (Number(hit.v) > 0 ? 90 : 7) * 864e5) return json({ ok: true, rt: Number(hit.v) || 0 });
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    try {
      let id = Number((one(sql, "SELECT v FROM genre_find WHERE k = ?", "tmid:" + imdb) || {}).v) || 0;
      if (!id) {
        const day = new Date().toISOString().slice(0, 10), used = one(sql, "SELECT v FROM genre_find WHERE k = ?", "#" + day), n = used ? Number(used.v) || 0 : 0;
        if (n >= GENRE_FIND_DAY) throw new Error("busy");
        sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "#" + day, String(n + 1), Date.now());
        const base = hub.env.TMDB_BASE || "https://api.themoviedb.org/3", v3 = /^[0-9a-f]{32}$/i.test(token);
        const r = await fetch(base + "/find/" + imdb + "?external_source=imdb_id" + (v3 ? "&api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
        if (!r.ok) throw new Error("tmdb " + r.status);
        const mv = ((await r.json()).movie_results || [])[0];
        id = mv && Number.isInteger(mv.id) ? mv.id : 0;
        if (id) sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", "tmid:" + imdb, String(id), Date.now());
      }
      const d = id ? await filmDetail(hub.env, sql, token, id) : null;
      const rt = d && d.imdb_id === imdb && Number.isInteger(d.runtime) && d.runtime >= 20 && d.runtime <= 600 ? d.runtime : 0; // 短片、沒填的不算
      sql.exec("INSERT INTO genre_find (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", ck, String(rt), Date.now());
      return json({ ok: true, rt });
    } catch (e) { return json({ error: String((e && e.message) || e) === "busy" ? "too many" : "tmdb failed" }, String((e && e.message) || e) === "busy" ? 429 : 502); }
  }
  if (op === "film-find") {
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    const q = String(b.q || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if (!q) return json({ ok: true, list: [] });
    try { return json({ ok: true, list: await filmFind(hub.env, sql, token, q) }); }
    catch (e) { return json({ error: String((e && e.message) || e) === "busy" ? "too many" : "tmdb failed" }, String((e && e.message) || e) === "busy" ? 429 : 502); }
  }
  if (op === "film-related") {
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    if (!/^tt\d{6,10}$/.test(String(b.imdb || ""))) return json({ error: "bad request" }, 400);
    try { return json({ ok: true, series: await filmRelated(hub.env, sql, token, b.imdb) }); }
    catch (e) { return json({ error: String((e && e.message) || e) === "busy" ? "too many" : "tmdb failed" }, String((e && e.message) || e) === "busy" ? 429 : 502); }
  }
  if (op === "streams") {
    // 串流平台的圖示（發文「在哪裡看」用）：向 TMDB 查台灣有的平台，只留我們清單上那幾個的圖，存 30 天；查不到就回空的（App 改用色塊）。TMDB 的台灣清單沒有 MyVideo、friDay、Hami Video（2026/12 查的），這三家用色塊
    const old = one(sql, "SELECT v, at FROM genre_find WHERE k = '#streams2'");
    if (old && Date.now() - old.at < 30 * 86400e3) return json({ ok: true, map: JSON.parse(old.v) });
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    const map = {};
    try {
      if (!token) throw new Error("no tmdb");
      const base = hub.env.TMDB_BASE || "https://api.themoviedb.org/3", v3 = /^[0-9a-f]{32}$/i.test(token);
      const r = await fetch(base + "/watch/providers/movie?watch_region=TW" + (v3 ? "&api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
      if (!r.ok) throw new Error("tmdb " + r.status);
      const list = ((await r.json()).results || []).slice().sort((x, y) => (x.display_priority || 0) - (y.display_priority || 0));
      for (const [name, re] of STREAM_RE) {
        const hit = list.find((x) => re.test(String(x.provider_name || "").toLowerCase().replace(/\+/g, "plus").replace(/[^a-z0-9\u4e00-\u9fff]/g, "")) && /^\/[\w.-]+$/.test(x.logo_path || ""));
        if (hit) map[name] = hit.logo_path;
      }
    } catch (_) { return json({ ok: true, map: old ? JSON.parse(old.v) : {} }); }
    sql.exec("INSERT INTO genre_find (k, v, at) VALUES ('#streams2', ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", JSON.stringify(map), Date.now());
    return json({ ok: true, map });
  }
  if (op === "person" || op === "person-find") {
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    const id = Number(b.id), q = String(b.q || "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (op === "person" ? !(Number.isInteger(id) && id > 0 && id < 1e9) : q.length < 2) return json({ error: "bad request" }, 400);
    try { return json(op === "person" ? { ok: true, person: await personFilms(hub.env, sql, token, id) } : { ok: true, list: await personFind(hub.env, sql, token, q) }); }
    catch (e) { return json({ error: String((e && e.message) || e) === "busy" ? "too many" : "tmdb failed" }, String((e && e.message) || e) === "busy" ? 429 : 502); }
  }
  if (op === "film-open") {
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    const id = Number(b.id);
    if (!Number.isInteger(id) || id < 1 || id > 99999999) return json({ error: "bad request" }, 400);
    try {
      if (b.peek) { const pk = await filmPeek(hub.env, sql, token, id); return pk ? json({ ok: true, ...pk }) : json({ error: "not found" }, 404); }
      const film = await filmOpen(hub.env, sql, token, id, !!b.dis); return film ? json({ ok: true, film }) : json({ error: "not found" }, 404);
    }
    catch (e) { return json({ error: String((e && e.message) || e) === "busy" ? "too many" : "tmdb failed" }, String((e && e.message) || e) === "busy" ? 429 : 502); }
  }
  if (op === "notes") {
    if (!okKey(m) || !rate) return json({ error: "bad request" }, 400);
    const viewer = uid ? udev(uid) : okDev(b.d) ? b.d : "";
    const r = await rate.notes(m, viewer);
    if (r.error) return json(r, 400);
    return json(withAuthors(sql, r, uid, m));
  }
  if (op === "report") {
    const by = uid ? udev(uid) : okDev(b.d) ? b.d : "";
    if (!okKey(m) || !by || !rate) return json({ error: "bad request" }, 400);
    if (await tooFast("rep")) return json({ error: "too many" }, 429);
    const r = await rate.report(m, by, Number(b.id), String(b.why || ""));
    if (!(r && r.error)) await hub.adminPush({ title: `有貼文被檢舉：《${cleanTitle(b.title) || m}》`, body: "到 管理員專區 → 貼文管理 複查。", tag: "admin:note:" + m.slice(0, 40) }).catch(() => 0);
    return fail(r) || json(withAuthors(sql, r, uid, m));
  }
  if (op === "note-vote") {
    const by = uid ? udev(uid) : okDev(b.d) ? b.d : "";
    if (!okKey(m) || !by || !rate) return json({ error: "bad request" }, 400);
    if (await tooFast("act")) return json({ error: "too many" }, 429);
    const r = await rate.noteVote(m, by, Number(b.id), Number(b.v));
    if (r && r.t) {
      const v = Number(b.v);
      if (r.t.a) notify(sql, r.t.a, v === 1 ? "up" : v === -1 ? "down" : "unvote", uid || "d:" + by, { k: m, title: b.title, note: r.t.id, px: r.t.x });
      delete r.t;
    }
    return fail(r) || json(withAuthors(sql, r, uid, m));
  }
  if (op === "note-reply") {
    const by = uid ? udev(uid) : okDev(b.d) ? b.d : "";
    if (!okKey(m) || !by || !rate) return json({ error: "bad request" }, 400);
    if (await tooFast("talk")) return json({ error: "too many" }, 429);
    const r = await rate.noteReply(m, by, b.x, b.sp, Number(b.r) || 0);
    const bad = fail(r);
    if (bad) return bad;
    if (r.t) {
      const rn = newest(r.notes, true); // 剛寫的這一則留言的編號
      if (r.t.a && r.t.a !== (uid || "").slice(0, 40)) {
        const nid = notify(sql, r.t.a, "reply", uid || "d:" + by, { k: m, title: b.title, note: r.t.id, sp: b.sp, rn, x: cleanTitle(plainNote(b.x)).slice(0, 140), px: r.t.x });
        if (nid) await pushTo(hub, sql, r.t.a, "reply", uid, null, false, nid, { k: m, note: r.t.id }, [nid]);
      }
      await notifyMentions(hub, sql, b.x, uid, { k: m, title: b.title, sp: b.sp, rn }, r.t.a ? [r.t.a] : []);
      delete r.t;
    }
    return json(withAuthors(sql, r, uid, m));
  }
  const listCtx = { sql, uid, me, hub, canSee, blockedBy, blockedEither, keyNow, okKey, okDev, cleanTitle, cleanBio, bioHasContact, LINKY, userOut, notify, quotaOk, tooFast, viewsOf, entrySlim };
  { const r = await lists(listCtx, op, b); if (r) return r; }
  if (op === "profile") {
    const u = /^[a-z0-9]{7}$/.test(String(b.code || "")) ? one(sql, "SELECT * FROM users WHERE code = ?", String(b.code)) : one(sql, "SELECT * FROM users WHERE name = ?", String(b.name || ""));
    if (!u || (u.hidden && u.uid !== uid) || blockedBy(sql, u.uid, uid)) return json({ error: "not found" }, 404); // 被他封鎖的人：跟找不到一樣
    const self = u.uid === uid;
    const fme = !!(uid && !self && one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", u.uid, uid)); // 他有追蹤我：個人頁暱稱旁邊標「追蹤了你」
    const iBlocked = !self && blockedBy(sql, uid, u.uid); // 我封鎖了他：個人頁照樣給，App 上面標「你封鎖了…」
    // 不公開帳號：個人頁看得到（暱稱、頭像、自我介紹、四個數字），但片單、貼文、粉絲和追蹤名單要他同意追蹤後才看得到
    if (!canSee(sql, uid, u)) return json({ ok: true, ...(fme ? { fme: 1 } : {}), user: { ...userOut(noBadge(u)), bio: u.bio || "", code: codeOf(sql, u) }, private: true, locked: true, since: u.at, counts: counts(sql, u.uid, true), following: false, requested: !!(uid && one(sql, "SELECT 1 AS x FROM follow_reqs WHERE a = ? AND b = ?", uid, u.uid)), ...(iBlocked ? { blocked: 1 } : {}) });
    const where = (self ? "" : " AND priv = 0") + " AND " + FILM_SQL(); // 看過、分數分布只列電影
    const offset = Math.max(0, Number(b.offset) || 0);
    const list = all(sql, "SELECT * FROM entries WHERE uid = ?" + where + " ORDER BY at DESC LIMIT 50 OFFSET ?", u.uid, offset).map((r) => entryFull(sql, uid, r));
    const dist = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (const r of all(sql, "SELECT s, COUNT(*) AS c FROM entries WHERE uid = ? AND s > 0" + where + " GROUP BY s", u.uid)) if (r.s >= 1 && r.s <= 10) dist[r.s - 1] = r.c;
    // 共同追蹤：我追蹤的人裡面，有誰也在追蹤他（列前三個，其餘只算人數；只算有公開個人頁的）
    let mutual = null;
    if (uid && !self) {
      const rows = all(sql, "SELECT x.name, x.color, x.emoji, x.photo, x.bn, x.bd, x.bl, x.mem, x.mh FROM follows mine JOIN follows theirs ON theirs.a = mine.b AND theirs.b = ? JOIN users x ON x.uid = mine.b AND x.pub = 1 AND x.hidden = 0 WHERE mine.a = ? ORDER BY theirs.at DESC LIMIT 50", u.uid, uid);
      if (rows.length) mutual = { list: rows.slice(0, 3).map(userOut), more: Math.max(0, rows.length - 3) };
    }
    return json({ ok: true, ...(fme ? { fme: 1 } : {}), ...(!self && !u.pub ? { priv: 1 } : {}), user: { ...userOut(u), bio: u.bio || "", code: codeOf(sql, u), ...linksOut(u), ...bgsOut(sql, u) }, self, since: u.at, counts: counts(sql, u.uid, !self, true), ...(listCount(sql, u.uid, !self) ? { lists: listCards(listCtx, u.uid, self) } : {}), dist, list, gifts: all(sql, "SELECT * FROM gifts WHERE uid = ?" + (self ? "" : " AND k NOT IN (SELECT k FROM entries WHERE uid = ? AND priv = 1)") + " ORDER BY at DESC LIMIT 10", ...(self ? [u.uid] : [u.uid, u.uid])).map(giftOut), following: !!(uid && one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", uid, u.uid)), ...(u.pub ? {} : { private: true }), ...(mutual ? { mutual } : {}), ...(iBlocked ? { blocked: 1 } : {}), ...(uid && !self && one(sql, "SELECT 1 AS x FROM bells WHERE a = ? AND b = ?", uid, u.uid) ? { bell: 1 } : {}), favs: favPubOf(sql, u.uid) });
  }
  if (op === "gifts") {
    // 特典收藏牆：不給暱稱 = 自己的；別人的要看得到他的個人頁才行，而且設成「只有自己看得到」的那幾部片不列
    let u = me;
    if (b.name) { u = one(sql, "SELECT * FROM users WHERE name = ?", String(b.name)); if (!u || u.hidden || blockedBy(sql, u.uid, uid)) return json({ error: "not found" }, 404); if (!canSee(sql, uid, u)) return json({ error: "private" }, 403); }
    else if (!uid) return need();
    const who = u ? u.uid : uid, self = who === uid;
    return json({ ok: true, list: all(sql, "SELECT * FROM gifts WHERE uid = ?" + (self ? "" : " AND k NOT IN (SELECT k FROM entries WHERE uid = ? AND priv = 1)") + " ORDER BY at DESC LIMIT " + GIFT_MAX, ...(self ? [who] : [who, who])).map(giftOut) });
  }
  if (op === "list") {
    // 個人卡片上四個數字點進去的清單：films 片單／notes 有發文的／followers 粉絲／following 追蹤中。
    // 不給暱稱 = 看自己的（要登入）。別人的要對方公開個人頁才看得到；粉絲、追蹤中只列出「有公開個人頁」的帳號，其餘只算人數
    const u = b.name ? one(sql, "SELECT * FROM users WHERE name = ?", String(b.name)) : null;
    const target = u ? u.uid : b.name ? "" : uid;
    if (!target || (u && u.hidden && u.uid !== uid) || (u && blockedBy(sql, u.uid, uid))) return json({ error: "not found" }, 404);
    const self = target === uid;
    if (!self && !(u && canSee(sql, uid, u))) return json({ error: "private" }, 403);
    const kind = String(b.kind || "");
    if (kind === "notes" && b.posts) {
      // 貼文清單：一則貼文一筆（一部片發了兩則就列兩則）。一次 20 部片（每部片要向評分伺服器問一次），offset 接著往下
      const exact = await postsExact(hub, sql, rate, b, uid, target, self);
      if (exact) return json({ ok: true, kind, user: u ? userOut(u) : null, self, ...(u && u.pub && !u.hidden ? { pub: 1 } : {}), ...exact });
      // 下面是舊的做法（評分伺服器還沒有每一則貼文的索引、或舊貼文還沒補登完時用）：
      // 排序、篩選都照「那部片的那一筆紀錄」做（分數、最後更新的時間、片名、有沒有掛照片），才能一批一批讀
      const base = (self ? "" : " AND priv = 0") + " AND x != ''" + FILMS;
      const yr = /^20\d\d$/.test(String(b.yr || "")) ? Number(b.yr) : 0, y0 = yr ? Date.UTC(yr, 0, 1) - 8 * 3600e3 : 0, y1 = yr ? Date.UTC(yr + 1, 0, 1) - 8 * 3600e3 : 0; // 年份照台灣時間
      const where = base + (b.sc === "hi" ? " AND s >= 8" : b.sc === "mid" ? " AND s BETWEEN 5 AND 7" : b.sc === "lo" ? " AND s BETWEEN 1 AND 4" : "")
        + (yr ? ` AND at >= ${y0} AND at < ${y1}` : "") + (b.ph ? " AND EXISTS (SELECT 1 FROM post_imgs p WHERE p.uid = entries.uid AND p.k = entries.k)" : "");
      const order = { "add+": "at ASC", "score-": "s DESC, at DESC", "score+": "s ASC, at DESC", "title+": "title COLLATE NOCASE ASC, at DESC" }[String(b.sort || "")] || "at DESC";
      const offset = Math.max(0, Number(b.offset) || 0);
      const rows = all(sql, "SELECT * FROM entries WHERE uid = ?" + where + " ORDER BY " + order + " LIMIT " + (FEED_PAGE + 1) + " OFFSET ?", target, offset);
      const more = rows.length > FEED_PAGE;
      if (more) rows.length = FEED_PAGE;
      const viewer = uid ? udev(uid) : "", a = target.slice(0, 40), posts = [];
      if (rate) await Promise.all(rows.map(async (r) => {
        let notes = null;
        try { const got = await rate.notes(r.k, viewer); if (got && !got.error) notes = got.notes || []; } catch (_) {}
        if (!notes) return;
        const own = notes.filter((n) => n.a === a && !n.r && !n.del && (self || !n.hidden));
        if (own.length !== (r.pn || 0)) sql.exec("UPDATE entries SET pn = ? WHERE uid = ? AND k = ?", own.length, r.uid, r.k);
        const imgs = {};
        for (const x of all(sql, "SELECT note, url FROM post_imgs WHERE uid = ? AND k = ? ORDER BY note, pos", r.uid, r.k)) (imgs[x.note] ||= []).push(x.url);
        for (const n of own) {
          // 底下的留言數（留言的留言也算；刪掉、被隱藏的不算）
          const under = new Set([n.id]); let c = 0;
          for (const x of notes.slice().sort((p, q) => p.at - q.at)) if (x.r && under.has(x.r)) { under.add(x.id); if (!x.del && !x.hidden) c++; }
          if (b.ph && !(imgs[n.id] && !n.hidden)) continue; // 只看有照片的
          posts.push({ ...fidOut(r), k: r.k, title: r.title, id: n.id, x: n.x, sp: n.sp ? 1 : 0, s: n.s || r.s, at: n.at, p: n.p || 0, c, ...(n.ed ? { ed: 1 } : {}), ...(n.hidden ? { hidden: 1 } : {}), ...(r.priv ? { priv: 1 } : {}), ...(imgs[n.id] && !n.hidden ? { ph: imgs[n.id] } : {}) });
        }
      }));
      // 這一批裡面：照片的順序排（跟上面讀的順序一致），同一部片的幾則新的在前（「舊到新」就舊的在前）
      const pos = new Map(rows.map((r, i) => [r.k, i])), old = b.sort === "add+";
      posts.sort((x, y) => pos.get(x.k) - pos.get(y.k) || (old ? x.at - y.at || x.id - y.id : y.at - x.at || y.id - x.id));
      if (!b.sort || b.sort === "add-") posts.sort((x, y) => y.at - x.at || y.id - x.id);
      const years = all(sql, "SELECT DISTINCT strftime('%Y', at / 1000 + 28800, 'unixepoch') AS y FROM entries WHERE uid = ?" + base + " ORDER BY y DESC", target).map((x) => x.y);
      return json({ ok: true, kind, user: u ? userOut(u) : null, self, ...(u && u.pub && !u.hidden ? { pub: 1 } : {}), posts, more, next: offset + rows.length, total: one(sql, "SELECT COUNT(*) AS c FROM entries WHERE uid = ?" + where, target).c, all: one(sql, "SELECT COUNT(*) AS c FROM entries WHERE uid = ?" + base, target).c, years });
    }
    if (kind === "films" || kind === "notes" || kind === "tv") { // tv = 影集的紀錄（電影的「看過」不含影集）
      const where = (self ? "" : " AND priv = 0") + (kind === "notes" ? " AND x != ''" + FILMS : " AND " + (kind === "tv" ? "NOT " : "") + FILM_SQL());
      return json({ ok: true, kind, user: u ? userOut(u) : null, self, ...(u && u.pub && !u.hidden ? { pub: 1 } : {}), entries: all(sql, "SELECT * FROM entries WHERE uid = ?" + where + " ORDER BY at DESC LIMIT 200", target).map((r) => entryFull(sql, uid, r)), total: one(sql, "SELECT COUNT(*) AS c FROM entries WHERE uid = ?" + where, target).c });
    }
    if (kind === "followers" || kind === "following") {
      const [mine, other] = kind === "followers" ? ["b", "a"] : ["a", "b"];
      const rows = all(sql, `SELECT u.*, (SELECT COUNT(*) FROM entries e WHERE e.uid = u.uid AND e.priv = 0 AND ${FILM_SQL("e.k")}) AS films FROM follows f JOIN users u ON u.uid = f.${other} AND u.pub = 1 AND u.hidden = 0 WHERE f.${mine} = ? ORDER BY f.at DESC LIMIT 200`, target);
      const total = one(sql, `SELECT COUNT(*) AS c FROM follows WHERE ${mine} = ?`, target).c;
      const follows = uid ? new Set(all(sql, "SELECT b FROM follows WHERE a = ?", uid).map((r) => r.b)) : new Set();
      return json({ ok: true, kind, user: u ? userOut(u) : null, self, people: rows.map((r) => ({ ...userOut(r), films: r.films, following: follows.has(r.uid), ...(r.uid === uid ? { me: 1 } : {}) })), total, unlisted: Math.max(0, total - rows.length) });
    }
    return json({ error: "bad request" }, 400);
  }
  if (op === "people") {
    const q = String(b.q || "").trim().slice(0, 16);
    const rows = q
      ? all(sql, "SELECT u.*, (SELECT COUNT(*) FROM entries e WHERE e.uid = u.uid AND e.priv = 0 AND " + FILM_SQL("e.k") + ") AS films FROM users u WHERE u.hidden = 0 AND u.name LIKE ? ESCAPE '\\' ORDER BY films DESC LIMIT 30", q.replace(/[\\%_]/g, "\\$&") + "%")
      : ((sh) => sh.active.map((id) => liveUser(sql, id)).filter(Boolean).slice(0, ACTIVE_SHOW).map((u) => ({ ...u, films: pubCount(sh, sql, u.uid) })))(pubShare(hub, sql)); // 沒打字：最近有公開紀錄的人。名單是共用的那一份（最多慢 10 分鐘），每個人輸出前再問一次還是不是公開
    const mine = uid ? new Set(all(sql, "SELECT b FROM follows WHERE a = ?", uid).map((r) => r.b)) : new Set();
    const bs = blockSet(sql, uid, true); // 封鎖的兩邊互相搜不到
    const asked = uid ? new Set(all(sql, "SELECT b FROM follow_reqs WHERE a = ?", uid).map((r) => r.b)) : new Set();
    return json({ ok: true, list: rows.filter((u) => u.uid !== uid && !bs.has(u.uid.slice(0, 40))).map((u) => ({ ...userOut(u.pub || mine.has(u.uid) ? u : noBadge(u)), ...(u.pub || mine.has(u.uid) ? { films: u.films } : {}), following: mine.has(u.uid), ...(u.pub ? {} : { priv: 1 }), ...(asked.has(u.uid) ? { requested: 1 } : {}) })) });
  }
  if (op === "report-user") {
    const by = uid || (okDev(b.d) ? "d:" + b.d : "");
    const u = one(sql, "SELECT uid FROM users WHERE name = ?", String(b.name || ""));
    if (!by || !u || ["name", "fake", "abuse", "avatar"].indexOf(b.why) < 0) return json({ error: "bad request" }, 400);
    if (!uid && (await tooFast("rep"))) return json({ error: "too many" }, 429);
    if (u.uid !== uid) {
      sql.exec("INSERT OR IGNORE INTO user_reports (uid, by, why, at) VALUES (?, ?, ?, ?)", u.uid, by, b.why, Date.now());
      await hub.adminPush({ title: `有帳號被檢舉：${String(b.name).slice(0, 16)}`, body: ({ name: "暱稱不當", fake: "冒名", abuse: "不當行為", avatar: "頭像不當" }[b.why] || "") + "。到 管理員專區 → 帳號 處理。", tag: "admin:user" }).catch(() => 0);
    }
    return json({ ok: true });
  }

  if (op === "invite-who") {
    // 邀請連結打開的那一頁：只給邀請人的暱稱、頭像和坐了幾位；其他被邀請的人是誰不說
    const u = okCode(b.code) ? one(sql, "SELECT * FROM users WHERE code = ?", String(b.code)) : null;
    if (!u || u.hidden || blockedBy(sql, u.uid, uid)) return json({ error: "not found" }, 404);
    return json({ ok: true, user: cardOut(sql, uid, u), n: Math.min(inviteN(sql, u.uid), INVITE_GOAL), goal: INVITE_GOAL, ...(u.uid === uid ? { self: 1 } : {}), ...(me ? { had: 1 } : {}) });
  }

  if (op === "month" && !uid) return json({ ok: true, mon: monthNow(sql, []), todo: [] }); // 沒登入的從公告點進來也看得到這個月的主題和片單

  // ── 以下都要登入 ──（單獨一則貼文 post 例外：分享出去的貼文連結，沒登入的人也看得到公開帳號公開的那一筆，跟公開的個人頁一樣）
  const no = op === "post" ? null : need();
  if (no) return no;
  if (op === "me" && me && Date.now() - (me.bt || 0) > 864e5) hub.state.waitUntil(badgeCount(hub, sql, rate, uid)); // 徽章的片數：一天重算一次（或發文、刪文之後），不等它
  if (op === "badges") {
    // 自己的徽章：n = 寫過貼文、算數的片；got 拿到哪幾枚；nu 還沒跳過「解鎖」的；five 固定空的（前五部連票拿掉了，舊版 App 還會讀這一欄）；nth 每部片是第幾部（海報票）
    const cnt = await badgeCount(hub, sql, rate, uid);
    if (!cnt) return json({ error: "busy" }, 503);
    const films = cnt.films, mgot = monthGot(sql, uid), mon = monthNow(sql, cnt.hits);
    const u = one(sql, "SELECT bn, bd, bs, ng FROM users WHERE uid = ?", uid) || { bn: films.length, bd: "", bs: "", ng: 0 };
    const got = badgesGot(films.length).concat(u.ng ? ["night"] : []), was = String(u.bs || "").split(","), nth = {};
    films.slice(0, 2000).forEach((x, i) => { nth[x.k] = i + 1; });
    return json({ ok: true, n: films.length, got, ...(mon ? { mon } : {}), mgot: mgot.map((x) => (!me || !me.pub || me.hidden || x.f.some((p) => isPriv(sql, uid, p.k)) ? { ...x, an: 1 } : x)) /* an = 有一部別人看到是匿名的：分享影片不放片名 */, nu: me ? got.concat(mgot.map((x) => x.id)).filter((x) => was.indexOf(x) < 0) : [] /* 還沒取暱稱的先不跳 */, gat: { ...Object.fromEntries(BADGES.filter((x) => films.length >= x[1]).map((x) => [x[0], films[x[1] - 1].at])), ...(u.ng ? { night: u.ng } : {}) }, show: u.bd || "", five: [], nth, ...(me ? { since: monthOf(me.at) } : {}), ...(was.indexOf("box") >= 0 ? { box: 1 } : {}), ...(was.indexOf("own3") >= 0 ? { own3: 1 } : {}) });
  }
  if (op === "month") {
    // 每月主題頁：看過、這個月還沒寫的片（哪些上映中的片算，App 自己照同一份名單列）
    const cnt = await badgeCount(hub, sql, rate, uid);
    return cnt ? json({ ok: true, mon: monthNow(sql, cnt.hits), todo: await monthTodo(hub, sql, uid, cnt.posts, viewsOf) }) : json({ error: "busy" }, 503);
  }
  if (op === "admin-month") { // 管理員：接下來 12 個月的主題，還沒開始的可以換
    if (!isAdmin) return json({ error: "forbidden" }, 403);
    const r = monthAdmin(sql, b);
    return json(r.error ? r : { ...r, plan: MONTHS, weeks: WEEKS }, r.error ? 400 : 200);
  }
  const seenOf = () => one(sql, 'SELECT at, dev FROM activity_seen WHERE "to" = ?', uid.slice(0, 40)) || { at: 0, dev: 0 };
  if (op === "me") return json({ ok: true, ...((n) => (n ? { meets: n } : {}))(meetCount(sql, uid)), ...((s) => ({ unread: one(sql, 'SELECT COUNT(*) AS c FROM activity WHERE "to" = ? AND at > ?', uid.slice(0, 40), s.at).c, ...(s.dev ? { dev: s.dev } : {}) }))(seenOf()), ...(isAdmin ? { admin: true } : {}), user: me ? { ...userOut(me), bio: me.bio || "", code: codeOf(sql, me), ...linksOut(me), ...bgsOut(sql, me), pub: !!me.pub, hidden: !!me.hidden, canRename: Date.now() - me.named > RENAME_EVERY, inv: inviteN(sql, uid), ...(me.mem ? { mem: me.mem, ...(me.mh ? { mh: 1 } : {}) } : {}) } : null, counts: counts(sql, uid, false, true) });
  if (op === "invite") {
    if (!me) return json({ error: "need name" }, 409); // 還沒取暱稱：朋友不知道是誰邀請的，先去取
    const list = all(sql, "SELECT u.*, i.at AS iat FROM invites i JOIN users u ON u.uid = i.uid WHERE i.by = ? AND i.uid != '' ORDER BY i.at", uid);
    // hidden（被停用）的只算人數；刪掉帳號的也還算（不倒扣），所以 n 可能比 list 多
    return json({ ok: true, code: codeOf(sql, me), n: inviteN(sql, uid), goal: INVITE_GOAL, theme: INVITE_THEME, mem: me.mem || 0, list: list.filter((u) => !u.hidden).map((u) => ({ ...cardOut(sql, uid, u), at: u.iat })) });
  }
  if (op === "activity") {
    // 通知頁：最近的 150 筆，整理成一列一列（同一則的推合成一列、噓只算人數）。打開就算看過
    const to = uid.slice(0, 40);
    const was = seenOf(), seen = was.at;
    const rows = all(sql, 'SELECT * FROM activity WHERE "to" = ? ORDER BY at DESC LIMIT 150', to);
    const who = {};
    const spx = (r) => (r.sp ? { x: SPOIL, px: r.kind === "reply" ? r.px : "", sp: 1 } : { x: r.x, px: r.px }); // 有雷的不露出內容（回覆的 px 是我自己那一則，照放）
    const anon = (r) => (r.kind !== "post" && isPriv(sql, r.actor, r.k) ? null : actorOf(r.actor)); // 對方那一筆只有自己看得到：留言別人看是匿名的，這裡也不說是誰
    const actorOf = (a) => {
      if (a.indexOf("d:") === 0) return null; // 沒登入的人
      if (!(a in who)) { const u = one(sql, "SELECT uid, name, color, emoji, photo, bn, bd, bl, mem, mh, pub, hidden FROM users WHERE uid = ?", a); who[a] = u && !u.hidden ? { pub: u.pub, out: cardOut(sql, uid, u) } : null; }
      return who[a] && who[a].pub ? who[a].out : null;
    };
    // 追蹤、追蹤要求：不公開的帳號也顯示名字（個人頁本來就看得到）
    const personOf = (a) => { actorOf(a); return who[a] ? who[a].out : null; };
    const iFollow = new Set(all(sql, "SELECT b FROM follows WHERE a = ?", uid).map((r) => r.b));
    const items = [], votes = {};
    for (const r of rows) {
      if (r.kind === "up" || r.kind === "down") {
        const key = r.kind + ":" + r.k + ":" + r.note;
        let it = votes[key];
        if (!it) { it = votes[key] = { kind: r.kind, k: r.k, title: r.title, px: r.px, ...(r.note ? { note: r.note } : {}), at: r.at, n: 0, who: [], ...(r.at > seen ? { fresh: 1 } : {}) }; items.push(it); }
        it.n++;
        // 推：列出前兩個有公開個人頁的人；噓：只算人數，不說是誰
        if (r.kind === "up") { const a = actorOf(r.actor); if (a && it.who.length < 2 && !it.who.some((x) => x.name === a.name)) it.who.push(a); }
      } else if (r.kind === "like") {
        // 對「只有分數」的紀錄按讚：同一部片的合成一列
        const key = "like:" + r.k;
        let it = votes[key];
        if (!it) { it = votes[key] = { kind: "like", k: r.k, title: r.title, at: r.at, n: 0, who: [], ...(r.at > seen ? { fresh: 1 } : {}) }; items.push(it); }
        it.n++;
        const a = actorOf(r.actor); if (a && it.who.length < 2 && !it.who.some((x) => x.name === a.name)) it.who.push(a);
      } else if (r.kind === "llike") {
        // 喜歡我的片單：同一份的合成一列；沒有公開個人頁的寫「有人」
        const l = likeNote(sql, r);
        if (!l) continue;
        const key = "llike:" + r.k;
        let it = votes[key];
        if (!it) { it = votes[key] = { kind: "llike", ...l, at: r.at, n: 0, who: [], ...(r.at > seen ? { fresh: 1 } : {}) }; items.push(it); }
        it.n++;
        const a = actorOf(r.actor); if (a && it.who.length < 2 && !it.who.some((x) => x.name === a.name)) it.who.push(a);
      } else if (r.kind === "reply") {
        items.push({ id: r.id, kind: "reply", k: r.k, title: r.title, ...spx(r), ...(r.note ? { note: r.note } : {}), at: r.at, who: [anon(r)].filter(Boolean), n: 1, ...(r.at > seen ? { fresh: 1 } : {}) });
      } else if (r.kind === "mention" || r.kind === "post") {
        items.push({ id: r.id, kind: r.kind, k: r.k, title: r.title, ...spx(r), ...(r.note || r.rn ? { note: r.note || r.rn } : {}), at: r.at, who: [r.kind === "post" ? personOf(r.actor) : anon(r)].filter(Boolean), n: 1, ...(r.at > seen ? { fresh: 1 } : {}) });
      } else if (r.kind === "tag") {
        items.push({ id: r.id, kind: "tag", k: r.k, title: r.title, at: r.at, who: [personOf(r.actor)].filter(Boolean), n: 1, ...(r.at > seen ? { fresh: 1 } : {}) });
      } else if (r.kind === "request" || r.kind === "accepted" || r.kind === "invite") {
        // invite：note 放的是「第幾位」
        items.push({ id: r.id, kind: r.kind, at: r.at, ...(r.kind === "invite" ? { seat: r.note } : {}), who: [personOf(r.actor)].filter(Boolean), n: 1, ...(r.at > seen ? { fresh: 1 } : {}) });
      } else if (r.kind === "meet" || r.kind === "meetset") {
        // 揪人：k = 那一次的代號；meet 的 note = 幾位回覆、x = 最近幾位的名字；meetset 的 x = 決定的時間
        items.push({ id: r.id, kind: r.kind, k: r.k, title: r.title, x: r.x, at: r.at, n: r.kind === "meet" ? r.note : 1, who: [personOf(r.actor)].filter(Boolean), ...(r.at > seen ? { fresh: 1 } : {}) });
      } else if (r.kind === "follow") {
        const a = personOf(r.actor);
        // back = 我也有追蹤他；先追蹤他、他才追蹤我的話就是「回追」
        const mine = one(sql, "SELECT at FROM follows WHERE a = ? AND b = ?", uid, r.actor);
        items.push({ id: r.id, kind: "follow", at: r.at, who: [a].filter(Boolean), n: 1, ...(iFollow.has(r.actor) ? { back: 1 } : {}), ...(mine && mine.at < r.at ? { returned: 1 } : {}), ...(r.at > seen ? { fresh: 1 } : {}) });
      }
    }
    const now = Date.now();
    sql.exec('INSERT INTO activity_seen ("to", at, dev) VALUES (?, ?, ?) ON CONFLICT("to") DO UPDATE SET at = excluded.at, dev = MAX(dev, excluded.dev)', to, now, b.dev === true ? now : 0);
    return json({ ok: true, list: items.slice(0, 80), ...(was.dev ? { dev: was.dev } : {}) });
  }
  if (op === "mine") {
    // one = 只要某一部片的那一筆（片單超過 100 筆時，App 照片名鍵補讀較早的片）：只讀自己的一列，回應帶 one 讓 App 分得出伺服器認得這個參數
    if (b.one) { const r = okKey(m) ? one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ?", uid, m) : null; return json({ ok: true, one: 1, list: r ? [entryFull(sql, uid, r)] : [] }); }
    // split = 電影、影集各自最近 100 筆（App 手上那一份）：影集記得多，電影才不會被擠掉
    if (b.split && b.tv) return json({ ok: true, list: ["", "NOT "].flatMap((no) => all(sql, "SELECT * FROM entries WHERE uid = ? AND " + no + "(" + FILM_SQL() + ") ORDER BY at DESC LIMIT 100", uid)).sort((x, y) => y.at - x.at).map((r) => entryFull(sql, uid, r)) });
    const offset = Math.max(0, Number(b.offset) || 0);
    return json({ ok: true, list: all(sql, "SELECT * FROM entries WHERE uid = ?" + FILMS + " ORDER BY at DESC LIMIT 100 OFFSET ?", uid, offset).map((r) => entryFull(sql, uid, r)), total: one(sql, "SELECT COUNT(*) AS c FROM entries WHERE uid = ?" + FILMS, uid).c });
  }
  if (op === "feed" || op === "post") {
    // post = 單獨一則貼文（從「標記你一起看」的通知點進來）：要看得到那一筆才給，格式跟動態的一筆相同
    let rows = [], more = false, extra = null;
    if (op === "post") {
      const u = okKey(m) ? one(sql, "SELECT * FROM users WHERE name = ?", String(b.name || "")) : null;
      const e = u && !u.hidden && !blockedBy(sql, u.uid, uid) && (u.uid === uid || canSee(sql, uid, u)) ? one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ?" + (u.uid === uid ? "" : " AND priv = 0"), u.uid, m) : null;
      if (!e) return json({ error: "not found" }, 404);
      rows = [{ ...e, name: u.name, color: u.color, emoji: u.emoji, photo: u.photo, bn: u.bn, bd: u.bd, bl: u.bl, mem: u.mem, mh: u.mh, pub: u.pub }];
    } else if (b.tab === "rec") {
      // 為你推薦：照分數排（見 rankFeed）。第一次給前 20 筆＋其餘的順序（rest），往下捲就照這份順序拿，不重排
      const r = rankFeed(hub, sql, uid, b);
      rows = r.rows; more = r.rest.length > 0; extra = r.extra;
    } else {
      // 動態：追蹤對象公開的紀錄，一次 20 筆（before = 接著上一頁最後一筆的時間）。每一筆帶 lk = 讚和留言：
      // 有貼文的 → 那則貼文的推（n、my）、底下的回覆數（c）和第一則回覆（c1），id 是那則貼文；沒貼文的 → entry_likes
      const before = Number(b.before) || 0;
      rows = all(sql, "SELECT e.*, u.name, u.color, u.emoji, u.photo, u.bn, u.bd, u.bl, u.mem, u.mh, u.pub FROM users u JOIN entries e ON e.uid = u.uid AND e.priv = 0 WHERE u.hidden = 0 AND (u.uid = ? OR u.uid IN (SELECT b FROM follows WHERE a = ?))" + (b.tv ? "" : " AND " + FILM_SQL("e.k")) + (before ? " AND e.at < ?" : "") + " ORDER BY e.at DESC LIMIT " + (FEED_PAGE + 1), uid, uid, ...(before ? [before] : [])); // 自己公開的紀錄也排進來（發了文看得到）
      more = rows.length > FEED_PAGE;
      if (more) rows.length = FEED_PAGE;
    }
    const notesOf = {};
    if (rate) await Promise.all(Array.from(new Set(rows.filter((r) => r.x).map((r) => r.k))).map(async (k) => { try { const r = await rate.notes(k, uid ? udev(uid) : ""); if (r && !r.error) notesOf[k] = r.notes || []; } catch (_) {} }));
    const names = (list) => list.map((u) => u.name);
    const myBk = blockSet(sql, uid);
    const list = rows.map((r) => {
      const out = { ...entryFull(sql, uid, r), by: userOut(r), ...(r.uid === uid ? { mine: 1 } : {}) };
      if (r.x) {
        const notes = notesOf[r.k];
        const a = r.uid.slice(0, 40);
        const his = notes ? notes.filter((x) => x.a === a && !x.r && !x.del && !x.hidden).sort((x, y) => y.at - x.at) : [];
        // post 帶了貼文編號（分享連結的 ni）：要是這個人發的、還看得到才開那一則；對不上就照舊開最新一則
        const pick = op === "post" && Number.isInteger(b.note) && b.note > 0 ? his.find((x) => x.id === b.note) : null;
        const n = pick || his[0] || null;
        if (n && n.f1 && r.pub) out.f1 = 1; // 「本片第一則」
        if (!n) { delete out.ph; return out; } // 讀不到那則貼文（被隱藏、刪掉）：這一筆先不能按讚、留言，照片也不顯示
        if (pick && pick !== his[0]) {
          out.x = pick.x; out.sp = pick.sp ? 1 : 0; out.at = pick.at;
          if (pick.ed) out.ed = 1; else delete out.ed;
          const ph = all(sql, "SELECT url FROM post_imgs WHERE uid = ? AND k = ? AND note = ? ORDER BY pos", r.uid, r.k, pick.id).map((x) => x.url);
          if (ph.length) out.ph = ph; else delete out.ph;
        }
        // 底下的回覆（回覆的回覆也算），不算已刪除、被隱藏的空殼
        const under = new Set([n.id]), kids = [];
        for (const x of notes.slice().sort((p, q) => p.at - q.at)) if (x.r && under.has(x.r)) { under.add(x.id); if (!x.del && !x.hidden) kids.push(x); }
        const first = kids.find((x) => !x.sp && x.x && !myBk.has(x.a)); // 動態上露出的第一則留言：不挑我封鎖的人
        const fb = first ? withAuthors(sql, { notes: [first] }, uid, r.k).notes[0].by : null;
        const who = all(sql, 'SELECT u.name FROM activity a JOIN users u ON u.uid = a.actor AND u.pub = 1 AND u.hidden = 0 WHERE a."to" = ? AND a.kind = \'up\' AND a.k = ? AND a.note = ? ORDER BY a.at DESC LIMIT 2', a, r.k, n.id);
        out.lk = { id: n.id, n: n.p || 0, ...(n.my ? { my: n.my } : {}), who: names(who), c: kids.length, ...(first ? { c1: { name: fb ? fb.name : "", x: Array.from(plainNote(first.x)).slice(0, 60).join("") } } : {}) };
      } else {
        const t = one(sql, "SELECT COUNT(*) AS c, COALESCE(SUM(v), 0) AS p FROM entry_likes WHERE uid = ? AND k = ?", r.uid, r.k);
        // 誰推的：只列推的人（噓只算在數字裡，不說是誰）
        const who = t.c ? all(sql, "SELECT u.name FROM entry_likes l JOIN users u ON u.uid = l.by AND u.pub = 1 AND u.hidden = 0 WHERE l.uid = ? AND l.k = ? AND l.v = 1 ORDER BY l.at DESC LIMIT 2", r.uid, r.k) : [];
        const mine = t.c ? one(sql, "SELECT v FROM entry_likes WHERE uid = ? AND k = ? AND by = ?", r.uid, r.k, uid) : null;
        out.lk = { n: t.p, ...(mine ? { my: mine.v } : {}), who: names(who) };
      }
      return out;
    });
    if (op === "post") return json({ ok: true, entry: list[0] });
    if (extra) list.forEach((e, i) => { const w = extra.why[i]; if (w) e.why = w; if (extra.old[i]) e.old = 1; });
    return json({ ok: true, list, more, following: counts(sql, uid, false).following, ...(extra ? { rest: extra.rest, ...(extra.sug ? { sug: extra.sug } : {}) } : {}) });
  }
  if (op === "block") {
    // 封鎖／解除封鎖（要登入；使用者定的：沒登入不能封鎖）。on = true 封鎖：兩邊的追蹤、要求、標記、推、通知一起拿掉；對方不會收到通知。
    // 解除封鎖不會恢復追蹤
    const u = one(sql, "SELECT uid, name FROM users WHERE name = ?", String(b.name || ""));
    if (!u || u.uid === uid) return json({ error: "not found" }, 404);
    if (!quotaOk(sql, uid)) return json({ error: "too many" }, 429);
    if (b.on) {
      if (!one(sql, "SELECT 1 AS x FROM blocks WHERE a = ? AND b = ?", uid, u.uid)) {
        if (one(sql, "SELECT COUNT(*) AS c FROM blocks WHERE a = ?", uid).c >= BLOCK_MAX) return json({ error: "too many blocks" }, 400);
        sql.exec("INSERT INTO blocks (a, b, at) VALUES (?, ?, ?)", uid, u.uid, Date.now());
      }
      blockCut(sql, uid, u.uid);
    } else sql.exec("DELETE FROM blocks WHERE a = ? AND b = ?", uid, u.uid);
    return json({ ok: true, blocked: !!b.on });
  }
  if (op === "blocks") {
    // 我的封鎖名單（只有自己看得到）：被管理員藏起來的帳號也列，才解除得了
    return json({ ok: true, list: all(sql, "SELECT u.*, k.at AS bat FROM blocks k JOIN users u ON u.uid = k.b WHERE k.a = ? ORDER BY k.at DESC LIMIT " + BLOCK_MAX, uid).map((r) => ({ ...userOut(noBadge(r)), at: r.bat })) });
  }
  if (op === "less") {
    // 少看這位片友：只影響我的「為你推薦」（追蹤的往後排、沒追蹤的不推薦）；對方不會知道，隨時可以取消
    const u = one(sql, "SELECT uid FROM users WHERE name = ?", String(b.name || ""));
    if (!u || u.uid === uid) return json({ error: "not found" }, 404);
    if (!quotaOk(sql, uid)) return json({ error: "too many" }, 429);
    if (b.on) {
      if (one(sql, "SELECT COUNT(*) AS c FROM lesses WHERE a = ?", uid).c >= LESS_MAX) return json({ error: "最多 " + LESS_MAX + " 位" }, 400);
      sql.exec("INSERT OR IGNORE INTO lesses (a, b, at) VALUES (?, ?, ?)", uid, u.uid, Date.now());
    } else sql.exec("DELETE FROM lesses WHERE a = ? AND b = ?", uid, u.uid);
    return json({ ok: true, less: !!b.on });
  }
  if (op === "lesses") // 我選了少看的片友（只有自己看得到）
    return json({ ok: true, list: all(sql, "SELECT u.*, l.at AS lat FROM lesses l JOIN users u ON u.uid = l.b WHERE l.a = ? ORDER BY l.at DESC LIMIT " + LESS_MAX, uid).map((r) => ({ ...userOut(noBadge(r)), at: r.lat })) });
  if (op === "bell") {
    // 鈴鐺：追蹤中的人發新貼文時通知我（要先追蹤；被封鎖、對方藏起來的不行）
    const u = one(sql, "SELECT uid, hidden FROM users WHERE name = ?", String(b.name || ""));
    if (!u || u.uid === uid || u.hidden) return json({ error: "not found" }, 404);
    if (!quotaOk(sql, uid)) return json({ error: "too many" }, 429);
    if (b.on) {
      if (blockedEither(sql, uid, u.uid) || !one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", uid, u.uid)) return json({ error: "要先追蹤這位片友" }, 403);
      if (one(sql, "SELECT COUNT(*) AS c FROM bells WHERE a = ?", uid).c >= BELL_MAX) return json({ error: "最多開 " + BELL_MAX + " 位片友的通知" }, 400);
      sql.exec("INSERT OR IGNORE INTO bells (a, b, at) VALUES (?, ?, ?)", uid, u.uid, Date.now());
    } else sql.exec("DELETE FROM bells WHERE a = ? AND b = ?", uid, u.uid);
    return json({ ok: true, bell: !!b.on });
  }
  if (op === "mutuals") {
    // 互相追蹤的片友（發文時「跟誰一起看」的名單）
    return json({ ok: true, list: all(sql, "SELECT u.* FROM follows f1 JOIN follows f2 ON f2.a = f1.b AND f2.b = f1.a JOIN users u ON u.uid = f1.b AND u.hidden = 0 WHERE f1.a = ? ORDER BY u.name LIMIT 200", uid).map(userOut) });
  }
  if (op === "entry-untag") {
    // 把自己從別人那一筆的「一起看」裡拿掉。沒有標到我的都當作已經拿掉、回一樣的內容；重按一次也不會變成錯誤
    if (!okKey(m)) return json({ error: "bad request" }, 400);
    const u = one(sql, "SELECT uid FROM users WHERE name = ?", String(b.name || ""));
    const e = u ? one(sql, "SELECT wth, more FROM entries WHERE uid = ? AND k = ?", u.uid, m) : null;
    const now = !!e && String(e.wth || "").split(",").indexOf(uid) >= 0;
    if (!now && !(e && moreOf(e).some((v) => v.wth.split(",").indexOf(uid) >= 0))) return json({ ok: true });
    // 只拿掉一次：最近那一次有標我就拿那一次（別人看得到的就是那一次）；沒有才拿掉較早那幾次裡的
    if (now) sql.exec("UPDATE entries SET wth = ? WHERE uid = ? AND k = ?", untagStr(e.wth, uid), u.uid, m);
    else sql.exec("UPDATE entries SET more = ? WHERE uid = ? AND k = ?", moreStr(moreOf(e).map((v) => ({ ...v, wth: untagStr(v.wth, uid) }))), u.uid, m);
    sql.exec('DELETE FROM activity WHERE "to" = ? AND actor = ? AND k = ? AND kind = \'tag\'', uid.slice(0, 40), u.uid, m);
    return json({ ok: true });
  }
  if (op === "entry-like") {
    // 對動態上一筆「只有分數、沒發文」的紀錄推／噓／收回。要看得到那一筆才能按（對方公開或我有追蹤、那一筆不是只有自己看得到）
    if (!okKey(m)) return json({ error: "bad request" }, 400);
    const u = one(sql, "SELECT * FROM users WHERE name = ?", String(b.name || ""));
    if (!u || u.hidden || u.uid === uid || !canSee(sql, uid, u) || blockedEither(sql, uid, u.uid)) return json({ error: "not found" }, 404);
    const e = one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ? AND priv = 0", u.uid, m);
    if (!e) return json({ error: "not found" }, 404);
    if (e.x) return json({ error: "has note" }, 409); // 後來寫了貼文：改按那則貼文的推
    if (!quotaOk(sql, uid)) return json({ error: "too many" }, 429);
    // v：1 推、-1 噓、0 收回（舊版 App 送的是 on）
    const v = b.v === undefined ? (b.on ? 1 : 0) : Number(b.v) === 1 ? 1 : Number(b.v) === -1 ? -1 : 0;
    if (v) sql.exec("INSERT INTO entry_likes (uid, k, by, at, v) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid, k, by) DO UPDATE SET v = excluded.v, at = excluded.at", u.uid, m, uid, Date.now(), v);
    else sql.exec("DELETE FROM entry_likes WHERE uid = ? AND k = ? AND by = ?", u.uid, m, uid);
    notify(sql, u.uid.slice(0, 40), v === 1 ? "like" : "unlike", uid, { k: m, title: e.title }); // 噓不通知
    return json({ ok: true, n: one(sql, "SELECT COALESCE(SUM(v), 0) AS p FROM entry_likes WHERE uid = ? AND k = ?", u.uid, m).p, my: v });
  }
  if (op === "friends") {
    if (!okKey(m)) return json({ error: "bad request" }, 400);
    // g = 這個人在這部片記了幾張特典（跟著那一筆片單走：設成只有自己看得到的不會出現）
    const rows = all(sql, "SELECT e.*, u.name, u.color, u.emoji, u.photo, u.bn, u.bd, u.bl, u.mem, u.mh, (SELECT COUNT(*) FROM gifts g WHERE g.uid = e.uid AND g.k = e.k) AS g FROM follows f JOIN users u ON u.uid = f.b AND u.hidden = 0 JOIN entries e ON e.uid = f.b AND e.priv = 0 AND e.k = ? WHERE f.a = ? ORDER BY e.at DESC LIMIT 30", m, uid);
    // 只記了特典、片單裡沒有那一筆的人（片單那筆後來清掉了）：也列出來，只是沒有分數和觀影日期
    const only = all(sql, "SELECT u.uid, u.name, u.color, u.emoji, u.photo, u.bn, u.bd, u.bl, u.mem, u.mh, COUNT(*) AS g, MAX(g.at) AS at, MAX(g.title) AS title FROM follows f JOIN users u ON u.uid = f.b AND u.hidden = 0 JOIN gifts g ON g.uid = f.b AND g.k = ? WHERE f.a = ? AND NOT EXISTS (SELECT 1 FROM entries e WHERE e.uid = f.b AND e.k = g.k) GROUP BY u.uid LIMIT 30", m, uid);
    return json({ ok: true, list: rows.map((r) => ({ ...entryFull(sql, uid, r), ...(r.g ? { g: r.g } : {}), by: userOut(r) })).concat(only.map((r) => ({ k: m, title: r.title, s: 0, x: "", sp: 0, seen: "", at: r.at, g: r.g, by: userOut(r) }))) });
  }
  if (op === "stats") {
    if (!okKey(m) || !rate) return json({ error: "bad request" }, 400);
    const r = await rate.stats(m, udev(uid));
    return fail(r) || json(r);
  }

  if (op === "genre-ident") {
    // 管理員套用時：TMDB 的這一部對應 IMDb 的哪一部（評分要照 IMDb 編號抓）。只給管理員用；查過的記 30 天
    if (!isAdmin) return json({ error: "forbidden" }, 403);
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    const tid = Number(b.tid);
    if (!Number.isInteger(tid) || tid <= 0 || tid > 1e9) return json({ error: "bad request" }, 400);
    try { return json({ ok: true, ident: await identOfTm(hub.env, sql, token, tid) }); }
    catch (_) { return json({ error: "tmdb failed" }, 502); }
  }
  // 從 Letterboxd 匯入：一次要打很多趟（每趟十幾筆），不算進下面「10 分鐘 150 次」的限制，另外靠每趟的筆數上限和每個來源每分鐘的請求上限擋
  if (op === "lbx-match") {
    // 從 Letterboxd 匯入的第一步：把「英文片名＋年份」對成台灣片名（問 TMDB；金鑰是伺服器的加密設定，不會給 App）
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 12);
    const list = await Promise.all(items.map((it) => lbxMatch(hub.env, sql, token, String((it && it.n) || "").slice(0, 200), String((it && it.y) || "").slice(0, 4)).catch(() => null)));
    return json({ ok: true, list });
  }
  if (op === "lbx-import") {
    // 第二步：使用者確認過的那幾筆，記進片單、算進評分、影評變成貼文。一次最多 15 筆；已經評過分的片不動（除非 over）
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 15);
    if (!rate) return json({ error: "bad request" }, 400);
    const out = [];
    for (const it of items) {
      const k = String((it && it.m) || ""), title = cleanTitle(it && it.title), s = Math.round(Number(it && it.s)) || 0;
      if (!okKey(k) || !title || s < 0 || s > 10) { out.push("bad"); continue; }
      const old = one(sql, "SELECT s, x, seen FROM entries WHERE uid = ? AND k = ?", uid, k);
      // 片刻已經評過的：要那一筆自己帶 over 才動（一筆一筆決定）。over 而 s = 0 → 分數維持原本的，只加影評
      if (old && old.s && !it.over) { out.push("have"); continue; }
      const seen = /^\d{4}-\d{2}-\d{2}$/.test(String(it.seen || "")) && String(it.seen) <= new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10) ? String(it.seen) : "?";
      const voted = s || (old && old.s) || 0;
      let x = "", sp = 0, note = "";
      try {
        if (s && !(old && old.s === s)) { const r = await rate.vote(k, udev(uid), s); if (r && r.error) { out.push("fail"); continue; } }
        const text = voted ? String(it.x || "").replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 1200) : "";
        if (text && !(old && old.x === text)) {
          const r = await rate.noteAdd(k, udev(uid), text, it.sp ? 1 : 0, 0, true); // true = 匯入的影評，字數上限比較寬
          if (r && r.error) note = r.error; else { x = text; sp = it.sp ? 1 : 0; }
        }
      } catch (_) { out.push("fail"); continue; }
      // 新的一筆：記錄時間用觀影日期（沒有日期的排到三個月前），免得一次匯入幾百筆把追蹤者的動態洗掉。原本就有的那一筆：時間、看過的日期不動
      const at = seen !== "?" ? Math.min(Date.now(), Date.parse(seen + "T12:00:00+08:00")) : Date.now() - 90 * 864e5;
      upsertEntry(sql, uid, k, title, { ...(s ? { s } : {}), ...(x ? { x, sp } : {}), ...(old && old.seen && old.seen !== "?" ? {} : { seen }), ...(old ? {} : { at }), fid: okFid(it.fid, k) }); // 匯入時也記電影編號（App 帶來的）
      // 日記上的每一次（重看的）：各記成一次觀影。已經有的日期不重複加；原本只標「看過、沒記日期」的那一次換成有日期的
      const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
      const dates = (Array.isArray(it.vs) ? it.vs : []).map(String).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d <= today).slice(0, VIEWS_MAX);
      const row = dates.length ? one(sql, "SELECT seen, loc, wth, tm, sn, more FROM entries WHERE uid = ? AND k = ?", uid, k) : null;
      if (row) {
        const vs = viewsOf(row), n0 = vs.length;
        for (const d of dates) if (!vs.some((v) => v.seen === d)) vs.push({ seen: d, loc: "", wth: "" });
        if (vs.length !== n0) { const p = viewsPut(vs.filter((v) => v.seen !== "?" || v.loc || v.wth)); sql.exec("UPDATE entries SET seen = ?, loc = ?, wth = ?, tm = ?, sn = ?, more = ? WHERE uid = ? AND k = ?", p.seen, p.loc, p.wth, p.tm, p.sn, p.more, uid, k); }
      }
      out.push(note ? "note:" + note : "ok");
    }
    return json({ ok: true, list: out });
  }
  // 快速紀錄（規則在 docs/rules/record.md）：一批最多 15 部，整批算一次寫入；每個帳號一天最多新增 QUICK_DAY 部。
  // 只新增、只改「單純」的那種紀錄（只標看過、沒有日期地點片友貼文特典，分數是這一頁自己剛給的或還沒有）；其他的回 have，不動。
  // 同一批重送結果一樣。不發動態、不推播
  // quick-have：這個帳號記過哪些電影（只有鍵和編號），選片時拿掉
  if (op === "quick-have") return json({ ok: true, list: all(sql, "SELECT k, fid FROM entries WHERE uid = ?" + FILMS + " ORDER BY at DESC LIMIT 5000", uid).map((r) => [r.k, r.fid || ""]) });
  if (op === "quick-set") {
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 15);
    if (!rate || !items.length) return json({ error: "bad request" }, 400);
    if (!quotaOk(sql, uid)) return json({ error: "too many" }, 429);
    const day = Math.floor((Date.now() + 8 * 3600e3) / 864e5), used = () => (one(sql, "SELECT n FROM quick_day WHERE uid = ? AND day = ?", uid, day) || { n: 0 }).n;
    const rowOf = (k) => one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ?", uid, k);
    const out = []; let dirty = false;
    for (const it of items) {
      const title = cleanTitle(it && it.title), s = Number(it && it.s) || 0, seen = !!(it && it.seen);
      if (!it || !okKey(it.m) || isTv(it.m) || !title || !Number.isInteger(s) || s < 0 || s > 10 || (s && !seen)) { out.push({ r: "bad" }); continue; }
      const fid = okFid(it.fid, it.m), k = keyNow(sql, it.m, it.fid), old = rowOf(k), was = (Array.isArray(it.was) ? it.was : []).map(Number);
      const now = (r) => { const e = rowOf(k); return { r, seen: e ? 1 : 0, s: e ? e.s : 0 }; };
      if (!old && !seen) { out.push({ r: "ok", seen: 0, s: 0 }); continue; }
      if (old) {
        const plain = old.seen === "?" && !old.x && !old.loc && !old.wth && !old.more && !old.how && !one(sql, "SELECT 1 AS x FROM gifts WHERE uid = ? AND k = ? LIMIT 1", uid, k);
        if (!plain || (old.s && old.s !== s && was.indexOf(old.s) < 0)) { out.push(now("have")); continue; }
      } else {
        if (used() >= QUICK_DAY) { out.push({ r: "full", seen: 0, s: 0 }); continue; }
        sql.exec("INSERT INTO quick_day (uid, day, n) VALUES (?, ?, 1) ON CONFLICT(uid) DO UPDATE SET n = CASE WHEN day = excluded.day THEN n + 1 ELSE 1 END, day = excluded.day", uid, day);
        // 先寫好「只有自己看得到」才送分數；時間排到三個月前，一次記很多部才不會洗掉追蹤者的動態
        upsertEntry(sql, uid, k, title, { seen: "?", at: Date.now() - 90 * 864e5, priv: b.priv ? 1 : 0, fid });
      }
      if (old && b.priv && !old.priv) sql.exec("UPDATE entries SET priv = 1 WHERE uid = ? AND k = ?", uid, k); // 只會變得更隱私，不會把原本藏起來的變公開
      try {
        const had = old ? old.s : 0;
        if (s !== had) { const r = await rate.vote(k, udev(uid), s, fid); if (r && r.error) { out.push(now("fail")); continue; } }
        if (rowOf(k)) upsertEntry(sql, uid, k, title, { s, ...(seen ? {} : { seen: "" }), fid });
        if (!s && had) actDrop(sql, uid, k);
        dirty = true;
      } catch (_) { out.push(now("fail")); continue; }
      out.push(now("ok"));
    }
    if (dirty) { badgeDirty(sql, uid); hub.bump("act-seen"); }
    return json({ ok: true, list: out });
  }
  // 用過的大頭貼（最近 AVATAR_KEEP 張，含現在用的）：編輯個人檔案時可以點來換回，不用重新上傳
  if (op === "avatar-list") return json({ ok: true, list: all(sql, "SELECT url FROM uploads WHERE uid = ? AND kind = 'avatar' AND gone = 0 AND used > 0 ORDER BY used DESC LIMIT ?", uid, AVATAR_KEEP).map((r) => r.url) });
  // 會寫入的動作：先看有沒有超過次數
  if (!quotaOk(sql, uid)) return json({ error: "too many" }, 429);
  // 從用過的照片裡移除一張（從 ImgBB 刪掉）；現在用的那張不能移除（先換掉或改回不用照片）
  if (op === "avatar-drop") {
    const u = one(sql, "SELECT id, url, del FROM uploads WHERE uid = ? AND url = ? AND kind = 'avatar' AND gone = 0", uid, String(b.url || ""));
    if (!u) return json({ error: "avatar gone" }, 422);
    if (me && me.photo === u.url) return json({ error: "in use" }, 409);
    await dropUploads(hub, sql, [u]);
    return json({ ok: true });
  }
  if (op === "member-set") {
    // 會員外框要不要顯示
    if (!me || !me.mem) return json({ error: "bad request" }, 400);
    sql.exec("UPDATE users SET mh = ? WHERE uid = ?", b.frame ? 0 : 1, uid);
    return json({ ok: true });
  }
  if (op === "badge-set") {
    // show = 放在暱稱旁邊的那一枚（空的 = 最新拿到的、off = 不放）；seen = 已經跳過解鎖的
    if (!me) return json({ error: "no profile" }, 409);
    if (b.show !== undefined) {
      const show = String(b.show || "");
      if (show && show !== "off" && gotAll(me).concat(monthIds(sql, uid)).indexOf(show) < 0) return json({ error: "bad request" }, 400);
      sql.exec("UPDATE users SET bd = ? WHERE uid = ?", show, uid);
    }
    if (Array.isArray(b.seen)) sql.exec("UPDATE users SET bs = ? WHERE uid = ?", BADGES.map((x) => x[0]).concat("night", monthIds(sql, uid), "box", "own3").filter((x) => b.seen.indexOf(x) >= 0 || String(me.bs || "").split(",").indexOf(x) >= 0).join(","), uid);
    return json({ ok: true, user: userOut(one(sql, "SELECT * FROM users WHERE uid = ?", uid)) });
  }
  if (op === "profile-set") {
    const name = String(b.name || "").trim().normalize("NFC");
    const color = okColor(b.color) ? String(b.color).toLowerCase() : me ? me.color : "blue";
    const emoji = b.emoji === undefined ? (me ? me.emoji || "" : "") : String(b.emoji || "").trim();
    if (!okEmoji(emoji)) return json({ error: "bad emoji" }, 400);
    const bio = b.bio === undefined ? (me ? me.bio || "" : "") : cleanBio(b.bio);
    if (Array.from(bio).length > BIO_MAX || bioHasContact(bio)) return json({ error: "bad bio" }, 400);
    const th = b.th === undefined ? (me ? me.th || "" : "") : cleanHandle(b.th), ig = b.ig === undefined ? (me ? me.ig || "" : "") : cleanHandle(b.ig);
    const tw = b.tw === undefined ? (me ? me.tw || "" : "") : cleanHandle(b.tw);
    if (tw === null || (tw && !/^[A-Za-z0-9_]{1,15}$/.test(tw))) return json({ error: "bad handle" }, 400);
    if (th === null || ig === null) return json({ error: "bad handle" }, 400);
    const pub = b.pub ? 1 : 0;
    // 大頭貼：只收自己剛用「頭像」上傳、沒被拿掉的那一張；空字串 = 不用照片
    const photo = b.photo === undefined ? (me ? me.photo || "" : "") : String(b.photo || "");
    if (photo && !(me && me.photo === photo) && !one(sql, "SELECT 1 AS x FROM uploads WHERE uid = ? AND url = ? AND kind = 'avatar' AND gone = 0", uid, photo)) return json({ error: "bad photo" }, 400);
    if (!NAME_RE.test(name) || RESERVED.test(name)) return json({ error: "bad name" }, 400);
    const taken = one(sql, "SELECT uid FROM users WHERE name = ?", name);
    if (taken && taken.uid !== uid) return json({ error: "name taken" }, 409);
    if (me && me.name !== name && Date.now() - me.named <= RENAME_EVERY) return json({ error: "rename later" }, 429);
    if (me && !me.pub && pub) for (const r of all(sql, "SELECT a FROM follow_reqs WHERE b = ?", uid)) acceptReq(sql, r.a, uid, true); // 從不公開改成公開：還在等的追蹤要求直接算同意
    if (me) sql.exec("UPDATE users SET name = ?, color = ?, emoji = ?, photo = ?, bio = ?, th = ?, ig = ?, tw = ?, pub = ?, named = ? WHERE uid = ?", name, color, emoji, photo, bio, th, ig, tw, pub, me.name !== name ? Date.now() : me.named, uid);
    else sql.exec("INSERT INTO users (uid, name, color, emoji, photo, bio, th, ig, tw, pub, at, named) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)", uid, name, color, emoji, photo, bio, th, ig, tw, pub, Date.now());
    if (photo) sql.exec("UPDATE uploads SET used = ? WHERE uid = ? AND url = ? AND kind = 'avatar' AND gone = 0", Date.now(), uid, photo);
    await dropAvatars(hub, sql, uid, photo); // 傳了沒用的、用過但比最近 AVATAR_KEEP 張還舊的大頭貼：從 ImgBB 刪掉
    // 第一次取好暱稱：從邀請連結來的（或自己填了邀請代號）就算邀請人一位，馬上通知對方
    let inv = null;
    if (!me && b.iv) {
      inv = await inviteCount(sql, uid, b.iv); // 用 Google、Apple 註冊的都算（使用者定的）
      if (inv) {
        const to = inv.by.uid.slice(0, 40), left = INVITE_GOAL - inv.n;
        const nid = notify(sql, to, "invite", uid, { note: inv.n });
        await pushTo(hub, sql, to, "follow", uid, (who) => ({ title: `${who}入座了`, body: inv.now ? "10 位都到了，你是片刻會員了。" : left > 0 ? `還差 ${left} 位，成為片刻會員。` : "謝謝你又帶一位朋友來。", tag: "invite:" + uid.slice(0, 12) }), true, nid);
        hub.bump("act-invite");
      }
    }
    return json({ ok: true, ...(inv ? { inv: { by: cardOut(sql, uid, inv.by), n: inv.n } } : {}), user: { ...(me ? { ...badgeOut(me), ...memberOut(me) } : {}), name, color, pub: !!pub, ...(emoji ? { emoji } : {}), ...(photo ? { ph: photo } : {}) } });
  }
  if (op === "follow") {
    const u = one(sql, "SELECT uid, pub, hidden FROM users WHERE name = ?", String(b.name || ""));
    if (!u || u.uid === uid) return json({ error: "not found" }, 404);
    const to = u.uid.slice(0, 40);
    let requested = false;
    if (b.on) {
      if (u.hidden) return json({ error: "private" }, 403);
      if (blockedEither(sql, uid, u.uid)) return json({ error: "沒辦法追蹤這位片友" }, 403); // 封鎖的兩邊不能互相追蹤
      const has = !!one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", uid, u.uid);
      if (!has && one(sql, "SELECT (SELECT COUNT(*) FROM follows WHERE a = ?) + (SELECT COUNT(*) FROM follow_reqs WHERE a = ?) AS c", uid, uid).c >= 500) return json({ error: "too many follows" }, 400);
      if (!has && !u.pub) {
        // 不公開帳號：先送出追蹤要求，等對方同意
        const fresh = !one(sql, "SELECT 1 AS x FROM follow_reqs WHERE a = ? AND b = ?", uid, u.uid);
        sql.exec("INSERT OR IGNORE INTO follow_reqs (a, b, at) VALUES (?, ?, ?)", uid, u.uid, Date.now());
        requested = true;
        if (fresh) {
          const nid = notify(sql, to, "request", uid);
          await pushTo(hub, sql, to, "follow", uid, (who) => ({ title: `${who}想追蹤你`, body: "點這裡決定要不要同意。", tag: "request:" + uid.slice(0, 12) }), true, nid);
        }
      } else if (!has) {
        sql.exec("INSERT OR IGNORE INTO follows (a, b, at) VALUES (?, ?, ?)", uid, u.uid, Date.now());
        const nid = notify(sql, to, "follow", uid);
        const back = !!one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", u.uid, uid);
        await pushTo(hub, sql, to, "follow", uid, (who) => ({ title: back ? `${who}也回追你了` : `${who}開始追蹤你`, body: back ? "你們現在互相追蹤。" : "點這裡看看對方的個人頁。", tag: "follow:" + uid.slice(0, 12) }), true, nid);
      }
    } else {
      // 取消追蹤，或收回還沒被同意的追蹤要求
      sql.exec("DELETE FROM follows WHERE a = ? AND b = ?", uid, u.uid);
      sql.exec("DELETE FROM follow_reqs WHERE a = ? AND b = ?", uid, u.uid);
      sql.exec("DELETE FROM bells WHERE a = ? AND b = ?", uid, u.uid);
      notify(sql, to, "unfollow", uid);
    }
    return json({ ok: true, following: !!b.on && !requested, requested, followers: counts(sql, u.uid, true).followers });
  }
  if (op === "follow-answer") {
    // 同意或拒絕別人的追蹤要求。同意：對方開始追蹤我，並通知他「接受了你的追蹤要求」；拒絕：要求刪掉，不通知對方
    const u = one(sql, "SELECT uid FROM users WHERE name = ?", String(b.name || ""));
    if (!u || !one(sql, "SELECT 1 AS x FROM follow_reqs WHERE a = ? AND b = ?", u.uid, uid)) return json({ error: "not found" }, 404);
    if (b.ok && blockedEither(sql, uid, u.uid)) return json({ error: "沒辦法同意這位片友的要求" }, 403);
    const nid = acceptReq(sql, u.uid, uid, !!b.ok);
    if (b.ok) await pushTo(hub, sql, u.uid.slice(0, 40), "follow", uid, (who) => ({ title: `${who}接受了你的追蹤要求`, body: "現在可以看對方看過的片和貼文了。", tag: "accepted:" + uid.slice(0, 12) }), true, nid);
    return json({ ok: true, followers: counts(sql, uid, false).followers });
  }
  // 年度前十：讀／存／清掉自己排的名單。只收自己片單裡有的片、最多 10 部；片名鍵之後被合併的，讀的時候換成現在的鍵
  if (op === "year-top") {
    const topOut = (r) => { let l = []; try { l = JSON.parse(r.list); } catch (_) {} const out = []; for (const k of Array.isArray(l) ? l : []) { const n = keyNow(sql, String(k)); if (out.indexOf(n) < 0) out.push(n); } return { list: out, at: r.at }; };
    if (b.all) { const tops = {}; for (const r of all(sql, "SELECT y, list, at FROM year_tops WHERE uid = ? ORDER BY y DESC", uid)) tops[r.y] = topOut(r).list; return json({ ok: true, tops }); }
    const y = Number(b.year) | 0;
    if (y < 1900 || y > 2200) return json({ error: "bad year" }, 400);
    if (b.clear) sql.exec("DELETE FROM year_tops WHERE uid = ? AND y = ?", uid, y);
    else if (Array.isArray(b.list)) {
      const list = [];
      for (const k0 of b.list.slice(0, 40)) { const k = keyNow(sql, String(k0 || "").slice(0, 200)); if (k && !isTv(k) && list.indexOf(k) < 0 && one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ?", uid, k)) list.push(k); if (list.length >= 10) break; }
      if (!list.length) return json({ error: "名單是空的" }, 400);
      sql.exec("INSERT INTO year_tops (uid, y, list, at) VALUES (?, ?, ?, ?) ON CONFLICT(uid, y) DO UPDATE SET list = excluded.list, at = excluded.at", uid, y, JSON.stringify(list), Date.now());
    }
    const r = one(sql, "SELECT list, at FROM year_tops WHERE uid = ? AND y = ?", uid, y);
    return json({ ok: true, ...(r ? topOut(r) : { list: null, at: 0 }) });
  }
  // 年度 16 格：讀／存／清掉。題目最多 8 個字、不能放連結；片要是自己片單裡有的（同一部可以填好幾格、可以留空）；片名鍵之後被合併的，讀的時候換成現在的鍵
  if (op === "fav-pub") {
    // 個人頁顯示收藏：一次一種。list = 現在的清單（開著時，收藏有變就再送一次）；off = 關掉（刪掉伺服器上的那一份）；get = 現在開了哪幾種
    if (!uid) return need();
    if (!me) return json({ error: "no profile" }, 400);
    if (!b.get) {
      const kind = String(b.kind || "");
      if (!FAV_PUB[kind]) return json({ error: "bad request" }, 400);
      if (b.off) sql.exec("DELETE FROM fav_pub WHERE uid = ? AND kind = ?", uid, kind);
      else if (Array.isArray(b.list)) sql.exec("INSERT INTO fav_pub (uid, kind, data, at) VALUES (?, ?, ?, ?) ON CONFLICT(uid, kind) DO UPDATE SET data = excluded.data, at = excluded.at", uid, kind, JSON.stringify(favPubClean(kind, b.list)), Date.now());
      else return json({ error: "bad request" }, 400);
    }
    return json({ ok: true, on: all(sql, "SELECT kind FROM fav_pub WHERE uid = ?", uid).map((r) => r.kind) });
  }
  if (op === "year-grid") {
    const gridOut = (r) => { let l = []; try { l = JSON.parse(r.cells); } catch (_) {} return { cells: (Array.isArray(l) ? l : []).slice(0, GRID_N).map((x) => ({ t: String((x && x.t) || ""), k: x && x.k ? keyNow(sql, String(x.k)) : "" })), at: r.at }; };
    if (b.all) { const grids = {}; for (const r of all(sql, "SELECT y, cells, at FROM year_grids WHERE uid = ? ORDER BY y DESC", uid)) grids[r.y] = gridOut(r).cells; return json({ ok: true, grids }); }
    const y = Number(b.year) | 0;
    if (y < 1900 || y > 2200) return json({ error: "bad year" }, 400);
    if (b.clear) sql.exec("DELETE FROM year_grids WHERE uid = ? AND y = ?", uid, y);
    else if (Array.isArray(b.cells)) {
      if (b.cells.length !== GRID_N) return json({ error: "bad request" }, 400);
      const cells = [];
      for (const x of b.cells) {
        const t = Array.from(String((x && x.t) || "").replace(/[\s<>]+/g, " ").trim()).slice(0, GRID_TOPIC_MAX).join("").trim();
        if (!t || LINKY.test(t)) return json({ error: "題目不能是空的，也不能放連結" }, 400);
        const k0 = String((x && x.k) || "").slice(0, 200), k = k0 ? keyNow(sql, k0) : "";
        cells.push({ t, k: k && !isTv(k) && one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ?", uid, k) ? k : "" });
      }
      sql.exec("INSERT INTO year_grids (uid, y, cells, at) VALUES (?, ?, ?, ?) ON CONFLICT(uid, y) DO UPDATE SET cells = excluded.cells, at = excluded.at", uid, y, JSON.stringify(cells), Date.now());
    }
    const r = one(sql, "SELECT cells, at FROM year_grids WHERE uid = ? AND y = ?", uid, y);
    return json({ ok: true, ...(r ? gridOut(r) : { cells: null, at: 0 }) });
  }
  if (op === "wipe") {
    // 一次處理 20 部：評分伺服器那邊的票和貼文拿掉，這邊的片單刪掉；全部清完才刪個人檔案和追蹤關係
    const rows = all(sql, "SELECT k, s FROM entries WHERE uid = ? LIMIT 20", uid);
    for (const r of rows) {
      if (rate) await rate.wipeFilm(r.k, udev(uid)); // 分數、貼文、留言一起拿掉（沒評分的片也可能寫過）；連不到會丟出錯誤，這一筆留著下次再來
      sql.exec("DELETE FROM entries WHERE uid = ? AND k = ?", uid, r.k);
      sql.exec("DELETE FROM entry_likes WHERE uid = ? AND k = ?", uid, r.k);
    }
    const left = one(sql, "SELECT COUNT(*) AS c FROM entries WHERE uid = ?", uid).c;
    if (!left && rate) {
      // 只留過言、片單上沒有的片：請評分伺服器一批一批找（wn: 記找到哪裡，這次沒找完下次接著）
      const at = "wn:" + uid, r = await rate.wipeRest(udev(uid), (await hub.state.storage.get(at)) || "");
      if (r.next) { await hub.state.storage.put(at, r.next); return json({ ok: true, left: 1 }); }
      await hub.state.storage.delete(at);
    }
    if (!left) {
      // 這個帳號上傳過的特典照片：別人選用的改成不配圖，ImgBB 上的檔案一併刪掉（一次 4 張；沒刪成功的標起來給管理員手動刪）。
      // 處理過的那一筆不再記是誰傳的
      let failed = 0;
      for (const u of all(sql, "SELECT id, url, del, rm FROM uploads WHERE uid = ? LIMIT 4", uid)) {
        sql.exec("UPDATE gifts SET img = '' WHERE img = ?", u.url);
        sql.exec("DELETE FROM post_imgs WHERE url = ?", u.url);
        sql.exec("DELETE FROM upload_reports WHERE url = ?", u.url);
        const ok = u.rm === 1 || (await imgbbRemove(hub.env, u.del));
        if (!ok) failed++;
        sql.exec("UPDATE uploads SET gone = 1, share = 0, uid = '', rm = ? WHERE id = ?", ok ? 1 : 2, u.id);
      }
      if (failed) await hub.adminPush({ title: "有照片要手動刪除", body: "有人刪除了帳號，他上傳的照片沒有自動刪成功。到 管理員專區 → 使用者上傳的照片 處理。", tag: "admin:upload-rm" }).catch(() => 0);
      const upLeft = one(sql, "SELECT COUNT(*) AS c FROM uploads WHERE uid = ?", uid).c;
      if (upLeft) return json({ ok: true, left: upLeft });
      wipeRows(sql, uid);
    }
    return json({ ok: true, left });
  }
  if (op === "adopt") {
    if (!rate) return json({ error: "評分伺服器沒有連上" }, 502);
    // 登入後：把這台裝置匿名評過的片併進帳號。keys = [{ k, title }]，一次最多 20 部
    if (!okDev(b.d) || !Array.isArray(b.keys)) return json({ error: "bad request" }, 400);
    let n = 0;
    for (const it of b.keys.slice(0, 20)) {
      if (!it || !okKey(it.k)) continue;
      const r = await rate.adopt(it.k, b.d, udev(uid));
      if (!r || r.error) continue;
      if (r.s) { upsertEntry(sql, uid, it.k, it.title, { s: r.s, x: r.x, sp: r.sp, ...(r.at ? { at: r.at } : {}), fid: okFid(it.fid, it.k) }); n++; }
    }
    return json({ ok: true, adopted: n });
  }
  if (op === "gift-upload") {
    // 記錄特典：上傳自己拍的照片。手機先縮成長邊 1280px 的 JPEG（順便去掉拍攝地點等資訊），這裡轉給 ImgBB 存，回傳圖片網址。
    // 金鑰只在伺服器（IMGBB_KEY），送過去的只有圖片本身，不帶使用者或片刻的識別資料。總量不限，每人每天 20 張（防灌爆，整個 App 共用一把金鑰）
    if (!uid) return need();
    const key = String(hub.env.IMGBB_KEY || "").trim();
    if (!key) return json({ error: "no imgbb" }, 503);
    const img = String(b.img || "").replace(/^data:image\/[a-z]+;base64,/, "");
    if (!/^[A-Za-z0-9+/]+=*$/.test(img) || img.length < 200) return json({ error: "bad request" }, 400);
    if (img.length > 4 * 1024 * 1024) return json({ error: "too large" }, 413);
    const isAvatar = b.kind === "avatar"; // 大頭貼：自己算每天 AVATAR_DAY 次，不佔貼文、特典照片的額度；要先有個人檔案以外不另外限制
    if (isAvatar ? one(sql, "SELECT COUNT(*) AS c FROM uploads WHERE uid = ? AND kind = 'avatar' AND at > ?", uid, Date.now() - 86400e3).c >= AVATAR_DAY
      : one(sql, "SELECT COUNT(*) AS c FROM uploads WHERE uid = ? AND kind != 'avatar' AND at > ?", uid, Date.now() - 86400e3).c >= UPLOAD_DAY) return json({ error: isAvatar ? "too many avatars" : "too many uploads" }, 429);
    const fm = typeof m === "string" ? m.slice(0, 200) : "";
    const isStub = b.kind === "stub"; // 票根樣式回報附的照片：只有管理員看得到，不能拿去當特典、貼文的圖
    const isPost = b.kind === "post" || isAvatar || isStub; // 發文附的照片：不分享給特典選用，管理員那邊歸在「貼文圖片」
    // 同一個人傳過一模一樣的照片（上次其實傳成功、只是畫面卡住又重傳）：沿用上次的網址，分享設定照這次的
    const h = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(img)))).map((x) => x.toString(16).padStart(2, "0")).join("");
    const same = one(sql, "SELECT id, url FROM uploads WHERE uid = ? AND h = ? AND gone = 0 AND kind != 'stub' ORDER BY id DESC LIMIT 1", uid, h);
    if (same && !isAvatar && !isStub) {
      if (fm && !isPost) sql.exec("UPDATE uploads SET m = ?, share = ? WHERE id = ?", fm, b.share ? 1 : 0, same.id);
      return json({ ok: true, url: same.url, again: true });
    }
    const form = new FormData();
    form.append("image", img);
    let d = null;
    const failLog = (st, msg) => { sql.exec("INSERT INTO upload_fail (at, st, msg, kb) VALUES (?, ?, ?, ?)", Date.now(), st, String(msg || "").slice(0, 300), Math.round(img.length * 0.75 / 1024)); sql.exec("DELETE FROM upload_fail WHERE id <= (SELECT MAX(id) - 30 FROM upload_fail)"); };
    try {
      const r = await fetch((hub.env.IMGBB_BASE || "https://api.imgbb.com") + "/1/upload?key=" + encodeURIComponent(key), { method: "POST", body: form, signal: AbortSignal.timeout(40000) });
      const txt = await r.text().catch(() => "");
      try { d = JSON.parse(txt); } catch (_) { d = null; }
      if (!r.ok || !d || !d.success) failLog(r.status, d && d.error ? JSON.stringify(d.error) : txt.replace(/\s+/g, " "));
      // ImgBB 拒絕這把金鑰（100 金鑰不對、103 帳號被停用）：跟一般失敗分開，App 才能說「圖床暫時不能用」
      const code = d && d.error && Number(d.error.code);
      if (code === 100 || code === 103) return json({ error: "host refused", code }, 502);
      if (!r.ok || !d || !d.success) return json({ error: "upload failed" }, 502);
    } catch (e) { const slow = e && (e.name === "TimeoutError" || e.name === "AbortError"); failLog(0, (slow ? "ImgBB 40 秒沒回應：" : "連不到 ImgBB：") + String((e && e.message) || e)); return json({ error: slow ? "host timeout" : "upload failed" }, slow ? 504 : 502); }
    const url = String((d.data && d.data.url) || "");
    if (!/^https:\/\/i\.ibb\.co\/[\w./-]+$/.test(url)) return json({ error: "upload failed" }, 502);
    sql.exec("INSERT INTO uploads (uid, url, del, at, m, share, h, kind) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", uid, url, String((d.data && d.data.delete_url) || "").slice(0, 300), Date.now(), fm, fm && b.share && !isPost ? 1 : 0, h, isAvatar ? "avatar" : isStub ? "stub" : isPost ? "post" : "");
    // 通知管理員有新照片（同一個標籤：連續好幾張只留一則通知）；票根回報的照片等回報送出時才通知
    if (!isStub) await hub.adminPush({ title: isAvatar ? "有人換了大頭貼" : isPost ? "有人上傳了貼文圖片" : "有人上傳了特典照片", body: "到 管理員專區 → 使用者上傳的照片 看看。", tag: "admin:upload" }).catch(() => 0);
    return json({ ok: true, url });
  }
  if (op === "upload-report") {
    // 檢舉別人上傳的照片（要登入；自己的不能檢舉）。只記一筆、通知管理員，照片先照常顯示，由管理員決定拿不拿掉
    if (!uid) return need();
    const row = one(sql, "SELECT uid FROM uploads WHERE url = ? AND gone = 0", String(b.url || ""));
    if (!row) return json({ error: "not found" }, 404);
    if (row.uid !== uid) {
      sql.exec("INSERT OR IGNORE INTO upload_reports (url, by, at) VALUES (?, ?, ?)", String(b.url), uid, Date.now());
      await hub.adminPush({ title: "有特典照片被檢舉", body: "到 管理員專區 → 使用者上傳的照片 複查。", tag: "admin:upload-report" }).catch(() => 0);
    }
    return json({ ok: true });
  }
  if (op === "stub-report") {
    // 紀念票：回報這間影城的票根長什麼樣（要登入，每人每天 STUB_DAY 則）。選項都是固定的；補充最多 60 字，不收網址和聯絡方式。
    // 照片可以不附；附的要是自己剛用「票根」上傳的那一張，只有管理員看得到
    if (!uid) return need();
    const clean = (x, n) => String(x || "").replace(/\s+/g, " ").trim().slice(0, n);
    const cinema = clean(b.cinema, 30), note = clean(b.note, 60), year = Number(b.year) || 0, url = String(b.url || "");
    if (!cinema || STUB_PAPER.indexOf(b.paper) < 0 || STUB_DIR.indexOf(b.dir) < 0 || !(STUB_COLORS.indexOf(b.color) >= 0 || /^#[0-9A-F]{6}$/.test(String(b.color)))) return json({ error: "bad request" }, 400);
    if (year && !(Number.isInteger(year) && year >= 1950 && year <= new Date().getFullYear() + 1)) return json({ error: "bad request" }, 400);
    if (/[<>]|https?:|www\.|[\w-]+\.(com|net|tw|me|io)\b|@|\d{8,}/i.test(cinema + " " + note)) return json({ error: "no links" }, 422);
    if (url && (!one(sql, "SELECT 1 AS x FROM uploads WHERE url = ? AND uid = ? AND kind = 'stub' AND gone = 0", url, uid) || one(sql, "SELECT 1 AS x FROM stub_reports WHERE url = ?", url))) return json({ error: "bad request" }, 400);
    if (one(sql, "SELECT COUNT(*) AS c FROM stub_reports WHERE uid = ? AND at > ?", uid, Date.now() - 864e5).c >= STUB_DAY) return json({ error: "too many stubs" }, 429);
    sql.exec("INSERT INTO stub_reports (uid, cinema, paper, dir, color, year, note, url, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", uid, cinema, b.paper, b.dir, b.color, year, note, url, Date.now());
    await stubSweep(hub, sql).catch(() => 0);
    await hub.adminPush({ title: "有人回報票根樣式", body: cinema + "。到 管理員專區 → 票根樣式回報 看看。", tag: "admin:stub" }).catch(() => 0);
    return json({ ok: true });
  }
  if (op === "stub-list" || op === "stub-done") {
    // 管理員：票根樣式回報。done：0 還沒審、1 處理完（附的照片從 ImgBB 刪掉）、2 等著畫（照片留著，滿 30 天照樣刪）
    if (!isAdmin) return json({ error: "forbidden" }, 403);
    if (op === "stub-done") {
      if (b.to !== undefined && b.to !== 1 && b.to !== 2) return json({ error: "bad request" }, 400);
      const id = Number(b.id) || 0, was = one(sql, "SELECT done FROM stub_reports WHERE id = ?", id);
      if (b.to === 2 && (!was || was.done === 1)) return json({ error: "這則已經處理過了" }, 409); // 照片已經刪了，不能再放回去等著畫（另一台裝置先處理了）
      sql.exec("UPDATE stub_reports SET done = ? WHERE id = ?", b.to || 1, id);
      await stubSweep(hub, sql).catch(() => 0);
      return json({ ok: true });
    }
    const open = one(sql, "SELECT COUNT(*) AS c FROM stub_reports WHERE done = 0").c;
    if (b.count) return json({ ok: true, open });
    await stubSweep(hub, sql).catch(() => 0);
    return json({ ok: true, open, list: all(sql, "SELECT r.id, r.cinema, r.paper, r.dir, r.color, r.year, r.note, r.url, r.at, r.done, COALESCE(s.name, '') AS name FROM stub_reports r LEFT JOIN users s ON s.uid = r.uid ORDER BY CASE r.done WHEN 1 THEN 1 ELSE 0 END, r.id DESC LIMIT 120") });
  }
  if (op === "gift-shared") {
    // 記錄特典：這部片大家分享的照片（新的在前，最多 12 張），顯示上傳的人的暱稱（不公開帳號寫「片友」）；他把這部片設成只有自己看得到的不列（upOpen）；own = 自己上傳過的這部片照片有沒有分享
    if (!uid) return need();
    if (typeof m !== "string" || !m) return json({ error: "bad request" }, 400);
    const list = all(sql, "SELECT u.url, CASE WHEN s.pub = 1 THEN s.name ELSE '' END AS name FROM uploads u LEFT JOIN users s ON s.uid = u.uid WHERE u.m = ? AND u.share = 1 AND u.gone = 0 AND u.uid != ? AND COALESCE(s.hidden, 0) = 0 AND " + upOpen("u") + " ORDER BY u.id DESC LIMIT 12", m, uid);
    const own = {};
    for (const r of all(sql, "SELECT url, share FROM uploads WHERE uid = ? AND m = ? AND gone = 0", uid, m)) own[r.url] = !!r.share;
    return json({ ok: true, list, own });
  }
  if (op === "gift-admin-list" || op === "gift-admin-img") {
    // 管理員維護特典的配圖：列出大家最近記的特典（可以用片名找），幫任何一筆換圖。
    // 圖的來源跟使用者自己選的一樣：那部片的 TMDB 圖、這部片有人分享的照片、或管理員剛上傳的照片（上傳的那張改算特典主人的，不分享）；空的 = 不配圖
    if (!isAdmin) return json({ error: "forbidden" }, 403);
    if (op === "gift-admin-list") {
      const q = String(b.q || "").replace(/\s+/g, " ").trim().slice(0, 60);
      const rows = all(sql, "SELECT g.*, COALESCE(s.name, '') AS uname FROM gifts g LEFT JOIN users s ON s.uid = g.uid WHERE (? = '' OR g.title LIKE ?) ORDER BY g.id DESC LIMIT 60", q, "%" + q.replace(/[%_]/g, "") + "%");
      return json({ ok: true, list: rows.map((r) => ({ ...giftOut(r), uname: r.uname })) });
    }
    const g = one(sql, "SELECT * FROM gifts WHERE id = ?", Number(b.id) || 0);
    if (!g) return json({ error: "not found" }, 404);
    const img = String(b.img || "");
    if (img && img !== g.img) {
      if (/^https:\/\/i\.ibb\.co\//.test(img)) {
        const up = one(sql, "SELECT * FROM uploads WHERE url = ? AND gone = 0 AND kind NOT IN ('avatar', 'stub') AND (uid = ? OR uid = ? OR (share = 1 AND m = ? AND " + upOpen("uploads") + "))", img, uid, g.uid, g.k);
        if (!up) return json({ error: "bad request" }, 400);
        if (up.uid === uid && g.uid !== uid) sql.exec("UPDATE uploads SET uid = ?, m = ?, share = 0 WHERE id = ?", g.uid, g.k, up.id);
      } else {
        const hit = /^tt\d{6,10}$/.test(String(b.imdb || "")) ? one(sql, "SELECT v FROM genre_find WHERE k = ?", "img4:" + b.imdb) : null;
        let wall = [];
        try { wall = hit ? JSON.parse(hit.v).map((x) => x.p) : []; } catch (_) {}
        if (wall.indexOf(img) < 0) return json({ error: "bad request" }, 400);
      }
    }
    sql.exec("UPDATE gifts SET img = ? WHERE id = ?", img, g.id);
    return json({ ok: true });
  }
  if (op === "upload-list" || op === "upload-drop" || op === "upload-keep" || op === "upload-rm-done" || op === "upload-swap" || op === "upload-forget") {
    // 管理員：最近上傳的特典照片（看有沒有不適當的）。拿掉 = 用到這張的特典改成不配圖，ImgBB 上的檔案一併刪掉（沒刪成功的標 rm = 2，到刪除頁手動刪）
    if (!isAdmin) return json({ error: "forbidden" }, 403);
    if (op === "upload-drop") {
      const row = one(sql, "SELECT * FROM uploads WHERE id = ?", Number(b.id) || 0);
      if (!row) return json({ error: "這張已經處理過了" }, 404);
      sql.exec("UPDATE gifts SET img = '' WHERE img = ?", row.url);
      sql.exec("DELETE FROM post_imgs WHERE url = ?", row.url);
      sql.exec("UPDATE users SET photo = '' WHERE photo = ?", row.url); // 大頭貼被拿掉：那個人退回底色＋表情符號
      sql.exec("DELETE FROM upload_reports WHERE url = ?", row.url);
      const removed = row.rm === 1 || (await imgbbRemove(hub.env, row.del)); // ImgBB 上的檔案也刪掉；沒成功就標成要手動刪
      sql.exec("UPDATE uploads SET gone = 1, share = 0, rm = ? WHERE id = ?", removed ? 1 : 2, row.id);
      return json({ ok: true, removed });
    }
    if (op === "upload-swap") {
      // 管理員換圖：把一張照片換成管理員剛上傳的另一張（品質比較好的）。用到舊圖的特典全部改用新圖；
      // 新圖接手舊圖的上傳者、片名、分享設定（照片還是算原本那個人的），舊圖拿掉並從 ImgBB 刪除
      const old = one(sql, "SELECT * FROM uploads WHERE id = ? AND gone = 0", Number(b.id) || 0);
      const neu = one(sql, "SELECT * FROM uploads WHERE url = ? AND uid = ? AND gone = 0", String(b.url || ""), uid);
      if (!old || !neu || old.id === neu.id) return json({ error: "這張已經處理過了" }, 404);
      sql.exec("UPDATE gifts SET img = ? WHERE img = ?", neu.url, old.url);
      sql.exec("UPDATE OR REPLACE post_imgs SET url = ? WHERE url = ?", neu.url, old.url);
      sql.exec("UPDATE users SET photo = ? WHERE photo = ?", neu.url, old.url);
      sql.exec("UPDATE uploads SET uid = ?, m = ?, share = ?, kind = ? WHERE id = ?", old.uid, old.m, old.share, old.kind || "", neu.id);
      sql.exec("DELETE FROM upload_reports WHERE url = ?", old.url);
      const removed = await imgbbRemove(hub.env, old.del);
      sql.exec("UPDATE uploads SET gone = 1, share = 0, rm = ? WHERE id = ?", removed ? 1 : 2, old.id);
      return json({ ok: true, removed });
    }
    if (op === "upload-forget") {
      // 把「已拿掉」的照片從紀錄裡刪掉（只刪已經拿掉的；還在用的要先拿掉）。ImgBB 上還沒刪過的先試著刪一次，不管成不成功紀錄都刪。
      // 給 id = 刪那一筆；all = 全部已拿掉的（「要手動刪」的留著，處理完再刪），一次 4 筆，回傳還剩幾筆
      const rows = b.all ? all(sql, "SELECT id, del, rm FROM uploads WHERE gone = 1 AND rm != 2 LIMIT 4") : all(sql, "SELECT id, del, rm FROM uploads WHERE gone = 1 AND id = ?", Number(b.id) || 0);
      if (!b.all && !rows.length) return json({ error: "這張已經處理過了" }, 404);
      for (const r of rows) {
        if (r.rm !== 1) await imgbbRemove(hub.env, r.del);
        sql.exec("DELETE FROM uploads WHERE id = ?", r.id);
      }
      return json({ ok: true, n: rows.length, left: b.all ? one(sql, "SELECT COUNT(*) AS c FROM uploads WHERE gone = 1 AND rm != 2").c : 0 });
    }
    if (op === "upload-rm-done") { // 管理員到刪除頁手動刪好了
      sql.exec("UPDATE uploads SET rm = 1 WHERE id = ? AND gone = 1", Number(b.id) || 0);
      return json({ ok: true });
    }
    if (op === "upload-keep") { // 看過了、沒問題：清掉這張的檢舉
      const row = one(sql, "SELECT url FROM uploads WHERE id = ?", Number(b.id) || 0);
      if (!row) return json({ error: "這張已經處理過了" }, 404);
      sql.exec("DELETE FROM upload_reports WHERE url = ?", row.url);
      return json({ ok: true });
    }
    // 待處理 = 被檢舉的 + 要刪但 ImgBB 上還沒刪掉的
    const reported = one(sql, "SELECT COUNT(DISTINCT r.url) AS c FROM upload_reports r JOIN uploads u ON u.url = r.url AND u.gone = 0").c + one(sql, "SELECT COUNT(*) AS c FROM uploads WHERE rm = 2").c;
    if (b.count) return json({ ok: true, reported });
    const kindW = b.kind === "avatar" ? " WHERE u.kind = 'avatar'" : b.kind === "reply" ? " WHERE u.kind = 'reply'" : b.kind === "post" ? " WHERE u.kind = 'post'" : b.kind === "gift" ? " WHERE u.kind = ''" : " WHERE u.kind != 'stub'"; // 票根回報的照片在「票根樣式回報」那一頁 // 分類：貼文圖片／特典照片／全部
    const rows = all(sql, "SELECT u.id, u.url, u.del, u.gone, u.rm, u.at, u.share, u.kind, (u.uid = '') AS wiped, COALESCE(s.name, '') AS name, (SELECT COUNT(*) FROM gifts g WHERE g.img = u.url) AS used, (SELECT COUNT(*) FROM post_imgs p WHERE p.url = u.url) AS posted, (SELECT COUNT(*) FROM users f WHERE f.photo = u.url) AS face, (SELECT COUNT(*) FROM upload_reports r WHERE r.url = u.url) AS rep FROM uploads u LEFT JOIN users s ON s.uid = u.uid" + kindW + " ORDER BY (u.rm = 2) DESC, (rep > 0 AND u.gone = 0) DESC, u.id DESC LIMIT 60");
    return json({ ok: true, reported, list: rows, fails: all(sql, "SELECT at, st, msg, kb FROM upload_fail ORDER BY id DESC LIMIT 10") });
  }
  if (op === "gift-wall") {
    // 記錄特典時挑圖：這部片在 TMDB 上的海報（要登入，免得被拿來大量查）
    const token = String(hub.env.TMDB_TOKEN || "").trim();
    if (!token) return json({ error: "no tmdb" }, 503);
    if (!/^tt\d{6,10}$/.test(String(b.imdb || ""))) return json({ error: "bad request" }, 400);
    try {
      const tmid = () => { const r = sql.exec("SELECT v FROM genre_find WHERE k = ?", "tmid:" + b.imdb).toArray()[0]; return r ? Number(r.v) || 0 : 0; };
      let list = await giftWall(hub.env, sql, token, b.imdb, !!b.fresh);
      // 之前存的清單沒有記 TMDB 編號：重抓一次補上（一部片只會發生一次）
      if (!tmid() && !b.fresh) list = await giftWall(hub.env, sql, token, b.imdb, true).catch(() => list);
      return json({ ok: true, list, tmdb: tmid() });
    }
    catch (e) { const busy = String((e && e.message) || e) === "busy"; return json({ error: busy ? "too many" : "tmdb failed" }, busy ? 429 : 502); }
  }
  if (op === "gift-del") {
    sql.exec("DELETE FROM gifts WHERE uid = ? AND id = ?", uid, Number(b.id) || 0);
    return json({ ok: true });
  }
  if (!okKey(m)) return json({ error: "bad request" }, 400);
  const fid = isTv(m) ? "" : okFid(b.fid, b.m); // App 認定的電影編號（舊版 App 不會帶，就是空的）
  if (op === "gift-add" || op === "gift-set") {
    if (isTv(m)) return json({ error: "bad request" }, 400); // 影集沒有特典
    // 記一筆／改一筆特典。一次可以選好幾張圖（同一次拿到 A、B 兩款）：每張圖各記一筆，其他欄位相同
    const clean = (x, n) => String(x || "").replace(/\s+/g, " ").trim().slice(0, n);
    let kind = String(b.kind || ""), size = String(b.size || ""), hall = String(b.hall || "");
    // 還沒更新的 App 送的是舊的單一類型：照同一套規則換成新的兩欄
    if (kind === "a3") { kind = "poster"; size = "a3"; } else if (["imax", "4dx", "dolby", "screenx"].indexOf(kind) >= 0) { hall = kind; kind = "poster"; }
    if (kind !== "poster") size = "";
    // 自己填的尺寸：「x:文字」，最多 12 個字（不收網址）；空的就當「其他」
    if (size.startsWith("x:")) { const t = clean(size.slice(2), 12); size = t && !/[<>]|https?:|www\./i.test(t) ? "x:" + t : "other"; }
    if (GIFT_KINDS.indexOf(kind) < 0 || (GIFT_SIZES.indexOf(size) < 0 && !size.startsWith("x:")) || GIFT_HALLS.indexOf(hall) < 0) return json({ error: "bad request" }, 400);
    const name = clean(b.name, 30), cinema = clean(b.cinema, 30), d = String(b.d || "");
    if (!okDate(d)) return json({ error: "bad date" }, 400);
    if (/https?:|www\.|[\w-]+\.(com|net|tw|me|io)\b|@/i.test(name + " " + cinema)) return json({ error: "no links" }, 422);
    const old = op === "gift-set" ? one(sql, "SELECT * FROM gifts WHERE uid = ? AND id = ?", uid, Number(b.id) || 0) : null;
    if (op === "gift-set" && !old) return json({ error: "not found" }, 404);
    let imgs = (Array.isArray(b.imgs) ? b.imgs : [b.img]).map((x) => String(x || "")).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 10);
    if (old) imgs = imgs.slice(0, 1);
    // 圖只收「這部片的 TMDB 海報清單裡有的那一張」（清單挑圖時查過、存著）或自己上傳的照片，不收其他來源；修改時沒換圖就不用再驗
    const fresh = imgs.filter((x) => !(old && old.img === x));
    if (fresh.length) {
      const hit = /^tt\d{6,10}$/.test(String(b.imdb || "")) ? one(sql, "SELECT v FROM genre_find WHERE k = ?", "img4:" + b.imdb) : null;
      let wall = [];
      try { wall = hit ? JSON.parse(hit.v).map((x) => x.p) : []; } catch (_) {}
      // 使用者上傳的照片：要是這個帳號自己傳的，或別人分享在這部片的；管理員拿掉的都不收
      const mine = (x) => /^https:\/\/i\.ibb\.co\//.test(x) && !!one(sql, "SELECT 1 AS x FROM uploads WHERE url = ? AND gone = 0 AND kind NOT IN ('avatar', 'stub') AND (uid = ? OR (share = 1 AND m = ? AND " + upOpen("uploads") + "))", x, uid, m);
      if (fresh.some((x) => wall.indexOf(x) < 0 && !mine(x))) return json({ error: "bad request" }, 400);
    }
    // 自己上傳的照片：照表單上的開關改成分享／不分享（只改這部片、這次選的那幾張）
    if (typeof b.share === "boolean") for (const x of imgs) sql.exec("UPDATE uploads SET share = ? WHERE uid = ? AND url = ? AND m = ?", b.share ? 1 : 0, uid, x, m);
    if (old) {
      sql.exec("UPDATE gifts SET kind = ?, size = ?, hall = ?, name = ?, cinema = ?, d = ?, img = ? WHERE uid = ? AND id = ?", kind, size, hall, name, cinema, d, imgs[0] || "", uid, old.id);
      return json({ ok: true, gifts: [giftOut(one(sql, "SELECT * FROM gifts WHERE id = ?", old.id))] });
    }
    // 同一張上傳的照片，這部片已經記過一筆就不再記（重傳、重按儲存不會多出一樣的紀錄）；TMDB 的海報不擋（同一款可能拿了兩次）
    const had = imgs.filter((x) => /^https:\/\/i\.ibb\.co\//.test(x) && one(sql, "SELECT 1 AS x FROM gifts WHERE uid = ? AND k = ? AND img = ?", uid, m, x));
    if (had.length && had.length === imgs.length) return json({ ok: true, added: false, gifts: [], dup: had.length });
    const rows = imgs.length ? imgs.filter((x) => had.indexOf(x) < 0) : [""];
    if (one(sql, "SELECT COUNT(*) AS c FROM gifts WHERE uid = ?", uid).c + rows.length > GIFT_MAX) return json({ error: "too many gifts" }, 422);
    if (one(sql, "SELECT COUNT(*) AS c FROM gifts WHERE uid = ? AND k = ?", uid, m).c + rows.length > 20) return json({ error: "too many gifts" }, 422);
    const now = Date.now();
    rows.forEach((img, i) => sql.exec("INSERT INTO gifts (uid, k, title, kind, size, hall, name, cinema, d, img, fid, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", uid, m, clean(b.title, 120), kind, size, hall, name, cinema, d, img, fid, now + i));
    // 拿到特典就是看過了：片單裡還沒有這部片的話順手加進去（有填日期就當觀影日期，沒有就只標「看過」）；已經在片單裡的不動
    let added = false;
    if (!one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ?", uid, m)) { upsertEntry(sql, uid, m, b.title, { seen: d || "?", fid }); added = true; }
    hub.bump("act-gift", rows.length);
    return json({ ok: true, added, gifts: all(sql, "SELECT * FROM gifts WHERE uid = ? AND k = ? ORDER BY id DESC LIMIT ?", uid, m, rows.length).map(giftOut) });
  }
  if (op === "entry") {
    const views0 = viewsOf(one(sql, "SELECT seen, loc, wth, tm, sn, more FROM entries WHERE uid = ? AND k = ?", uid, m)).length; // 用量統計：這次有沒有多記一次觀影
    // 片單上的一筆：看過的日期、要不要只給自己看；也可以只標「看過」不評分（seen 給日期或 "?" = 看過但不記日期）
    const patch = {};
    if (b.seen !== undefined) { const seen = b.seen === "?" ? "?" : String(b.seen || ""); if (seen !== "?" && !okDate(seen)) return json({ error: "bad date" }, 400); patch.seen = seen; patch.touch = !one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ?", uid, m); }
    if (b.priv !== undefined) patch.priv = b.priv ? 1 : 0;
    if (b.how !== undefined) {
      if (!Array.isArray(b.how) || b.how.some((x) => HOW.indexOf(x) < 0)) return json({ error: "bad request" }, 400);
      patch.how = HOW.filter((x) => b.how.indexOf(x) >= 0).join(",");
      if (!patch.how && b.seen === undefined) { const old = one(sql, "SELECT seen FROM entries WHERE uid = ? AND k = ?", uid, m); if (old && old.seen === "?" ) patch.seen = "?"; }
    }
    if (b.loc !== undefined) {
      const loc = cleanLoc(b.loc);
      if (loc === null) return json({ error: "地點最多 " + LOC_MAX + " 個字，不能放連結或聯絡方式" }, 400);
      patch.loc = loc;
      // 觀影方式跟著地點走：電影院 → 電影院（原本記二輪的不動）、串流 → 串流
      if (loc && loc[0] !== "o" && b.how === undefined) {
        const old = one(sql, "SELECT how FROM entries WHERE uid = ? AND k = ?", uid, m), cur = String(old ? old.how || "" : "").split(",").filter(Boolean);
        const add = loc[0] === "s" ? "stream" : cur.indexOf("second") >= 0 ? "second" : "cinema";
        if (cur.indexOf(add) < 0) patch.how = HOW.filter((x) => x === add || cur.indexOf(x) >= 0).join(",");
      }
    }
    if (b.tm !== undefined) { const tm = cleanTm(b.tm); if (tm === null) return json({ error: "場次時間格式不對" }, 400); patch.tm = tm; }
    if (b.sn !== undefined) { const sn = Number(b.sn) || 0; if (!isTv(m) || !Number.isInteger(sn) || sn < 0 || sn > 999) return json({ error: "bad request" }, 400); patch.sn = sn; }
    const tagged = [];
    if (b.w !== undefined) {
      // 跟誰一起看：只能標互相追蹤的人；這次新標上的人會收到通知
      if (!Array.isArray(b.w) || b.w.length > WITH_MAX) return json({ error: "一次最多標 " + WITH_MAX + " 位片友" }, 400);
      const vsNow = viewsOf(one(sql, "SELECT seen, loc, wth, tm, sn, more FROM entries WHERE uid = ? AND k = ?", uid, m)), cur = b.vi === "new" ? null : vsNow[Number(b.vi) || 0];
      const had = String(cur ? cur.wth : "").split(",").filter(Boolean); // 只跟「這一次」原本標的人比：這一次新加的才通知
      const ids = [];
      for (const name of b.w) {
        const u = one(sql, "SELECT u.uid FROM users u JOIN follows f1 ON f1.a = ? AND f1.b = u.uid JOIN follows f2 ON f2.a = u.uid AND f2.b = ? WHERE u.name = ? AND u.hidden = 0", uid, uid, String(name || ""));
        if (!u) return json({ error: "只能標互相追蹤的片友" }, 400);
        if (ids.indexOf(u.uid) < 0) ids.push(u.uid);
      }
      patch.wth = ids.join(",");
      for (const id of ids) if (had.indexOf(id) < 0) tagged.push(id);
    }
    patch.fid = fid;
    // 改的是哪一次觀影：vi = 第幾次（0 = 最近那次，沒給就是它）、"new" = 再記一次、vdel = 刪掉那一次。改完重新排（最近的在前）
    if (b.vi !== undefined || b.vdel) {
      const row = one(sql, "SELECT seen, loc, wth, tm, sn, more FROM entries WHERE uid = ? AND k = ?", uid, m), vs = viewsOf(row);
      const isNew = b.vi === "new", i = isNew ? vs.length : Number(b.vi) || 0;
      if (!Number.isInteger(i) || i < 0 || (!isNew && i >= Math.max(1, vs.length))) return json({ error: "找不到那一次觀影紀錄" }, 404);
      if (isNew && vs.length >= VIEWS_MAX) return json({ error: "一部片最多記 " + VIEWS_MAX + " 次" }, 400);
      if (b.vdel) { vs.splice(i, 1); if (!vs.length) patch.how = ""; } // 每一次都刪掉了：觀影方式也清掉（這一筆沒有分數、貼文的話就整筆拿掉）
      else {
        const v = vs[i] || (vs[i] = { seen: "", loc: "", wth: "", tm: "", sn: 0 });
        if (patch.seen !== undefined) v.seen = patch.seen;
        if (patch.loc !== undefined) v.loc = patch.loc;
        if (patch.wth !== undefined) v.wth = patch.wth;
        if (patch.tm !== undefined) v.tm = patch.tm;
        if (patch.sn !== undefined) v.sn = patch.sn;
        if (isNew && !v.seen) v.seen = "?";
      }
      Object.assign(patch, viewsPut(vs));
    }
    const e = upsertEntry(sql, uid, m, b.title, patch);
    if (e && viewsOf(e).length > views0) hub.bump("act-seen");
    if (b.priv !== undefined || b.seen !== undefined || b.loc !== undefined || b.tm !== undefined || b.vdel !== undefined) badgeDirty(sql, uid); // 設成只有自己看得到的不算進徽章
    if (e && e.priv) tagged.length = 0; // 只有自己看得到的紀錄不通知
    if (e && e.priv && b.priv !== undefined) sql.exec("DELETE FROM activity WHERE actor = ? AND k = ? AND kind IN ('post', 'mention', 'tag')", uid, m); // 改成只有自己看得到：已經通知過的也從別人的通知頁拿掉（還在等的推播跟著不送）
    for (const to of tagged) notify(sql, to.slice(0, 40), "tag", uid, { k: m, title: b.title });
    return json({ ok: true, entry: e ? entryFull(sql, uid, { ...e, uid, k: m }) : null });
  }
  if (!rate) return json({ error: "評分伺服器沒有連上" }, 502);
  if (op === "post-imgs") {
    // 發文附的照片：掛在自己剛寫的那則貼文上（最多 4 張；只收自己上傳過、還沒被拿掉的）。urls 給空的 = 把那一則的照片都拿掉
    const id = Number(b.id) || 0, urls = Array.isArray(b.urls) ? b.urls.map(String) : null;
    if (!okKey(m) || !id || !urls || urls.length > POST_IMGS || new Set(urls).size !== urls.length) return json({ error: "bad request" }, 400);
    for (const u of urls) if (!one(sql, "SELECT 1 AS x FROM uploads WHERE url = ? AND uid = ? AND gone = 0 AND kind NOT IN ('avatar', 'stub')", u, uid)) return json({ error: "bad request" }, 400); // 大頭貼不能拿來當貼文照片（兩邊各自管理、各自刪）
    const r = await rate.notes(m, udev(uid));
    if (fail(r)) return fail(r);
    const note = (r.notes || []).find((n) => n.id === id && n.mine && !n.del);
    if (!note) return json({ error: "not found" }, 404);
    if (note.r && urls.length > 1) return json({ error: "bad request" }, 400); // 留言（回覆別人的）最多附 1 張
    await dropPostImgs(hub, sql, all(sql, "SELECT url FROM post_imgs WHERE uid = ? AND k = ? AND note = ?", uid, m, id).filter((x) => urls.indexOf(x.url) < 0));
    const now = Date.now();
    urls.forEach((u, i) => {
      sql.exec("INSERT INTO post_imgs (url, uid, k, note, pos, at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(url) DO UPDATE SET uid = excluded.uid, k = excluded.k, note = excluded.note, pos = excluded.pos, at = excluded.at", u, uid, m, id, i, now);
      // 管理員那邊分開放：貼文附的記成 post、留言（回覆別人的）附的記成 reply
      sql.exec("UPDATE uploads SET kind = ?, m = ?, share = 0 WHERE url = ? AND uid = ? AND kind != ?", note.r ? "reply" : "post", m, u, uid, note.r ? "reply" : "post");
    });
    return json({ ok: true, ph: urls });
  }
  if (op === "vote") {
    const s = Number(b.s);
    const r = await rate.vote(m, udev(uid), s, fid);
    const bad = fail(r);
    if (bad) return bad;
    // 取消評分：貼文跟著沒了；有標「看過」的那一筆留著
    upsertEntry(sql, uid, m, b.title, s ? { s, touch: true, fid } : { s: 0, x: "", sp: 0, fid });
    if (!s) { badgeDirty(sql, uid); actDrop(sql, uid, m); }
    if (!s) await dropPostImgs(hub, sql, all(sql, "SELECT url FROM post_imgs WHERE uid = ? AND k = ?", uid, m)); // 貼文跟著沒了：貼文的照片也拿掉
    return json(r);
  }
  if (op === "tags") {
    const r = await rate.tags(m, udev(uid), b.t);
    return fail(r) || json(r);
  }
  if (op === "note-add" || op === "note-del" || op === "note-spoil") {
    // 新增一則／刪掉自己的某一則。片單上那一筆記的是「最新的一則」
    const r = op === "note-add" ? await rate.noteAdd(m, udev(uid), b.x, b.sp, Number(b.r) || 0) : op === "note-spoil" ? await rate.noteSpoil(m, udev(uid), Number(b.id), b.sp ? 1 : 0) : await rate.noteDel(m, udev(uid), Number(b.id));
    const bad = fail(r);
    if (bad) return bad;
    if (op !== "note-spoil" && !(Number(b.r) || 0)) badgeDirty(sql, uid);
    // 片單上記的是自己最新的一則「貼文」（回覆別人的不算）
    if (r.t) delete r.t; // 發通知用的資料不傳給 App
    if (op === "note-del") actDrop(sql, uid, m, Number(b.id) || 0);
    if (op === "note-spoil") actEdit(sql, uid, m, Number(b.id) || 0, b.sp);
    if (op === "note-add") { const rn = newest(r.notes, !!Number(b.r)); await notifyMentions(hub, sql, b.x, uid, { k: m, title: b.title, sp: b.sp, rn, note: Number(b.r) ? 0 : rn }, []); }
    const fresh = op === "note-add" && !(Number(b.r) || 0) ? (r.notes || []).filter((n) => n.mine && !n.r && !n.del).sort((x, y) => y.at - x.at || y.id - x.id)[0] : null;
    if (op === "note-del") await dropPostImgs(hub, sql, all(sql, "SELECT url FROM post_imgs WHERE uid = ? AND k = ? AND note = ?", uid, m, Number(b.id) || 0));
    const mine = (r.notes || []).filter((n) => n.mine && !n.r).sort((x, y) => y.at - x.at)[0];
    upsertEntry(sql, uid, m, b.title, { x: mine ? mine.x : "", sp: mine ? mine.sp : 0, ...(mine ? { s: mine.s } : {}), ed: mine && mine.ed ? 1 : 0, touch: op === "note-add" && !b.r, fid });
    sql.exec("UPDATE entries SET pn = ? WHERE uid = ? AND k = ?", (r.notes || []).filter((n) => n.mine && !n.r && !n.del).length, uid, m);
    if (fresh) await bellRing(hub, sql, uid, m, b.title, fresh.id, fresh.x, fresh.sp); // 放在片單更新之後：只有自己看得到的那一筆才擋得到
    return json(withAuthors(sql, r, uid, m));
  }
  if (op === "note-edit") {
    // 改自己的一則貼文：留言、推噓、照片都留著。只通知這次新提到的人
    const r = await rate.noteEdit(m, udev(uid), Number(b.id), b.x, b.sp);
    const bad = fail(r);
    if (bad) return bad;
    const was = r.o || "";
    delete r.o;
    badgeDirty(sql, uid); // 改短了可能就不算、改長了可能就算
    const id0 = Number(b.id) || 0, self0 = (r.notes || []).find((n) => n.id === id0);
    actEdit(sql, uid, m, id0, b.sp, b.x);
    await notifyMentions(hub, sql, b.x, uid, { k: m, title: b.title, sp: b.sp, rn: id0, note: self0 && self0.r ? 0 : id0 }, mentioned(sql, cleanTitle(was), uid));
    const mine = (r.notes || []).filter((n) => n.mine && !n.r).sort((x, y) => y.at - x.at)[0];
    upsertEntry(sql, uid, m, b.title, { x: mine ? mine.x : "", sp: mine ? mine.sp : 0, ...(mine ? { s: mine.s } : {}), ed: mine && mine.ed ? 1 : 0, fid });
    return json(withAuthors(sql, r, uid, m));
  }
  if (op === "note") {
    const r = await rate.note(m, udev(uid), b.x, b.sp);
    const bad = fail(r);
    if (bad) return bad;
    const mine = (r.notes || []).find((n) => n.mine);
    actDrop(sql, uid, m); // 舊版 App：整則換掉，看不出換的是哪一則，通知上的舊內容一律拿掉
    upsertEntry(sql, uid, m, b.title, { x: mine ? mine.x : "", sp: mine ? mine.sp : 0, ...(mine ? { s: mine.s } : {}), touch: !!mine, fid });
    return json(withAuthors(sql, r, uid, m));
  }
  return json({ error: "not found" }, 404);
}

/** 貼文清單：把作者的帳號代號換成暱稱（個人頁公開、那一筆沒設成只給自己看才顯示；其他一律匿名），並標出我追蹤的人。回給 App 的不含任何代號 */
function withAuthors(sql, r, uid, m) {
  const ids = Array.from(new Set((r.notes || []).map((n) => n.a).filter(Boolean)));
  const by = {}, im = {}, en = {};
  if (ids.length) {
    // 這部片有貼文照片的貼文（沒有就不用逐個帳號查）
    const withImg = new Set(all(sql, "SELECT DISTINCT note FROM post_imgs WHERE k = ?", m).map((x) => x.note));
    // 帳號代號是識別碼的前 40 個字：用前綴找回是哪個帳號
    for (const a of ids.slice(0, 100)) {
      const u = one(sql, "SELECT u.uid, u.name, u.color, u.emoji, u.photo, u.bn, u.bd, u.bl, u.mem, u.mh, u.pub, u.hidden, e.priv FROM users u LEFT JOIN entries e ON e.uid = u.uid AND e.k = ? WHERE u.uid >= ? AND u.uid < ? LIMIT 1", m, a, a + "g");
      const f = u && uid && one(sql, "SELECT 1 AS x FROM follows WHERE a = ? AND b = ?", uid, u.uid);
      if (u && u.pub && !u.hidden && !u.priv) by[a] = { ...userOut(u), ...(f ? { f: 1 } : {}) };
      // 觀影紀錄（哪天、在哪裡、跟誰看）：跟個人頁同一個條件——公開帳號的大家看得到，不公開的只有追蹤者和自己；掛在他最新的一則上
      if (u && !u.hidden && (u.uid === uid || (!u.priv && (u.pub || f)))) {
        const e = one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ?", u.uid, m);
        const full = e ? entryFull(sql, uid, e) : null;
        const last = (r.notes || []).filter((n) => n.a === a && !n.r && !n.del && !n.hidden).sort((x, y) => y.at - x.at)[0];
        if (full && last && (/^\d{4}-/.test(full.seen) || full.how || full.loc || full.w || full.wn)) en[a + ":" + last.id] = { seen: full.seen, ...(full.how ? { how: full.how } : {}), ...(full.loc ? { loc: full.loc } : {}), ...(full.w ? { w: full.w } : {}), ...(full.wn ? { wn: full.wn } : {}) };
      }
      // 貼文的照片：公開帳號的大家看得到；不公開帳號的只有追蹤者和自己看得到；設成只有自己看得到的那一筆只有自己看得到
      if (u && withImg.size && !u.hidden && (u.uid === uid || (!u.priv && (u.pub || f))))
        for (const x of all(sql, "SELECT note, url FROM post_imgs WHERE uid = ? AND k = ? ORDER BY note, pos", u.uid, m)) (im[a + ":" + x.note] ||= []).push(x.url);
    }
  }
  const bk = blockSet(sql, uid); // 我封鎖的人：貼文、留言標 bk（App 收成一行）
  return { ...r, notes: (r.notes || []).map((n) => { const { a, ...rest } = n; if (rest.f1 && !(a && by[a])) delete rest.f1; /* 看不出是誰的不標「本片第一則」 */ if (a && bk.has(a)) rest.bk = 1; const ph = a && !n.del && !n.hidden ? im[a + ":" + n.id] : null; return { ...rest, ...(a && by[a] ? { by: by[a] } : {}), ...(ph ? { im: ph } : {}), ...(a && en[a + ":" + n.id] ? { en: en[a + ":" + n.id] } : {}) }; }) };
}

/** 管理員：帳號管理。list 被檢舉的和被藏起來的／all 全部帳號／find 用暱稱找（暱稱裡有出現就算）／hide 把個人頁藏起來或恢復／rename 強制改暱稱（暱稱不雅、冒名時用） */
/** 管理員盤點：片單、特典裡每個片名鍵各有幾筆（只回片名和筆數，不回是誰的）。改用電影編號認片之前，先看哪些片對不到編號 */
/** 管理員：把舊紀錄補上電影編號。map = [{ k: 片名鍵, fid: 正式編號 }]；只補「還沒有編號」或「記的是暫時編號」的，已經有正式編號的不動。
 *  dry = 只算會改幾筆、不寫入。收藏電影在每個帳號的同步資料裡，由呼叫的人（push.js）另外處理 */
/** 這個片名鍵（和 App 帶來的電影編號）現在該存在哪個鍵底下 */
export function keyNow(sql, k, fid) {
  if (isTv(k)) return k; // 影集：鍵就是編號，沒有合併、分開
  if (typeof fid === "string" && /^(tt\d{6,10}|tm\d{1,9})$/.test(fid)) { const a = one(sql, "SELECT k FROM film_alias WHERE fid = ?", fid); if (a) return a.k; }
  const f = one(sql, "SELECT t FROM key_fw WHERE k = ?", k);
  return f ? f.t : k;
}
/** 搬家：把 from 底下的片單、特典搬到 to。only 有給（電影編號）= 只搬記著這個編號的那幾筆（同名的兩部片分開）；沒給 = 全部（合併）。
 *  同一個人兩邊都有片單：留比較新的那一筆。dry = 只算不寫。回傳筆數，以及這些人在評分伺服器上的代號（那邊的評分、貼文要跟著搬） */
export function filmMove(sql, from, to, only, dry) {
  const w = only ? " AND fid = ?" : "", a = only ? [only] : [];
  const rows = all(sql, "SELECT * FROM entries WHERE k = ?" + w, from, ...a);
  const gifts = one(sql, "SELECT COUNT(*) AS c FROM gifts WHERE k = ?" + w, from, ...a).c;
  let both = 0;
  for (const r of rows) {
    const t = one(sql, "SELECT * FROM entries WHERE uid = ? AND k = ?", r.uid, to);
    if (t) both++;
    if (dry) continue;
    sql.exec("UPDATE OR REPLACE entry_likes SET k = ? WHERE uid = ? AND k = ?", to, r.uid, from); // 這筆紀錄收到的讚跟著搬
    if (!t) { sql.exec("UPDATE entries SET k = ? WHERE uid = ? AND k = ?", to, r.uid, from); continue; }
    // 兩邊都有：留比較新的那一筆；它沒填的（分數、貼文、觀影日期、觀影方式）用另一筆補上
    const keep = t.at >= r.at ? t : r, old = keep === t ? r : t;
    const e = { ...keep, s: keep.s || old.s, x: keep.x || old.x, sp: keep.x ? keep.sp : old.sp, seen: keep.seen || old.seen, how: keep.how || old.how || "", loc: keep.loc || old.loc || "", wth: keep.wth || old.wth || "", fid: betterFid(old.fid || "", keep.fid || "") };
    // 兩邊的觀影紀錄合在一起（同一天、同一個地方的算同一次）
    const vsAll = []; for (const v of viewsOf(keep).concat(viewsOf(old))) if (!vsAll.some((o) => o.seen === v.seen && o.loc === v.loc)) vsAll.push(v);
    Object.assign(e, viewsPut(vsAll));
    sql.exec("DELETE FROM entries WHERE uid = ? AND k IN (?, ?)", r.uid, from, to);
    sql.exec("INSERT INTO entries (uid, k, title, s, x, sp, seen, priv, how, loc, wth, more, fid, ed, at, tm, nt, sn) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", r.uid, to, e.title, e.s, e.x, e.sp, e.seen, e.priv, e.how, e.loc || "", e.wth || "", e.more || "", e.fid, e.x && keep.x && keep.ed ? 1 : 0, e.at, e.tm || "", viewsOf(e).some(isNight) ? 1 : 0, e.sn || 0);
  }
  if (!dry) {
    sql.exec("UPDATE gifts SET k = ? WHERE k = ?" + w, to, from, ...a);
    for (const r of rows) sql.exec("UPDATE post_imgs SET k = ? WHERE uid = ? AND k = ?", to, r.uid, from); // 貼文的照片跟著那一筆走
    if (!only) sql.exec("UPDATE activity SET k = ? WHERE k = ?", to, from); // 通知上連到這部片的也跟著換
  }
  return { entries: rows.length, gifts, both, devs: rows.map((r) => udev(r.uid)) };
}
/** 改記編號（不搬資料）：k 底下記著 fid 的片單、特典改記成 nf。dry = 只算不寫 */
export function fidRetag(sql, k, fid, nf, dry) {
  const entries = one(sql, "SELECT COUNT(*) AS c FROM entries WHERE k = ? AND fid = ?", k, fid).c, gifts = one(sql, "SELECT COUNT(*) AS c FROM gifts WHERE k = ? AND fid = ?", k, fid).c;
  if (!dry) { sql.exec("UPDATE entries SET fid = ? WHERE k = ? AND fid = ?", nf, k, fid); sql.exec("UPDATE gifts SET fid = ? WHERE k = ? AND fid = ?", nf, k, fid); listsRetag(sql, keyNow, k, fid, nf); }
  return { entries, gifts };
}
/** 復原一次「分開」之後：把那條例外拿掉 */
export function aliasDrop(sql, fid, k) { sql.exec("DELETE FROM film_alias WHERE fid = ?", fid); sql.exec("DELETE FROM film_keys WHERE k = ? AND fid = ?", k, fid); }
/** 記下一條合併／分開（跟評分伺服器那一份一致） */
export function moveNote(sql, kind, fid, from, to) {
  const now = Date.now();
  if (kind === "merge") {
    const end = one(sql, "SELECT t FROM key_fw WHERE k = ?", to);
    const t = end ? end.t : to;
    sql.exec("INSERT INTO key_fw (k, t, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET t = excluded.t, at = excluded.at", from, t, now);
    sql.exec("UPDATE key_fw SET t = ? WHERE t = ?", t, from);
  }
  if (fid) {
    sql.exec("INSERT INTO film_alias (fid, k, at) VALUES (?, ?, ?) ON CONFLICT(fid) DO UPDATE SET k = excluded.k, at = excluded.at", fid, to, now);
    sql.exec("INSERT INTO film_keys (k, fid, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET fid = excluded.fid, at = excluded.at", to, fid, now);
  }
}
export function fidApply(sql, map, dry) {
  const out = { films: 0, entries: 0, gifts: 0, list: [] }; // list = 真的有紀錄要補的片（片名、片單幾筆、特典幾件），給管理員看
  for (const m of map) {
    const n1 = one(sql, "SELECT COUNT(*) AS c FROM entries WHERE k = ? AND (fid = '' OR fid LIKE 'k:%')", m.k).c;
    const n2 = one(sql, "SELECT COUNT(*) AS c FROM gifts WHERE k = ? AND (fid = '' OR fid LIKE 'k:%')", m.k).c;
    out.entries += n1; out.gifts += n2; out.films++;
    if (n1 + n2) { const t = one(sql, "SELECT title FROM entries WHERE k = ? LIMIT 1", m.k) || one(sql, "SELECT title FROM gifts WHERE k = ? LIMIT 1", m.k); out.list.push({ k: m.k, title: (t && t.title) || m.k, e: n1, g: n2, f: 0 }); }
    if (dry) continue;
    if (n1) sql.exec("UPDATE entries SET fid = ? WHERE k = ? AND (fid = '' OR fid LIKE 'k:%')", m.fid, m.k);
    if (n2) sql.exec("UPDATE gifts SET fid = ? WHERE k = ? AND (fid = '' OR fid LIKE 'k:%')", m.fid, m.k);
    sql.exec("INSERT INTO film_keys (k, fid, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET fid = excluded.fid, at = excluded.at", m.k, m.fid, Date.now());
  }
  return out;
}
export function filmAudit(sql) {
  const out = {};
  // idn = 已經記了正式編號的筆數、tmp = 記的是暫時編號的筆數、tmpAt = 最早那一筆暫時編號是什麼時候記的
  const at = (k, title) => (out[k] ||= { k, title, diary: 0, rated: 0, notes: 0, gifts: 0, favs: 0, fest: 0, idn: 0, tmp: 0, tmpAt: 0 });
  const tally = (o, r) => { o.idn += r.idn || 0; o.tmp += r.tmp || 0; if (r.tmpAt && (!o.tmpAt || r.tmpAt < o.tmpAt)) o.tmpAt = r.tmpAt; };
  const FID = ", SUM(CASE WHEN fid != '' AND fid NOT LIKE 'k:%' THEN 1 ELSE 0 END) AS idn, SUM(CASE WHEN fid LIKE 'k:%' THEN 1 ELSE 0 END) AS tmp, MIN(CASE WHEN fid LIKE 'k:%' THEN at END) AS tmpAt";
  for (const r of sql.exec("SELECT k, MAX(title) AS title, COUNT(*) AS n, SUM(CASE WHEN s > 0 THEN 1 ELSE 0 END) AS rated, SUM(CASE WHEN x != '' THEN 1 ELSE 0 END) AS notes" + FID + " FROM entries WHERE " + FILM_SQL() + " GROUP BY k LIMIT 20000")) { const o = at(r.k, r.title); o.diary = r.n; o.rated = r.rated; o.notes = r.notes; tally(o, r); }
  for (const r of sql.exec("SELECT k, MAX(title) AS title, COUNT(*) AS n" + FID + " FROM gifts GROUP BY k LIMIT 20000")) { const o = at(r.k, r.title); o.gifts = r.n; tally(o, r); }
  // 每個片名鍵底下，紀錄上記的是哪幾個正式編號、各幾筆（同名的片要分開、或編號跟現在認定不同時看這個）
  for (const t of ["entries", "gifts"]) for (const r of sql.exec("SELECT k, fid, COUNT(*) AS n FROM " + t + " WHERE fid != '' AND fid NOT LIKE 'k:%' GROUP BY k, fid LIMIT 20000")) { const o = out[r.k]; if (o) (o.fids ||= {})[r.fid] = ((o.fids || {})[r.fid] || 0) + r.n; }
  return out;
}
export function socialAdmin(hub, b) {
  const sql = hub.state.storage.sql;
  if (["lists", "list-hide", "list-clear"].indexOf(b.op) >= 0) return listsAdmin({ sql, keyNow }, b);
  const row = (u) => ({ ...userOut(u), pub: !!u.pub, hidden: !!u.hidden, films: one(sql, "SELECT COUNT(*) AS c FROM entries WHERE uid = ?", u.uid).c, reports: all(sql, "SELECT why, COUNT(*) AS c FROM user_reports WHERE uid = ? GROUP BY why", u.uid).reduce((o, r) => ({ ...o, [r.why]: r.c }), {}) });
  const u = b.name ? one(sql, "SELECT * FROM users WHERE name = ?", String(b.name)) : null;
  if (b.op === "hide" || b.op === "rename" || b.op === "clear") {
    if (!u) return json({ error: "找不到這個帳號" }, 404);
    if (b.op === "hide") sql.exec("UPDATE users SET hidden = ? WHERE uid = ?", b.on ? 1 : 0, u.uid);
    if (b.op === "clear") sql.exec("DELETE FROM user_reports WHERE uid = ?", u.uid);
    if (b.op === "rename") {
      const name = String(b.to || "").trim().normalize("NFC");
      if (!NAME_RE.test(name)) return json({ error: "新暱稱格式不對" }, 400);
      if (one(sql, "SELECT 1 AS x FROM users WHERE name = ? AND uid != ?", name, u.uid)) return json({ error: "這個暱稱有人用了" }, 409);
      sql.exec("UPDATE users SET name = ?, named = ? WHERE uid = ?", name, Date.now(), u.uid);
    }
  }
  if (b.op === "find") return json({ ok: true, list: all(sql, "SELECT * FROM users WHERE name LIKE ? ESCAPE '\\' ORDER BY name LIMIT 50", "%" + String(b.q || "").replace(/[\\%_]/g, "\\$&") + "%").map(row) });
  // all：全部有暱稱的帳號，新加入的在前（一次最多 200 個）
  if (b.op === "all") return json({ ok: true, list: all(sql, "SELECT * FROM users ORDER BY at DESC LIMIT 200").map(row), users: one(sql, "SELECT COUNT(*) AS c FROM users").c });
  const list = all(sql, "SELECT u.* FROM users u WHERE u.hidden = 1 OR EXISTS (SELECT 1 FROM user_reports r WHERE r.uid = u.uid) ORDER BY u.name LIMIT 100").map(row);
  return json({ ok: true, list, users: one(sql, "SELECT COUNT(*) AS c FROM users").c });
}

/** 合併之前：記下這次會搬的片單（誰的；兩邊都有的另外記，那種併成一筆之後分不回去）和特典 */
export function mergePlan(sql, from, to) {
  const uids = [], both = [];
  for (const r of all(sql, "SELECT uid FROM entries WHERE k = ?", from)) (one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ?", r.uid, to) ? both : uids).push(r.uid);
  return { uids, both: both.length, gifts: all(sql, "SELECT id FROM gifts WHERE k = ?", from).map((g) => g.id) };
}
export function mergeLogAdd(sql, from, to, fid, data) {
  // 沒搬到資料的第一次也記：之後寫的會被轉址帶過去，要留著紀錄才能復原（「再搬一次」沒搬到的不用再記）
  if (!(data.uids.length + data.both + data.gifts.length + data.favs.length + data.devs.length + data.notes.length) && one(sql, "SELECT 1 AS x FROM move_log WHERE k_from = ? AND k_to = ?", from, to)) return;
  sql.exec("INSERT INTO move_log (k_from, k_to, fid, data, at) VALUES (?, ?, ?, ?, ?)", from, to, fid || "", JSON.stringify(data), Date.now());
}
/** 某一次合併（from → to）留下的紀錄，幾次的合在一起；沒有紀錄回 null（這個功能上線前合併的） */
export function mergeLogOf(sql, from, to) {
  const rows = all(sql, "SELECT fid, data, at FROM move_log WHERE k_from = ? AND k_to = ? ORDER BY id", from, to);
  if (!rows.length) return null;
  const out = { fid: "", at: 0, uids: [], both: 0, gifts: [], favs: [], devs: [], notes: [] };
  for (const r of rows) {
    let d = {}; try { d = JSON.parse(r.data) || {}; } catch (_) {}
    out.fid = out.fid || r.fid; out.at = Math.max(out.at, r.at); out.both += Number(d.both) || 0;
    for (const f of ["uids", "gifts", "favs", "devs", "notes"]) for (const v of Array.isArray(d[f]) ? d[f] : []) if (out[f].indexOf(v) < 0) out[f].push(v);
  }
  return out;
}
export function mergeLogList(sql) {
  const seen = {}, out = [];
  for (const r of all(sql, "SELECT k_from, k_to FROM move_log ORDER BY id")) { const key = r.k_from + "\n" + r.k_to; if (seen[key]) continue; seen[key] = 1; const l = mergeLogOf(sql, r.k_from, r.k_to); out.push({ from: r.k_from, to: r.k_to, fid: l.fid, at: l.at, both: l.both }); }
  return out;
}
/** 復原合併（片單、特典這一半）：照紀錄把當時搬過去的搬回 from。那個人後來在舊位置又寫了一筆的不動。dry = 只算不寫 */
export function mergeUndo(sql, log, from, to, dry) {
  let entries = 0, gifts = 0;
  for (const uid of log.uids) {
    if (!one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ?", uid, to) || one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ?", uid, from)) continue;
    entries++;
    if (dry) continue;
    sql.exec("UPDATE entries SET k = ? WHERE uid = ? AND k = ?", from, uid, to);
    sql.exec("UPDATE OR REPLACE entry_likes SET k = ? WHERE uid = ? AND k = ?", from, uid, to);
    sql.exec("UPDATE post_imgs SET k = ? WHERE uid = ? AND k = ?", from, uid, to);
  }
  for (const id of log.gifts) { if (!one(sql, "SELECT 1 AS x FROM gifts WHERE id = ? AND k = ?", id, to)) continue; gifts++; if (!dry) sql.exec("UPDATE gifts SET k = ? WHERE id = ?", from, id); }
  return { entries, gifts };
}
/** 復原合併之後：拿掉轉址（和合併時順便記的那條編號例外）、刪掉紀錄 */
export function mergeForget(sql, from, to, fid) {
  sql.exec("DELETE FROM key_fw WHERE k = ? AND t = ?", from, to);
  if (fid) { sql.exec("DELETE FROM film_alias WHERE fid = ? AND k = ?", fid, to); sql.exec("DELETE FROM film_keys WHERE k = ? AND fid = ?", to, fid); }
  sql.exec("DELETE FROM move_log WHERE k_from = ? AND k_to = ?", from, to);
}
