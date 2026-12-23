// 給搜尋引擎讀的網頁：/movie/<IMDb 編號>、/cinema/<代號>、/movies、/movies/soon、/cinemas、/sitemap-pages.xml。
// 內容由資料流程先做好（tools/pages.mjs，pages 分支），這裡只轉送，不查資料庫、不組網頁。App 的畫面不經過這裡。
const RAW = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/pages/"; // 本機測試可以用 PAGES_BASE 換成別的地方
const LIST = { "/movies": "now.html", "/movies/soon": "soon.html", "/cinemas": "cinemas.html", "/sitemap-pages.xml": "sitemap.xml" };
let mem = null; // { at, m: Set, c: Set }：有哪幾頁，在這台伺服器的記憶體裡留 10 分鐘
const get = (env, file) => fetch((env.PAGES_BASE || RAW) + file, { cf: { cacheTtlByStatus: { "200-299": 1800, "404": 60, "500-599": 0 }, cacheEverything: true } });

async function index(env) {
  if (mem && Date.now() - mem.at < 600e3) return mem;
  try {
    const r = await get(env, "index.json");
    if (r.ok) { const d = await r.json(); mem = { at: Date.now(), m: new Set(d.m), c: new Set(d.c) }; }
  } catch (_) {}
  return mem;
}

/** 這個網址是不是這幾種頁面：是 → 要送哪個檔；格式不對 → 空字串 */
const fileOf = (path) => {
  if (LIST[path]) return LIST[path];
  const m = /^\/movie\/(tt\d{6,10})$/.exec(path), c = /^\/cinema\/([a-z0-9-]{1,40})$/.exec(path);
  return m ? `m/${m[1]}.html` : c ? `c/${c[1]}.html` : "";
};

/** 回傳網頁；不是這幾種網址、沒有這一頁 → null（由 worker.js 給 404 頁）。來源暫時讀不到回 503，搜尋引擎會再來，不會當成頁面沒了 */
export async function searchPage(url, env) {
  if (url.pathname !== "/" && url.pathname.endsWith("/") && fileOf(url.pathname.slice(0, -1))) return Response.redirect(url.origin + url.pathname.slice(0, -1), 301);
  const file = fileOf(url.pathname);
  if (!file) return null;
  const has = await index(env);
  if (has && /^[mc]\//.test(file) && !has[file[0]].has(file.slice(2, -5))) return null;
  const r = await get(env, file).catch(() => null);
  if (r && r.ok) return new Response(r.body, { headers: { "content-type": file.endsWith(".xml") ? "application/xml; charset=utf-8" : "text/html; charset=utf-8", "cache-control": "public, max-age=600", "x-content-type-options": "nosniff" } });
  if (has && r && r.status === 404) return null;
  return new Response("暫時讀不到這一頁，請稍後再試。", { status: 503, headers: { "content-type": "text/plain; charset=utf-8", "retry-after": "600", "cache-control": "no-store" } });
}

/** 分享連結（/s?…）的正式網址：那部片、那間影城有自己的頁面就指過去；沒有回傳空字串 */
export async function pageUrl(env, kind, id) {
  const has = id ? await index(env) : null;
  return has && has[kind].has(id) ? (kind === "m" ? "/movie/" : "/cinema/") + id : "";
}
