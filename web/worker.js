// 片刻網頁版：靜態網頁（public/、pages/，全部打包在這支 Worker 裡）＋ 抓時刻表用的轉發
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

// App 本體（public/app.js）打包在 Worker 裡，不走靜態檔上傳：每次發佈只要上傳這支 Worker 就會更新
import APP_JS from "./public/app.js.txt";
// 「關於」與「隱私權政策」兩個靜態頁也一樣打包進來（原始檔在 pages/）
import ABOUT_HTML from "./pages/about.html.txt";
import PRIVACY_HTML from "./pages/privacy.html.txt";
const PAGES = { "/about": ABOUT_HTML, "/privacy": PRIVACY_HTML };
// 首頁、圖示、manifest 也打包進來，整個網站就是這一支 Worker
import INDEX_HTML from "./public/index.html";
import MANIFEST from "./public/manifest.webmanifest";
import ICON_180 from "./public/icon-180.png";
import ICON_192 from "./public/icon-192.png";
import ICON_512 from "./public/icon-512.png";
import OG_IMAGE from "./public/og.png";
// 收藏電影通知：背景接收程式（sw.js）與推送（push.js）
import SW_JS from "./public/sw.js.txt";
import { handlePush, runPush, PushHub, handleSync, handleFeedback, handleSocial } from "./push.js";
export { PushHub };
// 目前上線的版本號（從打包進來的 App 本體裡取）：網頁版用它判斷「重新整理後會不會拿到更新的版本」
const DEPLOYED = (APP_JS.match(/"(\d{4}\.\d{2}\.\d{2}-\d{4})"/) || [])[1] || "";
const VERSIONED_APP = `/app.${DEPLOYED || "0"}.js`;
// 首頁裡載入程式的那一行，換成帶版本號的網址
const INDEX_LIVE = INDEX_HTML.replace('src="app.js"', `src="${VERSIONED_APP}"`);
const FILES = {
  "/": [INDEX_LIVE, "text/html; charset=utf-8", "no-cache"],
  "/index.html": [INDEX_LIVE, "text/html; charset=utf-8", "no-cache"],
  "/manifest.webmanifest": [MANIFEST, "application/manifest+json; charset=utf-8", "public, max-age=3600"],
  "/icon-180.png": [ICON_180, "image/png", "public, max-age=86400"],
  "/icon-192.png": [ICON_192, "image/png", "public, max-age=86400"],
  "/icon-512.png": [ICON_512, "image/png", "public, max-age=86400"],
  "/og.png": [OG_IMAGE, "image/png", "public, max-age=86400"], // 連結貼到 Threads、LINE 時的預覽圖
};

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

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname.indexOf("__") >= 0) return new Response("not found", { status: 404 }); // 內部用的路徑（用量統計），外面不能打
    tally(req, url, env, ctx);
    if (url.pathname === "/version.json") return new Response(JSON.stringify({ version: DEPLOYED }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    if (url.pathname === "/api/version") return new Response(JSON.stringify({ version: DEPLOYED }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
    // 防灌爆：同一個來源一分鐘內打太多次就先擋掉（正常使用碰不到），免得一天的請求額度被幾分鐘用完
    if (url.pathname.startsWith("/api/") && url.pathname !== "/api/version" && tooMany(req, url.pathname === "/api/fetch" ? "f" : "a", url.pathname === "/api/fetch" ? RATE_FETCH : RATE_API)) {
      useAdd("blocked"); // 同一個來源打太快被擋下的次數
      return new Response(JSON.stringify({ error: "too many requests", status: 429, body: "" }), { status: 429, headers: { "content-type": "application/json; charset=utf-8", "retry-after": "60", "cache-control": "no-store" } });
    }
    if (url.pathname === "/api/fetch" && req.method === "POST") return proxy(req, ctx);
    if (url.pathname === "/api/ics" && req.method === "GET") return icsFile(url);
    if (url.pathname === "/api/data-status") return dataStatus(req, env, ctx);
    if (url.pathname.startsWith("/api/push/")) return handlePush(req, env, url.pathname);
    if (url.pathname.startsWith("/api/sync/")) return handleSync(req, env, url.pathname);
    if (url.pathname.startsWith("/api/feedback/")) return handleFeedback(req, env, url.pathname);
    if (url.pathname.startsWith("/api/social/")) return handleSocial(req, env, url.pathname);
    // Google 登入完會回到這裡，身分憑證放在網址的 # 後面（不會送到伺服器）：原封不動帶回首頁，由網頁自己處理
    if (url.pathname === "/api/auth/google") return new Response('<!doctype html><meta charset="utf-8"><title>片刻</title><script>location.replace("/"+location.hash)</script>', { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (url.pathname === "/sw.js") return new Response(SW_JS, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-cache", "service-worker-allowed": "/" } });
    // 程式本體：首頁指到帶版本號的網址（/app.<版本>.js），瀏覽器可以長期快取，同一版只下載一次，之後開啟不用再跟伺服器要。
    // 換了新版，首頁會指到新的網址，自然就拿到新的。不帶版本號的 /app.js 留給還開著的舊頁面，每次都重新確認
    if (url.pathname === "/app.js" || /^\/app\.[\w.-]+\.js$/.test(url.pathname)) {
      const current = url.pathname === VERSIONED_APP;
      return new Response(APP_JS, { headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": current ? "public, max-age=31536000, immutable" : "no-cache" } });
    }
    const page = PAGES[url.pathname.replace(/\/+$/, "")];
    if (page && req.method === "GET") return new Response(page, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=600" } });
    const f = FILES[url.pathname];
    if (f) return new Response(f[0], { headers: { "content-type": f[1], "cache-control": f[2] } });
    return new Response("找不到這個頁面", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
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
    headers: { authorization: `Bearer ${env.GH_DISPATCH_TOKEN}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "pianke-scheduler", "content-type": "application/json" },
    body: JSON.stringify({ ref: "main" }),
  });
  return r.status; // 204 = 成功
}

// 資料更新狀況：各個排程（GitHub Actions）上一次跑是什麼時候、有沒有成功。公開資訊（排程紀錄本來就看得到），不含任何使用者資料。
// 結果在邊緣快取 5 分鐘：不管多少人看，一小時最多問 GitHub 十幾輪
const STATUS_FLOWS = ["meta", "boxoffice", "community", "ratings", "backup-user", "backup"];
async function dataStatus(req, env, ctx) {
  const key = new Request(new URL("/api/data-status", req.url).toString());
  const hit = await caches.default.match(key);
  if (hit) return hit;
  const headers = { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "pianke-scheduler", ...(env.GH_DISPATCH_TOKEN ? { authorization: `Bearer ${env.GH_DISPATCH_TOKEN}` } : {}) };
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
  const flows = await Promise.all(STATUS_FLOWS.map(one));
  const good = flows.some((f) => !f.error);
  const res = new Response(JSON.stringify({ at: Date.now(), flows }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": good ? "public, max-age=300" : "no-store" } });
  if (good) ctx.waitUntil(caches.default.put(key, res.clone()));
  return res;
}

async function proxy(req, ctx) {
  let b;
  try {
    b = await req.json();
  } catch (_) {
    return json({ error: "bad json" }, 400);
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
  if (cacheable) {
    const hit = await cache.match(key);
    if (hit) { useAdd("fetch-hit"); return hit; } // 快取裡有：不用再去對方網站抓
  }
  let status = 502, body = "";
  try {
    const r = await fetch(target.href, { headers, redirect: "follow", cf: { cacheTtl: 0 } });
    status = r.status;
    body = await r.text();
  } catch (_) {}
  const res = new Response(JSON.stringify({ status, body }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=300" },
  });
  if (status !== 200) useAdd("fetch-fail"); // 對方網站沒有正常回應
  useAdd("fh-" + (/twshowtimes/.test(target.hostname) ? "tw" : /atmovies/.test(target.hostname) ? "atm" : /themoviedb|tmdb/.test(target.hostname) ? "tmdb" : /imdb|rottentomatoes/.test(target.hostname) ? "rate" : "other")); // 實際去哪個網站抓（不含用暫存的）
  if (cacheable && status === 200) ctx.waitUntil(cache.put(key, res.clone()));
  return res;
}
