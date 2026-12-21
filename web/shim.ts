// 網頁版：用瀏覽器 API 模擬 Scriptable 的全域物件，讓 src/main.tsx 不用改就能在瀏覽器跑。
// 行事曆改成下載 .ics 檔；網路經過同網域的 /api/fetch（web/worker.js）轉發，避開跨網域限制。
import type { Platform } from "../src/platform";
import { stubCard } from "./stub";
import type { StubSpec } from "../src/stub";
import { qrMatrix } from "./qr";

const g = globalThis as any;

// 「加到主畫面」：Android／電腦的 Chrome、Edge 會給一個可以直接跳出安裝視窗的事件，先收起來，等使用者按按鈕再用。
// iPhone 的 Safari 沒有這個事件，只能教使用者從分享選單加（見 main.tsx 的 installView）
g.__installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  g.__installPrompt = e;
});
window.addEventListener("appinstalled", () => {
  g.__installPrompt = null;
  g.__installed = true;
});
// 從 Android 版（Trusted Web Activity，android/）打開的：第一次載入時 referrer 是 android-app://com.movietimetw.app，
// 記在這個分頁裡（重新載入、換新版後 referrer 就不見了）。App 裡不用再提醒「加到主畫面」
g.__twa = (() => {
  try {
    if (/^android-app:\/\/com\.movietimetw\.app/.test(document.referrer || "")) sessionStorage.setItem("ms:twa", "1");
    return sessionStorage.getItem("ms:twa") === "1";
  } catch (_) { return false; }
})();
// Android 版的版本號：App 開首頁時網址帶 ?av=1.0.N（android/app/build.gradle 的 defaultUrl），記在這台裝置上
// （從分享連結開 App 不帶，沿用上次記的），讀完就從網址拿掉。設定頁的版本那一行會多寫一段
g.__twaVer = (() => {
  try {
    const q = new URLSearchParams(location.search), av = q.get("av") || "";
    const dg = q.get("dg") || "";
    if (q.has("av") || q.has("dg")) {
      q.delete("av");
      q.delete("dg");
      const rest = q.toString();
      history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + location.hash);
    }
    if (/^\d[\d.]{0,11}$/.test(av) && g.__twa) localStorage.setItem("ms:twa-av", av);
    // App 的自我檢查代碼（android/…/Diag.java，只有狀態字）：這次開啟帶進來的，記在這個分頁（換新版重新載入後還在），診斷行會附上
    if (/^[\w.-]{1,80}$/.test(dg) && g.__twa) sessionStorage.setItem("ms:twa-dg", dg);
    g.__twaDiag = g.__twa ? sessionStorage.getItem("ms:twa-dg") || "" : "";
    return g.__twa ? localStorage.getItem("ms:twa-av") || "" : "";
  } catch (_) { return ""; }
})();
// 權限狀態的一行診斷（只讀，不含個人資料）：設定頁點版本號複製時附在後面，回報問題時貼給站長
g.__diag = async (): Promise<string> => {
  const q = async (name: string) => { try { return (await (navigator as any).permissions.query({ name })).state; } catch (_) { return "?"; } };
  const out: string[] = [];
  try {
    out.push("twa=" + (g.__twa ? 1 : 0), "av=" + (g.__twaVer || "-"), "dg=" + (g.__twaDiag || "-"));
    out.push("sa=" + (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches ? 1 : 0));
    out.push("notif=" + (typeof Notification === "undefined" ? "none" : Notification.permission), "notifQ=" + (await q("notifications")));
    out.push("push=" + (g.__push ? g.__push.state() : "-"), "geoQ=" + (await q("geolocation")), "geo=" + (g.__geoErr || "-"));
    const m = /(SamsungBrowser|EdgA|OPR|Firefox|Chrome)\/(\d+)/.exec(navigator.userAgent) || [];
    out.push("br=" + (m[1] || "?") + (m[2] || ""), "os=" + ((/Android (\d+)/.exec(navigator.userAgent) || [])[1] || "-"));
  } catch (_) {}
  return out.join(" ");
};
const LS = "movie-schedule:";

function store(key: string): string | null {
  try {
    return localStorage.getItem(LS + key);
  } catch (_) {
    return null;
  }
}
function storeSet(key: string, value: string) {
  try {
    localStorage.setItem(LS + key, value);
  } catch (_) {
    // 空間滿了：清掉快取（設定保留）再試一次。記下「今天存不下過」，開機時跟用量回報一起送（只有有沒有，不帶內容），看各種手機多常發生
    try { localStorage.setItem("ms:lsfull", "1"); } catch (_) {}
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith(LS + "cache:")) localStorage.removeItem(k);
      localStorage.setItem(LS + key, value);
    } catch (_) {}
  }
}

// 快取的資料格式換了（CACHE_FORMAT 改了）：手機上存的資料快取整批丟掉，重新跟伺服器拿。
// 平常的更新不清（重新整理後馬上有畫面）；改了快取裡資料的格式（多欄位、換欄位意思）時，要把 CACHE_FORMAT 改成當天日期。
// 使用者自己的東西（設定、評分用的裝置代號、投過的票）不動。
declare const APP_VERSION: string;
const CACHE_FORMAT = "2026-12-11";
try {
  const verKey = LS + "cache-version";
  if (localStorage.getItem(verKey) !== CACHE_FORMAT) {
    // 不丟的：使用者自己的（評分的裝置代號、投過的票、發文草稿、「找哪些影城」選的範圍），以及「一部片一部片查出來」的結果（預告、海報、評分、片長）：
    // 這些要重新查很花時間（每部片好幾個請求），而且各自有自己的有效期限和版本檢查，不需要跟著整批清
    const keep = /cache:(device-id\.txt|feedback-|profile-|my-votes|extras\.json|ratings\.json|posters\.json|runtimes\.json|fav-rows\.json|post-drafts?\.json|now-scope\.json)/;
    for (const k of Object.keys(localStorage)) if (k.startsWith(LS + "cache:") && !keep.test(k)) localStorage.removeItem(k);
    localStorage.setItem(verKey, CACHE_FORMAT);
  }
} catch (_) {}

// ── 大份的資料快取放 IndexedDB ──
// localStorage 在 iPhone 的 Safari 大約只放得下 260 萬個字，歷年評分、票房、影展、場次這幾份加起來超過 400 萬：
// 一點進「電影」就存不下，整批清掉重存，每次開 App 都要重新下載（2026-12 的用量：多數 iPhone 每天都遇到）。
// 所以 2 萬字以上的快取改放 IndexedDB（容量以百 MB 計）。App 讀快取是同步的，所以開機時先把整批讀進記憶體（bigMem），
// 之後照舊同步讀、寫的時候另外存一份進去。小的（設定、裝置代號、草稿、投過的票）留在 localStorage 不動。
// 讀不到 IndexedDB（被瀏覽器擋、太慢）：這一次照舊全部用 localStorage。
const BIG = 20000;
const KEEP_BIG = /^(extras\.json|ratings\.json|posters\.json|runtimes\.json|fav-rows\.json)$/; // 格式換了也不丟的：一部片一部片查出來的幾份
// 使用者自己的東西（投過的票、草稿、個人檔案…）再大也留在 localStorage：不會被格式更新清掉、開兩個分頁也讀得到最新的
const LS_ONLY = /^(device-id\.txt|feedback-|profile-|my-votes|post-drafts?\.json|now-scope\.json)/;
const bigMem = new Map<string, string>();
let bigDb: IDBDatabase | null = null;
const bigDead = () => { bigDb = null; }; // 連線斷了、寫不進去：這一次接下來改回 localStorage
const bigPut = (name: string, value: string | null) => {
  if (!bigDb) return;
  try {
    const tx = bigDb.transaction("c", "readwrite"); tx.onabort = bigDead;
    const st = tx.objectStore("c"); if (value === null) st.delete(name); else st.put(value, name);
  } catch (_) { bigDead(); }
};
function cacheGet(name: string): string | null {
  const v = bigMem.get(name);
  return v !== undefined ? v : store("cache:" + name);
}
function cacheSet(name: string, value: string) {
  if (bigDb && value.length >= BIG && !LS_ONLY.test(name)) {
    bigPut(name, value);
    if (bigDb) {
      bigMem.set(name, value);
      try { localStorage.removeItem(LS + "cache:" + name); } catch (_) {}
      return;
    }
  }
  if (bigMem.has(name)) { bigMem.delete(name); bigPut(name, null); }
  storeSet("cache:" + name, value);
}
type BigGot = { db: IDBDatabase; keys: string[]; vals: string[] };
/** IndexedDB 讀好了：接上。localStorage 裡有同名的（上一次讀不到 IndexedDB 時存的、或這一次等不到先存的）比較新，以它為準 */
const bigAdopt = (got: BigGot) => {
  try {
    const pre = LS + "cache:";
    bigDb = got.db; got.db.onclose = bigDead;
    got.keys.forEach((k, i) => { if (k === "__format" || localStorage.getItem(pre + k) === null) bigMem.set(k, got.vals[i]); });
    // 快取的資料格式換了：跟 localStorage 那一份一樣整批丟（一部片一部片查出來的幾份留著）
    if (bigMem.get("__format") !== CACHE_FORMAT) {
      for (const k of Array.from(bigMem.keys())) if (k !== "__format" && !KEEP_BIG.test(k)) { bigMem.delete(k); bigPut(k, null); }
      bigPut("__format", CACHE_FORMAT);
    }
    bigMem.delete("__format");
    // localStorage 裡大份的搬過來；小的留在 localStorage，IndexedDB 那份舊的拿掉
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(pre)) continue;
      const n = k.slice(pre.length), v = localStorage.getItem(k) || "";
      if (v.length < BIG || LS_ONLY.test(n)) { if (got.keys.includes(n)) bigPut(n, null); continue; }
      bigPut(n, v);
      if (!bigDb) return;
      bigMem.set(n, v); localStorage.removeItem(k);
    }
  } catch (_) { bigDb = null; bigMem.clear(); }
};
/** 開機時等這個（web/entry.ts）：把 IndexedDB 裡的快取讀進記憶體，最多等 1.5 秒。
 *  等不到就先用 localStorage 開，讀好了再接上（這一次已經存進 localStorage 的以它為準） */
g.__cacheReady = (async () => {
  try {
    let late = false;
    await Promise.race([
      new Promise<void>((ok, no) => {
        const q = indexedDB.open("ms-cache", 1);
        q.onupgradeneeded = () => { q.result.createObjectStore("c"); };
        q.onerror = () => no(q.error); q.onblocked = () => no(new Error("blocked"));
        q.onsuccess = () => {
          const db = q.result;
          try {
            const st = db.transaction("c", "readonly").objectStore("c"), k = st.getAllKeys(), v = st.getAll();
            v.onsuccess = () => { bigAdopt({ db, keys: (k.result || []).map(String), vals: (v.result || []).map(String) }); if (late) g.__cacheLate = 1; ok(); };
            v.onerror = () => no(v.error);
          } catch (e) { no(e); }
        };
      }),
      new Promise<void>((ok) => setTimeout(() => { late = true; ok(); }, 1500)),
    ]);
  } catch (_) { bigDb = null; bigMem.clear(); }
})();

/** 這些網址本身允許跨網域，直接抓；其他經過自己的 Worker 轉發 */
const DIRECT = /^https:\/\/(raw\.githubusercontent\.com|movie-ratings\.[\w-]+\.workers\.dev)\//; // 評分伺服器（子網域換過，不寫死）

// 用量統計用的匿名代號：每天隨機產生一組、隔天就換，只跟著打給自己伺服器（/api/…）的請求送出，讓站長知道「今天大概幾台裝置在用」。
// 跟帳號、評分用的裝置代號都沒有關係，伺服器過了當天只留人數。
const dayTag = (): string => {
  const day = new Date().toISOString().slice(0, 10);
  try {
    const cur = String(localStorage.getItem("ms:day") || "");
    if (cur.slice(0, 10) === day && cur.length > 20) return cur.slice(11);
    const id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[b % 62]).join("");
    localStorage.setItem("ms:day", day + ":" + id);
    return id;
  } catch (_) { return ""; }
};
// 伺服器忙不過來（例如當天的請求額度用完，Cloudflare 直接回錯誤頁、不是我們的 JSON）：
// 換成一份看得懂的錯誤（{"error":"busy"}），提醒一次；接下來 1 分鐘內不再送，免得每個畫面都要等到逾時。
// 場次、電影資料大多是從 GitHub 讀的，不受影響
const BUSY_MSG = "伺服器暫時忙不過來，登入、社群等功能稍後再試；場次照常可以看";
let busyAt = 0, busyTold = 0;
const busyRes = () => new Response(JSON.stringify({ error: "busy", status: 503, body: "" }), { status: 503, headers: { "content-type": "application/json; charset=utf-8" } });
// 伺服器在哪裡：網頁版就是自己這個網站（空字串＝同網域）；App 版（原生殼）的網頁從 App 自己載入，
// 由殼的首頁先設好 window.__API_BASE（正式站網址），打 /api/、/img/、/og/、/version.json、/s 都改打那裡
const API_BASE = (() => { const b = String((window as unknown as { __API_BASE?: string }).__API_BASE || ""); return /^https:\/\/[\w.-]+$/.test(b) ? b : ""; })();
(window as unknown as { __api: string }).__api = API_BASE;
// iOS App（Capacitor 殼，ios-app/）：網頁打包在 App 裡。換新版、加到主畫面、網頁推播、Google 登入的轉址都不適用，各處問這個旗標
const SHELL = !!API_BASE && location.hostname === "localhost"; // capacitor://localhost
(window as unknown as { __shell: boolean }).__shell = SHELL;
if (SHELL) document.documentElement.classList.add("shell");
const ON_SERVER = /^\/(api\/|img\/|og\/|version\.json|s[/?]|s$)/;
{
  const raw = window.fetch.bind(window);
  window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    let u = typeof input === "string" ? input : "";
    if (API_BASE && ON_SERVER.test(u)) { u = API_BASE + u; input = u; }
    if (!(u.indexOf("/api/") === 0 || u.indexOf(location.origin + "/api/") === 0 || (API_BASE && u.indexOf(API_BASE + "/api/") === 0))) return raw(input as any, init);
    if (Date.now() - busyAt < 60e3) return busyRes();
    const tag = dayTag();
    if (tag) { const h = new Headers((init && init.headers) || undefined); h.set("x-day", tag); init = { ...(init || {}), headers: h }; }
    const r = await raw(input as any, init);
    if ((r.status === 429 || r.status >= 500) && !/json/.test(r.headers.get("content-type") || "")) {
      busyAt = Date.now();
      if (Date.now() - busyTold > 10 * 60e3) { busyTold = Date.now(); try { (window as any).__toast?.(BUSY_MSG); } catch (_) {} }
      return busyRes();
    }
    return r;
  }) as typeof fetch;
}

export const webPlatform: Platform = {
  async fetchText(url, headers, opts) {
    const method = opts?.method || "GET";
    if (DIRECT.test(url) || method !== "GET") {
      const r = await fetch(url, { method, body: opts?.body, headers: method === "GET" ? undefined : { "content-type": "application/json" } });
      return { status: r.status, body: await r.text() };
    }
    // 沒帶金鑰的用 GET：同一個網址在 5 分鐘內重看，瀏覽器直接用自己存的，不用再問伺服器（省每天的請求額度）。
    // 只帶伺服器會轉過去的那幾個標頭，而且排好順序，同一份內容的網址才會一樣
    const keep = ["accept", "accept-language", "content-type", "referer", "x-requested-with"];
    const hs: Record<string, string> = {};
    let auth = false;
    for (const [k, v] of Object.entries(headers || {})) { const lk = k.toLowerCase(); if (lk === "authorization") auth = true; else if (keep.indexOf(lk) >= 0 && typeof v === "string") hs[lk] = v; }
    const h = JSON.stringify(Object.fromEntries(Object.keys(hs).sort().map((k) => [k, hs[k]])));
    const r = auth
      ? await fetch("/api/fetch", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, headers }) })
      : await fetch("/api/fetch?" + new URLSearchParams({ u: url, ...(h === "{}" ? {} : { h }) }).toString());
    if (!r.ok) return { status: r.status, body: "" };
    return await r.json();
  },
  // 本來就在瀏覽器裡，有 DOMParser
  runInWebView: async (body) => new Function(body)(),
  loadSettingsJSON: async () => store("settings"),
  saveSettingsJSON: (json) => storeSet("settings", json),
  cacheGet,
  cacheSet,
  // 圖片交給瀏覽器自己快取
  cachedImage: (url) => url,
  cacheImage: async (url) => url,
};
g.__webPlatform = webPlatform;

// ── Scriptable 全域物件 ──

g.args = { urls: [], plainTexts: [], shortcutParameter: new URLSearchParams(location.search).get("u") || null };
g.Script = { complete() {} };
g.Timer = {
  schedule(ms: number, repeat: boolean, fn: () => void) {
    const id = repeat ? setInterval(fn, ms) : setTimeout(fn, ms);
    return { invalidate: () => (repeat ? clearInterval(id) : clearTimeout(id)) };
  },
};

function openHere(url: string) {
  // 從非同步流程開新分頁常被擋，被擋就直接換頁
  // 不能在第三個參數寫 noopener：那樣不管有沒有開成功都回傳 null，會變成「開了新分頁、原本這頁也跟著換走」（填到一半的表單就沒了）
  const w = window.open(url, "_blank");
  if (w) { try { w.opener = null; } catch (_) {} } else if (!SHELL) location.href = url; // App 版：系統已經把連結交給 Safari，window.open 回傳空的是正常的
}
/** 設定裡有沒有打開「外部連結直接用 Safari 開」（只存在這台裝置） */
function safariPref(): boolean {
  try { return !!JSON.parse(localStorage.getItem("movie-schedule:settings") || "{}").safariOpen; } catch (_) { return false; }
}
/** YouTube 的連結換成 YouTube App 自己的開頭（youtube://），有裝 App 就直接開 App；不是 YouTube 的回傳空字串 */
function youtubeApp(url: string): string {
  try {
    const u = new URL(url);
    if (/^(www\.|m\.)?youtube\.com$/.test(u.hostname)) return "youtube://www.youtube.com" + u.pathname + u.search;
    if (u.hostname === "youtu.be" && /^\/[\w-]{6,}$/.test(u.pathname)) return "youtube://www.youtube.com/watch?v=" + u.pathname.slice(1);
  } catch (_) {}
  return "";
}
/** 照順序試幾種「跳出片刻」的開法：每一種等一下看有沒有離開片刻，沒有（沒裝那個 App、系統不認得）就試下一種，都不行才用原本的開法 */
function tryOut(targets: { href: string; wait: number }[], url: string) {
  const t = targets.shift();
  if (!t) { openHere(url); return; }
  let left = false;
  const mark = () => { if (document.hidden) left = true; };
  const gone = () => { left = true; };
  document.addEventListener("visibilitychange", mark);
  window.addEventListener("pagehide", gone);
  window.addEventListener("blur", gone);
  try { location.href = t.href; } catch (_) {}
  setTimeout(() => {
    document.removeEventListener("visibilitychange", mark);
    window.removeEventListener("pagehide", gone);
    window.removeEventListener("blur", gone);
    if (!left && !document.hidden) tryOut(targets, url);
  }, t.wait);
}
function openUrl(url: string) {
  // 加到主畫面的片刻（iPhone／iPad）開別的網站時，系統會用蓋在上面的內建瀏覽器，回來要按左上角的 ✕。
  // 打開設定的話：YouTube 的連結先試著直接開 YouTube App；其他的（和沒裝 YouTube App 的）改用 Safari 專用的網址開頭（x-safari-https://）切到 Safari。
  // 舊版 iOS 不認得這種開頭、不會有反應：等一下還沒離開片刻，就退回原本的開法
  if ((navigator as any).standalone === true && /^https:\/\//.test(url) && safariPref()) {
    const yt = youtubeApp(url);
    tryOut([...(yt ? [{ href: yt, wait: 900 }] : []), { href: "x-safari-" + url, wait: 1200 }], url);
    return;
  }
  openHere(url);
}
g.Safari = { open: async (url: string) => openUrl(url), openInApp: async (url: string) => openUrl(url) };

g.Pasteboard = {
  copy(text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
  },
  // 瀏覽器不能同步讀剪貼簿，改請使用者貼上
  paste: () => window.prompt("請貼上內容") || "",
};

g.ShareSheet = {
  /** copied = 這台裝置開不了分享選單、改成複製時要顯示的話 */
  async present(items: string[], copied = "已複製，可以貼給朋友") {
    const text = items.join("\n");
    if (navigator.share) {
      try {
        // 文字和網址合成一段、網址自己一行：分開交給系統的話，多數 App 會把兩個接在同一行
        await navigator.share({ text });
        return;
      } catch (e) {
        if ((e as any)?.name === "AbortError") return; // 使用者自己關掉分享選單：不用再複製
      }
    }
    await navigator.clipboard?.writeText(text).catch(() => {});
    (window as any).__toast?.(copied);
  },
};

// ── 個人頁名片圖：分享個人頁時附上一張圖（頭像、暱稱、四個數字、自介、社群帳號、片刻的網址）──
// 在這台裝置上用 canvas 畫，不經過伺服器。畫不出來或系統不能分享圖片時，退回只分享文字
type CardSpec = { name: string; color: string; ink: string; emoji: string; photo?: string; bio: string; stats: { n: number; label: string }[]; socials: { name: string; handle: string }[]; link: string; cta?: string };
// 分享圖卡用思源黑體（Noto Sans TC，可商用）：每台手機畫出來的圖都一樣，不會用到只限 Apple 裝置的蘋方。
// 字型檔放在靜態檔（/fonts/nst.css，照 Unicode 範圍切塊），畫之前只下載這張圖用到的字；讀不到就退回系統字
const FONT = '"Noto Sans TC",-apple-system,"PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
let cardCss: Promise<void> | null = null;
/** 圖卡程式裡寫死的字（標題、單位、說明）：改了圖卡上的字要一起補 */
const CARD_CHARS = "…・一事今來分刻名回年度影愛我排曆最檔次片的萬行評蹤追這部電顧（）";
/** 畫圖卡前先把這張圖會用到的字載好（最多等 5 秒，超過就用系統字畫） */
async function cardFont(text: string): Promise<void> {
  try {
    if (!cardCss) cardCss = new Promise<void>((res) => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "/fonts/nst.css"; l.onload = () => res(); l.onerror = () => res(); document.head.appendChild(l); });
    const chars = Array.from(new Set(Array.from(text + TAGLINE + CARD_CHARS + "0123456789 "))).join("");
    const load = cardCss.then(() => Promise.all(["400", "600", "700"].map((w) => document.fonts.load(`${w} 32px "Noto Sans TC"`, chars)))).then(() => undefined);
    await Promise.race([load, new Promise<void>((res) => setTimeout(res, 5000))]);
  } catch (_) { /* 用系統字 */ }
}
/** 圖卡上的標語（品牌標記下面那一行），各種圖卡共用；跟宣傳圖、網頁介紹同一句 */
const TAGLINE = "影迷的每一個片刻";
/** 圖卡上的強調色：跟 App 深色模式的藍色一樣，宣傳圖也是藍字（使用者選的） */
const BRAND = "#0a84ff";
/** 圖卡上分數的顏色（7 分以上綠、4 分以上黃、其他紅）：圖卡是深色底，跟 App 深色模式的評分顏色一樣 */
const SCORE_COL = ["#30d158", "#ffb340", "#ff6961"];
/** breaks = 照原本的換行分行（自我介紹）；不帶就把換行當空白 */
function wrapText(c: CanvasRenderingContext2D, text: string, max: number, lines: number, breaks = false): string[] {
  const out: string[] = []; let cur = "";
  const src = breaks ? String(text || "").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n") : String(text || "").replace(/\s+/g, " ").trim();
  for (const ch of Array.from(src)) {
    if (ch === "\n") { out.push(cur); cur = ""; if (out.length === lines) { cur = "…"; break; } continue; }
    if (c.measureText(cur + ch).width > max && cur) { out.push(cur); cur = ch; if (out.length === lines) break; } else cur += ch;
  }
  if (out.length < lines && cur) out.push(cur);
  else if (out.length === lines && cur) { let t = out[lines - 1]; while (t && c.measureText(t + "…").width > max) t = t.slice(0, -1); out[lines - 1] = t + "…"; }
  return out;
}
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
async function profileCard(sp: CardSpec): Promise<Blob | null> {
  await cardFont(JSON.stringify(sp));
  const [face, logo] = await Promise.all([faceImg(sp.photo), loadImg("/icon-192.png", false)]);
  const W = 1200, P = 64, IN = 56; // 圖寬、外框到卡片、卡片內距
  const cv = document.createElement("canvas"); cv.width = W; cv.height = 1400;
  const m = cv.getContext("2d"); if (!m) return null;
  const X = P + IN, CW = W - 2 * X;
  // 先量高度：頭像區 → 自介 → 社群帳號 → 底下的片刻標記
  m.font = `40px ${FONT}`; const bio = wrapText(m, sp.bio, CW, 3, true);
  m.font = `600 32px ${FONT}`;
  const pills: { x: number; y: number; w: number; t: string }[] = []; let px = 0, py = 0;
  for (const so of sp.socials) { const t = `${so.name}  ${so.handle}`; const w = Math.min(CW, m.measureText(t).width + 56); if (px && px + w > CW) { px = 0; py += 84; } pills.push({ x: px, y: py, w, t }); px += w + 18; }
  const top = P + IN, avatar = 232;
  const bioY = top + avatar + 50, pillY = bioY + (bio.length ? bio.length * 56 + 24 : 0), footY = pillY + (pills.length ? py + 68 + 44 : 0);
  const H = footY + 150 + P;
  cv.height = H;
  const c = cv.getContext("2d")!;
  // 背景：深色，左上角帶一點頭像的顏色
  c.fillStyle = "#0b0b0d"; c.fillRect(0, 0, W, H);
  const glow = c.createRadialGradient(170, 120, 0, 170, 120, 900); glow.addColorStop(0, sp.color + "66"); glow.addColorStop(1, sp.color + "00");
  c.fillStyle = glow; c.fillRect(0, 0, W, H);
  rr(c, P, P, W - 2 * P, H - 2 * P, 52); c.fillStyle = "rgba(28,28,30,.94)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 2; c.stroke();
  // 頭像
  const ax = X + avatar / 2, ay = top + avatar / 2;
  c.beginPath(); c.arc(ax, ay, avatar / 2, 0, Math.PI * 2); c.fillStyle = sp.color; c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = sp.ink;
  c.font = sp.emoji ? `124px ${FONT}` : `700 108px ${FONT}`; c.fillText(sp.emoji || Array.from(sp.name)[0] || "?", ax, ay + (sp.emoji ? 8 : 4));
  drawFace(c, face, ax, ay, avatar / 2);
  // 暱稱和四個數字
  const tx = X + avatar + 52, tw = W - X - tx;
  c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#f2f2f7";
  let size = 68; c.font = `700 ${size}px ${FONT}`; while (c.measureText(sp.name).width > tw && size > 40) { size -= 2; c.font = `700 ${size}px ${FONT}`; }
  c.fillText(sp.name, tx, top + 74);
  const col = tw / sp.stats.length;
  sp.stats.forEach((st, i) => {
    c.fillStyle = "#f2f2f7"; c.font = `700 56px ${FONT}`; c.fillText(st.n >= 10000 ? `${(st.n / 10000).toFixed(st.n >= 100000 ? 0 : 1)} 萬` : String(st.n), tx + i * col, top + 158, col - 18);
    c.fillStyle = "#98989d"; c.font = `34px ${FONT}`; c.fillText(st.label, tx + i * col, top + 208);
  });
  // 自介
  c.fillStyle = "#f2f2f7"; c.font = `40px ${FONT}`; bio.forEach((l, i) => c.fillText(l, X, bioY + 42 + i * 56));
  // 社群帳號
  c.font = `600 32px ${FONT}`; c.textBaseline = "middle";
  for (const pl of pills) { rr(c, X + pl.x, pillY + pl.y, pl.w, 68, 34); c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 2.5; c.stroke(); c.fillStyle = "#c7c7cc"; c.fillText(pl.t, X + pl.x + 28, pillY + pl.y + 35, pl.w - 56); }
  // 底下：片刻的標記和個人頁的網址
  c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(X, footY, CW, 2);
  // 跟年度回顧、排行、貼文圖卡同一個標記：App 圖示＋「片刻」（圖示沒載到才只寫字）
  const LG = 64, lx = logo ? X + LG + 18 : X;
  if (logo) { c.save(); rr(c, X, footY + 24, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, X, footY + 24, LG, LG); c.restore(); }
  c.textBaseline = "alphabetic"; c.fillStyle = "#f2f2f7"; c.font = `700 40px ${FONT}`; c.fillText("片刻", lx, footY + 66);
  c.fillStyle = "#98989d"; c.font = `28px ${FONT}`; c.fillText(TAGLINE, lx, footY + 114); const tagEnd = lx + c.measureText(TAGLINE).width;
  // 右邊的「來追蹤我」後面的箭頭用畫的（字型的 › 在不同裝置上高低不一樣）
  c.textAlign = "right"; c.fillStyle = BRAND; c.font = `600 34px ${FONT}`; c.fillText(sp.cta || "來追蹤我", W - X - 30, footY + 66);
  c.strokeStyle = BRAND; c.lineWidth = 4.5; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(W - X - 14, footY + 42); c.lineTo(W - X - 3, footY + 54); c.lineTo(W - X - 14, footY + 66); c.stroke();
  c.fillStyle = "#98989d"; c.font = `30px ${FONT}`; c.fillText(sp.link.replace(/^https?:\/\//, ""), W - X, footY + 114, Math.min(CW * 0.6, W - X - tagEnd - 28)); // 不壓到左邊的標語
  return new Promise((res) => cv.toBlob((b) => res(b), "image/png"));
}
(g as any).__profileCard = profileCard; // 測試時直接叫得到
// ── 年度回顧圖：限時動態（1080×1920）和貼文（1080×1350）兩種尺寸，右下角有連到分享者個人頁的 QR Code ──
// 一樣在這台裝置上用 canvas 畫，不經過伺服器
type YearSpec = { name: string; color: string; ink: string; emoji: string; photo?: string; year: number; films: number; sub: string; top: { poster: string; s: number; title: string }[]; stats: { v: string; unit?: string; label: string }[]; months: number[]; link: string; scan: string };
/** 大頭貼：畫成圓的蓋在底色＋字上面（照片沒載到就不畫，留原本的頭像） */
function drawFace(c: CanvasRenderingContext2D, im: HTMLImageElement | null, cx: number, cy: number, r: number): void {
  if (!im) return;
  const side = Math.min(im.naturalWidth, im.naturalHeight);
  c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip();
  c.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, cx - r, cy - r, 2 * r, 2 * r);
  c.restore();
}
const faceImg = (u?: string): Promise<HTMLImageElement | null> => (u && /^https:\/\/i\.ibb\.co\//.test(u) ? loadImg(u.replace(/^https:\/\/i\.ibb\.co\//, API_BASE + "/img/"), true) : Promise.resolve(null)); // 經過自己網站的快取（見 worker.js 的 userImg）
function imgFrom(src: string, cors: boolean): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    const im = new Image(); if (cors) im.crossOrigin = "anonymous";
    const t = setTimeout(() => res(null), 8000);
    im.onload = () => { clearTimeout(t); res(im); }; im.onerror = () => { clearTimeout(t); res(null); };
    im.src = src;
  });
}
/** 載入要畫進畫布的圖。別的網站的圖（海報）：iPhone 的 Safari 如果先前在清單上用一般方式載過同一張，
 *  會拿那份「不能畫進畫布」的快取來用而失敗——所以網址後面加個記號當成另一張，並先整張抓下來再畫；抓不到再退回一般載法 */
// ── 產圖的進度視窗（使用者定的，2026-12）──
// 任何要畫圖的地方（年度回顧、前十、16 格、貼文圖卡、紀念票、個人頁圖卡）都跳一個有進度條的視窗、擋住後面的按鈕：
// 畫一張圖要先查海報、下載字型和圖片，可能好幾秒，沒有反應的話使用者會以為當機、一直重按。
// 0.3 秒內做完的（已經畫過、有快取）不跳。可以巢狀：App 那邊先開（查海報那一段），畫圖這一段接著同一條進度條跑完。
const prog = { depth: 0, el: null as HTMLElement | null, frac: 0, title: "", sub: "", base: 0, total: 0, done: 0, show: 0 as any, kill: 0 as any };
const progPaint = () => {
  if (!prog.el) return;
  const pct = Math.round(Math.max(0.03, Math.min(1, prog.frac)) * 100);
  (prog.el.querySelector(".pg-bar i") as HTMLElement).style.width = pct + "%";
  prog.el.querySelector(".pg-bar")!.setAttribute("aria-valuenow", String(pct));
  prog.el.querySelector("b")!.textContent = prog.title; prog.el.querySelector("p")!.textContent = prog.sub;
};
const progClose = () => { clearTimeout(prog.show); clearTimeout(prog.kill); if (prog.el) prog.el.remove(); prog.el = null; prog.depth = 0; };
function progBegin(title: string, sub = ""): void {
  if (prog.depth++ > 0) { if (prog.total === prog.done) { prog.base = prog.frac; prog.total = prog.done = 0; if (sub) { prog.sub = sub; progPaint(); } } return; } // 已經開著：接著跑，不另外開一個
  prog.frac = 0; prog.base = 0; prog.total = prog.done = 0; prog.title = title; prog.sub = sub;
  prog.show = setTimeout(() => {
    if (!prog.depth || prog.el) return;
    const el = document.createElement("div"); el.className = "dlg-wrap pg-dlg";
    el.innerHTML = '<div class="dlg-bg"></div><div class="dlg" role="alertdialog" aria-modal="true" aria-live="polite" aria-label="產生圖片中"><div class="dlg-tx"><b></b><p></p><div class="pg-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div></div></div>';
    document.body.appendChild(el); prog.el = el; progPaint();
  }, 300);
  prog.kill = setTimeout(progClose, 60e3); // 保險：再怎樣也不會卡著不關
}
/** 進度只會往前；frac 是 0～1 */
function progSet(frac: number, sub?: string): void { if (!prog.depth) return; prog.frac = Math.max(prog.frac, Math.min(1, frac)); if (sub !== undefined) prog.sub = sub; progPaint(); }
function progEnd(): void { if (prog.depth > 0 && --prog.depth === 0) progClose(); }
/** 畫圖這一段：圖片一張一張載好就往前（從目前的進度走到九成），最後轉檔 */
const progImg = (): void => { if (!prog.depth || !prog.total) return; progSet(prog.base + (0.92 - prog.base) * (0.1 + 0.9 * prog.done / prog.total), `讀取圖片 ${prog.done}/${prog.total}`); };
async function withProg<T>(title: string, job: () => Promise<T>): Promise<T> {
  progBegin(title, "準備中…");
  try { const r = await job(); progSet(1, "完成"); return r; } finally { progEnd(); }
}
g.ShareSheet.progBegin = progBegin; g.ShareSheet.progSet = progSet; g.ShareSheet.progEnd = progEnd;

/** 開眼、IMDb 的海報不准別的網站畫進畫布：改經過自己網站轉一手（worker.js 的 posterImg；規則跟 src/core.ts 的 cardImgOk 同一套） */
const cardSrc = (u: string): string => {
  const m = u.match(/^https:\/\/www\.atmovies\.com\.tw(\/photo\d*\/[\w-]{1,40}\/[\w.-]{1,80}\.(?:jpe?g|png|webp))$/i);
  if (m) return API_BASE + "/pimg/at" + m[1];
  const a = u.match(/^https:\/\/m\.media-amazon\.com(\/images\/[A-Z]\/[\w@.,-]{1,200}\.(?:jpe?g|png|webp))$/i);
  return a ? API_BASE + "/pimg/am" + a[1] : u;
};
async function loadImg(src: string, cors: boolean): Promise<HTMLImageElement | null> {
  if (!src) return null;
  prog.total++; progImg();
  try { return await loadImgRaw(src, cors); } finally { prog.done++; progImg(); }
}
async function loadImgRaw(src: string, cors: boolean): Promise<HTMLImageElement | null> {
  if (cors) src = cardSrc(src);
  if (!cors) return imgFrom(src, false);
  const u = src + (src.indexOf("?") >= 0 ? "&" : "?") + "cv=1";
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(u, { mode: "cors", credentials: "omit", signal: ctl.signal }); clearTimeout(t);
    if (r.ok) { const url = URL.createObjectURL(await r.blob()); const im = await imgFrom(url, false); if (im) return im; }
  } catch (_) {}
  return imgFrom(u, true);
}
/** 畫 QR Code（白底圓角、中間放片刻的圖示） */
function drawQr(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, logo: HTMLImageElement | null) {
  const m = qrMatrix(text); if (!m) return false;
  const pad = Math.round(size * 0.07), n = m.length, cell = (size - pad * 2) / n;
  rr(c, x, y, size, size, size * 0.1); c.fillStyle = "#fff"; c.fill();
  c.fillStyle = "#0b0b0d";
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) if (m[r][q]) c.fillRect(Math.floor(x + pad + q * cell), Math.floor(y + pad + r * cell), Math.ceil(cell), Math.ceil(cell));
  if (logo) {
    const L = Math.round(size * 0.2), lx = x + (size - L) / 2, ly = y + (size - L) / 2, b = Math.round(L * 0.09);
    rr(c, lx - b, ly - b, L + b * 2, L + b * 2, (L + b * 2) * 0.24); c.fillStyle = "#fff"; c.fill();
    c.save(); rr(c, lx, ly, L, L, L * 0.22); c.clip(); c.drawImage(logo, lx, ly, L, L); c.restore();
  }
  return true;
}
async function yearCard(sp: YearSpec, kind: "story" | "post", withPosters = true): Promise<Blob | null> {
  await cardFont(JSON.stringify(sp));
  const story = kind === "story", W = 1080, H = story ? 1920 : 1350;
  // 限時動態上下會被 IG 的帳號列、回覆列蓋住，內容收在中間
  const X = 72, CW = W - X * 2, T = story ? 226 : 60, B = H - (story ? 256 : 56);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const face = await faceImg(sp.photo);
  const [logo, ...posters] = await Promise.all([loadImg("/icon-192.png", false), ...sp.top.map((t) => loadImg(withPosters ? t.poster : "", true))]);
  c.fillStyle = "#0b0b0d"; c.fillRect(0, 0, W, H);
  let glow = c.createRadialGradient(160, T - 60, 0, 160, T - 60, 900); glow.addColorStop(0, sp.color + "70"); glow.addColorStop(1, sp.color + "00"); c.fillStyle = glow; c.fillRect(0, 0, W, H);
  glow = c.createRadialGradient(W, H, 0, W, H, 800); glow.addColorStop(0, "rgba(10,132,255,.2)"); glow.addColorStop(1, "rgba(10,132,255,0)"); c.fillStyle = glow; c.fillRect(0, 0, W, H);
  const gap = story ? 34 : 30;
  let y = T;
  // 頭像、暱稱、年份
  const av = 84; c.beginPath(); c.arc(X + av / 2, y + av / 2, av / 2, 0, Math.PI * 2); c.fillStyle = sp.color; c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = sp.ink; c.font = sp.emoji ? `42px ${FONT}` : `700 36px ${FONT}`; c.fillText(sp.emoji || Array.from(sp.name)[0] || "?", X + av / 2, y + av / 2 + 3);
  drawFace(c, face, X + av / 2, y + av / 2, av / 2);
  c.textAlign = "right"; c.font = `700 30px ${FONT}`; const yw = c.measureText(String(sp.year)).width + 52;
  rr(c, W - X - yw, y + 16, yw, 52, 26); c.strokeStyle = "rgba(10,132,255,.7)"; c.lineWidth = 2.5; c.stroke(); c.fillStyle = BRAND; c.fillText(String(sp.year), W - X - 26, y + 43);
  c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#f2f2f7"; c.font = `700 38px ${FONT}`; c.fillText(sp.name, X + av + 22, y + 38, CW - av - 22 - yw - 20);
  c.fillStyle = "#98989d"; c.font = `28px ${FONT}`; c.fillText("我的電影年度回顧", X + av + 22, y + 76);
  y += av + gap;
  // 最大的數字
  const big = story ? 200 : 160; c.fillStyle = "#f2f2f7"; c.font = `800 ${big}px ${FONT}`; const nt = String(sp.films); c.fillText(nt, X - 6, y + big * 0.8);
  const nx = X + c.measureText(nt).width + 22; c.font = `700 52px ${FONT}`; c.fillText("部電影", nx, y + big * 0.8 - 46);
  c.fillStyle = "#98989d"; c.font = `30px ${FONT}`; c.fillText(sp.sub, nx, y + big * 0.8, W - X - nx);
  y += big * 0.86 + gap;
  // 今年最愛：最多五張海報，左下角是分數
  if (sp.top.length) {
    c.fillStyle = "#98989d"; c.font = `600 28px ${FONT}`; c.fillText("今年最愛・我的評分", X, y + 26); y += 46;
    const g2 = 16, pw = (CW - g2 * 4) / 5, ph = pw * 1.5;
    sp.top.slice(0, 5).forEach((t, i) => {
      const px = X + i * (pw + g2), im = posters[i];
      c.save(); rr(c, px, y, pw, ph, 14); c.clip();
      if (im) { const sc = Math.max(pw / im.width, ph / im.height), dw = im.width * sc, dh = im.height * sc; c.drawImage(im, px + (pw - dw) / 2, y + (ph - dh) / 2, dw, dh); }
      else { c.fillStyle = "#2c2c2e"; c.fillRect(px, y, pw, ph); c.fillStyle = "#c7c7cc"; c.font = `600 24px ${FONT}`; wrapText(c, t.title, pw - 24, 4).forEach((l, k) => c.fillText(l, px + 12, y + 40 + k * 32)); }
      c.restore();
      if (t.s) { // 左下角：我給這部片的分數（寫成「10 分」，不然只有數字看不出是什麼）
        c.font = `800 26px ${FONT}`; const nw = c.measureText(String(t.s)).width; c.font = `600 20px ${FONT}`; const uw = c.measureText("分").width;
        rr(c, px + 10, y + ph - 48, nw + uw + 28, 38, 10); c.fillStyle = "rgba(0,0,0,.74)"; c.fill();
        c.fillStyle = "#30d158"; c.font = `800 26px ${FONT}`; c.fillText(String(t.s), px + 22, y + ph - 20); c.font = `600 20px ${FONT}`; c.fillText("分", px + 22 + nw + 4, y + ph - 21);
      }
    });
    y += ph + gap;
  }
  // 六格統計
  c.fillStyle = "#98989d"; c.font = `600 28px ${FONT}`; c.fillText("這一年", X, y + 26); y += 46;
  const cols = 3, g3 = 16, bw = (CW - g3 * (cols - 1)) / cols, bh = story ? 134 : 124;
  sp.stats.slice(0, 6).forEach((st, i) => {
    const bx = X + (i % cols) * (bw + g3), by = y + Math.floor(i / cols) * (bh + g3);
    rr(c, bx, by, bw, bh, 24); c.fillStyle = "rgba(28,28,30,.88)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 2; c.stroke();
    let fs = 52; c.font = `800 ${fs}px ${FONT}`; const uw = st.unit ? 34 : 0;
    while (c.measureText(st.v).width + uw > bw - 52 && fs > 30) { fs -= 2; c.font = `800 ${fs}px ${FONT}`; }
    c.fillStyle = "#f2f2f7"; c.fillText(st.v, bx + 26, by + 68);
    if (st.unit) { const vw = c.measureText(st.v).width; c.font = `600 28px ${FONT}`; c.fillText(st.unit, bx + 26 + vw + 6, by + 68); }
    c.fillStyle = "#98989d"; c.font = `26px ${FONT}`; c.fillText(st.label, bx + 26, by + bh - 24, bw - 52);
  });
  y += Math.ceil(Math.min(6, sp.stats.length) / cols) * (bh + g3) - g3 + gap;
  // 底下：片刻標記＋QR Code（連到分享者的個人頁）
  const qr = story ? 190 : 170, cap = 40, fy = B - qr - cap; // cap：QR Code 下面那行「掃描看我的片單」
  // 每月長條圖：只有限時動態、而且位置夠才畫
  const mx = Math.max(1, ...sp.months);
  if (story && fy - 34 - y >= 130) {
    const hh = Math.min(240, fy - 34 - y - 26);
    rr(c, X, y, CW, hh, 24); c.fillStyle = "rgba(28,28,30,.88)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.08)"; c.lineWidth = 2; c.stroke();
    const bx0 = X + 26, bwid = (CW - 52 - 11 * 12) / 12, top = y + 24, base = y + hh - 46, peak = sp.months.indexOf(mx);
    sp.months.forEach((v, i) => {
      const h2 = v ? Math.max(8, (v / mx) * (base - top)) : 6;
      c.fillStyle = !v ? "rgba(10,132,255,.2)" : i === peak ? BRAND : "rgba(10,132,255,.55)"; // 看最多的那個月最亮
      rr(c, bx0 + i * (bwid + 12), base - h2, bwid, h2, 5); c.fill();
      c.fillStyle = "#98989d"; c.font = `22px ${FONT}`; c.textAlign = "center"; c.fillText(String(i + 1), bx0 + i * (bwid + 12) + bwid / 2, base + 28);
    });
    c.textAlign = "left";
  }
  c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(X, fy - 26, CW, 2);
  const hasQr = drawQr(c, sp.link, W - X - qr, fy, qr, logo);
  // 左邊：片刻的圖示、名字、標語。跟右邊「QR Code＋下面那行字」整塊一樣高度置中，圖示和字放大到左右看起來一樣重
  const my = fy + (qr + cap) / 2, LG = story ? 104 : 96, NF = story ? 84 : 78;
  c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#f2f2f7"; c.font = `800 ${NF}px ${FONT}`;
  if (logo) { c.save(); rr(c, X, my - LG / 2 - 30, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, X, my - LG / 2 - 30, LG, LG); c.restore(); c.fillText("片刻", X + LG + 24, my - 26); } else c.fillText("片刻", X, my - 26);
  c.fillStyle = "#c7c7cc"; c.font = `500 36px ${FONT}`; c.fillText(TAGLINE, X, my + LG / 2 + 18);
  // 右邊：QR Code 正下方一行字，說明掃了會看到什麼（白字、粗一點，深色底上才看得清楚）
  if (hasQr) { c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#ffffff"; c.font = `700 ${story ? 27 : 24}px ${FONT}`; c.fillText(sp.scan, W - X - qr / 2, fy + qr + 34, qr); } // 不超過 QR Code 的寬度，右緣才會對齊
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); }
  catch (_) { return withPosters ? yearCard(sp, kind, false) : null; } // 海報讓畫布不能匯出（跨站圖片）就改成不放海報再畫一次
}
(g as any).__yearCard = yearCard;
// ── 年度前十分享圖：海報牆，每張標名次、片名、我的分數 ──
type TopSpec = { name: string; color: string; ink: string; emoji: string; photo?: string; year: number; head: string; items: { poster: string; s: number; title: string }[]; link: string; scan: string };
async function topCard(sp: TopSpec, kind: "story" | "post", withPosters = true): Promise<Blob | null> {
  await cardFont(JSON.stringify(sp));
  const story = kind === "story", W = 1080, H = story ? 1920 : 1350;
  const X = 72, CW = W - X * 2, T = story ? 226 : 60, B = H - (story ? 256 : 56);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const face = await faceImg(sp.photo);
  const [logo, ...posters] = await Promise.all([loadImg("/icon-192.png", false), ...sp.items.map((t) => loadImg(withPosters ? t.poster : "", true))]);
  c.fillStyle = "#0b0b0d"; c.fillRect(0, 0, W, H);
  let glow = c.createRadialGradient(160, T - 60, 0, 160, T - 60, 900); glow.addColorStop(0, sp.color + "70"); glow.addColorStop(1, sp.color + "00"); c.fillStyle = glow; c.fillRect(0, 0, W, H);
  glow = c.createRadialGradient(W, H, 0, W, H, 800); glow.addColorStop(0, "rgba(10,132,255,.2)"); glow.addColorStop(1, "rgba(10,132,255,0)"); c.fillStyle = glow; c.fillRect(0, 0, W, H);
  // 頭像、暱稱、年份（跟年度回顧同一個頁首）
  let y = T;
  const av = 84; c.beginPath(); c.arc(X + av / 2, y + av / 2, av / 2, 0, Math.PI * 2); c.fillStyle = sp.color; c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = sp.ink; c.font = sp.emoji ? `42px ${FONT}` : `700 36px ${FONT}`; c.fillText(sp.emoji || Array.from(sp.name)[0] || "?", X + av / 2, y + av / 2 + 3);
  drawFace(c, face, X + av / 2, y + av / 2, av / 2);
  c.textAlign = "right"; c.font = `700 30px ${FONT}`; const yw = c.measureText(String(sp.year)).width + 52;
  rr(c, W - X - yw, y + 16, yw, 52, 26); c.strokeStyle = "rgba(10,132,255,.7)"; c.lineWidth = 2.5; c.stroke(); c.fillStyle = BRAND; c.fillText(String(sp.year), W - X - 26, y + 43);
  c.textAlign = "left"; c.textBaseline = "alphabetic"; c.fillStyle = "#f2f2f7"; c.font = `700 38px ${FONT}`; c.fillText(sp.name, X + av + 22, y + 38, CW - av - 22 - yw - 20);
  c.fillStyle = "#98989d"; c.font = `28px ${FONT}`; c.fillText("我排的名次・我的評分", X + av + 22, y + 76);
  y += av + (story ? 40 : 28);
  c.fillStyle = "#f2f2f7"; c.font = `800 ${story ? 84 : 72}px ${FONT}`; c.fillText(sp.head, X - 3, y + (story ? 76 : 64));
  y += (story ? 76 : 64) + (story ? 44 : 30);
  const qr = story ? 190 : 170, cap = 40, fy = B - qr - cap;
  // 一格：海報（沒有就灰底寫片名）、左上名次、左下分數、下面片名（最多兩行）
  const cell = (i: number, px: number, py: number, pw: number, big: boolean) => {
    const t = sp.items[i], im = posters[i], ph = pw * 1.5, r = big ? 18 : 12;
    c.save(); rr(c, px, py, pw, ph, r); c.clip();
    if (im) { const sc = Math.max(pw / im.width, ph / im.height), dw = im.width * sc, dh = im.height * sc; c.drawImage(im, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh); }
    else { c.fillStyle = "#2c2c2e"; c.fillRect(px, py, pw, ph); c.fillStyle = "#c7c7cc"; const f = big ? 28 : 20; c.font = `600 ${f}px ${FONT}`; wrapText(c, t.title, pw - 20, 5).forEach((l, k) => c.fillText(l, px + 10, py + (big ? 92 : 62) + k * (f + 8))); }
    c.restore();
    const bs = big ? 56 : 38; // 名次：第一名金色，其餘深色底白字
    rr(c, px + 8, py + 8, bs, bs, bs * 0.3); c.fillStyle = i === 0 ? "#ffd60a" : "rgba(0,0,0,.78)"; c.fill();
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = i === 0 ? "#1c1c1e" : "#ffffff"; c.font = `800 ${big ? 32 : 22}px ${FONT}`; c.fillText(String(i + 1), px + 8 + bs / 2, py + 8 + bs / 2 + 1);
    c.textAlign = "left"; c.textBaseline = "alphabetic";
    if (t.s) {
      const nf = big ? 28 : 20, uf = big ? 20 : 15, bh = big ? 40 : 28;
      c.font = `800 ${nf}px ${FONT}`; const nw = c.measureText(String(t.s)).width; c.font = `600 ${uf}px ${FONT}`; const uw = c.measureText("分").width;
      rr(c, px + 8, py + ph - bh - 8, nw + uw + (big ? 26 : 18), bh, 8); c.fillStyle = "rgba(0,0,0,.74)"; c.fill();
      c.fillStyle = "#30d158"; c.font = `800 ${nf}px ${FONT}`; c.fillText(String(t.s), px + 8 + (big ? 11 : 8), py + ph - 8 - (big ? 11 : 8)); c.font = `600 ${uf}px ${FONT}`; c.fillText("分", px + 8 + (big ? 11 : 8) + nw + 3, py + ph - 8 - (big ? 12 : 9));
    }
    const tf = big ? 28 : 20, lines = wrapText(c, (c.font = `600 ${tf}px ${FONT}`, t.title), pw, 2);
    c.fillStyle = "#f2f2f7"; c.font = `600 ${tf}px ${FONT}`; lines.forEach((l, k) => c.fillText(l, px, py + ph + tf + 10 + k * (tf + 6), pw));
    return ph + 10 + 2 * (tf + 6) + 6;
  };
  const n = sp.items.length;
  if (story) {
    // 限時動態：前三名一排大的，其餘一排小的（最多七張）
    const g1 = 24, bw = (CW - g1 * 2) / 3, nb = Math.min(3, n);
    let hh = 0; for (let i = 0; i < nb; i++) hh = cell(i, X + i * (bw + g1), y, bw, true);
    y += hh + 30;
    if (n > 3) { const g2 = 12, sw = (CW - g2 * 6) / 7; for (let i = 3; i < n; i++) cell(i, X + (i - 3) * (sw + g2), y, sw, false); }
  } else {
    // 貼文：一排五張，兩排
    const g2 = 16, pw = (CW - g2 * 4) / 5;
    let hh = 0; for (let i = 0; i < n; i++) { if (i === 5) y += hh + 14; hh = cell(i, X + (i % 5) * (pw + g2), y, pw, false); }
  }
  c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(X, fy - 26, CW, 2);
  const hasQr = drawQr(c, sp.link, W - X - qr, fy, qr, logo);
  const my = fy + (qr + cap) / 2, LG = story ? 104 : 96, NF = story ? 84 : 78;
  c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#f2f2f7"; c.font = `800 ${NF}px ${FONT}`;
  if (logo) { c.save(); rr(c, X, my - LG / 2 - 30, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, X, my - LG / 2 - 30, LG, LG); c.restore(); c.fillText("片刻", X + LG + 24, my - 26); } else c.fillText("片刻", X, my - 26);
  c.fillStyle = "#c7c7cc"; c.font = `500 36px ${FONT}`; c.fillText(TAGLINE, X, my + LG / 2 + 18);
  if (hasQr) { c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#ffffff"; c.font = `700 ${story ? 27 : 24}px ${FONT}`; c.fillText(sp.scan, W - X - qr / 2, fy + qr + 34, qr); }
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); }
  catch (_) { return withPosters ? topCard(sp, kind, false) : null; }
}

// ── 年度 16 格：4×4 的海報，每格下面寫題目（沒填的格子畫淡色底、題目照寫；有片沒海報的寫片名）──
type GridSpec = { name: string; color: string; ink: string; emoji: string; photo?: string; year: number; head: string; cells: { t: string; title: string; poster: string }[]; link: string; scan: string };
async function gridCard(sp: GridSpec, kind: "story" | "post", withPosters = true): Promise<Blob | null> {
  await cardFont(JSON.stringify(sp));
  const story = kind === "story", W = 1080, H = story ? 1920 : 1350;
  const X = 72, CW = W - X * 2, T = story ? 226 : 56, B = H - (story ? 256 : 52);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const face = await faceImg(sp.photo);
  const [logo, ...posters] = await Promise.all([loadImg("/icon-192.png", false), ...sp.cells.map((t) => loadImg(withPosters && t.title ? t.poster : "", true))]);
  c.fillStyle = "#0b0b0d"; c.fillRect(0, 0, W, H);
  let glow = c.createRadialGradient(160, T - 60, 0, 160, T - 60, 900); glow.addColorStop(0, sp.color + "70"); glow.addColorStop(1, sp.color + "00"); c.fillStyle = glow; c.fillRect(0, 0, W, H);
  glow = c.createRadialGradient(W, H, 0, W, H, 800); glow.addColorStop(0, "rgba(10,132,255,.2)"); glow.addColorStop(1, "rgba(10,132,255,0)"); c.fillStyle = glow; c.fillRect(0, 0, W, H);
  // 頁首：頭像、暱稱、年份（跟年度前十同一個），下面是大標題
  let y = T;
  const av = story ? 76 : 60; c.beginPath(); c.arc(X + av / 2, y + av / 2, av / 2, 0, Math.PI * 2); c.fillStyle = sp.color; c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = sp.ink; c.font = sp.emoji ? `${story ? 42 : 34}px ${FONT}` : `700 ${story ? 36 : 30}px ${FONT}`; c.fillText(sp.emoji || Array.from(sp.name)[0] || "?", X + av / 2, y + av / 2 + 3);
  drawFace(c, face, X + av / 2, y + av / 2, av / 2);
  c.textAlign = "right"; c.font = `700 ${story ? 30 : 26}px ${FONT}`; const yw = c.measureText(String(sp.year)).width + 48, yh = story ? 52 : 46;
  rr(c, W - X - yw, y + (av - yh) / 2, yw, yh, yh / 2); c.strokeStyle = "rgba(10,132,255,.7)"; c.lineWidth = 2.5; c.stroke(); c.fillStyle = BRAND; c.fillText(String(sp.year), W - X - 26, y + av / 2 + 2);
  c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#f2f2f7"; c.font = `700 ${story ? 36 : 30}px ${FONT}`; c.fillText(sp.name, X + av + 22, y + av / 2, CW - av - 22 - yw - 20);
  c.textBaseline = "alphabetic";
  y += av + (story ? 28 : 16);
  const HF = story ? 68 : 52;
  c.fillStyle = "#f2f2f7"; c.font = `800 ${HF}px ${FONT}`; c.fillText(sp.head, X - 3, y + HF * 0.86, CW);
  y += HF + (story ? 30 : 18);
  const lay: string = (sp as any).lay || "b", ov = lay !== "a"; // 預設 b：題目壓在海報下緣（漸層黑底）、海報整張不裁（使用者選的）；a 題目寫在海報下面、c 裁成 3:4 留著比較用
  const qr = ov ? (story ? 150 : 110) : story ? 170 : 120, cap = ov ? (story ? 32 : 26) : story ? 38 : 30, fy = B - qr - cap;
  // 格子：4 欄 4 列，格子照海報的 2:3 畫、整張海報放得下（不裁），題目寫在格子下面；高度不夠就整組縮小、置中
  const gy = story ? 14 : 10, LF = story ? 24 : 20, LH = ov ? 0 : LF + 10, gx = story ? 22 : 18, PR = lay === "c" ? 4 / 3 : 1.5;
  const ph = Math.floor(Math.min(((CW - gx * 3) / 4) * PR, (fy - (story ? 34 : 24) - y - gy * 3) / 4 - LH)), pw = Math.floor(ph / PR);
  const GX = Math.round((W - (pw * 4 + gx * 3)) / 2);
  for (let i = 0; i < 16; i++) {
    const t = sp.cells[i] || { t: "", title: "", poster: "" }, im = posters[i];
    const px = GX + (i % 4) * (pw + gx), py = y + Math.floor(i / 4) * (ph + LH + gy);
    c.save(); rr(c, px, py, pw, ph, 10); c.clip();
    if (im) { c.fillStyle = "#1c1c1e"; c.fillRect(px, py, pw, ph); const sc = (lay === "c" ? Math.max : Math.min)(pw / im.width, ph / im.height), dw = im.width * sc, dh = im.height * sc; c.drawImage(im, px + (pw - dw) / 2, py + (ph - dh) * (lay === "c" ? 0.3 : 0.5), dw, dh); }
    else if (t.title) {
      c.fillStyle = "#2c2c2e"; c.fillRect(px, py, pw, ph);
      const f = story ? 22 : 18; c.fillStyle = "#e5e5ea"; c.font = `600 ${f}px ${FONT}`; c.textAlign = "center";
      const ls = wrapText(c, t.title, pw - 24, 3), lh = f + 8, top = py + (ph - ls.length * lh) / 2 + f * 0.85;
      ls.forEach((l, k) => c.fillText(l, px + pw / 2, top + k * lh)); c.textAlign = "left";
    } else { c.fillStyle = "rgba(255,255,255,.07)"; c.fillRect(px, py, pw, ph); }
    if (ov && (im || t.title)) { const gh = LF * 3, gd = c.createLinearGradient(0, py + ph - gh, 0, py + ph); gd.addColorStop(0, "rgba(0,0,0,0)"); gd.addColorStop(0.45, "rgba(0,0,0,.62)"); gd.addColorStop(1, "rgba(0,0,0,.88)"); c.fillStyle = gd; c.fillRect(px, py + ph - gh, pw, gh); }
    c.restore();
    c.textAlign = "center"; c.fillStyle = t.title ? "#ffffff" : "#8e8e93"; c.font = `700 ${LF}px ${FONT}`;
    if (ov) { if (t.title) { c.shadowColor = "rgba(0,0,0,.9)"; c.shadowBlur = 6; } c.fillText(t.t, px + pw / 2, t.title ? py + ph - LF * 0.55 : py + ph / 2 + LF * 0.35, pw - 10); c.shadowColor = "transparent"; c.shadowBlur = 0; } else c.fillText(t.t, px + pw / 2, py + ph + LF + 4, pw + gx - 4);
    c.textAlign = "left";
  }
  c.fillStyle = "rgba(255,255,255,.12)"; c.fillRect(X, fy - (story ? 20 : 14), CW, 2);
  const hasQr = drawQr(c, sp.link, W - X - qr, fy, qr, logo);
  const my = fy + (qr + cap) / 2, LG = ov ? (story ? 80 : 56) : story ? 96 : 64, NF = ov ? (story ? 64 : 46) : story ? 76 : 52;
  c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#f2f2f7"; c.font = `800 ${NF}px ${FONT}`;
  if (logo) { c.save(); rr(c, X, my - LG / 2 - (story ? 30 : 22), LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, X, my - LG / 2 - (story ? 30 : 22), LG, LG); c.restore(); c.fillText("片刻", X + LG + (story ? 24 : 18), my - (story ? 26 : 20)); } else c.fillText("片刻", X, my - 26);
  c.fillStyle = "#c7c7cc"; c.font = `500 ${story ? 34 : 26}px ${FONT}`; c.fillText(TAGLINE, X, my + LG / 2 + (story ? 18 : 12));
  if (hasQr) { c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#ffffff"; c.font = `700 ${story ? 26 : 20}px ${FONT}`; c.fillText(sp.scan, W - X - qr / 2, fy + qr + (story ? 32 : 26), qr + 20); }
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); }
  catch (_) { return withPosters ? gridCard(sp, kind, false) : null; }
}

// ── 短評分享圖（限時動態 1080×1920）：參考 IG／Threads 把留言分享到限動——模糊的海報當背景，中間一張短評卡，下面是片刻標記＋QR Code ──
type NoteSpec = { name: string; color: string; ink: string; emoji: string; photo?: string; s: number; text: string; title: string; sub: string; poster: string; link: string; scan: string; dark?: boolean; up?: { name: string; color: string; ink: string; emoji: string; photo?: string; s: number; text: string } };
async function noteCard(sp: NoteSpec, withPoster = true): Promise<Blob | null> {
  await cardFont(JSON.stringify(sp));
  const W = 1080, H = 1920, T = 226, B = H - 256; // 上下留給 IG 的帳號列、回覆列
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const [logo, poster, face, upFace] = await Promise.all([loadImg("/icon-192.png", false), loadImg(withPoster ? sp.poster : "", true), faceImg(sp.photo), faceImg(sp.up && sp.up.photo)]);
  // 背景：海報縮成很小再放大＝模糊（Safari 的畫布不支援 filter），再蓋一層暗色
  c.fillStyle = "#0b0b0d"; c.fillRect(0, 0, W, H);
  if (poster) {
    const sm = document.createElement("canvas"); sm.width = 18; sm.height = 32; const s2 = sm.getContext("2d")!;
    const sc = Math.max(18 / poster.width, 32 / poster.height); s2.drawImage(poster, (18 - poster.width * sc) / 2, (32 - poster.height * sc) / 2, poster.width * sc, poster.height * sc);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(sm, -60, -60, W + 120, H + 120);
  }
  const shade = c.createLinearGradient(0, 0, 0, H); shade.addColorStop(0, "rgba(0,0,0,.35)"); shade.addColorStop(1, "rgba(0,0,0,.6)"); c.fillStyle = shade; c.fillRect(0, 0, W, H);
  // 版面由上到下：大張海報 → 片名、年份 → 貼文卡（頭像、暱稱、分數、內容）→ 片刻標記＋QR Code。
  // 先量貼文卡的高度，剩下的空間都給海報（字少海報就大；字多也至少留一張看得清楚的）
  const dark = !!sp.dark, X = 84, CW = W - X * 2, IN = 52, TX = X + IN, TW = CW - IN * 2;
  const fg = dark ? "#f2f2f7" : "#1c1c1e";
  const n = Array.from(sp.text).length, fs = n <= 18 ? 62 : n <= 40 ? 52 : n <= 80 ? 44 : n <= 140 ? 39 : n <= 200 ? 34 : 30, lh = Math.round(fs * 1.45);
  // 分享留言：上面是它回的那則貼文（最多三行），一條線接到下面的留言，像 Threads 的串接。兩則的頭像、字的大小、排法都一樣
  const up = sp.up, uav = 72, UX = TX + uav + 24, UW = TW - uav - 24, GAP = 40;
  const ufs = n <= 18 ? 46 : n <= 60 ? 42 : n <= 140 ? 38 : 30, // 長的（最多 280 字）字縮小、行數放寬，才放得完
     ulh = Math.round(ufs * 1.45);
  c.font = `600 ${ufs}px ${FONT}`; const ul = up ? wrapText(c, up.text, UW, 3) : [], rl = up ? wrapText(c, sp.text, UW, n > 140 ? 12 : 7) : [];
  const blockH = (k: number) => Math.max(uav, 50 + k * ulh);
  c.font = `600 ${fs}px ${FONT}`; const lines = wrapText(c, sp.text, TW, n > 140 ? 13 : 9);
  c.font = `800 54px ${FONT}`; const tl = wrapText(c, sp.title, W - X * 2, 2);
  const av = 80, G = 44;
  const cardH = up ? IN + blockH(ul.length) + GAP + blockH(rl.length) + IN - 6 : IN + av + (lines.length ? 34 + lines.length * lh - 8 : 0) + IN;
  const titleH = tl.length * 66 + (sp.sub ? 46 : 0);
  const qr = 170, footH = qr + 38;
  const room = B - T - cardH - titleH - footH - G * 3 + 10;
  const ph = poster ? Math.max(300, Math.min(700, room)) : 0, pw = Math.round(ph * 2 / 3);
  const total = (ph ? ph + 34 : 0) + titleH + G + cardH + G + footH;
  let y = Math.max(T - 40, Math.round(T + (B - T - total) / 2));
  // 海報：大張、圓角、陰影，外面一圈很淡的白邊讓它從背景浮出來
  if (poster) {
    const px = (W - pw) / 2;
    c.save(); c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 70; c.shadowOffsetY = 26; rr(c, px, y, pw, ph, 30); c.fillStyle = "#111"; c.fill(); c.restore();
    c.save(); rr(c, px, y, pw, ph, 30); c.clip();
    const sc = Math.max(pw / poster.width, ph / poster.height); c.drawImage(poster, px + (pw - poster.width * sc) / 2, y + (ph - poster.height * sc) / 2, poster.width * sc, poster.height * sc);
    c.restore();
    c.save(); rr(c, px + 1.5, y + 1.5, pw - 3, ph - 3, 29); c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = 3; c.stroke(); c.restore();
    y += ph + 34;
  }
  // 片名、年份（置中，直接寫在背景上）
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 18; c.shadowOffsetY = 3;
  c.fillStyle = "#ffffff"; c.font = `800 54px ${FONT}`; tl.forEach((l, i) => c.fillText(l, W / 2, y + 52 + i * 66));
  if (sp.sub) { c.fillStyle = "rgba(255,255,255,.8)"; c.font = `500 32px ${FONT}`; c.fillText(sp.sub, W / 2, y + tl.length * 66 + 36, W - X * 2); }
  c.restore();
  y += titleH + G;
  // 貼文卡
  const top = y;
  c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 60; c.shadowOffsetY = 20;
  rr(c, X, top, CW, cardH, 44); c.fillStyle = dark ? "rgba(28,28,30,.94)" : "rgba(255,255,255,.96)"; c.fill(); c.restore();
  y = top + IN;
  if (up) {
    const cx = TX + uav / 2;
    const block = (who: { name: string; color: string; ink: string; emoji: string; photo?: string; s: number }, ls: string[], y0: number) => {
      c.beginPath(); c.arc(cx, y0 + uav / 2, uav / 2, 0, Math.PI * 2); c.fillStyle = who.color; c.fill();
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = who.ink; c.font = who.emoji ? `40px ${FONT}` : `700 34px ${FONT}`; c.fillText(who.emoji || Array.from(who.name)[0] || "?", cx, y0 + uav / 2 + 3);
      drawFace(c, who === sp ? face : upFace, cx, y0 + uav / 2, uav / 2);
      c.textAlign = "left"; c.fillStyle = fg; c.font = `700 34px ${FONT}`;
      let nm = who.name; const room = UW - (who.s ? 130 : 0);
      if (c.measureText(nm).width > room) { while (nm && c.measureText(nm + "…").width > room) nm = nm.slice(0, -1); nm += "…"; }
      c.fillText(nm, UX, y0 + 20);
      if (who.s) { const col = who.s >= 7 ? SCORE_COL[0] : who.s >= 4 ? SCORE_COL[1] : SCORE_COL[2]; const w0 = c.measureText(nm).width; c.fillStyle = col; c.font = `700 30px ${FONT}`; c.fillText(`${who.s} / 10`, UX + w0 + 18, y0 + 21); }
      c.textBaseline = "alphabetic"; c.fillStyle = fg; c.font = `600 ${ufs}px ${FONT}`;
      ls.forEach((l, i) => c.fillText(l, UX, y0 + 50 + ufs + i * ulh - 2));
    };
    const h1 = blockH(ul.length);
    block(up, ul, y);
    // 串接線：從貼文的頭像下面接到留言的頭像上面
    c.strokeStyle = dark ? "rgba(255,255,255,.2)" : "rgba(0,0,0,.16)"; c.lineWidth = 4; c.lineCap = "round";
    c.beginPath(); c.moveTo(cx, y + uav + 12); c.lineTo(cx, y + h1 + GAP - 12); c.stroke();
    block(sp, rl, y + h1 + GAP);
  } else {
  // 頭像、暱稱、分數
  c.beginPath(); c.arc(TX + av / 2, y + av / 2, av / 2, 0, Math.PI * 2); c.fillStyle = sp.color; c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = sp.ink; c.font = sp.emoji ? `44px ${FONT}` : `700 38px ${FONT}`; c.fillText(sp.emoji || Array.from(sp.name)[0] || "?", TX + av / 2, y + av / 2 + 3);
  drawFace(c, face, TX + av / 2, y + av / 2, av / 2);
  let sw = 0;
  if (sp.s) {
    // 分數：有底色的膠囊（跟 App 裡的分數標籤同一組顏色）。圖卡會傳到 App 外面，寫成「9 / 10」看的人才知道滿分是幾分
    const col = sp.s >= 7 ? SCORE_COL[0] : sp.s >= 4 ? SCORE_COL[1] : SCORE_COL[2];
    c.font = `800 46px ${FONT}`; const nw = c.measureText(String(sp.s)).width; c.font = `600 28px ${FONT}`; const uw = c.measureText(" / 10").width;
    sw = nw + uw + 52; const bx = TX + TW - sw, bh = 68, by = y + (av - bh) / 2;
    c.save(); c.globalAlpha = dark ? 0.24 : 0.14; rr(c, bx, by, sw, bh, bh / 2); c.fillStyle = col; c.fill(); c.restore();
    c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = col;
    c.font = `800 46px ${FONT}`; c.fillText(String(sp.s), bx + 26, by + bh / 2 + 2);
    c.font = `600 28px ${FONT}`; c.fillText(" / 10", bx + 26 + nw, by + bh / 2 + 4);
  }
  c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = fg; c.font = `700 38px ${FONT}`; c.fillText(sp.name, TX + av + 22, y + av / 2, TW - av - 22 - sw - 20);
  y += av + 34;
  // 貼文內容
  c.textBaseline = "alphabetic"; c.fillStyle = fg; c.font = `600 ${fs}px ${FONT}`;
  lines.forEach((l, i) => c.fillText(l, TX, y + fs + i * lh - (lh - fs) / 2));
  }
  // 卡片下面：左邊片刻標記，右邊 QR Code
  const fy = top + cardH + G;
  const hasQr = drawQr(c, sp.link, W - X - qr, fy, qr, logo);
  const LG = 84, my = fy + qr - LG / 2 + 22 - 8; // 左邊跟右邊對齊底部：標記貼齊 QR Code 的下緣，下面那行字跟「掃描看這部片」同一條基線
  c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#ffffff"; c.font = `800 66px ${FONT}`;
  if (logo) { c.save(); rr(c, X, my - LG / 2 - 22, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, X, my - LG / 2 - 22, LG, LG); c.restore(); c.fillText("片刻", X + LG + 20, my - 22); } else c.fillText("片刻", X, my - 22);
  c.fillStyle = "rgba(255,255,255,.82)"; c.font = `500 30px ${FONT}`; c.textBaseline = "alphabetic"; c.fillText(TAGLINE, X, fy + qr + 34);
  if (hasQr) { c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#ffffff"; c.font = `700 25px ${FONT}`; c.fillText(sp.scan, W - X - qr / 2, fy + qr + 34, qr); }
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); }
  catch (_) { return withPoster ? noteCard(sp, false) : null; } // 海報讓畫布不能匯出就不放海報再畫一次
}
(g as any).__noteCard = noteCard;
/** 電影圖卡：海報、片名，加一塊空白的卡片留給使用者到限時動態自己寫字（使用者定的，2026-12）。
 *  不放暱稱、頭像、分數：只有電影資訊和片刻標記。layout：stack＝海報在上、片名在下；side＝海報在左、片名在右（海報比較大） */
type MovieSpec = { title: string; sub: string; info?: string; poster: string; link: string; scan: string; dark?: boolean; ch?: number; name?: string; color?: string; ink?: string; emoji?: string; photo?: string; grid?: boolean; text?: string };
async function movieCard(sp: MovieSpec, kind: "story" | "post", layout: "stack" | "side" | "full" | "fullt" = "side", withPoster = true): Promise<Blob | null> {
  if (layout === "full" || layout === "fullt") return movieCardFull(sp, kind, layout === "fullt", withPoster);
  await cardFont(JSON.stringify(sp));
  const story = kind === "story";
  const W = 1080, H = story ? 1920 : 1350, T = story ? 226 : 64, B = H - (story ? 256 : 64); // 限時動態上下留給 IG 的帳號列、回覆列
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const [logo, poster] = await Promise.all([loadImg("/icon-192.png", false), loadImg(withPoster ? sp.poster : "", true)]);
  c.fillStyle = "#0b0b0d"; c.fillRect(0, 0, W, H);
  if (poster) {
    const sm = document.createElement("canvas"); sm.width = 18; sm.height = 32; const s2 = sm.getContext("2d")!;
    const sc = Math.max(18 / poster.width, 32 / poster.height); s2.drawImage(poster, (18 - poster.width * sc) / 2, (32 - poster.height * sc) / 2, poster.width * sc, poster.height * sc);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(sm, -60, -60, W + 120, H + 120);
  }
  const shade = c.createLinearGradient(0, 0, 0, H); shade.addColorStop(0, "rgba(0,0,0,.35)"); shade.addColorStop(1, "rgba(0,0,0,.6)"); c.fillStyle = shade; c.fillRect(0, 0, W, H);
  const X = 84, CW = W - X * 2, G = 44, qr = 170, footH = qr + 38;
  const cardH = sp.ch || Math.round(H / 3); // 空白卡片的高度
  const side = layout === "side" && !!poster;
  const drawPoster = (px: number, py: number, pw: number, ph: number) => {
    c.save(); c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = 70; c.shadowOffsetY = 26; rr(c, px, py, pw, ph, 30); c.fillStyle = "#111"; c.fill(); c.restore();
    c.save(); rr(c, px, py, pw, ph, 30); c.clip();
    const sc = Math.max(pw / poster!.width, ph / poster!.height); c.drawImage(poster!, px + (pw - poster!.width * sc) / 2, py + (ph - poster!.height * sc) / 2, poster!.width * sc, poster!.height * sc);
    c.restore();
    c.save(); rr(c, px + 1.5, py + 1.5, pw - 3, ph - 3, 29); c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = 3; c.stroke(); c.restore();
  };
  let y: number;
  if (side) {
    // 海報在左、片名在右：海報可以比較大，片名跟海報垂直置中
    const ph = Math.min(Math.round(B - T - cardH - footH - G * 2), 780), pw = Math.round(ph * 2 / 3), tx = X + pw + 44, tw = W - X - tx;
    const total = ph + G + cardH + G + footH; y = Math.round(T + (B - T - total) / 2);
    drawPoster(X, y, pw, ph);
    c.font = `800 60px ${FONT}`; const tl = wrapText(c, sp.title, tw, 3);
    const lines: [string, string, string, number][] = [...tl.map((l): [string, string, string, number] => [l, `800 60px ${FONT}`, "#ffffff", 76]), ...(sp.sub ? [[sp.sub, `500 32px ${FONT}`, "rgba(255,255,255,.8)", 50] as [string, string, string, number]] : []), ...(sp.info ? [[sp.info, `500 32px ${FONT}`, "rgba(255,255,255,.8)", 50] as [string, string, string, number]] : [])];
    const th = lines.reduce((n, l) => n + l[3], 0); let ty = y + (ph - th) / 2;
    c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 18; c.shadowOffsetY = 3; c.textAlign = "left"; c.textBaseline = "middle";
    for (const [t, f, col, lh] of lines) { c.font = f; c.fillStyle = col; c.fillText(t, tx, ty + lh / 2, tw); ty += lh; }
    c.restore();
    y += ph + G;
  } else {
    c.font = `800 54px ${FONT}`; const tl = wrapText(c, sp.title, W - X * 2, 2);
    const titleH = tl.length * 66 + (sp.sub ? 46 : 0);
    const room = B - T - cardH - titleH - footH - G * 3;
    const ph = poster ? Math.max(240, Math.min(820, room - 34)) : 0, pw = Math.round(ph * 2 / 3);
    const total = (ph ? ph + 34 : 0) + titleH + G + cardH + G + footH; y = Math.max(T - 40, Math.round(T + (B - T - total) / 2));
    if (poster) { drawPoster((W - pw) / 2, y, pw, ph); y += ph + 34; }
    c.textAlign = "center"; c.textBaseline = "alphabetic";
    c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 18; c.shadowOffsetY = 3;
    c.fillStyle = "#ffffff"; c.font = `800 54px ${FONT}`; tl.forEach((l, i) => c.fillText(l, W / 2, y + 52 + i * 66));
    if (sp.sub) { c.fillStyle = "rgba(255,255,255,.8)"; c.font = `500 32px ${FONT}`; c.fillText(sp.sub, W / 2, y + tl.length * 66 + 36, W - X * 2); }
    c.restore();
    y += titleH + G;
  }
  // 空白卡片：什麼都不寫，留給使用者自己打字
  const top = y;
  c.save(); c.shadowColor = "rgba(0,0,0,.35)"; c.shadowBlur = 60; c.shadowOffsetY = 20;
  rr(c, X, top, CW, cardH, 44); c.fillStyle = sp.dark ? "rgba(28,28,30,.94)" : "rgba(255,255,255,.96)"; c.fill(); c.restore();
  const fy = top + cardH + G;
  const hasQr = drawQr(c, sp.link, W - X - qr, fy, qr, logo);
  const LG = 84, my = fy + qr - LG / 2 + 22 - 8;
  c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "#ffffff"; c.font = `800 66px ${FONT}`;
  if (logo) { c.save(); rr(c, X, my - LG / 2 - 22, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, X, my - LG / 2 - 22, LG, LG); c.restore(); c.fillText("片刻", X + LG + 20, my - 22); } else c.fillText("片刻", X, my - 22);
  c.fillStyle = "rgba(255,255,255,.82)"; c.font = `500 30px ${FONT}`; c.textBaseline = "alphabetic"; c.fillText(TAGLINE, X, fy + qr + 34);
  if (hasQr) { c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = "#ffffff"; c.font = `700 25px ${FONT}`; c.fillText(sp.scan, W - X - qr / 2, fy + qr + 34, qr); }
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); }
  catch (_) { return withPoster ? movieCard(sp, kind, layout, false) : null; }
}
/** 滿版海報的電影圖卡（使用者畫的草圖，2026-12）：海報照寬度鋪滿、靠上，最下面用黑色漸層收掉；
 *  下半一個對話框（空白，留給使用者到限時動態自己寫字），左邊小小的頭像；最下面左邊片刻標記、右邊 QR Code。
 *  排版照格線：左右邊界 M＝60，8 欄、欄距 24（一欄 99）；垂直的間距、高度都是 8 的倍數。
 *  頭像佔第 1 欄、對話框佔第 2～8 欄；片刻標記靠第 1 欄左緣、QR Code 靠第 8 欄右緣。 */
const MG = { M: 60, GUT: 24, N: 8 };
const mgCol = (W: number) => (W - MG.M * 2 - MG.GUT * (MG.N - 1)) / MG.N;
const mgX = (W: number, col: number) => MG.M + (col - 1) * (mgCol(W) + MG.GUT); // 第 col 欄的左緣（從 1 算）
const mgW = (W: number, span: number) => span * mgCol(W) + (span - 1) * MG.GUT;
/** 圖卡上要放大的海報：換成來源有的大張（開眼的 pl_ 只有 250 寬，px_ 是 640；TMDB 用原圖）。拿不到就用原本那張 */
const posterBig = (u: string): string => u.replace(/^(https:\/\/www\.atmovies\.com\.tw\/photo\d*\/[\w-]+\/)pl_/, "$1px_").replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+\//, "$1original/");
// 電影圖卡對話框放得下多少字：一個中文字（全形）算 5、英數（半形）算 1，總共 150——約 30 個中文字或 150 個英文字（使用者定的）
const BUBBLE_ROOM = 150;
function bubbleLines(c: CanvasRenderingContext2D, text: string, max: number): string[] {
  const wide = (ch: string) => (ch.codePointAt(0) || 0) > 0x2e7f;
  let room = BUBBLE_ROOM, cut = "", over = false;
  for (const ch of Array.from(String(text || "").replace(/\s+/g, " ").trim())) { room -= wide(ch) ? 5 : 1; if (room < 0) { over = true; break; } cut += ch; }
  if (over) cut = cut.replace(/[\s，、。,.;；:：]+$/, "") + "…";
  // 英文照單字換行（不把一個字拆成兩行），中文一個字一個字排；單字比一行還長才拆
  const toks = cut.match(/[^\s\u2e80-\uffff]+\s*|[\s\S]/gu) || [];
  const out: string[] = []; let cur = "";
  for (const t of toks) {
    if (c.measureText((cur + t).trimEnd()).width <= max) { cur += t; continue; }
    if (cur) { out.push(cur.trimEnd()); cur = ""; }
    if (c.measureText(t.trimEnd()).width <= max) { cur = t; continue; }
    for (const ch of Array.from(t)) { if (c.measureText(cur + ch).width > max && cur) { out.push(cur); cur = ch; } else cur += ch; }
  }
  if (cur.trim()) out.push(cur.trimEnd());
  return out;
}
async function movieCardFull(sp: MovieSpec, kind: "story" | "post", _withTitle: boolean, withPoster = true): Promise<Blob | null> {
  await cardFont(JSON.stringify(sp));
  const story = kind === "story";
  const W = 1080, H = story ? 1920 : 1350, B = H - (story ? 256 : 0); // 限時動態最下面留給 IG 的回覆列
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const big = withPoster ? posterBig(sp.poster) : "";
  const [logo, poster0, face] = await Promise.all([loadImg("/icon-192.png", false), loadImg(big, true), faceImg(sp.photo)]);
  const poster = poster0 || (big !== sp.poster && withPoster ? await loadImg(sp.poster, true) : null);
  c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
  if (poster) { const sc = W / poster.width; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(poster, 0, 0, W, poster.height * sc); }
  // 由下往上排（都是 8 的倍數）：下邊界 48 → 最下面一列（片刻標記、QR Code＋說明，高 168）→ 間距 48 → 對話框
  const rowH = 168, footB = B - 48, fy = footB - rowH, axis = fy + rowH / 2; // axis：最下面一列的水平中線，左右兩邊都對這條線置中
  // 對話框：一般聊天軟體的樣式。字 44px，容量約 30 個中文字或 150 個英文字（BUBBLE_ROOM），超過用「…」；
  // 沒有字的時候留兩行高的空白，給使用者到限時動態自己寫。寬度跟著字走，最寬到第 8 欄
  const FS = 44, LH = 58, PX = 36, PY = 18, maxW = mgW(W, 7);
  c.font = `500 ${FS}px ${FONT}`;
  const lines = sp.text ? bubbleLines(c, sp.text, maxW - PX * 2) : [];
  const bubW = lines.length ? Math.max(120, Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width))) + PX * 2) : maxW;
  const bubH = Math.max(lines.length, lines.length ? 1 : 2) * LH + PY * 2, bubB = fy - 48, bubT = bubB - bubH;
  // 黑色漸層：從對話框上方開始變暗，到最下面一列幾乎全黑，再往下就是純黑
  const g0 = bubT - 280, shade = c.createLinearGradient(0, g0, 0, footB);
  shade.addColorStop(0, "rgba(0,0,0,0)"); shade.addColorStop((bubT - g0) / (footB - g0), "rgba(0,0,0,.55)"); shade.addColorStop((fy - g0) / (footB - g0), "rgba(0,0,0,.9)"); shade.addColorStop(1, "#000");
  c.fillStyle = shade; c.fillRect(0, g0, W, footB - g0); c.fillStyle = "#000"; c.fillRect(0, footB, W, H - footB);
  // 頭像：第 1 欄，小小的，底部跟對話框的底對齊（像聊天室）
  const av = 80, ax = MG.M + av / 2, ay = bubB - av / 2;
  c.beginPath(); c.arc(ax, ay, av / 2, 0, Math.PI * 2); c.fillStyle = sp.color || "#8e8e93"; c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = sp.ink || "#fff"; c.font = sp.emoji ? `42px ${FONT}` : `700 36px ${FONT}`; c.fillText(sp.emoji || Array.from(sp.name || "")[0] || "🎬", ax, ay + 3);
  drawFace(c, face, ax, ay, av / 2);
  // 對話框的形狀照一般聊天軟體（iMessage）：只有一行時兩端是半圓，多行時圓角維持一行高的一半；左下角一個小尾巴指向頭像
  const bx = mgX(W, 2), R = Math.min(46, bubH / 2);
  c.save(); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 30; c.shadowOffsetY = 8;
  c.beginPath(); c.moveTo(bx + R, bubT); c.lineTo(bx + bubW - R, bubT); c.arcTo(bx + bubW, bubT, bx + bubW, bubT + R, R); c.lineTo(bx + bubW, bubB - R); c.arcTo(bx + bubW, bubB, bx + bubW - R, bubB, R);
  c.lineTo(bx + 24, bubB); c.quadraticCurveTo(bx + 4, bubB + 2, bx - 18, bubB + 2); c.quadraticCurveTo(bx, bubB - 6, bx, bubB - 34);
  c.lineTo(bx, bubT + R); c.arcTo(bx, bubT, bx + R, bubT, R); c.closePath();
  c.fillStyle = sp.dark ? "#262628" : "#ffffff"; c.fill(); c.restore();
  if (lines.length) { c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = sp.dark ? "#f2f2f7" : "#1c1c1e"; c.font = `500 ${FS}px ${FONT}`; lines.forEach((l, k) => c.fillText(l, bx + PX, bubT + PY + LH * k + LH / 2 + 2)); }
  // 最下面一列：左邊片刻標記＋標語；右邊 QR Code 和下面的說明是一個元件（說明跟 QR Code 置中對齊）。兩個元件都對同一條水平中線置中
  const qr = 120, capFs = 20, capGap = 16, qx = W - MG.M - qr, qy = Math.round(axis - (qr + capGap + capFs) / 2), hasQr = drawQr(c, sp.link, qx, qy, qr, logo);
  const LG = 96, lx = MG.M + LG + MG.GUT;
  if (logo) { c.save(); rr(c, MG.M, axis - LG / 2, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, MG.M, axis - LG / 2, LG, LG); c.restore(); }
  c.textAlign = "left"; c.textBaseline = "middle";
  c.fillStyle = "#ffffff"; c.font = `800 56px ${FONT}`; c.fillText("片刻", logo ? lx : MG.M, axis - 20);
  c.fillStyle = "rgba(255,255,255,.8)"; c.font = `500 26px ${FONT}`; c.fillText(TAGLINE, logo ? lx : MG.M, axis + 30);
  if (hasQr) { c.textAlign = "center"; c.fillStyle = "rgba(255,255,255,.9)"; c.font = `600 ${capFs}px ${FONT}`; c.fillText(sp.scan, qx + qr / 2, qy + qr + capGap + capFs / 2 + 1); }
  if (sp.grid) { // 示範用：把格線畫出來
    const col = mgCol(W); c.fillStyle = "rgba(255,0,80,.16)"; for (let k = 1; k <= MG.N; k++) c.fillRect(mgX(W, k), 0, col, H);
    c.strokeStyle = "rgba(0,220,255,.7)"; c.lineWidth = 2; for (const yy of [bubT, bubB, fy, axis, footB, B]) { c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); }
  }
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); }
  catch (_) { return withPoster ? movieCardFull(sp, kind, false, false) : null; }
}
(g as any).__movieCard = movieCard;
const yearUrls: Record<string, string> = {};
const noteUrls: Record<string, string> = {};
/** 畫短評圖卡，回傳可以直接放進 <img> 的網址（同一份內容只畫一次） */
g.ShareSheet.noteImage = async (spec: NoteSpec): Promise<string> => {
  const key = JSON.stringify(spec);
  if (noteUrls[key]) return noteUrls[key];
  const blob = await withProg("產生貼文圖卡", () => noteCard(spec)).catch(() => null);
  return blob ? (noteUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 畫觀影紀念票（一個座位一張），回傳可以直接放進 <img> 的網址（同一份內容只畫一次） */
const stubUrls: Record<string, string> = {};
g.ShareSheet.stubImage = async (spec: StubSpec): Promise<string> => {
  const key = JSON.stringify(spec);
  if (stubUrls[key]) return stubUrls[key];
  const blob = await withProg("產生紀念票", () => stubCard(spec, cardFont)).catch(() => null);
  return blob ? (stubUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 一次把好幾張圖交給分享選單；這台不能分享圖片就一張一張存成檔案 */
g.ShareSheet.sendImages = async (urls: string[], names: string[], save = false): Promise<"shared" | "saved" | "cancel" | "fail"> => {
  try {
    const blobs = await Promise.all(urls.map(async (u) => (await fetch(u)).blob()));
    const files = blobs.map((b, i) => new File([b], names[i], { type: "image/png" }));
    // App 版不能直接下載檔案（WKWebView 不處理），一律交給系統的分享選單（裡面有「儲存影像」）
    if ((!save || SHELL) && navigator.canShare && navigator.canShare({ files })) {
      try { await navigator.share({ files }); return save ? "saved" : "shared"; } catch (e) { if ((e as any)?.name === "AbortError") return "cancel"; }
    }
    if (SHELL) return "fail"; // App 版不能下載檔案，分享選單開不起來就當失敗，不要說已經存好
    for (let i = 0; i < blobs.length; i++) { saveBlob(blobs[i], names[i]); if (i < blobs.length - 1) await new Promise((r) => setTimeout(r, 400)); }
    return "saved";
  } catch (_) { return "fail"; }
};
/** 畫年度回顧圖，回傳可以直接放進 <img> 的網址（同一份內容只畫一次） */
g.ShareSheet.yearImage = async (spec: YearSpec, kind: "story" | "post"): Promise<string> => {
  const key = kind + JSON.stringify(spec);
  if (yearUrls[key]) return yearUrls[key];
  const blob = await withProg("產生年度回顧圖", () => yearCard(spec, kind)).catch(() => null);
  return blob ? (yearUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 畫年度前十的圖 */
g.ShareSheet.topImage = async (spec: TopSpec, kind: "story" | "post"): Promise<string> => {
  const key = "top" + kind + JSON.stringify(spec);
  if (yearUrls[key]) return yearUrls[key];
  const blob = await withProg("產生年度前十的圖", () => topCard(spec, kind)).catch(() => null);
  return blob ? (yearUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 畫年度 16 格的圖 */
g.ShareSheet.gridImage = async (spec: GridSpec, kind: "story" | "post"): Promise<string> => {
  const key = "grid" + kind + JSON.stringify(spec);
  if (yearUrls[key]) return yearUrls[key];
  const blob = await withProg("產生 16 格的圖", () => gridCard(spec, kind)).catch(() => null);
  return blob ? (yearUrls[key] = URL.createObjectURL(blob)) : "";
};
function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
}
/** 把畫好的圖交給系統的分享選單（選 Instagram 就能發限時動態或貼文）；這台不能分享圖片就存成檔案。回傳做了哪一種 */
/** text：跟圖片一起交給分享選單的貼文文字（X、Threads、LINE 會帶進去；臉書、IG 不收，要自己貼） */
g.ShareSheet.sendImage = async (url: string, name: string, save = false, text = ""): Promise<"shared" | "saved" | "cancel" | "fail"> => {
  try {
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], name, { type: "image/png" });
    if ((!save || SHELL) && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share(text ? { files: [file], text } : { files: [file] }); return save ? "saved" : "shared"; } catch (e) { if ((e as any)?.name === "AbortError") return "cancel"; }
    }
    if (SHELL) return "fail";
    saveBlob(blob, name); return "saved";
  } catch (_) { return "fail"; }
};
/** 只試著交給分享選單，不存檔：分享成功、按了取消、或做不到（系統不讓分享，例如等太久已經不算是點擊當下）三種 */
g.ShareSheet.shareImageOnly = async (url: string, name: string, text = ""): Promise<"shared" | "cancel" | "fail"> => {
  try {
    const blob = await (await fetch(url)).blob();
    const file = new File([blob], name, { type: "image/png" });
    if (!(navigator.canShare && navigator.canShare({ files: [file] }))) return "fail";
    await navigator.share(text ? { files: [file], text } : { files: [file] }); return "shared";
  } catch (e) { return (e as any)?.name === "AbortError" ? "cancel" : "fail"; }
};
/** 這台能不能把圖片交給系統的分享選單 */
g.ShareSheet.canSendImage = (): boolean => { try { return !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"], { type: "image/png" })], "a.png", { type: "image/png" })] })); } catch (_) { return false; } };

/** 分享個人頁：圖片＋文字＋連結；系統不能分享圖片就只分享文字 */
/** 做圖卡要幾秒（先載字型、頭像）：蓋一層進度條，免得以為當機。做好後瀏覽器不讓直接分享（按下去太久了），就換成「分享」按鈕讓人再按一次 */
function cardBusy(): { done: (go: () => Promise<void>) => Promise<void>; close: () => void } {
  const el = document.createElement("div");
  el.className = "dlg-wrap card-busy";
  el.innerHTML = '<div class="dlg-bg"></div><div class="dlg" role="status" aria-live="polite"><div class="dlg-tx"><b>正在做個人頁圖卡…</b><p>大約幾秒鐘，做好會跳出分享選單。</p><div class="cb-bar"><i></i></div></div></div>';
  document.body.appendChild(el);
  const close = () => el.remove();
  return {
    close,
    done: (go) => new Promise((resolve) => {
      el.querySelector(".dlg")!.innerHTML = '<div class="dlg-tx"><b>圖卡做好了</b><p>按「分享」選要傳到哪裡。</p></div><div class="dlg-act"><button type="button" class="cb-x">取消</button><button type="button" class="ok cb-go">分享</button></div>';
      el.querySelector(".cb-x")!.addEventListener("click", () => { close(); resolve(); });
      el.querySelector(".cb-go")!.addEventListener("click", () => { close(); go().finally(resolve); });
    }),
  };
}
g.ShareSheet.presentCard = async (items: string[], spec: CardSpec) => {
  const busy = cardBusy();
  try {
    const blob = await profileCard(spec);
    const file = blob ? new File([blob], "pianke-profile.png", { type: "image/png" }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      const share = () => navigator.share({ files: [file], text: items.join("\n") });
      busy.close();
      try { await share(); return; } catch (e) {
        const n = (e as any)?.name;
        if (n === "AbortError") return;
        if (n === "NotAllowedError") { await busy.done(() => share().catch(() => undefined)); return; } // 等太久、瀏覽器不讓直接開：讓人再按一次
      }
    }
  } catch (_) {}
  busy.close();
  await g.ShareSheet.present(items);
};

/** iOS App 的原生外掛（Capacitor 把它們掛在 window.Capacitor.Plugins；網頁版、Android 版沒有） */
function capPlugin(name: string): any { try { return (SHELL && (window as any).Capacitor?.Plugins?.[name]) || null; } catch (_) { return null; } }
/** App 版的定位走系統原生的詢問（App 裡的網頁自己問會多跳一次「localhost 想使用你的位置」）。錯誤代碼跟網頁的一樣：1 沒有權限、2 定不到位、3 逾時 */
async function nativeLocation(): Promise<{ latitude: number; longitude: number }> {
  const geo = capPlugin("Geolocation");
  const fail = (code: number) => { g.__geoErr = "e" + code; return Object.assign(new Error("geo"), { code }); };
  const allowed = (st: any) => !!st && (st.location === "granted" || st.coarseLocation === "granted");
  let st: any = null;
  try { st = await geo.checkPermissions(); } catch (_) { throw fail(2); } // 整台手機的定位服務關著
  if (!allowed(st)) { try { st = await geo.requestPermissions({ permissions: ["coarseLocation"] }); } catch (_) { throw fail(1); } }
  if (!allowed(st)) throw fail(1);
  try {
    const p = await geo.getCurrentPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
    g.__geoErr = "ok";
    return { latitude: p.coords.latitude, longitude: p.coords.longitude };
  } catch (e) {
    // 外掛的錯誤代碼（OS-PLUG-GLOC-00NN）：3、8 沒有權限，10 逾時，其他當成定不到位
    const why = String((e as any)?.code || "") + " " + String((e as any)?.message || "");
    throw fail(/GLOC-000[38]\b|denied|restricted/i.test(why) ? 1 : /GLOC-0010\b|in time|timeout/i.test(why) ? 3 : 2);
  }
}
g.Location = {
  setAccuracyToHundredMeters() {},
  current: () => SHELL && capPlugin("Geolocation") ? nativeLocation() :
    new Promise((resolve, reject) =>
      navigator.geolocation.getCurrentPosition(
        (p) => { g.__geoErr = "ok"; resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }); },
        (e) => { g.__geoErr = "e" + (e && e.code); reject(e); }, // 1 沒有權限、2 定不到位、3 逾時
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 },
      ),
    ),
};

// ── 行事曆：下載 .ics ──
const ICS_CAL = { title: "行事曆檔（.ics）", allowsContentModifications: true, identifier: "ics" };
g.Calendar = {
  forEvents: async () => [ICS_CAL],
  forEventsByTitle: async () => ICS_CAL,
  defaultForEvents: async () => ICS_CAL,
};

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const icsText = (s: string) => String(s || "").replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => "\\" + m);
/** 每行最多 75 bytes，超過要折行（RFC 5545） */
function fold(line: string): string {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > 73) {
      out.push(cur);
      cur = " ";
      bytes = 1;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n");
}

class CalendarEvent {
  title = "";
  startDate = new Date();
  endDate = new Date();
  location = "";
  notes = "";
  calendar: unknown = ICS_CAL;
  static async between() {
    return [];
  }
  save() {
    this.download();
  }
  async presentEdit() {
    this.download();
  }
  private download() {
    const a = document.createElement("a");
    a.href = icsBlobUrl(this);
    a.download = `${this.title || "電影"}.ics`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 60000);
  }
}
/** 行事曆檔的內容（.ics） */
function icsBody(ev: CalendarEvent): string {
  const uid = `${icsDate(ev.startDate)}-${Math.random().toString(36).slice(2)}@movie-schedule`;
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//movie-schedule//web//ZH", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:${uid}`, `DTSTAMP:${icsDate(new Date())}`, `DTSTART:${icsDate(ev.startDate)}`, `DTEND:${icsDate(ev.endDate)}`,
    `SUMMARY:${icsText(ev.title)}`, `LOCATION:${icsText(ev.location)}`, `DESCRIPTION:${icsText(ev.notes)}`,
    "BEGIN:VALARM", "TRIGGER:-PT30M", "ACTION:DISPLAY", `DESCRIPTION:${icsText(ev.title)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}
// 同一份內容只做一個網址（確認頁每畫一次都會要一次）；換了內容就把舊的收掉
let icsLast = { key: "", url: "" };
function icsBlobUrl(ev: CalendarEvent): string {
  const key = [ev.title, ev.startDate.getTime(), ev.endDate.getTime(), ev.location, ev.notes].join("\u0001");
  if (icsLast.key === key) return icsLast.url;
  if (icsLast.url) { const old = icsLast.url; setTimeout(() => URL.revokeObjectURL(old), 120000); }
  icsLast = { key, url: URL.createObjectURL(new Blob([icsBody(ev)], { type: "text/calendar;charset=utf-8" })) };
  return icsLast.url;
}
/** 給 App 的連結用：這一場的行事曆檔網址（在這台裝置上產生） */
g.__icsUrl = (ev: CalendarEvent) => icsBlobUrl(ev);
g.CalendarEvent = CalendarEvent;

// ── 自動更新：網站上線了新版，就自動重新載入換成新版（不用使用者自己重新整理）。
// 只在「剛開啟」和「從背景切回來」時檢查，不會在操作到一半時突然重載；同一個新版只重載一次，避免出錯時一直重來
let lastVersionCheck = 0;
async function autoUpdate() {
  if (SHELL) return; // App 版的程式打包在 App 裡，重新載入拿到的還是同一份
  if (Date.now() - lastVersionCheck < 60e3) return;
  lastVersionCheck = Date.now();
  try {
    // version.json 是靜態檔（不經過 Worker、不算請求額度）；舊的部署沒有這個檔時退回 /api/version
    let r = await fetch("/version.json?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) r = await fetch("/api/version?t=" + Date.now(), { cache: "no-store" });
    const latest = String((await r.json()).version || "");
    const num = (v: string) => Number(v.replace(/\D/g, "")) || 0;
    if (!latest || num(latest) <= num(APP_VERSION)) return;
    if (sessionStorage.getItem("auto-reloaded") === latest) return;
    pendingVer = latest;
    updateWhenFree();
  } catch (_) {}
}

// 換新版挑時機：正在打字、有還沒送出的字、跳出確認框或正在做圖卡時先不換，等離開那一頁（下一次畫面更新）再換。
// 換的時候記下現在在哪一頁（__route，App 每次畫面都會給）、捲到哪、打了哪些字，重新載入後回到同一頁、把字填回去（10 分鐘內有效）。
let pendingVer = "";
const FIELDS = "#root input[type=text],#root input[type=search],#root input:not([type]),#root textarea";
const fieldsOf = () => Array.from(document.querySelectorAll(FIELDS)) as (HTMLInputElement | HTMLTextAreaElement)[];
const routeNow = () => String((window as unknown as { __route?: string }).__route || "");
function pageBusy(): boolean {
  if (document.querySelector(".dlg-wrap,.card-busy")) return true;
  const a = document.activeElement as HTMLElement | null;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
  return fieldsOf().some((f) => f.value.trim() !== "");
}
function updateWhenFree() {
  if (!pendingVer || pageBusy() || !routeNow() || routeNow() === "~") return;
  sessionStorage.setItem("auto-reloaded", pendingVer);
  reloadKeep();
}
function reloadKeep() {
  try {
    sessionStorage.setItem("ms:restore", JSON.stringify({ at: Date.now(), route: routeNow(), y: Math.round(window.scrollY), fields: fieldsOf().map((f) => f.value) }));
  } catch (_) {}
  location.reload();
}
(window as unknown as { __reloadKeep: () => void }).__reloadKeep = reloadKeep;
const loadedAt = Date.now();
let restoreJob: { at: number; route: string; y: number; fields: string[] } | null = null;
try {
  const j = JSON.parse(sessionStorage.getItem("ms:restore") || "null");
  sessionStorage.removeItem("ms:restore");
  if (j && typeof j.route === "string" && Date.now() - Number(j.at) < 10 * 60e3) restoreJob = j;
} catch (_) {}
(window as unknown as { __restoreJob: unknown }).__restoreJob = restoreJob; // App 開機時看這個決定開回哪一頁
(window as unknown as { __afterRender: () => void }).__afterRender = () => {
  const job = restoreJob;
  const r = routeNow();
  if (job && r && r !== "~") {
    // 回不去的頁（「?層數」）就停在那個分頁的第一頁，捲動和字不還原
    const same = r === job.route;
    const tabOnly = /\|\?\d+$/.test(job.route) && r === job.route.replace(/\?\d+$/, "");
    if (same || tabOnly || Date.now() - loadedAt > 20e3) restoreJob = null; // 開到一半的畫面不算；20 秒還沒回到那頁就放棄
    if (same) {
      const fs = fieldsOf();
      if (job.fields.length && fs.length === job.fields.length) fs.forEach((f, i) => {
        if (!job.fields[i] || f.value) return;
        f.value = job.fields[i];
        f.dispatchEvent(new Event("input", { bubbles: true }));
      });
      for (const t of [0, 300, 900]) setTimeout(() => { if (routeNow() === r) window.scrollTo(0, job.y); }, t);
    }
  }
  if (pendingVer) setTimeout(updateWhenFree, 0);
};
// 剛載入時不用查：首頁每次都是跟伺服器重新拿的，載入的一定是最新版（少一次請求）
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") autoUpdate(); });
window.addEventListener("pageshow", (e) => { if ((e as PageTransitionEvent).persisted) autoUpdate(); });

// ── 用 Google 登入同步設定 ──
// 登入：整頁跳到 Google，回來時身分憑證在網址的 # 後面（不經過伺服器的網址紀錄）；拿它跟我們的伺服器換一張登入憑證存在這台。
const GOOGLE_CLIENT_ID = "591652673833-vluv8bc246871jpv40ijqalpus3tm2ge.apps.googleusercontent.com";
const PUSH_SENT = "ms:push-sent"; // 上次送給通知伺服器的內容（雜湊）和時間
const SY = { token: "ms:sync-token", at: "ms:sync-at", nonce: "ms:sync-nonce", email: "ms:sync-email", name: "ms:sync-name" };
/** 從 Google 的身分憑證裡讀出 email（只留在這台裝置上，給設定頁顯示「現在登入的是哪個帳號」；伺服器不存） */
const claimsOf = (idToken: string): any => {
  try {
    const part = idToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(Array.from(atob(part), (ch) => "%" + ch.charCodeAt(0).toString(16).padStart(2, "0")).join(""))) || {};
  } catch (_) { return {}; }
};
const emailOf = (idToken: string): string => { const c = claimsOf(idToken); return c.email && (c.email_verified === true || c.email_verified === "true") ? String(c.email).slice(0, 120) : ""; };
/** Google 帳號的顯示名稱：同樣只留在這台裝置上，第一次取暱稱時預先填進欄位（使用者可以改，按了儲存才算數） */
const nameOf = (idToken: string): string => String(claimsOf(idToken).name || "").slice(0, 60);
const lsGet = (k: string) => { try { return localStorage.getItem(k) || ""; } catch (_) { return ""; } };
const lsSet = (k: string, v: string) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (_) {} };
const syncPost = async (path: string, body: Record<string, unknown>): Promise<any> => {
  const r = await fetch("/api/sync/" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 401 && path !== "login" && path !== "admin-key") lsSet(SY.token, ""); // 登入憑證失效（在別台按了「刪除並登出」）
  return r.json();
};
g.__sync = {
  on: () => !!lsGet(SY.token),
  token: () => lsGet(SY.token) || "",
  email: () => (lsGet(SY.token) ? lsGet(SY.email) || "" : ""),
  gname: () => (lsGet(SY.token) ? lsGet(SY.name) || "" : ""),
  at: () => Number(lsGet(SY.at)) || 0,
  setAt: (at: number) => lsSet(SY.at, String(at || "")),
  login(admin?: boolean) {
    // App 版：Google 不讓 App 裡的網頁直接登入，要等系統登入視窗接上（docs/app-store-plan.md 第 2 階段）
    if (SHELL) { try { (window as any).__toast?.("App 版還不能登入，要用登入功能請先開網頁版 movietimetw.com"); } catch (_) {} return; }
    const raw = new Uint8Array(16); crypto.getRandomValues(raw);
    const nonce = Array.from(raw).map((x) => x.toString(16).padStart(2, "0")).join("");
    lsSet(SY.nonce, nonce);
    location.href = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: location.origin + "/api/auth/google", response_type: "id_token", scope: "openid email profile", nonce, prompt: "select_account" }).toString();
  },
  /** 管理金鑰登入：給進不了 Google 登入的裝置用。成功後這台就有管理員權限（不帶 email／名稱，只是一張管理憑證） */
  async adminKey(key: string): Promise<boolean> {
    const r = await syncPost("admin-key", { key: String(key || "") }).catch(() => null);
    if (!r || !r.token) return false;
    lsSet(SY.token, r.token);
    lsSet(SY.email, "");
    lsSet(SY.name, "管理員");
    lsSet(SY.at, "");
    return true;
  },
  /** 剛從 Google 回來的話，把登入完成：回傳 "ok"／"fail"；不是剛回來回傳 "" */
  async finish(): Promise<string> {
    const h = new URLSearchParams(location.hash.replace(/^#/, ""));
    const idToken = h.get("id_token"), err = h.get("error");
    if (!idToken && !err) return "";
    history.replaceState(null, "", location.pathname + location.search); // 憑證不留在網址上
    const nonce = lsGet(SY.nonce);
    lsSet(SY.nonce, "");
    if (!idToken || !nonce) return "fail";
    try {
      const r = await syncPost("login", { id_token: idToken, nonce });
      if (!r || !r.token) return "fail";
      lsSet(SY.token, r.token);
      lsSet(SY.email, emailOf(idToken));
      lsSet(SY.name, nameOf(idToken));
      lsSet(SY.at, "");
      return "ok";
    } catch (_) { return "fail"; }
  },
  async pull(): Promise<{ data: unknown; at: number } | null> {
    if (!lsGet(SY.token)) return null;
    const r = await syncPost("get", { token: lsGet(SY.token) }).catch(() => null);
    return r && r.ok ? { data: r.data, at: r.at || 0 } : null;
  },
  async push(data: unknown): Promise<boolean> {
    if (!lsGet(SY.token)) return false;
    const r = await syncPost("put", { token: lsGet(SY.token), data }).catch(() => null);
    if (r && r.ok) lsSet(SY.at, String(r.at));
    return !!(r && r.ok);
  },
  /** 這張登入憑證是不是管理員的 */
  async who(): Promise<{ admin: boolean } | null> {
    if (!lsGet(SY.token)) return null;
    const r = await syncPost("who", { token: lsGet(SY.token) }).catch(() => null);
    return r && r.ok ? { admin: !!r.admin } : null;
  },
  /** 管理員專區的其他動作：path = "fb"（意見回饋）／"admins"（管理員名單） */
  async adm(path: string, body: Record<string, unknown>): Promise<any> {
    const r = await syncPost(path, { token: lsGet(SY.token), body }).catch(() => null);
    if (!r || !r.ok) throw new Error(r && r.error === "forbidden" ? "這個帳號不是管理員" : (r && r.error) || "管理功能暫時連不上");
    return r;
  },
  /** 管理員專區的動作（不是管理員會被伺服器拒絕） */
  async admin(body: Record<string, unknown>): Promise<any> {
    const r = await syncPost("admin", { token: lsGet(SY.token), body }).catch(() => null);
    if (!r || !r.ok) throw new Error(r && r.error === "forbidden" ? "這個帳號不是管理員" : "管理功能暫時連不上");
    if (r.result && r.result.error) throw new Error("動作沒有完成（" + r.result.error + "）");
    return r.result;
  },
  async logout(): Promise<void> { const t = lsGet(SY.token); lsSet(SY.token, ""); lsSet(SY.email, ""); lsSet(SY.name, ""); lsSet(SY.at, ""); if (t) await syncPost("logout", { token: t }).catch(() => null); },
  async wipe(): Promise<void> { const t = lsGet(SY.token); lsSet(SY.token, ""); lsSet(SY.email, ""); lsSet(SY.name, ""); lsSet(SY.at, ""); if (t) await syncPost("wipe", { token: t }).catch(() => null); },
};

// ── 收藏電影通知（Web Push）──
// 狀態：unsupported 這個瀏覽器不支援／needs-install iPhone 要先加到主畫面／denied 使用者在系統設定擋掉了／off 還沒開／on 已開
const pushOK = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const standalone = () => SHELL || (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || (navigator as any).standalone === true;
const keyBytes = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const post = (path: string, body: unknown) => fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
let pushState = "off";
// 這台有沒有開過通知（記在這台裝置上）。系統有時會讓推送的訂閱過期：有這個記號、訂閱卻不見了，就是「失效」，要自動補訂
const PUSH_FLAG = "ms:push-on";
let pushLost = false;
/** 重新向系統要一個推送位址並交給伺服器（已經有通知權限時不用使用者再按）。fresh = 先把舊的位址丟掉（伺服器說它失效了） */
async function resubscribe(payload: Record<string, unknown>, fresh: boolean): Promise<boolean> {
  try {
    if (Notification.permission !== "granted") return false;
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    if (fresh) { const old = await reg.pushManager.getSubscription(); if (old) await old.unsubscribe().catch(() => false); }
    const { key } = await fetch("/api/push/key").then((r) => r.json());
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }));
    const r = await post("/api/push/subscribe", { ...payload, token: lsGet(SY.token) || "", subscription: sub.toJSON() });
    return !!(r && r.ok);
  } catch (_) { return false; }
}
function logDB(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const q = indexedDB.open("notify-log", 1);
    q.onupgradeneeded = () => q.result.createObjectStore("log", { keyPath: "at" });
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
}
async function currentSub(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  return reg ? reg.pushManager.getSubscription() : null;
}
const webPush = (g.__push = {
  state: () => pushState,
  /** 這台之前開過通知，但現在收不到了（訂閱過期、補訂也沒成功）：畫面上要提醒使用者重新開啟 */
  lost: () => pushLost && pushState === "off",
  async refresh(): Promise<string> {
    if (!pushOK()) return (pushState = isIOS() && !standalone() ? "needs-install" : "unsupported");
    if (Notification.permission === "denied") return (pushState = "denied");
    try { pushState = (await currentSub()) ? "on" : "off"; } catch (_) { pushState = "off"; }
    if (pushState === "on") { pushLost = false; lsSet(PUSH_FLAG, "1"); } // 之前就開著的裝置：補上記號
    else if (lsGet(PUSH_FLAG)) pushLost = true;
    return pushState;
  },
  /** 開啟：要權限（g.__notifyPermission 是按鈕按下的那一刻就先要的，見下面）→ 訂閱 → 把推送位址和要通知的片交給伺服器 */
  async enable(payload: Record<string, unknown>): Promise<string> {
    if (!pushOK()) return this.refresh();
    const perm = await (g.__notifyPermission || Notification.requestPermission());
    g.__notifyPermission = null;
    if (perm !== "granted") return this.refresh();
    const reg = await navigator.serviceWorker.register("/sw.js");
    await navigator.serviceWorker.ready;
    const { key } = await fetch("/api/push/key").then((r) => r.json());
    const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(key) }));
    const r = await post("/api/push/subscribe", { ...payload, token: lsGet(SY.token) || "", subscription: sub.toJSON() });
    // 伺服器說這個位址已經失效：丟掉、換一個新的再交一次
    if (r && r.gone && !(await resubscribe(payload, true))) throw new Error("通知的訂閱失效了，請再試一次");
    else if (!r || (!r.ok && !r.gone)) throw new Error("伺服器沒有收到訂閱，請稍後再試");
    lsSet(PUSH_FLAG, "1"); pushLost = false;
    return (pushState = "on");
  },
  /** 收藏或通知種類變了：把最新的清單同步給伺服器（沒開通知就什麼都不做） */
  async sync(payload: Record<string, unknown>): Promise<void> {
    if (!pushOK()) return;
    // 剛開機時還不知道這台有沒有開通知（pushState 還是預設的 off）：先查一次，免得開機那次同步被跳過
    if (pushState !== "on") await this.refresh().catch(() => "off");
    // 開過通知、訂閱卻不見了（系統讓它過期）：權限還在的話自動補訂，使用者不用做任何事
    if (pushState === "off" && pushLost) {
      if (await resubscribe(payload, false)) { pushState = "on"; pushLost = false; }
      return;
    }
    if (pushState !== "on") return;
    const sub = await currentSub();
    if (!sub) return;
    // 跟上次送成功的內容一模一樣、而且不到 12 小時：不用再送（每次打開 App 都送一次太浪費每天的請求額度）。
    // 設定、收藏、登入的帳號、推送位址任何一個變了就照送；超過 12 小時也送一次，讓伺服器有機會回報「這個位址失效了」
    const body = { ...payload, token: lsGet(SY.token) || "", subscription: sub.toJSON() };
    const sig = String(Array.from(JSON.stringify(body)).reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7));
    const last = lsGet(PUSH_SENT).split("|");
    if (last[0] === sig && Date.now() - Number(last[1] || 0) < 12 * 3600e3) return;
    const r = await post("/api/push/subscribe", body).catch(() => null);
    if (r && r.ok && !r.gone) lsSet(PUSH_SENT, sig + "|" + Date.now());
    // 伺服器之前送的時候發現這個位址失效了：換一個新的；換不成就標成失效，畫面上會提醒
    if (r && r.gone) {
      if (await resubscribe(payload, true)) { pushState = "on"; pushLost = false; }
      else { const s2 = await currentSub().catch(() => null); if (s2) await s2.unsubscribe().catch(() => false); pushState = "off"; pushLost = true; }
    }
  },
  async disable(): Promise<string> {
    if (!pushOK()) return pushState;
    const sub = await currentSub();
    if (sub) {
      await post("/api/push/unsubscribe", { endpoint: sub.endpoint }).catch(() => null); // 伺服器上的資料一起刪掉
      await sub.unsubscribe().catch(() => false);
    }
    lsSet(PUSH_FLAG, ""); lsSet(PUSH_SENT, ""); pushLost = false; // 自己關掉的：不算失效，不提醒
    return (pushState = "off");
  },
  /** 這台裝置收過的通知（背景程式 sw.js 收到時記下來的），新的在前 */
  async log(): Promise<{ at: number; title: string; body: string; tag: string; url: string }[]> {
    try {
      const db = await logDB();
      const list = await new Promise<any[]>((ok) => { const q = db.transaction("log").objectStore("log").getAll(); q.onsuccess = () => ok(q.result || []); q.onerror = () => ok([]); });
      db.close();
      return list.sort((a, b) => b.at - a.at);
    } catch (_) { return []; }
  },
  /** 拿掉其中幾則（用收到的時間認）：通知講的那件事已經不存在了（例如站長收回了那筆回覆） */
  async dropLog(ats: number[]): Promise<void> {
    if (!ats.length) return;
    try {
      const db = await logDB();
      await new Promise<void>((ok) => {
        const tx = db.transaction("log", "readwrite"), cur = tx.objectStore("log").openCursor();
        cur.onsuccess = () => { const c = cur.result; if (!c) return; if (ats.indexOf(c.value && c.value.at) >= 0) c.delete(); c.continue(); };
        tx.oncomplete = tx.onerror = () => ok();
      });
      db.close();
    } catch (_) {}
  },
  async clearLog(): Promise<void> {
    try { const db = await logDB(); await new Promise<void>((ok) => { const tx = db.transaction("log", "readwrite"); tx.objectStore("log").clear(); tx.oncomplete = tx.onerror = () => ok(); }); db.close(); } catch (_) {}
  },
  async test(): Promise<boolean> {
    const sub = pushOK() ? await currentSub() : null;
    if (!sub) return false;
    const r = await post("/api/push/test", { endpoint: sub.endpoint }).catch(() => null);
    return !!(r && r.ok);
  },
});
// 要通知權限一定要在「使用者按下去的那一刻」：按鈕帶 data-perm="notify" 的，在點擊事件裡就先要（App 的處理流程晚一步才跑，Safari 會當成不是使用者要求的）
document.addEventListener("click", (e) => {
  const el = (e.target as Element | null)?.closest?.('[data-perm="notify"]');
  if (el && pushOK() && Notification.permission === "default") g.__notifyPermission = Notification.requestPermission();
}, true);
if (pushOK()) g.__push.refresh();

// ── iOS App 的通知（Apple 推播）──
// 跟網頁推播共用同一套伺服器資料：推送位址寫成 Apple 推播的網址（…/3/device/<裝置代號>），伺服器看到這種位址就改用 Apple 的方式送（web/push.js 的 apnsSend）。
// 介面跟上面的 g.__push 一樣，畫面不用分兩套。
const APNS_AT = "https://api.push.apple.com/3/device/";
const APNS_TOKEN = "ms:apns-token";
const nativePushPlugin = () => capPlugin("PushNotifications");
if (nativePushPlugin()) {
  const cap = nativePushPlugin();
  let waiters: ((t: string) => void)[] = [];
  const subOf = (t: string) => ({ endpoint: APNS_AT + t, keys: { apns: "1" } });
  const okToken = (t: unknown): t is string => typeof t === "string" && /^[0-9a-f]{64,200}$/.test(t);
  /** 記進這台的通知紀錄（跟網頁版背景程式記的是同一個資料庫）；同一則（Apple 給的編號）只記一次 */
  const seen: Record<string, number> = {};
  const logPut = async (n: any): Promise<void> => {
    try {
      const id = String((n && n.id) || ""), d = (n && n.data) || {};
      const title = String((n && n.title) || (d.aps && d.aps.alert && d.aps.alert.title) || ""), body = String((n && n.body) || (d.aps && d.aps.alert && d.aps.alert.body) || "");
      if (!title && !body) return;
      // 同一則會來兩次（收到時記一次、點了或補記時又一次）：一分鐘內內容一樣的只記一次。不能只看編號——同一種通知的編號相同，新的一則會蓋掉舊的
      const k = id + "|" + title + "|" + body;
      if (seen[k] && Date.now() - seen[k] < 60e3) return;
      seen[k] = Date.now();
      const db = await logDB();
      await new Promise<void>((ok) => {
        const tx = db.transaction("log", "readwrite"), st = tx.objectStore("log");
        st.put({ at: Date.now(), title, body, tag: String(d.tag || ""), url: String(d.url || "/") });
        const all = st.getAllKeys();
        all.onsuccess = () => { const keys = (all.result || []) as number[], old = Date.now() - 30 * 864e5; keys.forEach((k, i) => { if (k < old || i < keys.length - 50) st.delete(k); }); };
        tx.oncomplete = tx.onerror = tx.onabort = () => ok();
      });
      db.close();
    } catch (_) { /* 記不了就算了 */ }
  };
  /** 還留在通知中心、沒點過的：補記進紀錄，再從通知中心清掉（打開 App 就算看到了） */
  const sweep = async (): Promise<void> => {
    try {
      const r = await cap.getDeliveredNotifications();
      const list = (r && r.notifications) || [];
      for (const n of list) await logPut(n);
      if (list.length) await cap.removeAllDeliveredNotifications();
    } catch (_) {}
  };
  try {
    cap.addListener("registration", (t: any) => { const v = String((t && t.value) || "").toLowerCase(); if (!okToken(v)) return; lsSet(APNS_TOKEN, v); const w = waiters; waiters = []; w.forEach((f) => f(v)); if (pushState === "on") sweep(); });
    cap.addListener("registrationError", () => { const w = waiters; waiters = []; w.forEach((f) => f("")); });
    cap.addListener("pushNotificationReceived", (n: any) => { logPut(n); });
    // 點通知：照通知帶的網址開那一頁（跟網頁版點通知一樣，見 src/main.tsx 的 __openPush）
    cap.addListener("pushNotificationActionPerformed", (a: any) => {
      const n = (a && a.notification) || {}, d = n.data || {};
      logPut(n);
      // App 剛被通知叫起來、還沒開好：先記著，開好後由 src/main.tsx 接手（__pushPending）
      const f = (window as any).__openPush;
      if (typeof f === "function") f(String(d.url || "/"), String(d.tag || "")); else (window as any).__pushPending = { url: String(d.url || "/"), tag: String(d.tag || "") };
    });
  } catch (_) {}
  /** 向系統要裝置代號（已經有權限才會成功）；10 秒內沒拿到就算失敗 */
  const token = (): Promise<string> => new Promise((ok) => {
    let done = false;
    const fin = (v: string) => { if (done) return; done = true; ok(v); };
    waiters.push(fin);
    setTimeout(() => fin(""), 10e3);
    Promise.resolve(cap.register()).catch(() => fin(""));
  });
  const granted = async (): Promise<string> => { try { return String((await cap.checkPermissions()).receive || ""); } catch (_) { return ""; } };
  const sendSub = (payload: Record<string, unknown>, t: string) => post("/api/push/subscribe", { ...payload, token: lsGet(SY.token) || "", subscription: subOf(t) });
  g.__push = {
    state: () => pushState,
    lost: () => pushLost && pushState === "off",
    async refresh(): Promise<string> {
      const perm = await granted();
      if (perm === "denied") return (pushState = "denied");
      pushState = perm === "granted" && lsGet(PUSH_FLAG) && okToken(lsGet(APNS_TOKEN)) ? "on" : "off";
      // 補記通知中心裡還沒看的：外掛要等系統回了裝置代號才肯列出來，所以先要一次代號，拿到後由 registration 那邊補記
      if (pushState === "on") { pushLost = false; token().catch(() => ""); }
      return pushState;
    },
    async enable(payload: Record<string, unknown>): Promise<string> {
      let perm = await granted();
      if (perm !== "granted" && perm !== "denied") { try { perm = String((await cap.requestPermissions()).receive || ""); } catch (_) { perm = ""; } }
      if (perm !== "granted") return this.refresh();
      const t = await token();
      if (!okToken(t)) throw new Error("沒有拿到這台裝置的通知代號，請確認有連上網路後再試一次");
      const r = await sendSub(payload, t);
      if (r && r.gone) throw new Error("通知的訂閱失效了，請稍後再試一次");
      if (!r || !r.ok) throw new Error("伺服器沒有收到訂閱，請稍後再試");
      lsSet(PUSH_FLAG, "1"); pushLost = false;
      return (pushState = "on");
    },
    async sync(payload: Record<string, unknown>): Promise<void> {
      if (pushState !== "on") await this.refresh().catch(() => "off");
      if (pushState !== "on") return;
      // 裝置代號偶爾會換（重灌、還原備份）：每次同步前向系統再要一次，拿不到就用上次的
      const t = (await token()) || lsGet(APNS_TOKEN);
      if (!okToken(t)) return;
      const body = { ...payload, token: lsGet(SY.token) || "", subscription: subOf(t) };
      const sig = String(Array.from(JSON.stringify(body)).reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) | 0, 7));
      const last = lsGet(PUSH_SENT).split("|");
      if (last[0] === sig && Date.now() - Number(last[1] || 0) < 12 * 3600e3) return;
      const r = await post("/api/push/subscribe", body).catch(() => null);
      if (r && r.ok && !r.gone) lsSet(PUSH_SENT, sig + "|" + Date.now());
      // 伺服器說這個代號失效了（Apple 回報的）：標成失效，畫面上會提醒重新開啟
      if (r && r.gone) { lsSet(APNS_TOKEN, ""); pushState = "off"; pushLost = true; }
    },
    async disable(): Promise<string> {
      const t = lsGet(APNS_TOKEN);
      if (okToken(t)) await post("/api/push/unsubscribe", { endpoint: APNS_AT + t }).catch(() => null);
      try { await cap.unregister(); } catch (_) {}
      lsSet(PUSH_FLAG, ""); lsSet(PUSH_SENT, ""); lsSet(APNS_TOKEN, ""); pushLost = false;
      return (pushState = "off");
    },
    log: webPush.log, dropLog: webPush.dropLog, clearLog: webPush.clearLog,
    async test(): Promise<boolean> {
      const t = lsGet(APNS_TOKEN);
      if (!okToken(t)) return false;
      const r = await post("/api/push/test", { endpoint: APNS_AT + t }).catch(() => null);
      return !!(r && r.ok);
    },
  };
  if (lsGet(PUSH_FLAG) && !lsGet(APNS_TOKEN)) pushLost = true;
  g.__push.refresh();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && pushState === "on") sweep(); });
}

// ── WebView：畫面直接畫在這一頁 ──
class WebView {
  async loadHTML(html: string) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    for (const st of Array.from(doc.querySelectorAll("style"))) document.head.appendChild(st.cloneNode(true));
    document.body.innerHTML = '<div id="root"></div>';
    for (const sc of Array.from(doc.querySelectorAll("script"))) (0, eval)(sc.textContent || "");
  }
  evaluateJavaScript(code: string, useCallback = false): Promise<unknown> {
    if (!useCallback) return Promise.resolve((0, eval)(code));
    return new Promise((resolve) => {
      g.completion = (v: unknown) => resolve(v);
      (0, eval)(code);
    });
  }
  // 網頁不會被「關掉」，永遠不 resolve
  present() {
    return new Promise<void>(() => {});
  }
}
g.WebView = WebView;
