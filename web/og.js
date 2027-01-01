// 分享連結的預覽（LINE、Threads、Facebook 貼連結時跳出來的標題、說明、圖）。
// App 分享出去的連結是 /s?…（參數跟以前的 /?… 一樣，App 開起來照舊讀網址上的參數）：只有這種網址會經過這裡，
// 平常打開 App 還是直接拿靜態檔（不經過 Worker、不算請求額度）。舊的 /?… 連結照常能用，只是預覽維持網站共用的那一張。
//
// 電影、影展片、影城、影人的標題、說明和圖由資料流程畫好（tools/og.mjs），放在 og 分支的 og.json 和圖檔；
// 歷年電影、過去的影展片沒有畫好的圖：og 分支的 old/<編號>.json 有標題、說明和電影頁那張海報；台灣還沒有資料的片（片庫從 TMDB 建檔的）問網頁伺服器自己的片庫。
// 個人頁照伺服器現在的資料寫：公開帳號寫暱稱、自我介紹和數字，有大頭貼的用大頭貼當圖；不公開帳號只寫暱稱，不帶任何數字和內容。
// 貼文的連結（&n=1）用那部片的圖，只寫「片友的心得」，不放心得的內容（可能有雷，也可能是不公開帳號的）。
import { handleSocial } from "./push.js";
import { pageUrl } from "./pages.js";
import { nowLinkRead, nowLinkTitle } from "../src/nowlink.ts";

const OG_RAW = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/og/"; // 本機測試可以用 OG_BASE 換成別的地方
const SITE_OG = "/og.jpg?v=13"; // 網站共用的預覽圖（web/public/index.html 裡的那張）
let ogMem = null; // { at, data }：og.json 在這台伺服器的記憶體裡留 10 分鐘

/** 片名的寬鬆寫法（跟 tools/og.mjs 的 nt 一樣） */
const nt = (s) => String(s || "").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");

async function ogData(env) {
  if (ogMem && Date.now() - ogMem.at < 600e3) return ogMem.data;
  try {
    const r = await fetch((env.OG_BASE || OG_RAW) + "og.json", { cf: { cacheTtl: 600, cacheEverything: true } });
    if (r.ok) { ogMem = { at: Date.now(), data: await r.json() }; return ogMem.data; }
  } catch (_) {}
  return (ogMem && ogMem.data) || null;
}

/** 歷年電影、過去的影展片：在哪一個小檔（跟 tools/og.mjs 的 oldShard 一樣） */
const oldShard = (k) => { let h = 0; for (const c of k) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 128; };
async function oldRows(env, key) {
  if (!key) return [];
  try {
    const r = await fetch(`${env.OG_BASE || OG_RAW}old/${oldShard(key)}.json`, { cf: { cacheTtl: 3600, cacheEverything: true } });
    const d = r.ok ? await r.json() : null;
    return (d && Object.hasOwn(d, key) && d[key]) || [];
  } catch (_) { return []; }
}
const TMDB_IMG = "https://image.tmdb.org/t/p/w500";
/** 這個連結是哪一部片：{ title, t, d, img, small }；認不出來回傳 null。
 *  順序：畫好圖的（上映中、即將上映）→ 歷年電影 → 片庫 → 照 IMDb 編號問 TMDB。連結帶了編號就只認那個編號，同名的別部片不會帶錯 */
async function filmPreview(env, og, tt, name) {
  const titleOf = (t) => (/^《(.+?)》｜/.exec(t) || [])[1] || name;
  const k = nt(name), ax = og && k ? (og.x || {})[k] : "";
  const m = og && ((tt && (og.m || {})[tt]) || (ax && (!tt || !/^tt/.test(ax)) && (og.m || {})[ax]));
  if (m) return { title: titleOf(m.t), t: m.t, d: m.d, img: `/og/${m.i}?v=${m.h}` };
  const same = tt ? await oldRows(env, tt) : []; // 同一部片的首映、重映版各一筆：用片名跟連結上一樣的那一筆
  const old = same.find((e) => k && nt(titleOf(e.t)) === k) || same[0] || (await oldRows(env, k)).find((e) => !tt || !e.id);
  if (old) return { title: titleOf(old.t), t: old.t, d: old.d, ...(old.p ? { img: old.p, small: 1 } : {}) };
  const ask = (op, body) => handleSocial(new Request("https://app.local/api/social/" + op, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ d: "og-preview", ...body }) }), env, "/api/social/" + op).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  const card = (title, bits, p) => ({ title, t: `《${title}》｜片刻`, d: bits.filter(Boolean).join("・") + (bits.some(Boolean) ? "。" : "") + "評分、簡介、片友的貼文都在片刻。", ...(/^\/[\w.-]+$/.test(p || "") ? { img: TMDB_IMG + p, small: 1 } : {}) });
  const orig = (o, title) => (o && o !== title ? o : "");
  if (name) {
    const f = (((await ask("film-get", { ts: [name] })) || {}).list || [])[0];
    if (f && (!tt || !f.id || f.id === tt)) return card(f.title, [orig(f.o, f.title), f.y ? `${f.y} 年` : "", f.director ? `導演 ${f.director}` : ""], f.p);
  }
  if (tt) {
    const h = ((await ask("genre-tt", { tt })) || {}).hit;
    if (h && h.t) return card(name || h.t, [orig(h.o, h.t), h.y ? `${h.y} 年` : ""], h.p);
  }
  return null;
}

/** 預覽圖：/og/<種類>/<檔名>.jpg → og 分支上的那張（Cloudflare 存一天） */
export async function ogImage(url, env) {
  const m = /^\/og\/((?:m|f|c|pe)\/[\w-]{1,64}\.jpg)$/.exec(url.pathname);
  if (!m) return new Response("not found", { status: 404 });
  try {
    const r = await fetch((env.OG_BASE || OG_RAW) + m[1], { cf: { cacheTtl: 86400, cacheEverything: true } });
    if (!r.ok) return new Response("not found", { status: 404 });
    return new Response(r.body, { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
  } catch (_) {
    return new Response("not found", { status: 404 });
  }
}

/** 這個分享連結要顯示的預覽：{ t 標題, d 說明, img 圖（站內路徑或完整網址）, small 小圖（大頭貼）}；認不出來回傳 null（用網站共用的那一份） */
/** 2026-12-09 → 12/9（三）；格式不對回傳空字串 */
function dayLabel(d) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || "");
  if (!m) return "";
  const w = "日一二三四五六"[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()];
  return `${+m[2]}/${+m[3]}（${w}）`;
}
/** 影集頁的資料（跟 App 的影集頁同一份，伺服器查過會存著） */
async function tvShowOf(env, origin, id) {
  const req = new Request(origin + "/api/social/tv-show", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ d: "og-preview", id, tv: 1 }) });
  const r = await handleSocial(req, env, "/api/social/tv-show").then((x) => (x.ok ? x.json() : null)).catch(() => null);
  return (r && r.show) || null;
}
async function previewOf(q, env, origin) {
  const p = (k) => (q.get(k) || "").trim();
  const imgOf = (e) => `/og/${e.i}?v=${e.h}`;
  // 個人頁（?p=短代號／?u=暱稱；y=1 是年度回顧）
  const code = p("p").toLowerCase(), name = p("u").slice(0, 16);
  if (/^[a-z0-9]{7}$/.test(code) || name) {
    const req = new Request(origin + "/api/social/profile", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ d: "og-preview", ...(code ? { code } : { name }) }) });
    const r = await handleSocial(req, env, "/api/social/profile").then((x) => (x.ok ? x.json() : null)).catch(() => null);
    const u = r && r.user;
    if (!u || !u.name) return null;
    const t = `${u.name}${q.get("y") === "1" ? "的年度回顧" : "的個人頁"}｜片刻`;
    if (r.private || r.locked) return { t, d: `${u.name} 在片刻記下看過的電影。` };
    const c = r.counts || {};
    const nums = [c.films ? `看過 ${c.films} 部` : "", c.year ? `今年 ${c.year} 部` : "", c.notes ? `貼文 ${c.notes} 則` : "", c.lists ? `片單 ${c.lists} 份` : "", c.gifts ? `特典 ${c.gifts} 件` : ""].filter(Boolean).join("・");
    const bio = String(u.bio || "").replace(/\s+/g, " ").trim().slice(0, 80);
    return { t, d: [bio, nums].filter(Boolean).join("｜") || `${u.name} 在片刻記下看過的電影。`, ...(/^https:\/\/i\.ibb\.co\//.test(u.ph || "") ? { img: u.ph, small: 1 } : {}) };
  }
  // 邀請連結（?iv=邀請人的短代號）：只寫邀請人的暱稱；不寫坐了幾位、有誰
  const iv = p("iv").toLowerCase();
  if (/^[a-z0-9]{7}$/.test(iv)) {
    const req = new Request(origin + "/api/social/invite-who", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ d: "og-preview", code: iv }) });
    const r = await handleSocial(req, env, "/api/social/invite-who").then((x) => (x.ok ? x.json() : null)).catch(() => null);
    return r && r.user ? { t: `${r.user.name}幫你留了一個位子｜片刻`, d: "在片刻一起看電影：查場次、看影展、寫影評、記錄特典。", img: "/invite-og.jpg?v=2" } : null;
  }
  // 片單（?l=代號）：公開帳號公開的那幾份寫名稱、暱稱、幾部、介紹，圖用第一部片的海報；看不到的（不公開帳號、只有自己看得到、隱藏、刪掉）一律同一種寫法，不帶名稱和暱稱
  const lc = p("l").toLowerCase();
  if (/^[a-z0-9]{8}$/.test(lc)) {
    const req = new Request(origin + "/api/social/list-get", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ d: "og-preview", code: lc, tv: 1 }) });
    const l = ((await handleSocial(req, env, "/api/social/list-get").then((x) => (x.ok ? x.json() : null)).catch(() => null)) || {}).list;
    if (!l) return { t: "片友的片單｜片刻", d: "在片刻整理自己的片單，分享給片友和朋友。", hide: 1 };
    // 第一部是影集：圖用影集的海報，不可以拿片名去找電影（同名的電影是另一部）
    const f = l.films[0], tvF = f && /^tv:[1-9]\d{0,8}$/.test(f.k) ? await tvShowOf(env, origin, Number(f.k.slice(3))) : null;
    const m = !f ? null : /^tv:/.test(f.k) ? (tvF && /^\/[\w.-]+$/.test(tvF.p || "") ? { img: "https://image.tmdb.org/t/p/w500" + tvF.p, small: 1 } : null) : await filmPreview(env, await ogData(env).catch(() => null), /^tt/.test(f.i || "") ? f.i : "", f.t).catch(() => null);
    const x = String(l.x || "").replace(/\s+/g, " ").trim().slice(0, 80);
    return { t: `${l.t}｜${l.by.name}的片單｜片刻`, d: [`共 ${l.nf} 部`, x].filter(Boolean).join("｜"), ...(m && m.img ? { img: m.img, small: m.small } : {}), hide: 1 };
  }
  // 揪人看電影（?mt=代號）：誰揪的、哪部片、幾場；不寫有誰回覆。圖用那部片的，好幾部片就用共用的那張
  const mt = p("mt");
  if (/^[A-Za-z0-9]{10}$/.test(mt)) {
    const req = new Request(origin + "/api/social/meet-get", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ d: "og-preview", id: mt }) });
    const r = await handleSocial(req, env, "/api/social/meet-get").then((x) => (x.ok ? x.json() : null)).catch(() => null);
    if (!r || !r.by) return { t: "揪人看電影｜片刻", d: "這次揪人已經結束或刪除了。", hide: 1 };
    const set = r.shows[r.pick], one = new Set(r.shows.map((x) => x.f)).size === 1 || set, s = set || r.shows[0];
    const og = one ? await ogData(env).catch(() => null) : null;
    const m = one ? await filmPreview(env, og, s.i || "", s.f) : null;
    return { t: `${r.by.name}揪你看${one ? `《${s.f}》` : "電影"}`, d: set ? "場次決定了，打開看時間和地點｜片刻" : `${r.shows.length} 個場次，勾你能去的｜片刻`, ...(m && m.img ? { img: m.img, small: m.small } : {}), hide: 1 };
  }
  // 找場次結果（?nw=1&…，src/nowlink.ts）：只寫條件，不寫場次（伺服器這邊不另外抓場次），圖用共用的那張
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const nq = nowLinkRead((k) => q.get(k) || "", today);
  if (nq) return { t: `${nowLinkTitle(nq)}｜片刻`, d: nq.shows.length ? "片友在「片刻」挑了這幾場想一起看，打開看最新時間、加入行事曆。" : "片友用「片刻」找到的場次，打開看最新時間、加入行事曆。" };
  // 影集（?tv=TMDB 影集編號）：照影集頁同一份資料寫片名、年份、國家、簡介，圖用 TMDB 的海報（小圖）；沒有這一部、或是不收的，就是一般的首頁預覽
  const tv = p("tv") || (/^tv:\d+$/.test(p("m")) ? p("m").slice(3) : "");
  if (/^[1-9]\d{0,8}$/.test(tv)) {
    const s = await tvShowOf(env, origin, Number(tv));
    if (!s || !s.t) return null;
    const x = String(s.x || "").replace(/\s+/g, " ").trim(), y = String(s.d || "").slice(0, 4);
    if (q.get("n") === "1") return { t: `《${s.t}》的貼文｜片刻`, d: "片友寫的貼文，打開看全文和大家的討論。", ...(/^\/[\w.-]+$/.test(s.p || "") ? { img: "https://image.tmdb.org/t/p/w500" + s.p, small: 1 } : {}) };
    return { t: `《${s.t}》${[y, s.c].filter(Boolean).length ? `（${[y, s.c].filter(Boolean).join("・")}）` : ""}｜片刻`, d: (x ? (x.length > 70 ? x.slice(0, 70) + "…" : x) + "｜" : "") + "評分、預告、哪裡可以線上看，都在片刻。", ...(/^\/[\w.-]+$/.test(s.p || "") ? { img: "https://image.tmdb.org/t/p/w500" + s.p, small: 1 } : {}) };
  }
  const og = await ogData(env);
  // 影人（?pe=TMDB 人物編號）：資料流程畫過的（上映中、即將上映電影的導演和主要演員）用畫好的那張；
  // 其他人照影人頁同一份資料（網頁伺服器查過、存著的；分享的人剛看過，通常已經有了）寫名字和作品，圖用 TMDB 的人物照（小圖）
  const pe = p("pe");
  if (/^\d{1,9}$/.test(pe)) {
    const e = og && (og.pe || {})[pe];
    if (e) return { t: e.t, d: e.d, img: imgOf(e) };
    const req = new Request(origin + "/api/social/person", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ d: "og-preview", id: Number(pe) }) });
    const r = await handleSocial(req, env, "/api/social/person").then((x) => (x.ok ? x.json() : null)).catch(() => null);
    const per = r && r.person;
    if (!per || !per.name) return null;
    const films = (per.films || []).filter((f) => f && f.t);
    // 作品照年份排，最前面常是好幾年後才上的片：先寫已經上映、有中文片名、有海報，而且是導演或演員的
    const out = films.filter((f) => f.y && f.y <= Number(today.slice(0, 4)) && f.p && (f.r & 3) && /[\u4e00-\u9fff]/.test(f.t));
    const top = (out.length ? out : films).slice(0, 2).map((f) => `《${f.t}》`).join("");
    return { t: `${per.name}｜片刻`, d: (top ? `作品${top}${films.length > 2 ? `等 ${films.length} 部` : ""}。` : "") + "作品、上映中的電影都在片刻。", ...(/^\/[\w.-]+$/.test(per.p || "") ? { img: "https://image.tmdb.org/t/p/w500" + per.p, small: 1 } : {}) };
  }
  // 影城（?c=影城代號）
  const c = p("c");
  const tt = /^tt\d{6,10}$/.test(p("i")) ? p("i") : "";
  const film = () => filmPreview(env, og, tt, p("m").slice(0, 120));
  const pic = (m) => (m.img ? { img: m.img, ...(m.small ? { small: 1 } : {}) } : {});
  if (c) {
    const e = og && (og.c || {})[c];
    // 影城單片頁（&i=…／&m=…）：圖用那部片的，標題寫影城和日期；不寫幾點有場次（伺服器這邊不另外抓場次）
    const m = (tt || p("m")) ? await film() : null;
    if (m) {
      const title = m.title;
      const where = e ? ((/^(.+)的場次｜片刻$/.exec(e.t) || [])[1] || "") : "";
      const day = dayLabel(p("d"));
      const at = [where, day].filter(Boolean).join("・");
      return { t: `《${title}》${at ? `｜${at}` : ""}｜片刻`, d: `在片刻看《${title}》${where ? `在${where}` : ""}的場次、加入行事曆。`, ...pic(m) };
    }
    return e ? { t: e.t, d: e.d, img: imgOf(e) } : null;
  }
  // 影展片（?f=影展&ff=片的代號）
  const f = p("f"), ff = p("ff");
  if (f && ff) { const e = og && (og.f || {})[`${f}/${ff}`]; if (e) return { t: e.t, d: e.d, img: imgOf(e) }; const o = (await oldRows(env, `${f}/${ff}`))[0]; if (o) return { t: o.t, d: o.d, ...(o.p ? { img: o.p, small: 1 } : {}) }; }
  // 電影（?m=片名&i=IMDb 編號；貼文的 QR Code 只有 ?i=…&n=1）
  const m = await film();
  if (!m) return null;
  const title = m.title;
  if (p("n") === "1") return { t: `片友的心得｜《${title}》｜片刻`, d: `看片友怎麼說《${title}》。場次、評分、預告都在片刻。`, ...pic(m) };
  // 電影頁選了某一天（&d=）：標題寫那一天
  const day = dayLabel(p("d"));
  if (day) return { t: `《${title}》｜${day}的場次｜片刻`, d: m.d, ...pic(m) };
  return { t: m.t, d: m.d, ...pic(m) };
}

/** /s/代號：找場次的短連結。查回當初的參數，照 /s?… 一樣給預覽；打開後網址換成 /?參數（App 照舊讀網址上的參數） */
export async function shortPage(req, env, url) {
  const id = url.pathname.slice(3);
  if (!/^[A-Za-z0-9]{6}$/.test(id)) return null;
  const r = await handleSocial(new Request(url.origin + "/api/social/nowlink-get", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }), env, "/api/social/nowlink-get").then((x) => (x.ok ? x.json() : null)).catch(() => null);
  if (!r || typeof r.q !== "string") return null;
  return sharePage(req, env, url, r.q);
}
/** /s?…：首頁（靜態檔）換上這個連結的預覽資料。q = 短連結查回來的參數（網址本身沒有參數） */
export async function sharePage(req, env, url, q) {
  const home = await env.ASSETS.fetch(new Request(new URL("/", url))); // 不帶瀏覽器的快取條件：一定要拿到完整的首頁才能改
  const pv = await previewOf(q ? new URLSearchParams(q) : url.searchParams, env, url.origin).catch(() => null);
  if (!pv || !home.ok) return new Response(home.body, { status: home.status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" } });
  const img = pv.img ? (pv.img.startsWith("/") ? url.origin + pv.img : pv.img) : url.origin + SITE_OG;
  const set = (v) => ({ element(el) { el.setAttribute("content", v); } });
  let rw = new HTMLRewriter()
    .on("title", { element(el) { el.setInnerContent(pv.t); } })
    .on('meta[name="description"]', set(pv.d))
    .on('meta[property="og:title"]', set(pv.t))
    .on('meta[property="og:description"]', set(pv.d))
    .on('meta[property="og:url"]', set(url.href))
    .on('meta[property="og:image"]', set(img))
    .on('meta[name="twitter:image"]', set(img))
    .on('meta[property="og:image:alt"]', set(pv.t));
  // 正式網址：分享一部片、一間影城的連結指到它給搜尋引擎讀的那一頁（tools/pages.mjs）；其他的照首頁原本的
  const s = q ? null : url.searchParams, tt = s && (s.get("i") || ""), cin = s && (s.get("c") || "");
  const own = s && !s.get("f") ? await pageUrl(env, cin && !tt && !s.get("m") ? "c" : "m", cin && !tt && !s.get("m") ? cin : tt).catch(() => "") : "";
  if (own) rw = rw.on('link[rel="canonical"]', { element(el) { el.setAttribute("href", "https://movietimetw.com" + own); } });
  if (pv.hide) rw = rw.on("head", { element(el) { el.prepend('<meta name="robots" content="noindex">', { html: true }); } }); // 揪人的連結不給搜尋引擎收錄
  if (pv.small) rw = rw.on('meta[property="og:image:width"]', { element(el) { el.remove(); } }).on('meta[property="og:image:height"]', { element(el) { el.remove(); } }).on('meta[name="twitter:card"]', set("summary"));
  // 短連結：首頁的圖示、程式是相對路徑，先把網址換回 /?參數 再載入（App 照舊讀網址上的參數；q 只會是 nowlink 的寫法，伺服器存的時候驗過）
  if (q) rw = rw.on("head", { element(el) { el.prepend(`<script>history.replaceState(null,"","/?"+${JSON.stringify(q).replace(/</g, "\\u003c")})</script>`, { html: true }); } });
  const out = rw.transform(home);
  return new Response(out.body, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": pv.hide ? "no-cache" : "public, max-age=300", ...(pv.hide ? { "x-robots-tag": "noindex" } : {}) } });
}
