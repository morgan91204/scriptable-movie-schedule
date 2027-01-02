// 網頁版：用瀏覽器 API 模擬 Scriptable 的全域物件，讓 src/main.tsx 不用改就能在瀏覽器跑。
// 行事曆改成下載 .ics 檔；網路經過同網域的 /api/fetch（web/worker.js）轉發，避開跨網域限制。
import type { Platform } from "../src/platform";
import { stubCard } from "./stub";
import type { StubSpec } from "../src/stub";
import { qrMatrix } from "./qr";
import { withMotion } from "./motion";
import { quickMount } from "./quick";

const g = globalThis as any;

// 「加到主畫面」：Android／電腦的 Chrome、Edge 會給一個可以直接跳出安裝視窗的事件，先收起來，等使用者按按鈕再用。
// iPhone 的 Safari 沒有這個事件，只能教使用者從分享選單加（見 main.tsx 的 installView）
// 主題色（會員功能）：讀設定之前就先套，開機不會閃一下藍色（src/main.tsx 的 themeApply）
try { const t = localStorage.getItem("ms:theme"); if (t && /^[a-z]+$/.test(t)) document.documentElement.dataset.theme = t; } catch (_) {}
// 文字大小：跟著系統字級，或設定裡選的倍率（ms:fs；src/main.tsx 的 fontApply）。放在 <html> 的 --fs，字級變數都乘上它（src/ui.ts 最上面）。
// 系統字級怎麼讀：Android App 問外殼（TextSizePlugin.java，WebView 自己的放大已經關掉，不會放大兩次）；
// iPhone、iPad 看系統內文字（-apple-system-body，預設 17px）現在多大；其他瀏覽器讀不到，就是 1。系統調小的不跟著縮，最多 1.5 倍
const FS_MAX = 1.5;
const fsSys = (): number => {
  try {
    const n = g.PkText && Number(g.PkText.scale()); if (n) return n;
    if (!(/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)) || !CSS.supports("font", "-apple-system-body")) return 1;
    const e = document.createElement("span"); e.style.cssText = "font:-apple-system-body;position:absolute;visibility:hidden"; document.documentElement.appendChild(e);
    const px = parseFloat(getComputedStyle(e).fontSize); e.remove();
    return px ? px / 17 : 1;
  } catch (_) { return 1; }
};
g.__fs = (): number => {
  let own = 0; try { own = Number(localStorage.getItem("ms:fs")) || 0; } catch (_) {}
  const v = Math.round(Math.min(FS_MAX, Math.max(1, own || fsSys())) * 100) / 100, r = document.documentElement;
  if (r.style.getPropertyValue("--fs") !== String(v)) {
    const live = !!r.style.getPropertyValue("--fs");
    r.style.setProperty("--fs", String(v)); if (live) setTimeout(() => window.dispatchEvent(new Event("resize")), 0); // 靠程式量大小的地方重量一次
    r.classList.toggle("fs1", v >= 1.1); r.classList.toggle("fs2", v >= 1.3);
  }
  return v;
};
g.__fs();
for (const ev of ["visibilitychange", "pageshow", "focus", "resize"]) (ev === "visibilitychange" ? document : window).addEventListener(ev, () => { if (!document.hidden) g.__fs(); }); // 去系統設定改了字級再回來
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
    out.push("twa=" + (g.__twa ? 1 : 0), "av=" + (g.__twaVer || g.__iosVer || "-"), "dg=" + (g.__twaDiag || "-"));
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
const CACHE_FORMAT = "2026-12-28";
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
const DIRECT = /^https:\/\/(raw\.githubusercontent\.com|ratings\.movietimetw\.com)\//; // 評分伺服器（src/core.ts 的 COMMUNITY_API）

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
// iOS、Android App（Capacitor 殼，ios-app/、android/）：網頁打包在 App 裡。換新版、加到主畫面、網頁推播、Google 登入的轉址都不適用，各處問這個旗標
const SHELL = !!API_BASE && location.hostname === "localhost"; // iOS capacitor://localhost、Android https://localhost
(window as unknown as { __shell: boolean }).__shell = SHELL;
// 同一種殼的 Android App（android/）：版本號、通知、分享、返回鍵的做法跟 iOS 不同的地方問這個旗標
const DROID = SHELL && /Android/.test(navigator.userAgent);
g.__droid = DROID;
// 這台的手機 App 是新裝的，還是這項統計上線前就裝了（管理員看「每天多幾個人裝」）：第一次打開時認一次、記在 ms:appin，送到伺服器後改成 "ok"（main.tsx）。
// 手機上什麼都還沒存過＝新裝的；Android 從舊版更新上來的也什麼都沒有，另外問系統（MovePlugin 的 old）
if (SHELL) try {
  if (!localStorage.getItem("ms:appin")) {
    const had = Object.keys(localStorage).some((k) => /^movie-schedule:(settings$|cache:)/.test(k)), mark = (was: boolean) => { try { localStorage.setItem("ms:appin", was ? "was" : "new"); } catch (_) {} };
    const mv = DROID ? capPlugin("Move") : null;
    if (mv && !had) g.__appInJob = mv.state().then((s: any) => mark(!!(s && s.old)), () => undefined);
    else mark(had);
  }
} catch (_) {}
if (SHELL) document.documentElement.classList.add("shell");
// iPhone 的 App 和主畫面版：整頁不捲、只捲 #root（src/ui.ts 的 html.boxed）。WebKit 的毛病：整頁捲動時，固定在底部的頁籤列會跟著內容被捲走；
// 整頁沒有東西可以捲，就不會跑掉。用 Safari 分頁開的照舊整頁捲（網址列才會收起來）
if ((SHELL && !DROID) || ((navigator as any).standalone === true && navigator.maxTouchPoints > 0)) document.documentElement.classList.add("boxed");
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

// ── 連不連得上網路 ──
// 訊號卡住時 fetch 可以一兩分鐘都沒有結果，畫面就一直「讀取中」。所以：
// ・每個讀取都有時限（15 秒，已經知道連不上時 8 秒；別的還有在回應就繼續等，最多 2 分鐘）；送出的（POST）30 秒，照片這種大的不限
// ・netDown：斷網；最近一次是失敗的；或送出去好幾秒、這段時間什麼回應都沒有。資料層（core.ts）用它決定要不要先拿手機上存的
// 只看自己的伺服器和資料檔（raw.githubusercontent）：第三方被擋不算斷網
const net = { ok: 0, bad: 0, wait: new Set<{ t: number; lim: number }>() };
const netDown = (): boolean => {
  if (navigator.onLine === false || net.bad > net.ok) return true;
  const now = Date.now();
  for (const w of net.wait) if (now - w.t > w.lim && now - net.ok > w.lim) return true;
  return false;
};
async function timedFetch(url: string, init: RequestInit | undefined, read: (r: Response, body: () => Promise<string>) => any): Promise<{ r: Response; out: any }> {
  const post = !!init && init.method !== undefined && init.method !== "GET", big = post && String(init!.body || "").length > 50e3;
  const mine = /^https:\/\/raw\.githubusercontent\.com\//.test(url) || url.indexOf("/api/") === 0;
  const live = url.indexOf("/api/fetch") === 0; // 代抓影城網頁：對方本來就慢，等久一點才算
  const ctl = new AbortController(), w = { t: Date.now(), lim: live ? 10e3 : 5e3 };
  const max = post ? 30e3 : netDown() ? 8e3 : 15e3;
  // 時限到了但別的請求還一直有回應：是慢、不是斷，繼續等。網路很慢的人第一次打開，幾個檔排隊下載就會超過 15 秒
  const over = () => { const left = net.ok + max - Date.now(); if (!post && left > 0 && Date.now() - w.t < 120e3) timer = setTimeout(over, left); else ctl.abort(); };
  let timer: any = big ? 0 : setTimeout(over, max);
  if (mine && !post) net.wait.add(w);
  try {
    const r = await fetch(url, { ...(init || {}), signal: ctl.signal });
    if (mine) net.ok = Date.now();
    // 內容一段一段收：有在進來就算連得上，停住了才照上面的時限放棄
    const body = async () => {
      if (!r.body || !r.body.getReader) return r.text();
      const rd = r.body.getReader(), dec = new TextDecoder(); let s = "";
      for (;;) { const { done, value } = await rd.read(); if (done) return s + dec.decode(); s += dec.decode(value, { stream: true }); if (mine) net.ok = Date.now(); }
    };
    return { r, out: await read(r, body) };
  } catch (e) {
    if (mine && net.ok <= w.t) net.bad = Date.now(); // 送出之後別的有回應：是這一個的問題，不是網路
    throw ctl.signal.aborted ? new Error("連不上網路") : e; // 跟 core.ts 的 OFFLINE 同一句
  } finally { clearTimeout(timer); net.wait.delete(w); }
}

export const webPlatform: Platform = {
  netDown,
  async fetchText(url, headers, opts) {
    const method = opts?.method || "GET";
    if (DIRECT.test(url) || method !== "GET") {
      const { r, out } = await timedFetch(url, { method, body: opts?.body, headers: method === "GET" ? undefined : { "content-type": "application/json" } }, (_r, body) => body());
      return { status: r.status, body: out };
    }
    // 沒帶金鑰的用 GET：同一個網址在 5 分鐘內重看，瀏覽器直接用自己存的，不用再問伺服器（省每天的請求額度）。
    // 只帶伺服器會轉過去的那幾個標頭，而且排好順序，同一份內容的網址才會一樣
    const keep = ["accept", "accept-language", "content-type", "referer", "x-requested-with"];
    const hs: Record<string, string> = {};
    let auth = false;
    for (const [k, v] of Object.entries(headers || {})) { const lk = k.toLowerCase(); if (lk === "authorization") auth = true; else if (keep.indexOf(lk) >= 0 && typeof v === "string") hs[lk] = v; }
    const h = JSON.stringify(Object.fromEntries(Object.keys(hs).sort().map((k) => [k, hs[k]])));
    const json = async (r: Response, body: () => Promise<string>) => (r.ok ? JSON.parse(await body()) : { status: r.status, body: "" });
    return (auth
      ? await timedFetch("/api/fetch", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ url, headers }) }, json)
      : await timedFetch("/api/fetch?" + new URLSearchParams({ u: url, ...(h === "{}" ? {} : { h }) }).toString(), undefined, json)).out;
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
  // data 分支版本清單用的內容編號（跟 git 的一樣：sha1("blob <位元組數>\0" + 內容) 的前 16 碼；tools/publish-data.sh 產生的 versions.json 同一種）。
  // 瀏覽器不給算（不是安全連線）就不提供，資料層照舊每次整份重抓
  dataVersion: typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined" ? async (text) => {
    const enc = new TextEncoder(), body = enc.encode(text), head = enc.encode("blob " + body.length + "\0");
    const all = new Uint8Array(head.length + body.length); all.set(head); all.set(body, head.length);
    return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-1", all)), (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
  } : undefined,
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
/** 片刻自己的說明頁（關於、政策…）。從 App 打開的要能按「回到片刻」回 App（那一頁的連結由 web/pages/app-links.js 換） */
const OWN_PAGE = /^https:\/\/movietimetw\.com(\/(?:about|privacy|terms|delete-account)\/)$/;
function openUrl(url: string) {
  const own = OWN_PAGE.exec(url);
  // iPhone App：開 www. 的那一份，頁面上連回 movietimetw.com 才算不同網域，iOS 才會跳回 App
  if (own && SHELL) { openHere("https://www.movietimetw.com" + own[1]); return; }
  // Android App：在 App 裡換頁，不另開分頁（另開的會跑到 Chrome，回不來）；記下現在這一頁，回來時沒留住畫面也開得回去
  if (own && g.__twa) { keepPlace(); location.href = own[1]; return; }
  // App 測試的安裝說明（/test/）：跟片刻同一個網域才記得住做到第幾步；主畫面版在原地換頁，回來時開回原本那一頁
  const test = /^https:\/\/movietimetw\.com(\/test\/(?:#\w+)?)$/.exec(url);
  if (test && !SHELL) { if (standalone()) { keepPlace(); location.href = test[1]; } else openHere(test[1]); return; }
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
/** 把簡介翻譯成繁體中文（只帶簡介的文字）：iPhone App 跳 Apple 的翻譯面板（TranslatePlugin.swift，iOS 17.4 以上）、
 *  Android App 跳 Google 翻譯的小視窗（TranslatePlugin.java，有裝才有）；開不了的和瀏覽器都開 Google 翻譯的網頁 */
g.__translate = async (text: string): Promise<void> => {
  const p = SHELL ? capPlugin("Translate") : null;
  if (p) { try { await p.open({ text }); return; } catch (_) {} }
  openUrl("https://translate.google.com/?sl=auto&tl=zh-TW&op=translate&text=" + encodeURIComponent(text.slice(0, 1800)));
};
/** 網頁上直接顯示的 QR Code（SVG；白底，深色模式也掃得到） */
g.__qrSvg = (text: string, label = "安裝說明的 QR Code"): string => {
  const m = qrMatrix(text); if (!m) return "";
  const n = m.length; let d = "";
  for (let r = 0; r < n; r++) for (let q = 0; q < n; q++) if (m[r][q]) d += `M${q + 3} ${r + 3}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 6} ${n + 6}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 6}v${n + 6}H0z"/><path fill="#0b0b0d" d="${d}"/></svg>`;
};
g.Safari = { open: async (url: string) => openUrl(url), openInApp: async (url: string) => openUrl(url) };

g.Pasteboard = {
  copy(text: string) {
    navigator.clipboard?.writeText(text).catch(() => {});
  },
  // 瀏覽器不能同步讀剪貼簿，改請使用者貼上
  paste: () => window.prompt("請貼上內容") || "",
};

// Android App：App 裡的網頁沒有瀏覽器的分享功能，接到 Android 的分享選單（SharePlugin.java）；其他程式照舊用 navigator.share。
// 分享檔案時選單裡有「儲存到手機」；droidSave = 直接存（圖片進相簿、其他進「下載」），舊版 Android 存不了回 false
const b64Files = (files: File[]) => Promise.all(files.map(async (f) => ({ name: f.name, type: f.type || "application/octet-stream", data: await new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = no; r.readAsDataURL(f); }) })));
if (DROID) {
  const put = (k: string, v: unknown) => { try { Object.defineProperty(navigator, k, { value: v, configurable: true }); } catch (_) {} };
  put("canShare", () => !!capPlugin("ShareOut"));
  put("share", async (d: { files?: File[]; text?: string; url?: string; title?: string }) => {
    await capPlugin("ShareOut").send({ text: [d.text, d.url].filter(Boolean).join("\n"), files: await b64Files(d.files || []) });
  });
}
const droidSave = async (files: File[]): Promise<boolean> => { try { await capPlugin("ShareOut").save({ files: await b64Files(files) }); return true; } catch (_) { return false; } };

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

// ── 個人頁名片圖：分享個人頁時附上一張圖（頭像、暱稱、五個數字、自介、社群帳號、片刻的網址）──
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
  // 先量高度：頭像區 → 五個數字 → 自介 → 社群帳號 → 底下的片刻標記
  m.font = `40px ${FONT}`; const bio = wrapText(m, sp.bio, CW, 3, true);
  m.font = `600 32px ${FONT}`;
  const pills: { x: number; y: number; w: number; t: string }[] = []; let px = 0, py = 0;
  for (const so of sp.socials) { const t = `${so.name}  ${so.handle}`; const w = Math.min(CW, m.measureText(t).width + 56); if (px && px + w > CW) { px = 0; py += 84; } pills.push({ x: px, y: py, w, t }); px += w + 18; }
  const top = P + IN, avatar = 232;
  const numY = top + avatar + 44, bioY = numY + (sp.stats.length ? 112 + 44 : 6), pillY = bioY + (bio.length ? bio.length * 56 + 24 : 0), footY = pillY + (pills.length ? py + 68 + 44 : 0);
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
  // 暱稱：頭像右邊，上下置中
  const tx = X + avatar + 52, tw = W - X - tx;
  c.textAlign = "left"; c.fillStyle = "#f2f2f7";
  let size = 76; c.font = `700 ${size}px ${FONT}`; while (c.measureText(sp.name).width > tw && size > 40) { size -= 2; c.font = `700 ${size}px ${FONT}`; }
  c.fillText(sp.name, tx, ay + 4);
  // 數字：頭像下面一排，每格等寬置中（跟個人頁一樣）
  c.textBaseline = "alphabetic"; c.textAlign = "center";
  const col = CW / sp.stats.length;
  sp.stats.forEach((st, i) => {
    const cx = X + (i + 0.5) * col;
    c.fillStyle = "#f2f2f7"; c.font = `700 56px ${FONT}`; c.fillText(st.n >= 10000 ? `${(st.n / 10000).toFixed(st.n >= 100000 ? 0 : 1)} 萬` : String(st.n), cx, numY + 50, col - 18);
    c.fillStyle = "#98989d"; c.font = `34px ${FONT}`; c.fillText(st.label, cx, numY + 102);
  });
  c.textAlign = "left";
  // 自介
  c.fillStyle = "#f2f2f7"; c.font = `40px ${FONT}`; bio.forEach((l, i) => c.fillText(l, X, bioY + 42 + i * 56));
  // 社群帳號
  c.font = `600 32px ${FONT}`; c.textBaseline = "middle";
  for (const pl of pills) { rr(c, X + pl.x, pillY + pl.y, pl.w, 68, 34); c.strokeStyle = "rgba(255,255,255,.2)"; c.lineWidth = 2.5; c.stroke(); c.fillStyle = "#c7c7cc"; c.fillText(pl.t, X + pl.x + 28, pillY + pl.y + 35, pl.w - 56); }
  // 底下：片刻的標記和個人頁的網址
  c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(X, footY, CW, 2);
  // 跟年度回顧、排行、貼文圖卡同一個標記：App 圖示＋「片刻」（圖示沒載到才只寫字）
  const LG = 88, ly = footY + 31, lx = logo ? X + LG + 22 : X; // 圖示跨「片刻」和標語兩行，上下緣對齊字，跟電影圖卡一樣
  if (logo) { c.save(); rr(c, X, ly, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, X, ly, LG, LG); c.restore(); }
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

// ── 對話框圖卡（電影圖卡、貼文圖卡共用；使用者定的版面，2026-12）──
// 海報照寬度鋪滿、靠上，下面用黑色漸層慢慢收到全黑；下半是聊天軟體樣式的對話框（左邊頭像、左下角小尾巴），
// 最下面一列左邊片刻標記、右邊 QR Code＋說明（一個元件），兩邊對同一條水平中線。
// 排版照格線：左右邊界 M＝60，8 欄、欄距 24（一欄 99）；垂直的間距、高度都是 8 的倍數。頭像在第 1 欄、對話框佔第 2～8 欄。
type NoteSpec = { name: string; color: string; ink: string; emoji: string; photo?: string; s: number; text: string; title: string; sub: string; poster: string; link: string; scan: string; dark?: boolean; tone?: string; up?: { name: string; color: string; ink: string; emoji: string; photo?: string; s: number; text: string } };
type MovieSpec = { title: string; poster: string; link: string; scan: string; name?: string; color?: string; ink?: string; emoji?: string; photo?: string; text?: string; tone?: string /* moon = 深藍（徽章） */; plain?: boolean /* 只有海報：不放頭像和對話框 */ };
/** 一則對話：頭像＋（對話框上面的小字：暱稱、分數）＋內文。room＝放得下多少字（中文字算 5、英數算 1），rows＝最多幾行；超過用「…」。text 空的＝留白的對話框 */
type ChatMsg = { name?: string; color?: string; ink?: string; emoji?: string; photo?: string; label?: string; stars?: number /* 分數（滿分 10）：畫成五顆星，接在小字後面；沒有內文時畫在對話框裡 */; text: string; room: number; rows: number };
type ChatSpec = { title: string; poster: string; link: string; scan: string; msgs: ChatMsg[]; tone?: string };
/** 圖卡的配色：底、對話框底、對話框的字、對話框裡的星星（有／沒有） */
const TONES: Record<string, { rgb: string; bub: string; ink: string; star: string; line: string }> = {
  black: { rgb: "0,0,0", bub: "#ffffff", ink: "#1c1c1e", star: "#ff9f0a", line: "#c7c7cc" },
  moon: { rgb: "11,31,92", bub: "#dfe8ff", ink: "#0b1f5c", star: "#1f4fd8", line: "#8ea6e0" }, // 深藍：寫滿 5 部片（徽章「第五場」）
};
const MG = { M: 60, GUT: 24, N: 8 };
const mgCol = (W: number) => (W - MG.M * 2 - MG.GUT * (MG.N - 1)) / MG.N;
const mgX = (W: number, col: number) => MG.M + (col - 1) * (mgCol(W) + MG.GUT); // 第 col 欄的左緣（從 1 算）
const mgW = (W: number, span: number) => span * mgCol(W) + (span - 1) * MG.GUT;
/** 圖卡上要放大的海報：換成來源有的大張（開眼的 pl_ 只有 250 寬，px_ 是 640；TMDB 用原圖）。拿不到就用原本那張 */
const posterBig = (u: string): string => u.replace(/^(https:\/\/www\.atmovies\.com\.tw\/photo\d*\/[\w-]+\/)pl_/, "$1px_").replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+\//, "$1original/");
/** 電影圖卡的對話框放得下多少字：約 30 個中文字或 150 個英文字（使用者定的）。貼文圖卡放的是貼文本身，照行數收 */
const BUBBLE_ROOM = 150;
function bubbleLines(c: CanvasRenderingContext2D, text: string, max: number, roomMax: number, rows: number): string[] {
  const wide = (ch: string) => (ch.codePointAt(0) || 0) > 0x2e7f;
  let room = roomMax, cut = "", over = false;
  for (const ch of Array.from(String(text || "").replace(/\s+/g, " ").trim())) { room -= wide(ch) ? 5 : 1; if (room < 0) { over = true; break; } cut += ch; }
  const dots = (t: string) => t.replace(/[\s，、。,.;；:：…]+$/, "") + "…";
  if (over) cut = dots(cut);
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
  if (out.length > rows) { out.length = rows; let t = dots(out[rows - 1]); while (c.measureText(t).width > max && t.length > 1) t = dots(t.slice(0, -2)); out[rows - 1] = t; }
  return out;
}
/** 五顆星（分數滿分 10，半顆為單位）：有的填滿、沒有的空心（使用者定的；不寫「9 / 10」，會被看成日期）。x 是左緣、cy 是中線，回傳總寬 */
const starsW = (size: number) => size * 5 + Math.round(size * 0.14) * 4;
function drawStars(c: CanvasRenderingContext2D, x: number, cy: number, size: number, score10: number, fill: string, line: string): number {
  const gap = Math.round(size * 0.14), half = Math.round(Math.max(0, Math.min(10, score10))), R = size / 2, r = R * 0.42;
  for (let i = 0; i < 5; i++) {
    const cx = x + i * (size + gap) + R, part = Math.max(0, Math.min(2, half - i * 2)); // 這一顆佔幾個半顆：0、1、2
    const path = () => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, q = k % 2 ? r : R; c[k ? "lineTo" : "moveTo"](cx + Math.cos(a) * q, cy + Math.sin(a) * q + R * 0.05); } c.closePath(); };
    if (part) { c.save(); if (part === 1) { c.beginPath(); c.rect(cx - R, cy - R, R, size); c.clip(); } path(); c.fillStyle = fill; c.fill(); c.restore(); }
    path(); c.lineJoin = "round"; c.lineWidth = Math.max(2, size * 0.07); c.strokeStyle = part === 2 ? fill : line; c.stroke();
    if (part === 1) { c.save(); c.beginPath(); c.rect(cx - R - 2, cy - R, R + 2, size); c.clip(); path(); c.strokeStyle = fill; c.stroke(); c.restore(); }
  }
  return starsW(size);
}
/** 圖卡最下面一列：左邊片刻標記＋標語；右邊 QR Code 和下面的說明是一個元件（說明跟 QR Code 置中對齊、不比 QR Code 寬）。兩個元件都對同一條水平中線（axis）置中 */
function cardFoot(c: CanvasRenderingContext2D, W: number, axis: number, link: string, scan: string, logo: HTMLImageElement | null): void {
  const qr = 136, capFs = Math.min(22, Math.floor(qr / Math.max(1, Array.from(scan).length))), capGap = 14, qx = W - MG.M - qr, qy = Math.round(axis - (qr + capGap + capFs) / 2), hasQr = drawQr(c, link, qx, qy, qr, logo);
  const LG = 96, lx = MG.M + LG + MG.GUT;
  if (logo) { c.save(); rr(c, MG.M, axis - LG / 2, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, MG.M, axis - LG / 2, LG, LG); c.restore(); }
  c.textAlign = "left"; c.textBaseline = "middle";
  c.fillStyle = "#ffffff"; c.font = `800 56px ${FONT}`; c.fillText("片刻", logo ? lx : MG.M, axis - 20);
  c.fillStyle = "rgba(255,255,255,.8)"; c.font = `500 26px ${FONT}`; c.fillText(TAGLINE, logo ? lx : MG.M, axis + 30);
  if (hasQr) { c.textAlign = "center"; c.fillStyle = "rgba(255,255,255,.9)"; c.font = `600 ${capFs}px ${FONT}`; c.fillText(scan, qx + qr / 2, qy + qr + capGap + capFs / 2 + 1); }
}
/** 會員圖卡的三款：膠卷 film、拍立得 polaroid、燈箱 light。海報、連結、最下面一列跟一般圖卡相同；有字的寫在照片下面（拍立得寫在白邊上） */
const MEMBER_CARDS = ["film", "polaroid", "light"];
/** 一塊顆粒（底片的質感），鋪滿整張 */
function grain(c: CanvasRenderingContext2D, W: number, H: number, a: number): void {
  const t = document.createElement("canvas"); t.width = t.height = 220; const k = t.getContext("2d"); if (!k) return;
  const d = k.createImageData(220, 220); let r = 11;
  for (let i = 0; i < d.data.length; i += 4) { r = (r * 16807) % 2147483647; const v = r & 1 ? 255 : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = ((r >> 3) % 100) * .01 * a * 255; }
  k.putImageData(d, 0, 0); const p = c.createPattern(t, "repeat"); if (p) { c.fillStyle = p; c.fillRect(0, 0, W, H); }
}
/** 把海報縮到很小再放大＝柔焦的底色（Safari 的畫布沒有 filter: blur） */
function softBg(c: CanvasRenderingContext2D, src: CanvasImageSource, sw: number, sh: number, x: number, y: number, w: number, h: number): void {
  let t = document.createElement("canvas"); t.width = 9; t.height = 13; let k = t.getContext("2d"); if (!k) return;
  k.imageSmoothingQuality = "high"; k.drawImage(src, 0, 0, sw, sh, 0, 0, 9, 13);
  for (const n of [4, 4, 4]) { const u = document.createElement("canvas"); u.width = t.width * n; u.height = t.height * n; k = u.getContext("2d"); if (!k) return; k.imageSmoothingEnabled = true; k.imageSmoothingQuality = "high"; k.drawImage(t, 0, 0, u.width, u.height); t = u; }
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(t, x, y, w, h);
}
async function memberPoster(sp: ChatSpec, kind: "story" | "post", withPoster = true): Promise<Blob | null> {
  await cardFont(JSON.stringify(sp) + "回覆：");
  const story = kind === "story", W = 1080, H = story ? 1920 : 1350, B = H - (story ? 72 : 12), axis = B - 48 - 88, film = sp.tone === "film", pola = sp.tone === "polaroid";
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const big = withPoster ? posterBig(sp.poster) : "";
  const [logo, p0] = await Promise.all([loadImg("/icon-192.png", false), loadImg(big, true)]);
  const im = p0 || (big !== sp.poster && withPoster ? await loadImg(sp.poster, true) : null);
  // 照片一律是 2:3：海報裁成 2:3；沒有海報的畫片名
  const P = document.createElement("canvas"); P.width = 720; P.height = 1080;
  const q = P.getContext("2d"); if (!q) return null;
  q.imageSmoothingQuality = "high";
  if (im) { const k = Math.max(720 / im.width, 1080 / im.height), w = 720 / k, h = 1080 / k; q.drawImage(im, (im.width - w) / 2, (im.height - h) / 2, w, h, 0, 0, 720, 1080); }
  else {
    const g = q.createLinearGradient(0, 0, 720, 1080); g.addColorStop(0, "#5a4bd0"); g.addColorStop(.5, "#c04a86"); g.addColorStop(1, "#f08a54"); q.fillStyle = g; q.fillRect(0, 0, 720, 1080);
    q.fillStyle = "#fff"; q.textAlign = "center"; q.textBaseline = "middle"; q.font = `700 72px ${FONT}`; const ls = wrapText(q, sp.title, 600, 4); ls.forEach((l, i) => q.fillText(l, 360, 540 + (i - (ls.length - 1) / 2) * 100));
  }
  // 字：最後一則是主角（貼文圖卡分享留言時，上面多一行它回的是誰）
  const m = sp.msgs[sp.msgs.length - 1], up = sp.msgs.length > 1 ? sp.msgs[0] : null, FS = pola ? (story ? 40 : 34) : 42, LH = pola ? (story ? 58 : 50) : 60;
  let tw = pola ? 660 : W - MG.M * 2;
  c.font = `600 ${FS}px ${FONT}`;
  const fit = () => {
    c.font = `600 ${FS}px ${FONT}`; const ls = m && m.text ? bubbleLines(c, m.text, tw, m.room, Math.min(m.rows, pola || !story ? 3 : 5)) : [];
    for (let i = 1; i < ls.length; i++) { const p = /^[，。、！？；：）」』]/.exec(ls[i]); if (p) { ls[i - 1] += p[0]; ls[i] = ls[i].slice(1); } } // 標點不放在行首：掛在上一行的最後面
    return ls.filter(Boolean);
  };
  let lines = fit();
  const label = m && m.label ? m.label + (up && up.label ? ` 回覆 ${up.label}` : "") : "", LB = label ? 52 : 0;
  let textH = lines.length * LH + LB;
  /** 小字（暱稱、星星）＋內文，y 是最上緣 */
  const words = (x: number, y: number, ink: string, dim: string, star: string, line: string) => {
    c.textAlign = "left"; c.textBaseline = "middle";
    if (label) { const st = m.stars != null ? starsW(26) + 14 : 0; c.font = `600 28px ${FONT}`; const t = wrapText(c, label, tw - st, 1)[0] || ""; c.fillStyle = dim; c.fillText(t, x, y + 18); if (st) drawStars(c, x + c.measureText(t).width + 14, y + 17, 26, m.stars!, star, line); }
    c.fillStyle = ink; c.font = `600 ${FS}px ${FONT}`; lines.forEach((l, i) => c.fillText(l, x, y + LB + i * LH + LH / 2));
  };
  const pw = P.width, ph = P.height, foot = axis - 88; // foot：最下面一列的上緣
  const shadeUp = (from: number, rgb: string, a: number) => { const g = c.createLinearGradient(0, from, 0, H); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.45, `rgba(${rgb},${a * .82})`); g.addColorStop(.7, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},${a})`); c.fillStyle = g; c.fillRect(0, from, W, H - from); };
  if (film) {
    softBg(c, P, pw, ph, -160, -160, W + 320, H + 320); c.fillStyle = "rgba(8,6,10,.5)"; c.fillRect(0, 0, W, H);
    // 膠卷：斜的一條，三格畫面，中間那格完整；兩側齒孔、片邊的橘色字
    const fw = story ? 655 : 520, fh = fw * 1.5, gap = 38, sw = fw + 240, cy = story ? 800 : 500;
    c.save(); c.translate(W / 2, cy); c.rotate(-5 * Math.PI / 180);
    c.save(); c.shadowColor = "rgba(0,0,0,.7)"; c.shadowBlur = 90; c.shadowOffsetY = 40;
    const g = c.createLinearGradient(-sw / 2, 0, sw / 2, 0); for (const [p, k] of [[0, "#1b0d08"], [.12, "#3a1c10"], [.5, "#241009"], [.88, "#3a1c10"], [1, "#1b0d08"]] as [number, string][]) g.addColorStop(p, k);
    c.fillStyle = g; c.fillRect(-sw / 2, -1600, sw, 3200); c.restore();
    for (let y = -1580; y < 1600; y += 100) for (const x of [-sw / 2 + 18, sw / 2 - 54]) { rr(c, x, y, 36, 50, 11); c.fillStyle = "#e9b98a"; c.fill(); c.strokeStyle = "rgba(60,20,0,.55)"; c.lineWidth = 3; c.stroke(); }
    for (const k of [-1, 0, 1]) { const y = -fh / 2 + k * (fh + gap); c.save(); rr(c, -fw / 2, y, fw, fh, 14); c.clip(); c.drawImage(P, -fw / 2, y, fw, fh); c.restore(); rr(c, -fw / 2, y, fw, fh, 14); c.strokeStyle = "rgba(255,220,180,.25)"; c.lineWidth = 3; c.stroke(); }
    c.fillStyle = "#ffb35e"; c.font = `700 27px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle";
    const d = new Date(Date.now() + 288e5).toISOString();
    for (const [t, x, y] of [["800T   12", -sw / 2 + 88, -fh * .28], [`12A   ${d.slice(0, 4)} / ${d.slice(5, 7)}`, sw / 2 - 88, fh * .12]] as [string, number, number][]) { c.save(); c.translate(x, y); c.rotate(Math.PI / 2); c.fillText(t, 0, 0); c.restore(); }
    c.restore();
    // 漏光
    c.save(); c.globalCompositeOperation = "screen";
    for (const [x, y, r, col] of [[W, H * .12, 720, "255,120,40"], [0, H * .62, 520, "255,70,60"]] as [number, number, number, string][]) { const l = c.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(${col},.7)`); l.addColorStop(1, `rgba(${col},0)`); c.fillStyle = l; c.fillRect(0, 0, W, H); }
    c.restore(); grain(c, W, H, .13);
    shadeUp(foot - textH - (textH ? 330 : 240), "8,4,4", .94);
    if (textH) words(MG.M, foot - 44 - textH, "#fff", "rgba(255,255,255,.88)", "#ffc45c", "rgba(255,255,255,.5)");
  } else if (pola) {
    softBg(c, P, pw, ph, -200, -200, W + 400, H + 400); c.fillStyle = "rgba(8,6,10,.24)"; c.fillRect(0, 0, W, H); grain(c, W, H, .1);
    shadeUp(H - 480, "8,8,14", .78);
    // 白邊下緣：有字就照字的高度，沒字留一塊空白可以自己寫
    // 白邊跟著照片的寬度走，字在照片的寬度裡換行（行數變了照片會跟著變小，重算幾次就穩定）
    const M = story ? 48 : 38, room = foot - (story ? 150 : 44) - 50;
    let cap = 0, iw = 0;
    for (let i = 0; i < 4; i++) { cap = Math.max(textH + (story ? 84 : 64), story ? 170 : 130); iw = Math.min(684, (room - M - cap) / 1.5); tw = iw - 8; lines = fit(); textH = lines.length * LH + LB; }
    cap = Math.max(textH + (story ? 84 : 64), story ? 170 : 130); iw = Math.min(684, (room - M - cap) / 1.5);
    const ih = iw * 1.5, cw = iw + M * 2, ch = M + ih + cap, cy = (story ? 150 : 44) + room / 2;
    c.save(); c.translate(W / 2, cy); c.rotate(-2.2 * Math.PI / 180);
    c.save(); c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 110; c.shadowOffsetY = 60; const g = c.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2); g.addColorStop(0, "#fdfbf5"); g.addColorStop(1, "#ece6da"); rr(c, -cw / 2, -ch / 2, cw, ch, 12); c.fillStyle = g; c.fill(); c.restore();
    const x = -iw / 2, y = -ch / 2 + M;
    c.drawImage(P, x, y, iw, ih);
    const s = c.createLinearGradient(x, y, x + iw, y + ih * .6); s.addColorStop(0, "rgba(255,255,255,.24)"); s.addColorStop(.4, "rgba(255,255,255,0)"); c.fillStyle = s; c.fillRect(x, y, iw, ih);
    c.strokeStyle = "rgba(30,16,10,.35)"; c.lineWidth = 3; c.strokeRect(-cw / 2 + M, y, cw - M * 2, ih);
    if (textH) words(-cw / 2 + M + 4, y + ih + (cap - textH) / 2, "#2b2622", "#6a5f57", "#b4761a", "#9d9186");
    c.restore();
  } else {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#17141a"); g.addColorStop(.7, "#0d0b10"); g.addColorStop(.701, "#050406"); g.addColorStop(1, "#0b090c"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const top = story ? 180 : 70, F = 34, ih = Math.min(1071, foot - top - F * 2 - (textH ? textH + 90 : story ? 260 : 60)), iw = ih / 1.5, x = (W - iw) / 2, y = top + F;
    // 燈箱照在牆上的光：柔焦的海報，邊緣淡出
    const t = document.createElement("canvas"); t.width = 540; t.height = H / 2; const k = t.getContext("2d");
    if (k) { softBg(k, P, pw, ph, (x - 260) / 2, (y - 300) / 2, (iw + 520) / 2, (ih + 600) / 2); k.globalCompositeOperation = "destination-in"; k.save(); k.translate(270, (y + ih / 2) / 2); k.scale((iw + 520) / 4, (ih + 600) / 4); const e = k.createRadialGradient(0, 0, 0, 0, 0, 1); for (let i = 0; i <= 10; i++) { const t2 = i / 10; e.addColorStop(t2, `rgba(0,0,0,${(0.85 * (1 - t2) ** 2 * (1 + 2 * t2)).toFixed(3)})`); } k.fillStyle = e; k.fillRect(-9, -9, 18, 18); k.restore(); c.drawImage(t, 0, 0, W, H); }
    // 地上的倒影
    const u = document.createElement("canvas"); u.width = W; u.height = Math.round(ih * .5); const v = u.getContext("2d");
    if (v && !textH) {
      v.save(); v.translate(0, ih); v.scale(1, -1); softBg(v, P, pw, ph, x - 30, 0, iw + 60, ih); v.restore(); // 地板是霧面的：柔焦、往下和左右淡掉
      v.globalCompositeOperation = "destination-in";
      let e = v.createLinearGradient(0, 0, 0, u.height); e.addColorStop(0, "rgba(0,0,0,.5)"); e.addColorStop(.45, "rgba(0,0,0,.16)"); e.addColorStop(1, "rgba(0,0,0,0)"); v.fillStyle = e; v.fillRect(0, 0, W, u.height);
      e = v.createLinearGradient(x - 30, 0, x + iw + 30, 0); e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(.16, "#000"); e.addColorStop(.84, "#000"); e.addColorStop(1, "rgba(0,0,0,0)"); v.fillStyle = e; v.fillRect(0, 0, W, u.height);
      c.drawImage(u, 0, y + ih + F + 14);
    }
    if (v && !textH) { v.translate(0, 90); v.scale(1, -1); v.drawImage(P, 0, 0, 60, 90); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = "destination-in"; const e = v.createLinearGradient(0, 0, 0, 42); e.addColorStop(0, "rgba(0,0,0,.5)"); e.addColorStop(1, "rgba(0,0,0,0)"); v.fillStyle = e; v.fillRect(0, 0, 60, 90); c.drawImage(u, x, y + ih + F + 36, iw, ih); }
    grain(c, W, H, .07);
    c.save(); c.shadowColor = "rgba(0,0,0,.65)"; c.shadowBlur = 90; c.shadowOffsetY = 44; const f = c.createLinearGradient(x - F, y - F, x + iw + F, y + ih + F); for (const [p, col] of [[0, "#8d8791"], [.12, "#232026"], [.5, "#3a363e"], [.84, "#141216"], [1, "#5a5560"]] as [number, string][]) f.addColorStop(p, col);
    rr(c, x - F, y - F, iw + F * 2, ih + F * 2, 22); c.fillStyle = f; c.fill(); c.restore();
    c.save(); c.shadowColor = "rgba(255,236,206,.6)"; c.shadowBlur = 46; c.fillStyle = "#fff"; c.fillRect(x, y, iw, ih); c.restore();
    c.drawImage(P, x, y, iw, ih);
    c.save(); c.globalCompositeOperation = "screen"; c.fillStyle = "rgba(255,244,224,.07)"; c.fillRect(x, y, iw, ih); c.restore();
    const s = c.createLinearGradient(x, y, x + iw, y + ih * .7); s.addColorStop(0, "rgba(255,255,255,.2)"); s.addColorStop(.32, "rgba(255,255,255,0)"); s.addColorStop(1, "rgba(255,255,255,.04)"); c.fillStyle = s; c.fillRect(x, y, iw, ih);
    shadeUp(H - 460, "5,4,6", .8);
    if (textH) words(MG.M, foot - 50 - textH, "#fff", "rgba(255,255,255,.85)", "#ffc45c", "rgba(255,255,255,.5)");
  }
  cardFoot(c, W, axis, sp.link, sp.scan, logo);
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); }
  catch (_) { return withPoster ? memberPoster(sp, kind, false) : null; }
}
async function chatCard(sp: ChatSpec, kind: "story" | "post", withPoster = true): Promise<Blob | null> {
  if (MEMBER_CARDS.indexOf(sp.tone || "") >= 0) return memberPoster(sp, kind, withPoster);
  await cardFont(JSON.stringify(sp));
  const story = kind === "story";
  const W = 1080, H = story ? 1920 : 1350, B = H - (story ? 72 : 12); // 最下面一列到圖的下緣：限時動態留 120——IG 把留言泡泡放在圖的左下角（上緣約在下緣往上 145），片刻標記的下緣要在它上面（現在是 160），右邊的 QR Code 不會被蓋到所以可以低一點（使用者實測，2026-12）；貼文留 60（跟左右邊界一樣）
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const big = withPoster ? posterBig(sp.poster) : "";
  const [logo, poster0, faces] = await Promise.all([loadImg("/icon-192.png", false), loadImg(big, true), Promise.all(sp.msgs.map((m) => faceImg(m.photo)))]);
  const poster = poster0 || (big !== sp.poster && withPoster ? await loadImg(sp.poster, true) : null);
  const tone = TONES[sp.tone || ""] || TONES.black, solid = `rgb(${tone.rgb})`;
  c.fillStyle = solid; c.fillRect(0, 0, W, H);
  const pH = poster ? Math.round(poster.height * (W / poster.width)) : 0;
  if (poster) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high"; c.drawImage(poster, 0, 0, W, pH); }
  else { c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#ffffff"; c.font = `700 72px ${FONT}`; wrapText(c, sp.title, W - MG.M * 2, 3).forEach((l, k) => c.fillText(l, W / 2, 400 + k * 104)); } // 沒有海報：上面寫片名
  // 由下往上排（都是 8 的倍數）：下邊界 48 → 最下面一列（片刻標記、QR Code＋說明，高 176）→ 間距 48 → 對話框（一則一則往上疊，間距 24）
  const rowH = 176, footB = B - 48, fy = footB - rowH, axis = fy + rowH / 2; // axis：最下面一列的水平中線，左右兩邊都對這條線置中
  // 對話框：字 44px（很長的貼文用 36px）、寬度跟著字走，最寬到第 8 欄；沒有字的留兩行高的空白，給使用者到限時動態自己寫
  const PX = 36, PY = 18, maxW = mgW(W, 7), LBH = 44, GAP = 24, bx = mgX(W, 2);
  const boxes = sp.msgs.map((m) => {
    let FS = 44, LH = 58; c.font = `500 ${FS}px ${FONT}`;
    let lines = m.text ? bubbleLines(c, m.text, maxW - PX * 2, m.room, 99) : [];
    if (lines.length > 6) { FS = 36; LH = 50; c.font = `500 ${FS}px ${FONT}`; }
    lines = m.text ? bubbleLines(c, m.text, maxW - PX * 2, m.room, m.rows) : [];
    const starOnly = !m.text && m.stars != null; // 只有分數的貼文：對話框裡畫五顆星
    const w = starOnly ? starsW(48) + PX * 2 : lines.length ? Math.max(120, Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width))) + PX * 2) : maxW;
    const h = (starOnly ? 1 : Math.max(lines.length, lines.length ? 1 : 2)) * LH + PY * 2;
    return { m, FS, LH, lines, w, h, starOnly, lb: m.label ? LBH : 0, t: 0, b: 0 };
  });
  let y = fy - 48;
  for (let k = boxes.length - 1; k >= 0; k--) { const x = boxes[k]; x.b = y; x.t = y - x.h; y = x.t - x.lb - GAP; }
  const top = boxes.length ? boxes[0].t - boxes[0].lb : fy - 48; // 沒有對話框（只有海報的版本）：漸層照最下面一列算
  // 黑色漸層：從對話框上方很遠的地方開始慢慢變暗，到海報的下緣（或最下面一列）剛好全黑，中間沒有一條切線
  const gEnd = Math.min(poster ? pH : fy, fy), g0 = Math.min(top - 320, gEnd - 640), shade = c.createLinearGradient(0, g0, 0, gEnd);
  for (const [p, a] of [[0, 0], [0.2, 0.08], [0.4, 0.28], [0.6, 0.55], [0.8, 0.82], [0.92, 0.95], [1, 1]]) shade.addColorStop(p, `rgba(${tone.rgb},${a})`);
  c.fillStyle = shade; c.fillRect(0, g0, W, gEnd - g0); c.fillStyle = solid; c.fillRect(0, gEnd, W, H - gEnd);
  // 對話框上面有小字（暱稱、分數）時，那一行的高度再多壓一層暗：海報上的字（演員表之類）退掉，小字才看得清楚
  if (boxes.some((x) => x.lb) && top < gEnd) { const d0 = top - 260, dim = c.createLinearGradient(0, d0, 0, top); dim.addColorStop(0, `rgba(${tone.rgb},0)`); dim.addColorStop(0.6, `rgba(${tone.rgb},.4)`); dim.addColorStop(1, `rgba(${tone.rgb},.62)`); c.fillStyle = dim; c.fillRect(0, d0, W, top - d0); c.fillStyle = "rgba(0,0,0,.62)"; c.fillRect(0, top, W, gEnd - top); }
  const av = 96;
  boxes.forEach((x, k) => {
    const m = x.m, ax = MG.M + av / 2, ay = x.b - av / 2;
    // 頭像：第 1 欄，底部跟對話框的底對齊（像聊天室）
    c.beginPath(); c.arc(ax, ay, av / 2, 0, Math.PI * 2); c.fillStyle = m.color || "#8e8e93"; c.fill();
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = m.ink || "#fff"; c.font = m.emoji ? `50px ${FONT}` : `700 42px ${FONT}`; c.fillText(m.emoji || Array.from(m.name || "")[0] || "🎬", ax, ay + 3);
    drawFace(c, faces[k], ax, ay, av / 2);
    // 對話框上面的小字（暱稱、分數）
    if (m.label) { c.save(); c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 12; c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = "rgba(255,255,255,.92)"; c.font = `600 28px ${FONT}`; const withStars = m.stars != null && !x.starOnly, room = maxW - PX - (withStars ? starsW(28) + 16 : 0), name = wrapText(c, m.label, room, 1)[0] || ""; c.fillText(name, bx + PX / 2, x.t - LBH / 2 - 2); if (withStars) drawStars(c, bx + PX / 2 + c.measureText(name).width + 16, x.t - LBH / 2 - 3, 28, m.stars!, "#ffd60a", "rgba(255,255,255,.75)"); c.restore(); }
    // 對話框的形狀照一般聊天軟體（iMessage）：只有一行時兩端是半圓，多行時圓角維持一行高的一半；左下角一個小尾巴指向頭像
    const R = Math.min(46, x.h / 2), T = x.t, Bm = x.b, w = x.w;
    c.save(); c.shadowColor = "rgba(0,0,0,.3)"; c.shadowBlur = 30; c.shadowOffsetY = 8;
    c.beginPath(); c.moveTo(bx + R, T); c.lineTo(bx + w - R, T); c.arcTo(bx + w, T, bx + w, T + R, R); c.lineTo(bx + w, Bm - R); c.arcTo(bx + w, Bm, bx + w - R, Bm, R);
    c.lineTo(bx + 24, Bm); c.quadraticCurveTo(bx + 4, Bm + 2, bx - 18, Bm + 2); c.quadraticCurveTo(bx, Bm - 6, bx, Bm - 34);
    c.lineTo(bx, T + R); c.arcTo(bx, T, bx + R, T, R); c.closePath();
    c.fillStyle = tone.bub; c.fill(); c.restore();
    if (x.starOnly) drawStars(c, bx + PX, T + x.h / 2, 48, m.stars!, tone.star, tone.line);
    if (x.lines.length) { c.textAlign = "left"; c.textBaseline = "middle"; c.fillStyle = tone.ink; c.font = `500 ${x.FS}px ${FONT}`; x.lines.forEach((l, i) => c.fillText(l, bx + PX, T + PY + x.LH * i + x.LH / 2 + 2)); }
  });
  cardFoot(c, W, axis, sp.link, sp.scan, logo);
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  try { return await new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png")); }
  catch (_) { return withPoster ? chatCard(sp, kind, false) : null; } // 海報讓畫布不能匯出就不放海報再畫一次
}
/** 電影圖卡：一個對話框，帶自己的貼文（約 30 個中文字）或留白；也可以只有海報（不放頭像和對話框） */
const movieCard = (sp: MovieSpec, kind: "story" | "post") => chatCard({ title: sp.title, poster: sp.poster, link: sp.link, scan: sp.scan, tone: sp.tone, msgs: sp.plain ? [] : [{ name: sp.name, color: sp.color, ink: sp.ink, emoji: sp.emoji, photo: sp.photo, text: sp.text || "", room: BUBBLE_ROOM, rows: 5 }] }, kind);
/** 貼文圖卡：同一種版面，對話框裡是那則貼文（上面小字寫暱稱，後面接五顆星；只有分數的貼文框裡畫五顆星）。分享的是留言就疊兩則：上面是它回的那則貼文（只留前幾行） */
const noteCard = (sp: NoteSpec, kind: "story" | "post") => {
  const one = (o: { name: string; color: string; ink: string; emoji: string; photo?: string; s: number; text: string }, rows: number): ChatMsg =>
    ({ name: o.name, color: o.color, ink: o.ink, emoji: o.emoji, photo: o.photo, label: o.name, stars: o.s ? o.s : undefined, text: o.text || "", room: 9999, rows });
  return chatCard({ title: sp.title, poster: sp.poster, link: sp.link, scan: sp.scan, tone: sp.tone, msgs: sp.up ? [one(sp.up, 3), one(sp, story9(kind) ? 8 : 5)] : [one(sp, story9(kind) ? 10 : 6)] }, kind);
};
const story9 = (k: string) => k === "story";
const yearUrls: Record<string, string> = {};
const noteUrls: Record<string, string> = {};
/** 畫短評圖卡，回傳可以直接放進 <img> 的網址（同一份內容只畫一次） */
g.ShareSheet.noteImage = async (spec: NoteSpec, kind: "story" | "post" = "story"): Promise<string> => {
  const key = kind + JSON.stringify(spec);
  if (noteUrls[key]) return noteUrls[key];
  const blob = await withProg("產生貼文圖卡", () => noteCard(spec, kind)).catch(() => null);
  return blob ? (noteUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 畫電影圖卡（滿版海報＋對話框），回傳可以直接放進 <img> 的網址（同一份內容只畫一次） */
const movieUrls: Record<string, string> = {};
g.ShareSheet.movieImage = async (spec: MovieSpec, kind: "story" | "post"): Promise<string> => {
  const key = kind + JSON.stringify(spec);
  if (movieUrls[key]) return movieUrls[key];
  const blob = await withProg("產生電影圖卡", () => movieCard(spec, kind)).catch(() => null);
  return blob ? (movieUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 邀請圖卡（限時動態 9:16）：放映廳滿版（/invite-card.jpg，前排中間那張椅子打亮），銀幕上寫字；最下面一列跟電影圖卡同一個位置 */
type InviteSpec = { name: string; color: string; ink: string; emoji: string; photo?: string; link: string };
async function inviteCard(sp: InviteSpec): Promise<Blob | null> {
  const T1 = ["幫你留了", "一個位子"], T2 = ["查全台場次、記下看過的片，", "來片刻一起看電影。"], SCAN = "掃描入座";
  await cardFont(JSON.stringify(sp) + T1.join("") + T2.join("") + SCAN + "邀請你");
  const W = 1080, H = 1920, B = H - 72;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const [bg, logo, face] = await Promise.all([loadImg("/invite-card.jpg", false), loadImg("/icon-192.png", false), faceImg(sp.photo)]);
  if (!bg) return null;
  c.imageSmoothingQuality = "high"; c.drawImage(bg, 0, 0, W, H);
  const x = 228;
  c.textAlign = "left"; c.textBaseline = "middle";
  c.fillStyle = "#1d0f1c"; c.font = `700 100px ${FONT}`; T1.forEach((t, i) => c.fillText(t, x, 462 + i * 122));
  c.fillStyle = "#2a0f22"; c.font = `600 38px ${FONT}`; T2.forEach((t, i) => c.fillText(t, x, 712 + i * 56));
  const r = 48, cy = 884;
  c.beginPath(); c.arc(x + r, cy, r + 5, 0, Math.PI * 2); c.fillStyle = "rgba(255,255,255,.85)"; c.fill();
  c.beginPath(); c.arc(x + r, cy, r, 0, Math.PI * 2); c.fillStyle = sp.color; c.fill();
  c.textAlign = "center"; c.fillStyle = sp.ink; c.font = sp.emoji ? `52px ${FONT}` : `700 42px ${FONT}`; c.fillText(sp.emoji || Array.from(sp.name)[0] || "?", x + r, cy + 3);
  drawFace(c, face, x + r, cy, r);
  c.textAlign = "left"; c.fillStyle = "#ffffff"; c.font = `700 40px ${FONT}`;
  const tail = "邀請你", tw = c.measureText(tail).width; c.fillText((wrapText(c, sp.name, 480 - tw, 1)[0] || "") + tail, x + r * 2 + 24, cy + 2);
  const shade = c.createLinearGradient(0, H - 560, 0, H); shade.addColorStop(0, "rgba(8,4,8,0)"); shade.addColorStop(.6, "rgba(8,4,8,.8)"); shade.addColorStop(1, "rgba(8,4,8,.92)"); c.fillStyle = shade; c.fillRect(0, H - 560, W, 560);
  // 最下面一列：左邊片刻標記＋標語，右邊 QR Code＋說明，對同一條水平中線
  const axis = B - 48 - 88, qr = 176, fs = 24, gap = 14, qx = W - MG.M - qr, qy = Math.round(axis - (qr + gap + fs) / 2), LG = 96, lx = MG.M + LG + MG.GUT;
  if (!drawQr(c, sp.link, qx, qy, qr, logo)) return null;
  if (logo) { c.save(); rr(c, MG.M, axis - LG / 2, LG, LG, LG * 0.24); c.clip(); c.drawImage(logo, MG.M, axis - LG / 2, LG, LG); c.restore(); }
  c.fillStyle = "#ffffff"; c.font = `800 56px ${FONT}`; c.fillText("片刻", logo ? lx : MG.M, axis - 20);
  c.fillStyle = "rgba(255,255,255,.8)"; c.font = `500 26px ${FONT}`; c.fillText(TAGLINE, logo ? lx : MG.M, axis + 30);
  c.textAlign = "center"; c.fillStyle = "rgba(255,255,255,.9)"; c.font = `600 ${fs}px ${FONT}`; c.fillText(SCAN, qx + qr / 2, qy + qr + gap + fs / 2 + 1);
  return new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png"));
}
const inviteUrls: Record<string, string> = {};
g.ShareSheet.inviteImage = async (spec: InviteSpec): Promise<string> => {
  const key = JSON.stringify(spec);
  if (inviteUrls[key]) return inviteUrls[key];
  const blob = await withProg("產生邀請圖卡", () => inviteCard(spec)).catch(() => null);
  return blob ? (inviteUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 分享會員卡（限時動態 9:16）：暗色的光、頭像外面一圈光和弧形字、暱稱，最下面跟其他圖卡一樣是片刻標記和 QR Code（邀請連結） */
type MemberSpec = InviteSpec & { year: number };
async function memberCard(sp: MemberSpec): Promise<Blob | null> {
  const ring = `片刻會員・${sp.year}・`, T = "片刻會員", SCAN = "掃描入座", L2 = "幫你留了一個位子";
  await cardFont(JSON.stringify(sp) + ring + T + SCAN + L2);
  const W = 1080, H = 1920, cx = W / 2, cy = 720, R = 240;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d"); if (!c) return null;
  const [bg, cor, logo, face] = await Promise.all([loadImg("/member-dusk.jpg", false), loadImg("/member-corona.webp", false), loadImg("/icon-192.png", false), faceImg(sp.photo)]);
  c.fillStyle = "#1a1026"; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = "high";
  if (bg) { const h = W * bg.height / bg.width; c.drawImage(bg, 0, (H - h) / 2, W, h); }
  if (cor) { const s = R / .26; c.drawImage(cor, cx - s / 2, cy - s / 2, s, s); }
  c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fillStyle = sp.color; c.fill();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = sp.ink; c.font = sp.emoji ? `250px ${FONT}` : `700 200px ${FONT}`; c.fillText(sp.emoji || Array.from(sp.name)[0] || "?", cx, cy + 14);
  drawFace(c, face, cx, cy, R);
  const cs = Array.from(ring.repeat(3)); c.font = `700 46px ${FONT}`; c.fillStyle = "#ffe7d6";
  cs.forEach((ch, i) => { c.save(); c.translate(cx, cy); c.rotate((i / cs.length) * Math.PI * 2 - Math.PI / 3); c.fillText(ch, 0, -(R + 76)); c.restore(); });
  c.fillStyle = "#fff"; c.font = `800 84px ${FONT}`; c.fillText(wrapText(c, sp.name, W - 160, 1)[0] || "", cx, 1210);
  c.fillStyle = "#f6e6e2"; c.font = `600 42px ${FONT}`; c.fillText(L2, cx, 1304);
  const sh = c.createLinearGradient(0, H - 520, 0, H); sh.addColorStop(0, "rgba(14,6,20,0)"); sh.addColorStop(.6, "rgba(14,6,20,.7)"); sh.addColorStop(1, "rgba(14,6,20,.85)"); c.fillStyle = sh; c.fillRect(0, H - 520, W, 520);
  cardFoot(c, W, H - 72 - 48 - 88, sp.link, SCAN, logo);
  return new Promise<Blob | null>((res) => cv.toBlob((b) => res(b), "image/png"));
}
g.ShareSheet.memberImage = async (spec: MemberSpec): Promise<string> => {
  const key = "m" + JSON.stringify(spec);
  if (inviteUrls[key]) return inviteUrls[key];
  const blob = await withProg("產生會員卡", () => memberCard(spec)).catch(() => null);
  return blob ? (inviteUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 畫觀影紀念票（一個座位一張），回傳可以直接放進 <img> 的網址（同一份內容只畫一次） */
const stubUrls: Record<string, string> = {};
g.ShareSheet.stubImage = async (spec: StubSpec): Promise<string> => {
  const key = JSON.stringify(spec);
  if (stubUrls[key]) return stubUrls[key];
  const blob = await withProg(spec.five ? "產生雙片票" : "產生紀念票", () => stubCard(spec, cardFont, async (u) => { const big = posterBig(u).replace(/^(https:\/\/image\.tmdb\.org\/t\/p\/)original\//, spec.five ? "$1w342/" : "$1w1280/"); return (await loadImg(big, true)) || (big !== u ? loadImg(u, true) : null); })).catch(() => null);
  return blob ? (stubUrls[key] = URL.createObjectURL(blob)) : "";
};
/** 一次把好幾張圖交給分享選單；這台不能分享圖片就一張一張存成檔案 */
g.ShareSheet.sendImages = async (urls: string[], names: string[], save = false): Promise<"shared" | "saved" | "cancel" | "fail"> => {
  try {
    const blobs = await Promise.all(urls.map(async (u) => (await fetch(u)).blob()));
    const files = blobs.map((b, i) => new File([b], names[i], { type: "image/png" }));
    // App 版不能直接下載檔案（WKWebView 不處理），一律交給系統的分享選單（裡面有「儲存影像」）
    if (save && DROID && await droidSave(files)) return "saved";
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
    if (save && DROID && await droidSave([file])) return "saved";
    if ((!save || SHELL) && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share(text ? { files: [file], text } : { files: [file] }); return save ? "saved" : "shared"; } catch (e) { if ((e as any)?.name === "AbortError") return "cancel"; }
    }
    if (SHELL) return "fail";
    saveBlob(blob, name); return "saved";
  } catch (_) { return "fail"; }
};
/** 把做好的影片交給系統的分享選單；電腦這類不能分享檔案的就存下來 */
g.ShareSheet.sendBlob = async (blob: Blob, name: string): Promise<"shared" | "saved" | "cancel" | "fail"> => {
  try {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return "shared"; } catch (e) { if ((e as any)?.name === "AbortError") return "cancel"; }
    }
    if (SHELL) return "fail";
    saveBlob(blob, name); return "saved";
  } catch (_) { return "fail"; }
};
/** iOS App 不處理網頁的下載連結（WKWebView），匯出的檔案改交給系統的分享選單（裡面有「儲存到檔案」） */
g.ShareSheet.sendFile = async (text: string, name: string, type: string): Promise<"shared" | "cancel" | "fail"> => {
  try {
    const file = new File([text], name, { type });
    if (!(navigator.canShare && navigator.canShare({ files: [file] }))) return "fail";
    await navigator.share({ files: [file] }); return "shared";
  } catch (e) { return (e as any)?.name === "AbortError" ? "cancel" : "fail"; }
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
    const file = blob ? new File([blob], "movietimetw-profile.png", { type: "image/png" }) : null;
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

/** 立體徽章（web/badge3d/，build.sh 另外包成 /badge3d.js）：打開收藏盒或徽章才下載；版本用檔案內容算，沒改就不用重新下載。下載失敗下次再試 */
declare const BADGE3D_V: string;
{ let job: Promise<unknown> | null = null; (window as unknown as { __b3: () => Promise<unknown> }).__b3 = () => { const url = "/badge3d.js?v=" + BADGE3D_V; return (job ||= import(url).catch((e) => { job = null; throw e; })); };
  // 收藏盒打開時先在背景準備（開了省流量的不做，點了才下載）
  (window as unknown as { __b3warm: (l: [string, string, string?][]) => void }).__b3warm = (l) => { if ((navigator as any).connection?.saveData) return; setTimeout(() => { (window as any).__b3().then((m: any) => m.warm(l)).catch(() => undefined); }, 400); }; }
/** iOS App 的原生外掛（Capacitor 把它們掛在 window.Capacitor.Plugins；網頁版、Android 版沒有） */
function capPlugin(name: string): any { try { return (SHELL && (window as any).Capacitor?.Plugins?.[name]) || null; } catch (_) { return null; } }
/** iPhone App（iOS 26 以上）底部的頁籤列用系統自己的（ios-app 的 GlassTabsPlugin.swift；window.__ntab 由它在網頁載入前設好）。
 * 網頁那一條照舊畫、照舊佔位置，只是變透明（src/ui.ts 的 html.ntab），當成「現在該是什麼樣子」的依據：
 * 選到哪一格、紅點、大頭貼、主題色都從它讀；它那個位置被別的東西蓋住（面板、確認框、示範、滿版畫面）就叫系統那一條收起來，
 * 所以新增蓋在畫面上的東西、不放頁籤的頁面都不用另外處理。系統那一條點了，就當成點了網頁這一條的同一格 */
if ((window as any).__ntab && !DROID) {
  const tabs = capPlugin("GlassTabs"), root = document.documentElement;
  if (tabs) {
    root.classList.add("ntab");
    const hex = (c: string) => { const m = /rgba?\((\d+), (\d+), (\d+)/.exec(c); return m ? "#" + m.slice(1, 4).map((n) => (+n).toString(16).padStart(2, "0")).join("") : ""; };
    let sent = "", wait = 0, lastAt = 0, tapped = "", tapAt = 0;
    const read = () => {
      const all = document.querySelectorAll<HTMLElement>(".tabbar"), bar = all[all.length - 1];
      if (!bar) return { show: false };
      const r = bar.getBoundingClientRect(), y = r.top + r.height / 2;
      // 左、中、右三點最上面的都是頁籤列自己，才算沒有被蓋住
      if (!(r.width > 0) || ![0.1, 0.5, 0.9].every((k) => { const e = document.elementFromPoint(r.left + r.width * k, y); return !!e && bar.contains(e); })) return { show: false };
      const on = bar.querySelector<HTMLElement>(".tab.on"), av = bar.querySelector<HTMLElement>(".tab-av .av");
      let face: Record<string, unknown> | undefined;
      if (av) {
        const cs = getComputedStyle(av), img = av.querySelector("img"), text = Array.from(av.childNodes).filter((n) => n.nodeType === 3).map((n) => n.nodeValue || "").join("").trim();
        face = { text, back: hex(av.style.backgroundColor) || hex(cs.backgroundColor), ink: hex(av.style.color) || "#ffffff", photo: img ? img.src : "", ring: av.classList.contains("mb") };
      }
      return {
        show: true, active: (on && on.dataset.tab) || "", tint: on ? hex(getComputedStyle(on).color) : "", face,
        items: Array.from(bar.querySelectorAll<HTMLElement>(".tab")).map((t) => ({ id: t.dataset.tab, label: t.getAttribute("aria-label") || "", dot: !!t.querySelector(".tab-dot") })),
      };
    };
    const sync = () => {
      wait = 0; lastAt = Date.now();
      const s = read() as { show: boolean; active?: string };
      // 示範把其中一格打亮時，讓網頁那一條現身（系統的那一條蓋在最上面，打不亮）
      const bar = document.querySelector(".tabbar"), hole = bar && document.querySelector(".tour-hole"), b = bar && bar.getBoundingClientRect(), h = hole && hole.getBoundingClientRect();
      root.classList.toggle("ntab-web", !!(b && h && h.width > 0 && h.bottom > b.top && h.top < b.bottom));
      for (const x of Array.from(document.querySelectorAll(".tabbar"))) x.setAttribute("aria-hidden", s.show ? "true" : "false"); // 旁白只唸系統那一條
      // 剛點完、網頁還沒換過去：先不要把選取的那一格拉回原本的
      if (s.show && tapped && s.active !== tapped && Date.now() - tapAt < 600) { later(120); return; }
      tapped = "";
      const key = JSON.stringify(s);
      if (key === sent) return;
      sent = key;
      tabs.set(s).catch(() => { root.classList.remove("ntab", "ntab-web"); eye.disconnect(); }); // 系統那一條出不來：換回網頁畫的
    };
    // 畫面一直在動時（動畫）最多一秒看十幾次
    const later = (ms = 0) => { if (!wait) wait = window.setTimeout(sync, Math.max(ms, 70 - (Date.now() - lastAt), 0)); };
    const eye = new MutationObserver(() => later());
    eye.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style"] });
    for (const e of ["animationend", "transitionend", "focusin", "focusout"]) document.addEventListener(e, () => later(), true);
    window.addEventListener("resize", () => later()); window.visualViewport?.addEventListener("resize", () => later());
    document.addEventListener("visibilitychange", () => later());
    try { matchMedia("(prefers-color-scheme:dark)").addEventListener("change", () => later(50)); } catch (_) {}
    // 點了系統那一條＝點網頁這一條的同一格。頁面還在讀取時網頁不收點擊（window.__pending 還沒準備好），等它好了再點，不然選取的那一格會彈回去
    let turn = 0;
    tabs.addListener("tap", (e: { id?: string }) => {
      const id = String((e && e.id) || "").replace(/[^a-z]/g, ""), me = ++turn, t0 = Date.now();
      const go = () => {
        if (me !== turn) return; // 又點了別格
        tapped = id; tapAt = Date.now(); sent = "";
        if (!(window as any).__pending && Date.now() - t0 < 10e3) { setTimeout(go, 50); return; }
        const all = document.querySelectorAll<HTMLElement>(`.tabbar [data-tab="${id}"]`), t = all[all.length - 1];
        if (t) t.click();
        later();
      };
      go();
    });
    later();
  }
}
/** 輕輕震一下（轉會員外框時的一格）。iPhone App 用系統的觸覺回饋（HapticPlugin.swift）、Android 用震動；iPhone 的瀏覽器不給網頁震動，就不震 */
(window as unknown as { __tick: () => void }).__tick = () => { try { const h = capPlugin("Haptic"); if (h) h.tick(); else navigator.vibrate?.(8); } catch (_) {} };
/** 手機 App 換新版：站長放出新版後，App 自己在背景下載網頁程式（ios-app 的 LivePlugin.swift、android 的 LivePlugin.java），下次打開換上。
 *  這裡做兩件事：回報「畫面出來了」（沒回報的新版會被 App 退回去），和在頁籤列上方顯示下載進度（.lv，src/ui.ts）；下載好可以按「現在換」。
 *  0.3 秒內下載完的不顯示進度；下載失敗不出聲，下次再試 */
let liveReady: (page: boolean) => void = () => undefined;
{
  const live = capPlugin("Live");
  if (live) {
    let told = false, wait = 0, broke = false;
    window.addEventListener("error", (e) => { if (e.message) broke = true; }); // 圖片讀不到也會來這裡，那種沒有 message
    window.addEventListener("unhandledrejection", () => { broke = true; });
    const tell = () => {
      if (told) return;
      told = true; clearTimeout(wait);
      live.ready({ v: APP_VERSION }).then((r: any) => { if (r && r.first) (window as any).__toast?.("已換成新版"); }).catch(() => undefined);
    };
    // 真的頁面出來了就算好；還在「讀取中」（網路慢、沒有網路）的，8 秒內沒有出錯也算
    liveReady = (page) => { if (told) return; if (page) tell(); else if (!wait) wait = window.setTimeout(() => { if (!broke) tell(); }, 8000); };
    // 設定頁的「檢查更新」：馬上問一次。舊的 App 沒有這個功能，就不放那顆按鈕
    const has = ((window as any).Capacitor?.PluginHeaders || []).some((h: any) => h.name === "Live" && (h.methods || []).some((m: any) => m.name === "check"));
    if (has) (window as any).__liveCheck = () => live.check().then((r: any) => String((r && r.state) || "fail"), () => "fail");
    let box: HTMLElement | null = null, from = 0, hide = 0;
    const off = () => { clearTimeout(hide); box?.remove(); box = null; };
    const draw = () => { if (!box) { box = document.createElement("div"); box.className = "lv"; document.body.appendChild(box); } return box; };
    live.addListener("progress", (e: { state?: string; percent?: number }) => {
      const now = Date.now(), pc = Math.max(0, Math.min(100, Math.round(Number(e && e.percent) || 0)));
      if (e.state === "load") {
        if (!from || pc === 0) { from = now; hide = window.setTimeout(() => show(), 300); at = 0; }
        at = pc; if (box) show();
      } else if (e.state === "done") {
        clearTimeout(hide); from = 0;
        const b = draw();
        b.className = "lv done";
        b.innerHTML = '<span role="status">新版準備好了，下次打開會換上</span><button type="button">現在換</button>';
        (b.querySelector("button") as HTMLButtonElement).onclick = () => { keepPlace(); b.className = "lv"; b.innerHTML = '<span role="status">正在換成新版…</span><i class="lv-go"></i>'; clearTimeout(hide); live.apply().catch(off); hide = window.setTimeout(off, 6000); };
        hide = window.setTimeout(off, 10e3);
      } else { from = 0; off(); }
    });
    let at = 0;
    const show = () => {
      const b = draw();
      if (!b.querySelector(".lv-bar")) b.innerHTML = '<span role="status">正在下載新版</span><b aria-hidden="true"></b><i class="lv-bar" role="progressbar" aria-label="下載新版" aria-valuemin="0" aria-valuemax="100"><i></i></i>';
      (b.querySelector("b") as HTMLElement).textContent = at + "%";
      const bar = b.querySelector(".lv-bar") as HTMLElement;
      bar.setAttribute("aria-valuenow", String(at)); (bar.firstElementChild as HTMLElement).style.transform = `scaleX(${at / 100})`;
    };
  }
}
/** 判斷系統版本的線索（src/core.ts 的 osDetect；意見回饋用）。iPhone App 向系統問（LivePlugin 的 os，建置 199 以前的沒有）；Chrome 類的瀏覽器問它自己 */
g.__osHint = async () => {
  const n = navigator as any, h: any = { ua: n.userAgent, touch: n.maxTouchPoints > 1, new26: CSS.supports("animation-timeline", "scroll()") }, late = new Promise((ok) => setTimeout(ok, 800, null));
  try { const p = !DROID && capPlugin("Live"); const r: any = p && p.os && (await Promise.race([p.os(), late])); if (r && r.v) h.native = String(r.v); } catch (_) {}
  try { const r: any = n.userAgentData && (await Promise.race([n.userAgentData.getHighEntropyValues(["platformVersion"]), late])); if (r) { h.chP = r.platform; h.chV = r.platformVersion; } } catch (_) {}
  return h;
};
/** iOS App：點片刻的連結（/s?…、/s/短代號、/?…、/movie/編號、/cinema/代號）直接打開 App，照連結開那一頁（src/main.tsx 的 openAppLink）。只認自己的網域 */
{
  const app = capPlugin("App");
  // iOS App 自己的版本號，寫法跟 TestFlight 一樣：「0.1.0 (123)」，括號裡是建置編號。設定頁的版本那一行會多寫一段（Android 版是 __twaVer）
  if (app) try { g.__iosVerJob = app.getInfo().then((i: any) => { if (!i || !i.version) return; if (DROID) g.__twaVer = String(i.version); else g.__iosVer = `${i.version}${i.build ? ` (${i.build})` : ""}`; }).catch(() => undefined); } catch (_) {}
  // Android 的返回鍵：先收掉蓋在上面的面板、確認框，再回上一頁；已經在頁籤的第一頁就回到手機桌面
  if (app && DROID) try {
    app.addListener("backButton", () => {
      const last = (sel: string) => { const l = document.querySelectorAll<HTMLElement>(sel); return l[l.length - 1]; };
      const cover = last(".tour .tour-skip") || last(".sh .sh-grab") || last(".dlg-wrap .dlg-bg") || last(".mv .mv-no");
      const to = cover || last(".back");
      if (to) to.click(); else app.minimizeApp();
    });
  } catch (_) {}
  if (app) try {
    app.addListener("appUrlOpen", (e: any) => {
      let u: URL;
      try { u = new URL(String((e && e.url) || "")); } catch (_) { return; }
      if (u.protocol !== "https:" || u.origin !== API_BASE) return;
      const short = /^\/s\/([A-Za-z0-9]{6})$/.exec(u.pathname), mv = /^\/movie\/(tt\d{6,10})$/.exec(u.pathname), cn = /^\/cinema\/([a-z0-9-]{1,40})$/.exec(u.pathname);
      const q = mv ? `?i=${mv[1]}` : cn ? `?c=${cn[1]}` : u.search;
      if (!q && !short) return; // 只是首頁：打開 App 就好
      const f = (window as any).__openAppLink, s = short ? short[1] : "";
      if (typeof f === "function") f(q, s); else (window as any).__linkPending = { q, short: s }; // App 剛被叫起來、還沒開好
    });
  } catch (_) {}
}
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
/** iOS App：打開系統的「新增行程」畫面（CalendarPlugin.swift）。iOS 16 要整份行事曆的權限才開得了，照舊走行事曆檔 */
g.__calSheetOn = (): boolean => !!capPlugin("CalendarSheet") && !/ OS 16[_ ]/.test(navigator.userAgent);
g.__calSheet = async (ev: CalendarEvent): Promise<"saved" | "cancel" | "fail"> => {
  try {
    const r = await capPlugin("CalendarSheet").add({ title: ev.title, start: ev.startDate.getTime(), end: ev.endDate.getTime(), location: ev.location, notes: ev.notes });
    return r && r.saved ? "saved" : "cancel";
  } catch (_) { return "fail"; }
};

// ── 自動更新：網站上線了新版，就自動重新載入換成新版（不用使用者自己重新整理）。
// 只在「剛開啟」和「從背景切回來」時檢查，不會在操作到一半時突然重載；同一個新版只重載一次，避免出錯時一直重來
let lastVersionCheck = 0;
async function autoUpdate() {
  if (SHELL) return; // App 版由外殼自己下載、下次打開換上（上面的「手機 App 換新版」）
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
// 換的時候記下現在在哪一頁（__route，App 每次畫面都會給）；data-hold：打字當下還沒重畫時由 ui.ts 標的、捲到哪、打了哪些字，重新載入後回到同一頁、把字填回去（10 分鐘內有效）。
let pendingVer = "";
const FIELDS = "#root input[type=text],#root input[type=search],#root input:not([type]),#root textarea";
const fieldsOf = () => Array.from(document.querySelectorAll(FIELDS)) as (HTMLInputElement | HTMLTextAreaElement)[];
const routeNow = () => String((window as unknown as { __route?: string }).__route || "");
function pageBusy(): boolean {
  if (document.querySelector(".dlg-wrap,.card-busy,[data-hold],.under") || (window as unknown as { __hold?: boolean }).__hold) return true; // __hold：表單有還沒存的內容（新增紀錄、觀影表單，連同從它們打開的子頁；App 每次畫面都會給）
  const a = document.activeElement as HTMLElement | null;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
  return fieldsOf().some((f) => f.value.trim() !== "");
}
function updateWhenFree() {
  if (!pendingVer || pageBusy() || !routeNow() || routeNow() === "~") return;
  sessionStorage.setItem("auto-reloaded", pendingVer);
  reloadKeep();
}
function keepPlace() {
  try {
    sessionStorage.setItem("ms:restore", JSON.stringify({ at: Date.now(), route: routeNow(), y: Math.round(window.scrollY), fields: fieldsOf().map((f) => f.value) }));
  } catch (_) {}
}
function reloadKeep() {
  keepPlace();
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
  quickMount();
  const job = restoreJob;
  const r = routeNow();
  liveReady(!!r && r !== "~");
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
window.addEventListener("pageshow", (e) => { if (!(e as PageTransitionEvent).persisted) return; try { sessionStorage.removeItem("ms:restore"); } catch (_) {} autoUpdate(); }); // 畫面還留著：不用還原

// ── 用 Google 登入同步設定 ──
// 登入：整頁跳到 Google，回來時身分憑證在網址的 # 後面（不經過伺服器的網址紀錄）；拿它跟我們的伺服器換一張登入憑證存在這台。
const GOOGLE_CLIENT_ID = "591652673833-vluv8bc246871jpv40ijqalpus3tm2ge.apps.googleusercontent.com";
const PUSH_SENT = "ms:push-sent"; // 上次送給通知伺服器的內容（雜湊）和時間
const SY = { token: "ms:sync-token", at: "ms:sync-at", base: "ms:sync-base", nonce: "ms:sync-nonce", email: "ms:sync-email", name: "ms:sync-name", back: "ms:sync-back" };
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
/** 上次同步到哪裡（版本、內容、還沒確認的上傳）：換帳號、登出、刪除帳號都要忘掉 */
const syncForget = () => { lsSet(SY.at, ""); lsSet(SY.base, ""); };
const syncPost = async (path: string, body: Record<string, unknown>): Promise<any> => {
  const r = await fetch("/api/sync/" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 401 && path !== "login" && path !== "admin-key") lsSet(SY.token, ""); // 登入憑證失效（在別台按了「刪除並登出」）
  return r.json();
};
const newNonce = (): string => { const raw = new Uint8Array(16); crypto.getRandomValues(raw); return Array.from(raw).map((x) => x.toString(16).padStart(2, "0")).join(""); };
const googleUrl = (nonce: string, origin: string, state = ""): string => "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: origin + "/api/auth/google", response_type: "id_token", scope: "openid email profile", nonce, prompt: "select_account", ...(state ? { state } : {}) }).toString();
/** 網頁版用 Apple 登入：代號要跟 web/push.js 的 APPLE_WEB_ID 一樣；要拿 email 和名字的話 Apple 規定用表單送回（web/worker.js 的 appleBack） */
const APPLE_WEB_ID = "com.movietimetw.web";
const appleUrl = (nonce: string, origin: string, state = ""): string => "https://appleid.apple.com/auth/authorize?" + new URLSearchParams({ client_id: APPLE_WEB_ID, redirect_uri: origin + "/api/auth/apple", response_type: "code id_token", response_mode: "form_post", scope: "name email", nonce, ...(state ? { state } : {}) }).toString().replace(/\+/g, "%20");
/** 網頁版：離開到 Apple／Google 登入，回來由 finish 接著做。記下這次的 nonce、用哪一種、是登入還是連結 */
const webGo = (p: "apple" | "google", mode: "login" | "link"): Promise<never> => {
  const nonce = newNonce();
  lsSet(SY.nonce, `${nonce}|${p}|${mode}`);
  location.href = p === "apple" ? appleUrl(nonce, location.origin) : googleUrl(nonce, location.origin);
  return new Promise(() => undefined); // 頁面要離開了，後面的不用做
};
/** Android App 用 Apple 登入走的是網頁那一條（代號是 APPLE_WEB_ID）：伺服器跟 Apple 換權杖時要知道當初送回哪裡 */
const droidBack = (p: "apple" | "google") => (DROID && p === "apple" ? { back: API_BASE + "/api/auth/apple" } : {});
/** App 版：開系統的登入視窗拿身分憑證（ios-app 的 SignInPlugin.swift）。Google 登入完由伺服器的 /api/auth/google 交回 App（web/worker.js，state=app） */
async function shellIdentity(p: "apple" | "google"): Promise<{ idToken: string; nonce: string; code: string; name: string } | "cancel" | "fail"> {
  const plug = capPlugin("SignIn"), nonce = newNonce();
  if (!plug) return "fail";
  try {
    if (p === "apple" && !DROID) { const r = await plug.apple({ nonce }); return { idToken: String(r.idToken || ""), nonce, code: String(r.code || ""), name: String(r.name || "").slice(0, 60) }; }
    // Android App 沒有系統內建的 Apple 登入：兩種都在瀏覽器分頁裡登入，再由伺服器指名交回片刻（state=droid）
    const r = await plug.web({ url: p === "apple" ? appleUrl(nonce, API_BASE, "droid") : googleUrl(nonce, API_BASE, DROID ? "droid" : "app") });
    const h = new URLSearchParams(String(r.url || "").split("#")[1] || ""), idToken = h.get("id_token") || "";
    return idToken ? { idToken, nonce, code: p === "apple" ? h.get("code") || "" : "", name: (h.get("name") || "").slice(0, 60) } : /^(access_denied|user_cancelled_authorize)$/.test(h.get("error") || "") ? "cancel" : "fail";
  } catch (e) { return String((e as any)?.code || (e as any)?.message || "") === "cancel" ? "cancel" : "fail"; }
}
g.__sync = {
  on: () => !!lsGet(SY.token),
  token: () => lsGet(SY.token) || "",
  email: () => (lsGet(SY.token) ? lsGet(SY.email) || "" : ""),
  gname: () => (lsGet(SY.token) ? lsGet(SY.name) || "" : ""),
  at: () => Number(lsGet(SY.at)) || 0,
  /** 上次同步的狀態（src/main.tsx 的 SyncState）。版本另外存一份：兩邊對不上（空間滿了沒存成）就當沒有 */
  state: (): any => { try { const d = JSON.parse(lsGet(SY.base) || "null"); return d && d.at === (Number(lsGet(SY.at)) || 0) ? d : null; } catch (_) { return null; } },
  keep: (d: { at: number }) => { lsSet(SY.at, String(d.at || "")); lsSet(SY.base, JSON.stringify(d)); },
  login() {
    (window as any).__loginPick?.(); // 先選用 Google 還是 Apple（src/main.tsx 的 loginView）
  },
  /** 有哪幾種登入方式（舊的 App 版沒有登入外掛） */
  ways: (): ("apple" | "google")[] => (!SHELL || capPlugin("SignIn") ? ["apple", "google"] : []),
  /** 登入：網頁版離開到 Apple／Google，回來由 finish 完成；App 版成功後重新載入，也走 finish。回傳 "ok"／"cancel"／"fail" */
  async loginWith(p: "apple" | "google"): Promise<string> {
    if (!SHELL) return webGo(p, "login");
    const id = await shellIdentity(p);
    if (typeof id === "string") return id;
    const r = await syncPost("login", { p, id_token: id.idToken, nonce: id.nonce, code: id.code, ...droidBack(p) }).catch(() => null);
    if (!r || !r.token) return "fail";
    lsSet(SY.token, r.token);
    lsSet(SY.email, emailOf(id.idToken));
    lsSet(SY.name, id.name || nameOf(id.idToken));
    syncForget();
    try { sessionStorage.setItem(SY.back, "1"); } catch (_) {}
    location.reload();
    return "ok";
  },
  /** 把另一種登入方式連結到現在的帳號（網頁版會離開頁面，結果由 finish 放在 linkBack）。成功回傳 { ways, data }（data = 那一種原本同步的設定），按了取消回 null，不行就丟出原因 */
  async link(p: "apple" | "google"): Promise<{ ways: any; data: unknown } | null> {
    if (!SHELL) return webGo(p, "link");
    const id = await shellIdentity(p);
    if (id === "cancel") return null;
    if (typeof id === "string") throw new Error("沒有連結成功，請再試一次");
    const r = await syncPost("link", { token: lsGet(SY.token), p, id_token: id.idToken, nonce: id.nonce, code: id.code, ...droidBack(p) }).catch(() => null);
    if (!r || !r.ok) throw new Error((r && r.error !== "not signed in" && r.error) || "沒有連結成功，請再試一次");
    return { ways: r.ways, data: r.data };
  },
  async unlink(): Promise<any> {
    const r = await syncPost("unlink", { token: lsGet(SY.token) }).catch(() => null);
    if (!r || !r.ok) throw new Error("沒有取消成功，請再試一次");
    return r.ways;
  },
  /** 管理金鑰登入：給進不了 Google 登入的裝置用。成功後這台就有管理員權限（不帶 email／名稱，只是一張管理憑證） */
  async adminKey(key: string): Promise<boolean> {
    const r = await syncPost("admin-key", { key: String(key || "") }).catch(() => null);
    if (!r || !r.token) return false;
    lsSet(SY.token, r.token);
    lsSet(SY.email, "");
    lsSet(SY.name, "管理員");
    syncForget();
    return true;
  },
  linkBack: null as null | { p: "apple" | "google"; ways?: any; data?: unknown; err?: string },
  /** 剛從 Google／Apple 回來的話，把登入完成：回傳 "ok"／"fail"／"cancel"；連結另一種登入回來的回傳 "link"（結果在 linkBack）；不是剛回來回傳 "" */
  async finish(): Promise<string> {
    // App 版登入、電腦用 QR Code 登入：憑證已經存好、重新載入過了
    { let b = ""; try { b = sessionStorage.getItem(SY.back) || ""; sessionStorage.removeItem(SY.back); } catch (_) {} if (b && lsGet(SY.token)) return "ok"; if (SHELL) return ""; }
    const h = new URLSearchParams(location.hash.replace(/^#/, ""));
    const idToken = h.get("id_token"), err = h.get("error");
    if (!idToken && !err) return "";
    history.replaceState(null, "", location.pathname + location.search); // 憑證不留在網址上
    const [nonce, how, mode] = lsGet(SY.nonce).split("|"), p = how === "apple" ? "apple" : "google"; // 換版之前記的只有 nonce：是 Google 登入
    lsSet(SY.nonce, "");
    const cancel = err === "access_denied" || err === "user_cancelled_authorize";
    const more = p === "apple" ? { code: h.get("code") || "", back: location.origin + "/api/auth/apple" } : {};
    if (mode === "link" && lsGet(SY.token)) {
      const r = idToken ? await syncPost("link", { token: lsGet(SY.token), p, id_token: idToken, nonce, ...more }).catch(() => null) : null;
      this.linkBack = r && r.ok ? { p, ways: r.ways, data: r.data } : { p, err: cancel ? "" : (r && r.error !== "not signed in" && r.error) || "沒有連結成功，請再試一次" };
      return "link";
    }
    if (cancel) return "cancel";
    if (!idToken || !nonce) return "fail";
    try {
      const r = await syncPost("login", { p, id_token: idToken, nonce, ...more });
      if (!r || !r.token) return "fail";
      lsSet(SY.token, r.token);
      lsSet(SY.email, emailOf(idToken));
      lsSet(SY.name, (h.get("name") || "").slice(0, 60) || nameOf(idToken));
      syncForget();
      return "ok";
    } catch (_) { return "fail"; }
  },
  async pull(): Promise<{ data: unknown; at: number } | null> {
    if (!lsGet(SY.token)) return null;
    const r = await syncPost("get", { token: lsGet(SY.token) }).catch(() => null);
    return r && r.ok ? { data: r.data, at: r.at || 0 } : null;
  },
  /** 上傳，附上這台依據的版本。回傳 { ok, at }；伺服器有更新的回 { stale, data, at }；連不上回 null（不知道有沒有存進去） */
  async push(data: unknown, at: number): Promise<any> {
    if (!lsGet(SY.token)) return { ok: false };
    return syncPost("put", { token: lsGet(SY.token), data, at }).catch(() => null);
  },
  /** 這張登入憑證是不是管理員的 */
  async who(): Promise<{ admin: boolean; qr?: boolean; ways: { main: string; google: boolean; apple: boolean } | null } | null> {
    if (!lsGet(SY.token)) return null;
    const r = await syncPost("who", { token: lsGet(SY.token) }).catch(() => null);
    return r && r.ok ? { admin: !!r.admin, ways: r.ways || null, qr: !!r.qr } : null;
  },
  // 用手機登入電腦（web/pair.js）。電腦：qrNew 拿代碼、qrPoll 問手機同意了沒、qrIn 存好憑證重新載入（接著走 finish）；手機：qrPeek、qrOk、qrNo
  async qrNew(): Promise<any> { return syncPost("qr-new", {}).catch(() => null); },
  async qrPoll(code: string, secret: string): Promise<any> { return syncPost("qr-poll", { code, secret }).catch(() => null); },
  qrIn(token: string): void {
    lsSet(SY.token, token); lsSet(SY.email, ""); lsSet(SY.name, ""); syncForget();
    try { sessionStorage.setItem(SY.back, "1"); } catch (_) {}
    location.reload();
  },
  async qrPeek(code: string): Promise<any> { return syncPost("qr-peek", { token: lsGet(SY.token), code }).catch(() => null); },
  async qrOk(code: string, pick: number, adm = false): Promise<any> { return syncPost("qr-ok", { token: lsGet(SY.token), code, pick, ...(adm ? { adm } : {}) }).catch(() => null); },
  async qrNo(code: string): Promise<void> { await syncPost("qr-no", { token: lsGet(SY.token), code }).catch(() => null); },
  /** 登出其他裝置。伺服器會把這個帳號的推播全部解開，所以忘掉上次送過的內容，接著的 pushSync 才會把這台連回來。沒成功回 false */
  async outOthers(): Promise<boolean> {
    const r = await syncPost("out-others", { token: lsGet(SY.token) }).catch(() => null);
    if (!r || !r.ok) return false;
    lsSet(PUSH_SENT, "");
    return true;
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
  async logout(): Promise<void> { const t = lsGet(SY.token); lsSet(SY.token, ""); lsSet(SY.email, ""); lsSet(SY.name, ""); syncForget(); if (t) await syncPost("logout", { token: t }).catch(() => null); },
  async wipe(): Promise<void> { const t = lsGet(SY.token); lsSet(SY.token, ""); lsSet(SY.email, ""); lsSet(SY.name, ""); syncForget(); if (t) await syncPost("wipe", { token: t }).catch(() => null); },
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

// ── iOS、Android App 的通知（Apple、Google 推播）──
// 跟網頁推播共用同一套伺服器資料：推送位址寫成 Apple 推播的網址（…/3/device/<裝置代號>），伺服器看到這種位址就改用 Apple 的方式送（web/push.js 的 apnsSend）。
// 介面跟上面的 g.__push 一樣，畫面不用分兩套。
// Android App 走 Google 推播（FCM）：同一段程式，差在位址和裝置代號的寫法（web/push.js 的 fcmSend）
const APNS_AT = DROID ? "https://fcm.googleapis.com/app/" : "https://api.push.apple.com/3/device/";
const APNS_TOKEN = "ms:apns-token";
const nativePushPlugin = () => capPlugin("PushNotifications");
if (nativePushPlugin()) {
  const cap = nativePushPlugin();
  let waiters: ((t: string) => void)[] = [];
  const subOf = (t: string) => ({ endpoint: APNS_AT + t, keys: { apns: "1" } });
  const okToken = (t: unknown): t is string => typeof t === "string" && (DROID ? /^[A-Za-z0-9_:-]{100,400}$/ : /^[0-9a-f]{64,200}$/).test(t);
  /** 記進這台的通知紀錄（跟網頁版背景程式記的是同一個資料庫）；同一則（Apple 給的編號）只記一次 */
  const seen: Record<string, number> = {};
  const logPut = async (n: any): Promise<void> => {
    try {
      const id = String((n && n.id) || ""), d = (n && n.data) || {};
      const title = String((n && n.title) || (d.aps && d.aps.alert && d.aps.alert.title) || ""), body = String((n && n.body) || (d.aps && d.aps.alert && d.aps.alert.body) || "");
      if (!title && !body) return;
      // 同一則會來兩次（收到時記一次、點了或補記時又一次）：一分鐘內內容一樣的只記一次。不能只看編號——同一種通知的編號相同，新的一則會蓋掉舊的
      // 通知自己帶著時間的（iPhone 由伺服器放 at、Android 由 Notes.java 記）用時間認：同一則記幾次都是同一筆，內容一樣的好幾則也不會少記
      const at = Number(d.at) || Number(n.at) || 0;
      if (!at) {
        const k = id + "|" + title + "|" + body;
        if (seen[k] && Date.now() - seen[k] < 60e3) return;
        seen[k] = Date.now();
      }
      const db = await logDB();
      await new Promise<void>((ok) => {
        const tx = db.transaction("log", "readwrite"), st = tx.objectStore("log");
        st.put({ at: at || Date.now(), title, body, tag: String(d.tag || ""), url: String(d.url || "/") });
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
  // iPhone：App 沒開著時記不到，通知中心也只留同一種的最後一則。伺服器記著送過哪幾則、幾點送的，打開 App 時來補齊（web/push.js 的 noteTake）
  const LOG_AT = "ms:push-log-at"; // 已經補到哪一則（伺服器的時間）
  let pullAt = 0, pulling: Promise<void> | null = null;
  const pull = (): Promise<void> => pulling || (pulling = (async () => {
    const t = lsGet(APNS_TOKEN);
    if (!okToken(t) || !lsGet(PUSH_FLAG)) return;
    const r = await post("/api/push/log", { endpoint: APNS_AT + t, got: Number(lsGet(LOG_AT)) || 0 }).catch(() => null);
    if (!r || !r.ok || !Array.isArray(r.list)) return;
    pullAt = Date.now();
    // 第一次補齊：舊版 App 已經用「打開的時間」記過的同一則拿掉，免得變成兩則
    if (!lsGet(LOG_AT) && r.list.length) {
      const ats = r.list.map((n: any) => n.at), old = await webPush.log();
      await webPush.dropLog(old.filter((e) => ats.indexOf(e.at) < 0 && r.list.some((n: any) => n.at < e.at && n.tag === e.tag && n.title === e.title && n.body === e.body)).map((e) => e.at));
    }
    let top = 0;
    for (const n of r.list) { await logPut({ title: n.title, body: n.body, at: n.at, data: { tag: n.tag, url: n.url } }); top = Math.max(top, Number(n.at) || 0); }
    if (top) lsSet(LOG_AT, String(top));
  })().catch(() => undefined).finally(() => { pulling = null; }));
  const PULL_GAP = 10 * 60e3; // 開機、切回來時最多隔這麼久問一次（省請求）；打開通知頁一定問
  try {
    cap.addListener("registration", (t: any) => { const raw = String((t && t.value) || ""), v = DROID ? raw : raw.toLowerCase(); /* Google 的代號分大小寫 */ if (!okToken(v)) return; lsSet(APNS_TOKEN, v); const w = waiters; waiters = []; w.forEach((f) => f(v)); if (pushState === "on") sweep(); });
    cap.addListener("registrationError", () => { const w = waiters; waiters = []; w.forEach((f) => f("")); });
    cap.addListener("pushNotificationReceived", (n: any) => { logPut(n); });
    // 點通知：照通知帶的網址開那一頁（跟網頁版點通知一樣，見 src/main.tsx 的 __openPush）
    cap.addListener("pushNotificationActionPerformed", (a: any) => {
      const n = (a && a.notification) || {}, d = n.data || {};
      if (DROID) sweep(); else logPut(n); // Android：原生那一端收到時就記了（帶著收到的時間），這裡再記會變成點的時間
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
    // 看紀錄前先補齊：Android 收到的都記在原生那一端，iPhone 問伺服器。now = 通知頁（一定問，最多等 3 秒）
    log: async (now?: boolean) => {
      if (DROID) await sweep();
      else if (now || Date.now() - pullAt > PULL_GAP) await Promise.race([pull(), new Promise((ok) => setTimeout(ok, 3000))]);
      return webPush.log();
    },
    dropLog: webPush.dropLog, clearLog: webPush.clearLog,
    async test(): Promise<boolean> {
      const t = lsGet(APNS_TOKEN);
      if (!okToken(t)) return false;
      const r = await post("/api/push/test", { endpoint: APNS_AT + t }).catch(() => null);
      return !!(r && r.ok);
    },
  };
  if (lsGet(PUSH_FLAG) && !lsGet(APNS_TOKEN)) {
    pushLost = true;
    // 從舊版搬過來、本來就允許通知的：直接要一個新的代號接著用，不用再按一次開啟（之後開機照常送給伺服器）
    if (DROID) granted().then(async (p) => { if (p === "granted" && (await token())) { await g.__push.refresh(); g.__pushBack?.(); } }).catch(() => undefined);
  }
  g.__push.refresh();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && pushState === "on") sweep(); });
}

// ── Android App 換成獨立的 App（2026-12）：把舊版留在瀏覽器裡的東西搬過來 ──
// 舊版 Android App 借用瀏覽器顯示網站，收藏、設定、登入都存在瀏覽器裡，新的 App 讀不到。
// App 第一次打開時問一次 → 開瀏覽器分頁到 /?toapp=一次性代號 → 使用者按「帶到片刻 App」→ 網址指名只給片刻這個 App（package=）→ 這裡寫進 App 重新載入。
const MOVE_KEYS = /^(movie-schedule:(settings|cache:(device-id\.txt|feedback-.*|profile-.*|my-votes.*|post-drafts?\.json|now-scope\.json))|ms:(theme|fs|sync-(token|email|name|at|base)))$/;
const MOVE_MAX = 200000; // 整包（壓縮後）最多幾個字：交給 App 的網址太長會送不出去，超過就從大的開始略過
const zip = async (t: string, way: "zip" | "unzip"): Promise<string> => {
  const G = window as any, st = way === "zip" ? new G.CompressionStream("gzip") : new G.DecompressionStream("gzip");
  if (way === "unzip") return new Response(new Blob([Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))]).stream().pipeThrough(st)).text();
  const b = new Uint8Array(await new Response(new Blob([t]).stream().pipeThrough(st)).arrayBuffer());
  let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
/** 蓋滿整頁的說明（.mv，樣式在 src/ui.ts）；按鈕的字、按了做什麼由呼叫的人給 */
function movePage(title: string, text: string, go: string, no: string, onGo: () => void, onNo: () => void): HTMLElement {
  const box = document.createElement("div"); box.className = "mv"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", title);
  box.innerHTML = `<div class="mv-in"><img src="/icon-192.png" alt="" width="64" height="64"><h1></h1><p></p><button type="button" class="mv-go"></button><button type="button" class="mv-no"></button><p class="mv-e" role="status"></p></div>`;
  const q = (sel: string) => box.querySelector(sel) as HTMLElement;
  q("h1").textContent = title; q("p").textContent = text; q(".mv-go").textContent = go; q(".mv-no").textContent = no;
  q(".mv-go").onclick = onGo; q(".mv-no").onclick = onNo;
  document.documentElement.appendChild(box);
  return box;
}
// 瀏覽器這一端
{
  const n = SHELL ? "" : (/[?&]toapp=([0-9a-f]{32})(?:&|$)/.exec(location.search) || [])[1] || "";
  if (n) {
    history.replaceState(null, "", "/");
    const box = movePage("帶到片刻 App", "收藏、設定、草稿和登入會帶到新的 App。這裡的資料會留著，通知改由 App 送。", "帶到片刻 App", "先不用", async () => {
      const got = Object.keys(localStorage).filter((k) => MOVE_KEYS.test(k)).map((k) => [k, localStorage.getItem(k) || ""] as [string, string]);
      const first = (k: string) => (/^ms:|settings$|device-id/.test(k) ? 0 : 1); // 設定、登入、裝置代號一定要帶到
      got.sort((a, b) => first(a[0]) - first(b[0]) || a[1].length - b[1].length);
      const on = !!lsGet(PUSH_FLAG); if (on) got.unshift([PUSH_FLAG, "1"]);
      const pack = () => zip(JSON.stringify(Object.fromEntries(got)), "zip");
      let d = await pack();
      while (d.length > MOVE_MAX && got.length && first(got[got.length - 1][0])) { got.pop(); d = await pack(); }
      location.href = `intent:/move?n=${n}&d=${d}#Intent;scheme=com.movietimetw.app;package=com.movietimetw.app;end`;
      if (on) setTimeout(() => webPush.disable().catch(() => undefined), 0); // 不然同一則通知瀏覽器和 App 各跳一次
    }, () => box.remove());
  }
}
// App 這一端
if (DROID && capPlugin("Move")) {
  const move = capPlugin("Move");
  let box: HTMLElement | null = null;
  try {
    move.addListener("moved", async (e: any) => {
      let d: Record<string, unknown> = {};
      try { d = JSON.parse(await zip(String((e && e.data) || ""), "unzip")) || {}; } catch (_) { return; }
      const l = Object.entries(d).filter(([k, v]) => (MOVE_KEYS.test(k) || k === PUSH_FLAG) && typeof v === "string") as [string, string][];
      await move.done().catch(() => undefined);
      for (const [k, v] of l) lsSet(k, v);
      location.reload();
    });
    move.state().then((s: any) => {
      if (!s || !s.old) return;
      const asked = Number(lsGet("ms:move-ask")) || 0;
      const later = () => { lsSet("ms:move-ask", String(asked + 1)); if (asked >= 2) move.done(); box?.remove(); }; // 問三次就不再問
      box = movePage("片刻換成新的 App 了", "原本的收藏、設定和登入還留在手機的瀏覽器裡，按「帶過來」就能接著用。", "帶過來", "先不用", () => {
        move.start().catch(() => { const t = box && box.querySelector(".mv-e"); if (t) t.textContent = "瀏覽器打不開，請確認手機上有 Chrome 再試一次。"; });
      }, later);
    }).catch(() => undefined);
  } catch (_) {}
}

// ── WebView：畫面直接畫在這一頁 ──
class WebView {
  async loadHTML(html: string) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    for (const st of Array.from(doc.querySelectorAll("style"))) document.head.appendChild(st.cloneNode(true));
    document.body.innerHTML = '<div id="root"></div>';
    for (const sc of Array.from(doc.querySelectorAll("script"))) (0, eval)(sc.textContent || "");
    g.__render = withMotion(g.__render); // 面板收起、頁籤滑動、數字滾動（web/motion.ts）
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
