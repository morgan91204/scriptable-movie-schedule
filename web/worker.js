// 片刻網頁版的伺服器：API（同步、社群、通知、行事曆檔…）＋ 抓時刻表用的轉發（靜態網頁在 web/site/，由 Cloudflare 直接送出）
// 瀏覽器不能直接讀其他網站（跨網域限制），所以由這裡代抓，只允許電影相關網站、只允許 GET。
const ALLOW = [
  "twshowtimes.com", "atmovies.com.tw", "eslite.com", "spot.org.tw", "spot-hs.org.tw", "luxcinema.com.tw",
  "themoviedb.org", "imdb.com", "media-imdb.com", "rottentomatoes.com", "youtube.com", "github.io",
];
// 影城官網多半是 .tw 網域
const allowed = (host) => host.endsWith(".tw") || ALLOW.some((d) => host === d || host.endsWith("." + d));
const PASS_HEADERS = ["accept", "accept-language", "authorization", "content-type", "x-requested-with", "referer"];
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8" } });

// 首頁、App 本體（app.js）、圖示、關於頁、sw.js、version.json 都是靜態檔（web/site/，見 wrangler.toml），
// 由 Cloudflare 直接送出、不進這支 Worker。這裡只留伺服器要做的事，Worker 才不會隨著 App 越長越大
import { handlePush, runPush, PushHub, handleSync, handleFeedback, handleSocial, handleMac } from "./push.js";
import { shortPage, sharePage, ogImage } from "./og.js";
import { searchPage } from "./pages.js";
export { PushHub };
// 目前上線的版本號（build.sh 寫進 version.js）：舊版 App 查不到 /version.json 時會問 /api/version
import { DEPLOYED } from "./version.js";

// ── 加入行事曆：把這一場轉成行事曆檔（.ics）回傳。App 的按鈕是真正的連結，iPhone 點了直接跳出加入畫面、其他裝置下載檔案。什麼都不存 ──
const icsCut = (v, n) => String(v || "").slice(0, n);
const icsEsc = (v) => v.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/[,;]/g, (m) => "\\" + m);
const icsAt = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
function icsFold(line) {
  const out = [];
  let cur = "", bytes = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > 73) { out.push(cur); cur = " "; bytes = 1; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join("\r\n");
}
function icsFile(url) {
  const q = url.searchParams;
  const s = Number(q.get("s")), e = Number(q.get("e"));
  const t = icsCut(q.get("t"), 200).trim();
  if (!t || !(s > 1e12) || !(e >= s) || e - s > 864e5) return new Response("bad request", { status: 400 });
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//movie-schedule//web//ZH", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${icsAt(s)}-${crypto.randomUUID()}@movie-schedule`, `DTSTAMP:${icsAt(Date.now())}`, `DTSTART:${icsAt(s)}`, `DTEND:${icsAt(e)}`,
    `SUMMARY:${icsEsc(t)}`, `LOCATION:${icsEsc(icsCut(q.get("l"), 300))}`, `DESCRIPTION:${icsEsc(icsCut(q.get("n"), 2000))}`,
    "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", `DESCRIPTION:${icsEsc(t)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return new Response(lines.map(icsFold).join("\r\n") + "\r\n", {
    headers: { "content-type": "text/calendar; charset=utf-8", "content-disposition": `inline; filename="movie.ics"; filename*=UTF-8''${encodeURIComponent(t)}.ics`, "cache-control": "no-store", "x-robots-tag": "noindex" },
  });
}

// 404 頁：跟關於頁同一套顏色（淺色、深色），一個回首頁的按鈕
const NOT_FOUND_HTML = `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>找不到這個頁面｜片刻</title><link rel="icon" href="/icon-192.png"><style>
:root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--fg2:#6e6e73;--accent:#0066cc}
@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--fg2:#98989d;--accent:#0a84ff}}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--fg);font:16px/1.5 -apple-system,"PingFang TC","Noto Sans TC","Microsoft JhengHei",system-ui,sans-serif}
main{box-sizing:border-box;width:calc(100% - 32px);max-width:420px;padding:32px 20px;border-radius:16px;background:var(--card);text-align:center}
img{width:72px;height:72px;border-radius:16px}h1{margin:16px 0 8px;font-size:20px;font-weight:700}p{margin:0 0 24px;color:var(--fg2);font-size:15px}
a{display:flex;align-items:center;justify-content:center;height:44px;border-radius:12px;background:var(--accent);color:#fff;font-weight:600;text-decoration:none}
</style></head><body><main><img src="/icon-192.png" alt="片刻"><h1>找不到這個頁面</h1><p>網址可能打錯了，或這個頁面已經不在了。</p><a href="/">回片刻首頁</a></main></body></html>`;

/** 使用者上傳的照片（大頭貼、貼文、留言、特典；存在 ImgBB）經過這裡再給 App：放在 Cloudflare 的快取裡，ImgBB 偶爾掛掉時照樣看得到。
 *  只轉 ImgBB 的圖（不是任意網址）；一天內直接給快取裡的，超過一天先向 ImgBB 拿新的，拿不到（或拿到的不是圖片）就用舊的，最多 IMG_KEEP 天 */
const IMG_FRESH = 864e5, IMG_KEEP = 7;
async function userImg(url, ctx) {
  if (!/^\/img\/[A-Za-z0-9]{4,24}\/[\w.-]{1,100}\.(jpe?g|png|webp|gif)$/i.test(url.pathname)) return new Response("not found", { status: 404 });
  return cachedImg(url.pathname, "https://i.ibb.co" + url.pathname.slice(4), ctx);
}
/** 分享圖卡（年度 16 格、年度前十、年度回顧）要把海報畫進圖裡，瀏覽器只准畫「對方允許跨站讀取」的圖：TMDB 允許，
 *  開眼、IMDb 的海報不允許——經過這裡轉一手，圖上才能跟清單、電影頁用同一張（使用者同意的，2026-12）。
 *  只轉這兩個來源的海報路徑（不是任意網址）；App 平常顯示海報不走這裡。主機和路徑的規則跟 src/core.ts 的 cardImgOk、web/shim.ts 的 cardSrc 同一套，改一邊要改另外兩邊 */
const POSTER_UP = { at: ["https://www.atmovies.com.tw", /^\/photo\d*\/[\w-]{1,40}\/[\w.-]{1,80}\.(jpe?g|png|webp)$/i], am: ["https://m.media-amazon.com", /^\/images\/[A-Z]\/[\w@.,-]{1,200}\.(jpe?g|png|webp)$/i] };
async function posterImg(url, ctx) {
  const m = url.pathname.match(/^\/pimg\/(at|am)(\/.+)$/), up = m && POSTER_UP[m[1]];
  if (!up || !up[1].test(m[2]) || m[2].indexOf("..") >= 0) return new Response("not found", { status: 404 });
  return cachedImg(url.pathname, up[0] + m[2], ctx);
}
async function cachedImg(path, upstream, ctx) {
  const key = new Request("https://img.local" + path);
  const out = (r, state) => {
    const h = new Headers({ "content-type": r.headers.get("content-type") || "image/jpeg", "cache-control": "public, max-age=86400", "access-control-allow-origin": "*", "x-img": state, "x-content-type-options": "nosniff" });
    return new Response(r.body, { status: 200, headers: h });
  };
  const hit = await caches.default.match(key).catch(() => null);
  if (hit && Date.now() - Number(hit.headers.get("x-at") || 0) < IMG_FRESH) return out(hit, "hit");
  let body = null, type = "", why = "";
  try {
    const r = await fetch(upstream, { headers: { "user-agent": UA }, cf: { cacheTtl: 0 } });
    type = r.headers.get("content-type") || "";
    // ImgBB 掛掉時會轉到一張「service unavailable」的圖（也是圖片）：被轉址的、或格式跟快取裡原本那份不一樣的都不收
    const odd = r.redirected || (hit && (hit.headers.get("content-type") || "") !== type);
    if (r.ok && /^image\//.test(type) && !odd) body = await r.arrayBuffer();
    else why = `${r.status} ${type.slice(0, 30)}${r.redirected ? " redirected" : ""}`;
  } catch (e) { why = "error"; }
  if (body && body.byteLength > 0 && body.byteLength < 8e6) {
    ctx.waitUntil(caches.default.put(key, new Response(body, { headers: { "content-type": type, "x-at": String(Date.now()), "cache-control": "public, max-age=" + IMG_KEEP * 86400 } })).catch(() => undefined));
    return out(new Response(body, { headers: { "content-type": type } }), "miss");
  }
  if (hit) return out(hit, "stale"); // ImgBB 拿不到：用快取裡舊的那份
  // ImgBB 明確回錯誤（例如掛掉時 503 加一張「service unavailable」的圖）：回錯誤，App 那邊照片載不出來就退回底色＋表情符號的頭像
  if (why && why !== "error") return new Response("unavailable", { status: 502, headers: { "cache-control": "no-store", "x-img": "fail " + why } });
  // 連不上（可能是 ImgBB 擋 Cloudflare）：讓瀏覽器直接去 ImgBB 拿，跟以前一樣
  return new Response(null, { status: 302, headers: { location: upstream, "cache-control": "no-store", "x-img": "pass " + why } });
}

/** Android App 的登入（state=droid）：瀏覽器分頁登入完交回 App。網址裡指定只給片刻這個 App（package=），別的 App 接不到；沒有自動回去的話按得到按鈕 */
const DROID_JS = `function droid(h){var to="intent:/auth?h="+encodeURIComponent(h)+"#Intent;scheme=com.movietimetw.app;package=com.movietimetw.app;end",a=document.createElement("a");a.href=to;a.textContent="回到片刻";a.style.cssText="display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 32px;border-radius:14px;background:#1f4fd8;color:#fff;font-weight:600;text-decoration:none";document.body.appendChild(a);location.replace(to)}`;
const authPage = (js) => new Response(`<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>片刻</title><body style="font:17px -apple-system,sans-serif;margin:0;padding:64px 16px;text-align:center"><script>\n${js}</script></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
async function appleBack(req) {
  const h = new URLSearchParams();
  const raw = req.method === "POST" && Number(req.headers.get("content-length") || 0) < 20000 ? await req.text().catch(() => "") : "";
  const f = new URLSearchParams(raw.length < 20000 ? raw : "");
  for (const k of ["id_token", "code", "error"]) if (f.get(k)) h.set(k, f.get(k));
  // 名字只有第一次登入才會給：中文姓在前、不空格，其他照「名 姓」
  try { const n = JSON.parse(f.get("user") || "{}").name || {}, a = String(n.firstName || "").trim(), z = String(n.lastName || "").trim(); const name = /[\u3400-\u9fff]/.test(a + z) ? z + a : (a + " " + z).trim(); if (name) h.set("name", name.slice(0, 60)); } catch (_) {}
  if (!h.get("id_token") && !h.get("error")) h.set("error", "empty");
  if (f.get("state") === "droid") return authPage(`${DROID_JS}droid(${JSON.stringify(String(h)).replace(/</g, "\\u003c")})`);
  // 303：把表單送出換成一般的打開首頁；瀏覽器會照 Location 上的 # 帶過去
  return new Response(null, { status: 303, headers: { location: "/#" + h, "cache-control": "no-store", "referrer-policy": "no-referrer" } });
}

/** 所有網址的分流（App 版的跨網域處理在外面的 fetch） */
// Android、iOS 用同一個 App 代號
const ANDROID_PACKAGE = "com.movietimetw.app";
const ANDROID_CERTS = [
  "E8:8D:A1:0B:11:04:25:38:D9:A4:65:10:1D:9B:86:3F:0D:14:31:20:1D:06:A6:9D:CC:E4:B9:AB:86:4B:37:84", // 上傳金鑰（直接裝 GitHub 建置的 .apk 用）
  "A9:A8:F1:1C:4D:B8:1D:1E:B1:05:BC:55:27:62:70:39:8B:C0:9C:D4:78:72:CB:46:77:07:9D:1C:F7:D8:FF:CE", // Play 應用程式簽署金鑰（從 Play 商店安裝的版本用）
  "DD:2C:EE:51:E3:B0:71:27:43:8A:53:51:02:FD:C2:C6:80:AE:10:69:2E:FE:DC:3E:01:33:14:B8:AB:7E:E7:67", // Play 後量子簽署金鑰（目前手機不拿它驗證，先放著備用）
  "C5:D8:27:58:D8:EE:BD:9D:E6:CA:C0:AE:73:BF:E9:17:13:A6:49:55:BD:38:6A:0D:8F:31:A6:8E:35:A2:7A:78", // Play 實際發給手機的簽章（從 Play 下載的已簽署 APK 讀出來的，跟 Console 顯示的不同）
];
async function route(req, env, ctx) {
  const url = new URL(req.url);
  if (url.pathname.indexOf("__") >= 0) return new Response("not found", { status: 404 }); // 內部用的路徑（用量統計），外面不能打
  tally(req, url, env, ctx);
  // Android App（android/）：證明 App 和網站是同一家，點片刻的連結才會直接開 App。
  // 指紋：上傳金鑰（GitHub Actions 簽名用）＋ Google Play 重新簽名的金鑰（上架後從 Play Console「應用程式完整性」抄過來補上）
  if (url.pathname === "/.well-known/assetlinks.json") return new Response(JSON.stringify([{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: ANDROID_CERTS } }]), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
  // iOS App 的通用連結：點這些網址直接開 App（App 那一頭是 App.entitlements 的 applinks、web/shim.ts 的 appUrlOpen）。
  // 團隊代號跟推播共用同一個設定（set-apns-key.yml）；首頁只收帶參數的舊分享連結；登入回來的網址（/api/auth/…、首頁後面帶 #）、政策頁照舊開網頁，不然在瀏覽器登入會被帶進 App、登入就斷了
  if (url.pathname === "/.well-known/apple-app-site-association") {
    if (!/^[A-Z0-9]{10}$/.test(String(env.APNS_TEAM_ID || ""))) return new Response("not found", { status: 404 });
    return new Response(JSON.stringify({ applinks: { details: [{ appIDs: [`${env.APNS_TEAM_ID}.${ANDROID_PACKAGE}`], components: [{ "/": "/", "#": "?*", exclude: true }, { "/": "/", "?": "?*" }, ...["/s", "/s/*", "/movie/*", "/cinema/*"].map((p) => ({ "/": p }))] }] } }), { headers: { "content-type": "application/json", "cache-control": "public, max-age=3600" } });
  }
  if (url.pathname === "/api/version") return new Response(JSON.stringify({ version: DEPLOYED }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  // 防灌爆：同一個來源一分鐘內打太多次就先擋掉（正常使用碰不到），免得一天的請求額度被幾分鐘用完
  if (url.pathname.startsWith("/api/") && url.pathname !== "/api/version" && tooMany(req, url.pathname === "/api/fetch" ? "f" : "a", url.pathname === "/api/fetch" ? RATE_FETCH : RATE_API)) {
    useAdd("blocked"); // 同一個來源打太快被擋下的次數
    return new Response(JSON.stringify({ error: "too many requests", status: 429, body: "" }), { status: 429, headers: { "content-type": "application/json; charset=utf-8", "retry-after": "60", "cache-control": "no-store" } });
  }
  if (url.pathname.startsWith("/img/") && req.method === "GET") return userImg(url, ctx);
  if (url.pathname.startsWith("/pimg/") && req.method === "GET") return posterImg(url, ctx);
  if (url.pathname === "/api/fetch" && (req.method === "POST" || req.method === "GET")) return proxy(req, ctx);
  if (url.pathname === "/api/ics" && req.method === "GET") return icsFile(url);
  if (url.pathname === "/api/data-status") return dataStatus(req, env, ctx);
  if (url.pathname.startsWith("/api/push/")) return handlePush(req, env, url.pathname);
  if (url.pathname.startsWith("/api/mac/")) return handleMac(req, env, url.pathname);
  if (url.pathname.startsWith("/api/sync/")) return handleSync(req, env, url.pathname);
  if (url.pathname.startsWith("/api/feedback/")) return handleFeedback(req, env, url.pathname);
  if (url.pathname.startsWith("/api/social/")) return handleSocial(req, env, url.pathname);
  // Google 登入完會回到這裡，身分憑證放在網址的 # 後面（不會送到伺服器）：原封不動帶回首頁，由網頁自己處理
  // iPhone App 的系統登入視窗（state=app）：交回 App（自訂網址，只有開這個視窗的 App 收得到）；沒有自動回去的話按得到按鈕
  if (url.pathname === "/api/auth/google") return authPage(`${DROID_JS}
var st=new URLSearchParams(location.hash.slice(1)).get("state");
if(st==="droid")droid(location.hash.slice(1));else{
var app=st==="app",to=app?"com.movietimetw.app:/auth"+location.hash:"/"+location.hash;
if(app){var a=document.createElement("a");a.href=to;a.textContent="回到片刻";document.body.appendChild(a)}
location.replace(to)}`);
  // 用 Apple 登入（網頁版）完，Apple 用表單把憑證送來這裡：不存、不看內容，放到網址的 # 後面帶回首頁，跟 Google 走同一條路（nonce 由網頁和 /api/sync/login 檢查）
  if (url.pathname === "/api/auth/apple") return appleBack(req);
  // 以前首頁指到帶版本號的 /app.<版本>.js；現在首頁是靜態檔、指到 /app.js。還留著舊網址的頁面轉過去
  if (/^\/app\.[\w.-]+\.js$/.test(url.pathname)) return Response.redirect(new URL("/app.js", url).href, 302);
  // 分享連結（/s?…）：首頁換上那部片、那位影人、那間影城、那個人的預覽標題和圖（web/og.js）；預覽圖本身在 /og/…
  if (url.pathname === "/s" && req.method === "GET") return sharePage(req, env, url);
  // 找場次的短連結（/s/6 個字）：查不到就給 404 頁
  if (url.pathname.startsWith("/s/") && req.method === "GET") { const r = await shortPage(req, env, url).catch(() => null); if (r) return r; }
  if (url.pathname.startsWith("/og/") && req.method === "GET") return ogImage(url, env);
  // 給搜尋引擎讀的網頁（web/pages.js）
  if (req.method === "GET" || req.method === "HEAD") { const r = await searchPage(url, env); if (r) return r; }
  // 找不到：API 回純文字；一般網址給一頁片刻樣式的 404，能回首頁
  if (url.pathname.startsWith("/api/")) return new Response("找不到這個頁面", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(NOT_FOUND_HTML, { status: 404, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300", "x-robots-tag": "noindex" } });
}

// App 版（之後的 iOS 原生殼）的網頁從 App 自己的來源載入，打這個伺服器要跨網域：只認這幾個來源，其他網站照舊不行。
// 登入憑證放在請求內容裡、不用 cookie，所以不開 credentials
const APP_ORIGINS = new Set(["capacitor://localhost", "https://localhost"]);
const corsOf = (req) => {
  const o = req.headers.get("origin") || "";
  return APP_ORIGINS.has(o) ? { "access-control-allow-origin": o, "access-control-allow-methods": "GET, POST, OPTIONS", "access-control-allow-headers": "content-type, x-day", vary: "origin" } : null;
};

export default {
  async fetch(req, env, ctx) {
    const cors = corsOf(req);
    if (!cors) return route(req, env, ctx);
    if (req.method === "OPTIONS") { useAdd("preflight"); return new Response(null, { status: 204, headers: { ...cors, "access-control-max-age": "86400" } }); }
    useAdd("shell"); // 用量統計：App 版送來的請求；跟系統先問的那一次（preflight，官方的請求數也算）對照
    const r = await route(req, env, ctx);
    const h = new Headers(r.headers);
    for (const [k, v] of Object.entries(cors)) h.set(k, v);
    return new Response(r.status === 101 ? null : r.body, { status: r.status, statusText: r.statusText, headers: h });
  },
  // 排程（見 wrangler.toml 的 crons）：
  //   每小時一次：檢查收藏電影有沒有新動態，有就推通知（見 push.js）；順便叫 GitHub 更新電影資料
  //   每 30 分鐘一次：叫 GitHub 去匯出片刻評分的統計檔。GitHub 自己的免費排程常常晚好幾個小時，Cloudflare 的準時很多
  async scheduled(event, env, ctx) {
    if (event.cron === EXPORT_CRON) ctx.waitUntil(dispatchWorkflow(env, "community.yml").catch(() => null));
    // 整點：叫 GitHub 更新一次電影資料（場次、評分、官網戲院），跑完大約是整點過 5 到 10 分。GitHub 自己的排程實際上一天只跑一兩次，
    // 資料一超過 12 小時 App 就當它過期，清單上的影城間數會跟電影頁對不起來
    else if (event.cron === DATA_CRON) {
      ctx.waitUntil(dispatchWorkflow(env, "meta.yml").catch(() => null));
      // 票房（每小時檢查官方有沒有新的一週）和備份也由這裡叫：它們原本靠 GitHub 自己的排程，一樣常常整天沒跑
      ctx.waitUntil(dispatchWorkflow(env, "boxoffice.yml").catch(() => null));
      const d = new Date(event.scheduledTime || Date.now()), h = d.getUTCHours();
      if (h === 20) ctx.waitUntil(dispatchWorkflow(env, "backup-user.yml").catch(() => null)); // 每天凌晨 4 點（台灣時間）：使用者資料備份
      if (h === 19 && d.getUTCDay() === 0) ctx.waitUntil(dispatchWorkflow(env, "backup.yml").catch(() => null)); // 每週一凌晨 3 點：評分伺服器備份
      const live = (op) => ctx.waitUntil(env.PUSH.get(env.PUSH.idFromName("hub")).fetch(new Request("https://hub/__live", { method: "POST", body: JSON.stringify({ op }), headers: { "content-type": "application/json" } })).catch(() => null));
      if (h === 21) live("auto"); // 每天清晨 5 點：把網站跑滿 6 小時的程式放給手機 App（app-live.yml）
      if (h === 0) live("check"); // 早上 8 點：清晨那一次沒成功就通知管理員
      if (h % 6 === 3) ctx.waitUntil(dispatchWorkflow(env, "ratings.yml").catch(() => null)); // 歷年電影的評分：一天補四輪
    }
    else ctx.waitUntil(runPush(env).catch(() => null));
  },
};

// 每個來源（IP）一分鐘最多幾次。計數放在這台伺服器的記憶體裡：不花額外的請求、也不存任何東西；
// 同一個人的請求通常落在同一台，所以擋得住單一來源的狂打（分散在很多地方的攻擊擋不住，那要靠 Cloudflare 後台的規則）。
// 場次轉發給寬一點：「現在有什麼可以看」一次會查很多間影城
// ── 用量統計（給管理員專區看的；不記 IP、不記帳號）──
// 每個請求只記「哪一類」；人數靠網頁每天隨機產生的一組代號（x-day，隔天就換，跟帳號、裝置代號都無關）。
// 先記在記憶體裡，累積 200 個請求或過 5 分鐘才寫進儲存空間一次，免得每個請求都多一次寫入。數字是約略值（這支程式被回收時，還沒寫的那一點會漏掉）
const USE = { n: {}, ids: new Set(), sent: new Set(), day: "", pending: 0, at: Date.now() };
const useAdd = (k) => { USE.n[k] = (USE.n[k] || 0) + 1; };
function tally(req, url, env, ctx) {
  const p = url.pathname;
  const cat = p === "/api/fetch" ? "fetch" : p.startsWith("/api/social/") ? "social" : p.startsWith("/api/sync/") ? "sync" : p.startsWith("/api/push/") ? "push" : p.startsWith("/api/feedback/") ? "feedback"
    : p === "/api/ics" ? "ics" // 行事曆網址被開了幾次（管理員專區「用量」）
    : p === "/api/version" || p === "/version.json" ? "version" : p.startsWith("/api/") ? "api" : "page";
  useAdd(cat);
  useAdd("h" + String(new Date().getUTCHours()).padStart(2, "0")); // 每個小時幾個請求（UTC 的鐘點，畫面上換成台灣時間）
  USE.pending++;
  const day = new Date().toISOString().slice(0, 10);
  if (USE.day !== day) { USE.day = day; USE.sent = new Set(); }
  const id = req.headers.get("x-day") || "";
  if (/^[A-Za-z0-9]{10,20}$/.test(id) && !USE.sent.has(id) && USE.sent.size < 50000) { USE.sent.add(id); USE.ids.add(id); }
  const now = Date.now();
  if (!env.PUSH || (USE.pending < 200 && now - USE.at < 5 * 60e3)) return;
  const body = JSON.stringify({ n: USE.n, ids: [...USE.ids] });
  USE.n = {}; USE.ids = new Set(); USE.pending = 0; USE.at = now;
  const hub = env.PUSH.get(env.PUSH.idFromName("hub"));
  ctx.waitUntil(hub.fetch(new Request("https://hub/__usage", { method: "POST", body, headers: { "content-type": "application/json" } })).catch(() => null));
}
const RATE_FETCH = 300, RATE_API = 150, RATE_WINDOW = 60e3;
const rateHits = new Map();
function tooMany(req, kind, max) {
  const ip = req.headers.get("cf-connecting-ip");
  if (!ip) return false;
  const now = Date.now(), key = kind + ip;
  let e = rateHits.get(key);
  if (!e || now - e.start > RATE_WINDOW) {
    if (rateHits.size > 5000) for (const [k, v] of rateHits) if (now - v.start > RATE_WINDOW) rateHits.delete(k); // 順手清掉過期的
    e = { start: now, n: 0 };
    rateHits.set(key, e);
  }
  return ++e.n > max;
}

const EXPORT_CRON = "9,39 * * * *"; // 要跟 wrangler.toml 裡的一模一樣
const DATA_CRON = "0 * * * *"; // 要跟 wrangler.toml 裡的一模一樣
const REPO = "morgan91204/scriptable-movie-schedule";
/** 按一下 GitHub Actions 某個排程的「執行」（等同在網頁上按 Run workflow）。
 *  權杖放在這個 Worker 的加密設定 GH_DISPATCH_TOKEN（只給「這個程式庫的 Actions 讀寫」）；沒設就什麼都不做，GitHub 自己的排程照舊會跑 */
async function dispatchWorkflow(env, file) {
  if (!env.GH_DISPATCH_TOKEN) return 0;
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${file}/dispatches`, {
    method: "POST",
    headers: { authorization: `Bearer ${env.GH_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "scheduler", "content-type": "application/json" },
    body: JSON.stringify({ ref: "main" }),
  });
  return r.status; // 204 = 成功
}

// 資料更新狀況：各個排程（GitHub Actions）上一次跑是什麼時候、有沒有成功。公開資訊（排程紀錄本來就看得到），不含任何使用者資料。
// 結果在邊緣快取 5 分鐘：不管多少人看，一小時最多問 GitHub 十幾輪
const STATUS_FLOWS = ["meta", "boxoffice", "community", "ratings", "backup-user", "backup", "app-live"];
async function dataStatus(req, env, ctx) {
  const key = new Request(new URL("/api/data-status", req.url).toString());
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const headers = { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "scheduler", ...(env.GH_DISPATCH_TOKEN ? { authorization: `Bearer ${env.GH_DISPATCH_TOKEN}` } : {}) };
  const one = async (id) => {
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${id}.yml/runs?per_page=12`, { headers });
      if (r.status !== 200) return { id, error: r.status };
      const runs = ((await r.json()).workflow_runs || []).map((x) => ({ at: Date.parse(x.created_at) || 0, end: Date.parse(x.updated_at) || 0, state: x.status === "completed" ? String(x.conclusion || "") : "running" }));
      const ok = runs.find((x) => x.state === "success");
      // last = 最近一次（可能還在跑）；ok = 最近一次成功是幾點跑完的；fails = 最近一次成功之後失敗了幾次
      return { id, last: runs[0] || null, ok: ok ? ok.end : 0, fails: runs.slice(0, ok ? runs.indexOf(ok) : runs.length).filter((x) => x.state === "failure" || x.state === "timed_out" || x.state === "startup_failure").length };
    } catch (_) { return { id, error: 0 }; }
  };
  // Mac Mini 讀的官網場次（tools/mac.mjs）：不是 GitHub 的排程，時間是 Mac 最後一次傳上來的時候
  const mac = async () => {
    try {
      const r = await env.PUSH.get(env.PUSH.idFromName("hub")).fetch(new Request("https://hub/mac/status"));
      const at = Number((await r.json()).at) || 0;
      return at ? { id: "mac", last: { at, end: at, state: "success" }, ok: at, fails: 0 } : { id: "mac", error: 0 };
    } catch (_) { return { id: "mac", error: 0 }; }
  };
  const flows = await Promise.all([...STATUS_FLOWS.map(one), mac()]);
  const good = flows.some((f) => !f.error);
  const res = new Response(JSON.stringify({ at: Date.now(), flows }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": good ? "public, max-age=300" : "no-store" } });
  if (good) ctx.waitUntil(caches.default.put(key, res.clone()));
  return res;
}

// 轉發的請求是哪一種（給用量頁看「查場次」都在查什麼；只記種類，不記網址）
function fetchKind(t) {
  const h = t.hostname, p = t.pathname;
  if (/twshowtimes/.test(h)) return /^\/cinemas\//.test(p) ? "tw-c" : /^\/movies\//.test(p) ? "tw-m" : "tw-o";
  if (/atmovies/.test(h)) return "atm";
  if (/themoviedb|tmdb/.test(h)) return "tmdb";
  if (/imdb/.test(h)) return "imdb";
  if (/rottentomatoes/.test(h)) return "rt";
  if (h.endsWith(".tw")) return "site";
  return "other";
}
const FETCH_TTL = 300; // 抓回來的內容可以用幾秒（伺服器、手機都照這個；手機在這段時間內重看不會再送請求）
// 兩種送法：GET /api/fetch?u=網址&h=標頭（手機的瀏覽器可以自己暫存，重看不用再問伺服器）；POST（帶金鑰的請求，不能暫存）
async function proxy(req, ctx) {
  let b;
  if (req.method === "GET") {
    const q = new URL(req.url).searchParams;
    let h = {};
    try { h = JSON.parse(q.get("h") || "{}") || {}; } catch (_) { return json({ error: "bad json" }, 400); }
    b = { url: q.get("u") || "", headers: h };
  } else {
    try {
      b = await req.json();
    } catch (_) {
      return json({ error: "bad json" }, 400);
    }
  }
  let target;
  try {
    target = new URL(b.url);
  } catch (_) {
    return json({ error: "bad url" }, 400);
  }
  if (target.protocol !== "https:" && target.protocol !== "http:") return json({ error: "bad url" }, 400);
  if (!allowed(target.hostname)) return json({ error: "host not allowed" }, 403);

  const headers = new Headers({ "user-agent": UA });
  for (const [k, v] of Object.entries(b.headers || {})) {
    if (PASS_HEADERS.includes(k.toLowerCase()) && typeof v === "string") headers.set(k, v);
  }
  // 沒帶金鑰的請求在邊緣快取 5 分鐘，同一份時刻表不用每個人都重抓
  const cacheable = !headers.has("authorization");
  const cache = caches.default;
  const key = new Request("https://cache.local/" + encodeURIComponent(target.href));
  const kind = fetchKind(target);
  useAdd("fk-" + kind);
  const keep = (sec) => (req.method === "GET" && cacheable ? `private, max-age=${Math.max(0, Math.floor(sec))}` : "no-store");
  if (cacheable) {
    const hit = await cache.match(key);
    if (hit) { // 快取裡有：不用再去對方網站抓。手機那邊只能再存「剩下的時間」，不會比伺服器的那份還舊
      useAdd("fetch-hit");
      const at = Number(hit.headers.get("x-at")) || 0;
      return new Response(hit.body, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": keep(FETCH_TTL - (Date.now() - at) / 1000) } });
    }
  }
  let status = 502, body = "";
  try {
    const r = await fetch(target.href, { headers, redirect: "follow", cf: { cacheTtl: 0 } });
    status = r.status;
    body = await r.text();
  } catch (_) {}
  const text = JSON.stringify({ status, body });
  const from = /^tw-/.test(kind) ? "tw" : kind === "imdb" || kind === "rt" ? "rate" : kind === "site" ? "other" : kind;
  if (status !== 200) { useAdd("fetch-fail"); useAdd("ff-" + from); } // 對方網站沒有正常回應（ff-…＝是哪個網站）
  useAdd("fh-" + from); // 實際去哪個網站抓（不含用暫存的）
  // 只有成功的才暫存（伺服器、手機都是）：失敗的下次重看要能重抓
  if (cacheable && status === 200) ctx.waitUntil(cache.put(key, new Response(text, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": `public, max-age=${FETCH_TTL}`, "x-at": String(Date.now()) } })));
  return new Response(text, { headers: { "content-type": "application/json; charset=utf-8", "cache-control": status === 200 ? keep(FETCH_TTL) : "no-store" } });
}
