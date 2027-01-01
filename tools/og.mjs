// 分享連結的預覽圖（LINE、Threads、Facebook 貼連結時跳出來的那張）：每部片、每位影人、每間影城、影展片各畫一張 1200×630，
// 連同標題、說明文字整理成 og.json，一起發佈到 og 分支。網頁伺服器收到分享連結（/s?…）時照 og.json 把那一頁的預覽資料寫進網頁開頭（web/og.js）。
//
// 一部片只認定一次：海報、類別、片長、評分都問 App 同一套資料層（src/core.ts 的 serverPoster、movieGenres、runtimeLabel、serverMeta），
// 電影頁看到什麼，預覽圖就畫什麼。資料沒變的不重畫（og.json 記每張圖用的資料雜湊）。
//
// 用法：node tools/og.mjs <上一份 og.json> <輸出資料夾>
//   輸出資料夾：og.json（完整的對照表）、keep.txt（這次要留在分支上的圖）、這次新畫的圖（照分支上的路徑放）、
//   old/<0～127>.json（歷年電影、過去的影展片：不畫圖，只有標題、說明和電影頁那一張海報的網址；拆成小檔，網頁伺服器用到哪個才讀哪個）
// 環境變數：OG_DATA_DIR（這一輪剛產生的 festival.json、notify.json 放在哪）、TMDB_TOKEN（影人照片；沒有就畫名字的第一個字）、CHROME（瀏覽器的路徑；GitHub Actions 用內建的 Google Chrome）
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { buildSync } from "esbuild";
import { DOMParser } from "linkedom";

const [prevPath, outDir] = process.argv.slice(2);
if (!outDir) { console.error("用法：node tools/og.mjs <上一份 og.json> <輸出資料夾>"); process.exit(1); }
const V = 1; // 設計改了就加一：全部重畫
const TOKEN = process.env.TMDB_TOKEN || "";
const RAW = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/";
const ROOT = new URL("..", import.meta.url).pathname;
const DAY = 86400e3;
const KEEP_DAYS = 30; // 下檔、影展結束的片：預覽圖再留 30 天（之前分享出去的連結還看得到）
const MAX_DRAW = Number(process.env.OG_MAX || 500), BUDGET = Number(process.env.OG_BUDGET_MS || 10 * 60e3);

const mem = {};
const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: ROOT + "src", loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
core.setPlatform({
  fetchText: async (url, headers) => { const r = await fetch(url, { headers, signal: AbortSignal.timeout(30000) }); return { status: r.status, body: await r.text() }; },
  runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
  loadSettingsJSON: async () => null,
  saveSettingsJSON() {},
  cacheGet: (k) => mem[k] ?? null,
  cacheSet: (k, v) => { mem[k] = v; },
  cachedImage: () => null,
  cacheImage: async () => null,
});
core.setMetaFull(true); // 演職員在完整的 meta.json 裡（手機讀的是瘦身過的那一份）

const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
// 這一輪剛產生的檔（GitHub Actions 的暫存資料夾，OG_DATA_DIR）先用；沒有才讀 data 分支上的
const getJson = async (name) => { const local = process.env.OG_DATA_DIR && read(path.join(process.env.OG_DATA_DIR, name)); if (local) return local; try { const r = await fetch(RAW + name + "?t=" + Math.floor(Date.now() / 600e3), { signal: AbortSignal.timeout(30000) }); return r.ok ? await r.json() : null; } catch (_) { return null; } };
const prev = read(prevPath) || {};
const now = Date.now(), today = core.todayTPE();
/** 片名的寬鬆寫法（網頁伺服器用同一套找片：web/og.js 的 nt） */
const nt = (s) => String(s || "").toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "");
/** 歷年電影拆成幾個小檔、一部片在哪一個（網頁伺服器用同一套：web/og.js 的 oldShard） */
const OLD_SHARDS = 128;
const oldShard = (k) => { let h = 0; for (const c of k) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % OLD_SHARDS; };
const hashOf = (o) => crypto.createHash("sha1").update(JSON.stringify([V, o])).digest("hex").slice(0, 12);
const md = (d) => (/^\d{4}-\d{2}-\d{2}/.test(d || "") ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : "");
const rel = (d) => (md(d) ? core.mdY(d) : ""); // 上映日：不是今年的帶年份
const big = (u) => String(u || "").replace(/\/(?:mq|sd)default\.jpg$/, "/hqdefault.jpg").replace("image.tmdb.org/t/p/w342/", "image.tmdb.org/t/p/w500/").replace("image.tmdb.org/t/p/w185/", "image.tmdb.org/t/p/w500/");
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const cut = (s, n) => { const a = Array.from(String(s || "")); return a.length > n ? a.slice(0, n - 1).join("") + "…" : a.join(""); };
const split = (s) => String(s || "").split("、").map((x) => x.trim()).filter(Boolean);

// ── 收集要畫的東西 ──
const jobs = []; // { kind, key, file, data, t, d }
const films = {}, filmAlias = {}; // 電影：鍵 → 一筆；片名寬鬆寫法 → 鍵
const peopleAt = new Map(); // 人物編號 → { name, roles:Set, films:[{ title, st, poster }] }
const fmtRatings = (r) => {
  if (!r) return [];
  const out = [];
  if (r.imdb && r.imdb.score) out.push({ v: Number(r.imdb.score).toFixed(1), l: "IMDb" });
  if (r.tmdb && r.tmdb.score) out.push({ v: Number(r.tmdb.score).toFixed(1), l: "TMDB" });
  if (r.tomato && typeof r.tomato.score === "number") out.push({ v: r.tomato.score + "%", l: "爛番茄" });
  if (r.popcorn && typeof r.popcorn.score === "number") out.push({ v: r.popcorn.score + "%", l: "爆米花" });
  return out;
};
function addPerson(id, name, role, film) {
  if (!Number.isInteger(id) || id <= 0 || !name) return;
  const p = peopleAt.get(id) || { name, roles: new Set(), films: [] };
  p.roles.add(role);
  if (!p.films.some((f) => f.title === film.title)) p.films.push(film);
  peopleAt.set(id, p);
}
/** 一部片的導演（全部）和演員表前 3 位：names 是用頓號接的名字，ids 是一樣順序的 TMDB 人物編號 */
function addCredits(dNames, dIds, cNames, cIds, film) {
  split(dNames).forEach((n, i) => addPerson((dIds || [])[i], n, "導演", film));
  split(cNames).slice(0, 3).forEach((n, i) => addPerson((cIds || [])[i], n, "演員", film));
}

async function filmJob({ title, release, en, rating, runtime, status, sub, intro, tt, credits }) {
  const me = await core.serverMeta(title, release).catch(() => null);
  const id = core.isMono(title) || core.isAudio(title) ? "" : tt || (me && me.im && /^tt\d+$/.test(me.im.id || "") ? me.im.id : "");
  const key = id || "n:" + nt(title);
  if (films[key]) return films[key];
  const poster = big(await core.serverPoster(title, release).catch(() => ""));
  const genres = (await core.movieGenres(title, release).catch(() => [])).slice(0, 3);
  const mins = core.runtimeOver(title, release)?.rt || runtime || (me && (me.irt || me.rt)) || 0;
  const rt = mins ? core.runtimeLabel(title, release, mins) : "";
  const rs = core.ratingShort(rating || "");
  const year = (me && me.im && me.im.year) || Number(String(release || "").slice(0, 4)) || 0;
  const ratings = fmtRatings(me && me.r);
  const data = { type: "film", title, en: en || (me && me.im && me.im.name) || "", year, info: [genres.join("｜"), rt].filter(Boolean).join("・"), rs, status, sub, ratings, intro: ratings.length ? "" : cut(intro || (me && me.ab && me.ab.t) || "", 70), poster };
  const desc = [status, sub, genres.join("｜"), rt, ...ratings.slice(0, 2).map((x) => `${x.l} ${x.v}`)].filter(Boolean).join("・") + "。場次、評分、預告都在片刻。";
  const file = "m/" + (id || crypto.createHash("sha1").update(nt(title)).digest("hex").slice(0, 16)) + ".jpg";
  const job = { kind: "m", key, file, data, t: `《${title}》｜片刻`, d: desc };
  films[key] = job; filmAlias[nt(title)] ||= key;
  jobs.push(job);
  if (credits) {
    const film = { title, st: status, poster };
    const pe = (me && me.pe) || null;
    if (pe && Array.isArray(pe.i)) addCredits(pe.d, pe.i[0], pe.c, pe.i[1], film);
    else if (credits.pi) addCredits(credits.director, credits.pi[0], credits.cast, credits.pi[1], film);
  }
  return job;
}

const movies = await core.loadMovies().catch(() => []);
if (movies.length < 20) { console.log(`片單太短（${movies.length}），這次不畫預覽圖`); process.exit(0); }
for (const m of movies) {
  const soon = m.comingSoon, old = soon || m.pre ? null : core.oldFilm(m.title, m.release), day = old ? old.d : m.release;
  const sub = soon ? [rel(m.release) && `${rel(m.release)} 上映`, "已開放場次"].filter(Boolean).join("・") : [old ? old.tag : "", rel(day) && `${rel(day)} 上映`, m.cinemaCount ? `${m.cinemaCount} 間影城` : m.only || ""].filter(Boolean).join("・");
  await filmJob({ title: m.title, release: m.release, en: m.en, rating: m.rating, runtime: m.runtime, status: soon ? "即將上映" : m.pre ? core.PRE_LABEL : "上映中", sub, credits: {} });
}
for (const u of await core.loadUpcoming().catch(() => [])) {
  if (!u.release || u.release < today) continue;
  await filmJob({ title: u.title, release: u.release, en: u.en, rating: u.rating, runtime: u.runtime, status: "即將上映", sub: rel(u.release) ? `${rel(u.release)}${u.approx ? " 那週" : ""}上映` : "", intro: u.il ? "" : u.intro, tt: u.tt, credits: { director: u.director, cast: u.cast, pi: u.pi } });
}
console.log(`電影 ${Object.keys(films).length} 部`);

// 影展片：還沒結束、兩個月內開始的影展
const fest = (await getJson("festival.json")) || {};
let festN = 0;
for (const f of fest.festivals || []) {
  if (!f || !f.id || (f.end || "") < today || (f.start || "") > new Date(now + 60 * DAY + 8 * 3600e3).toISOString().slice(0, 10)) continue;
  const range = [md(f.start), md(f.end)].filter(Boolean).join("–");
  for (const film of f.films || []) {
    if (!film || !film.id || !film.title) continue;
    const poster = big((await core.serverPoster(film.title).catch(() => "")) || film.poster || "");
    const rt = film.mins ? `${film.mins} 分鐘` : "";
    const data = { type: "film", title: film.title, en: "", year: 0, info: rt, rs: core.ratingShort(film.rating || ""), status: f.name, sub: range, ratings: [], intro: cut(film.intro || "", 70), poster, fest: 1 };
    jobs.push({ kind: "f", key: `${f.id}/${film.id}`, file: `f/${crypto.createHash("sha1").update(f.id + "/" + film.id).digest("hex").slice(0, 16)}.jpg`, data, t: `《${film.title}》｜${f.name}｜片刻`, d: [f.name, range, rt].filter(Boolean).join("・") + "。場次、簡介都在片刻。" });
    festN++;
  }
}
console.log(`影展片 ${festN} 部`);

// 影城：今天放映的片（notify.json 整理好的：每部片今天在哪幾間影城放映）
const nf = (await getJson("notify.json")) || {};
const byCinema = new Map();
for (const [k, m] of Object.entries(nf.movies || {})) for (const i of m.i || []) { if (!byCinema.has(i)) byCinema.set(i, []); byCinema.get(i).push({ k, t: m.t, r: m.r || "", c: m.c || 0 }); }
const cinemaLabel = (n) => String(n || "").replace(/_+/g, " ").replace(/\s+/g, " ").trim(); // 跟 App 的 cinemaLabel 一樣
for (let i = 0; i < (nf.cs || []).length; i++) {
  const id = nf.cs[i], name = cinemaLabel(nf.cn[i]), city = nf.cc[i] || "";
  if (!id || !name) continue;
  const list = (byCinema.get(i) || []).sort((a, b) => b.c - a.c);
  const posters = [];
  for (const m of list.slice(0, 6)) posters.push({ t: m.t, p: big(await core.serverPoster(m.t, m.r).catch(() => "")) });
  const data = { type: "cinema", name, city, n: list.length, day: md(today), posters };
  const names = list.slice(0, 3).map((m) => `《${m.t}》`).join("");
  jobs.push({ kind: "c", key: id, file: `c/${id.replace(/[^\w-]/g, "_")}.jpg`, data, t: `${name}的場次｜片刻`, d: (list.length ? `今天放映 ${list.length} 部：${names}${list.length > 3 ? "等" : ""}。` : "") + "看場次、加入行事曆都在片刻。" });
}
console.log(`影城 ${byCinema.size ? (nf.cs || []).length : 0} 間`);

// 影人：上映中、即將上映電影的導演和演員表前 3 位
const peopleIdx = await getJson("people.json");
const origOf = new Map();
for (const p of (peopleIdx && peopleIdx.p) || []) if (Array.isArray(p) && p[2]) origOf.set(p[0], p[2]);
let asked = 0;
const askUntil = now + 3 * 60e3;
for (const [id, p] of peopleAt) {
  const old = (prev.pe || {})[id];
  let pp = old && typeof old.pp === "string" ? old.pp : null;
  if ((pp === null || now - (old.pa || 0) > 30 * DAY) && TOKEN && asked < 300 && Date.now() < askUntil) {
    try {
      const r = await fetch(`https://api.themoviedb.org/3/person/${id}?language=zh-TW`, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(20000) });
      if (r.ok) { const d = await r.json(); pp = /^\/[\w.-]+$/.test(d.profile_path || "") ? d.profile_path : ""; p.pa = now; }
      else if (r.status === 404) { pp = ""; p.pa = now; }
    } catch (_) {}
    asked++;
    await new Promise((r) => setTimeout(r, 40));
  }
  p.pp = pp; p.pa ||= (old && old.pa) || 0;
  const roles = [...p.roles].sort((a) => (a === "導演" ? -1 : 1));
  const showing = p.films.filter((f) => f.st === "上映中"), soon = p.films.filter((f) => f.st !== "上映中");
  const pill = showing.length ? { st: "上映中", t: showing[0].title } : soon.length ? { st: "即將上映", t: soon[0].title } : null;
  const orig = origOf.get(id) || "";
  const data = { type: "person", name: p.name, orig: orig !== p.name ? orig : "", roles, photo: pp ? "https://image.tmdb.org/t/p/w500" + pp : "", pill, works: [...showing, ...soon].slice(0, 5).map((f) => ({ t: f.title, p: f.poster, on: f.st === "上映中" ? 1 : 0 })) };
  const d = [roles.join("・"), showing.length ? `上映中${showing.slice(0, 2).map((f) => `《${f.title}》`).join("")}` : "", soon.length ? `即將上映${soon.slice(0, 2).map((f) => `《${f.title}》`).join("")}` : ""].filter(Boolean).join("・") + "。作品、上映中的電影都在片刻。";
  jobs.push({ kind: "pe", key: String(id), file: `pe/${id}.jpg`, data, t: `${p.name}｜片刻`, d, pp: pp ?? undefined, pa: p.pa });
}
console.log(`影人 ${peopleAt.size} 位（這次向 TMDB 問照片 ${asked} 位）`);

// ── 畫圖 ──
const ICON = "data:image/png;base64," + fs.readFileSync(ROOT + "web/public/icon-192.png").toString("base64");
const FONT = ROOT + "node_modules/@fontsource/noto-sans-tc/";
const CSS = `
*{box-sizing:border-box}body{margin:0;font-family:"Noto Sans TC",sans-serif;color:#fff;background:#0b0b0f}
.og{width:1200px;height:630px;position:relative;overflow:hidden;background:#0b0b0f}
.bg{position:absolute;left:-80px;top:-80px;width:1360px;height:790px;object-fit:cover;filter:blur(44px) brightness(.42) saturate(1.25)}
.sh{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.2),rgba(0,0,0,.6) 50%,rgba(0,0,0,.78))}
.po{position:absolute;left:64px;top:64px;width:334px;height:502px;border-radius:18px;object-fit:cover;box-shadow:0 20px 50px rgba(0,0,0,.55);background:#2c2c2e}
.po.wide{top:180px;height:188px;width:334px}
.po.none{display:flex;align-items:center;justify-content:center;padding:30px;font-size:40px;font-weight:700;text-align:center;line-height:1.3;color:rgba(255,255,255,.8)}
.ph{position:absolute;left:84px;top:150px;width:300px;height:300px;border-radius:50%;object-fit:cover;object-position:center 20%;box-shadow:0 20px 50px rgba(0,0,0,.55);border:6px solid rgba(255,255,255,.15);background:#0a84ff}
.ph.none{display:flex;align-items:center;justify-content:center;font-size:130px;font-weight:700}
.r{position:absolute;left:452px;right:60px;top:64px;bottom:60px;display:flex;flex-direction:column}
.r.wide{left:72px}
.brand{display:flex;align-items:center;gap:14px;font-weight:900;font-size:30px;letter-spacing:2px;flex:none}.brand img{width:48px;height:48px;border-radius:12px}
h1{margin:30px 0 0;font-weight:900;font-size:68px;line-height:1.14;letter-spacing:1px;overflow:hidden;flex:none}
.o{margin-top:10px;font-size:26px;color:rgba(255,255,255,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:none}
.i{margin-top:16px;font-size:28px;color:rgba(255,255,255,.9);display:flex;align-items:center;gap:12px;white-space:nowrap;flex:none}
.tag{display:flex;align-items:center;justify-content:center;height:36px;padding:0 10px;border:2px solid rgba(255,255,255,.75);border-radius:8px;font-size:22px;font-weight:700}
.st{margin-top:22px;display:flex;gap:12px;flex:none;min-width:0}.st span{display:flex;align-items:center;justify-content:center;height:48px;padding:0 22px;border-radius:24px;background:#0a84ff;font-size:24px;font-weight:700;white-space:nowrap;flex:none}.st span.g{background:rgba(255,255,255,.16);flex:0 1 auto;overflow:hidden;text-overflow:ellipsis;display:block;line-height:48px}
.rt{margin-top:auto;display:flex;gap:14px;flex:none}
.b{display:flex;flex-direction:column;align-items:center;justify-content:center;width:150px;height:92px;border-radius:16px;background:rgba(255,255,255,.1)}
.b b{font-size:36px;font-weight:900;line-height:1}.b i{font-style:normal;font-size:18px;color:rgba(255,255,255,.72);margin-top:8px}
.in{margin-top:auto;font-size:24px;line-height:1.5;color:rgba(255,255,255,.78);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.wkt{margin-top:auto;font-size:22px;color:rgba(255,255,255,.75);margin-bottom:14px;flex:none}
.wk{display:flex;gap:16px;flex:none}.wk img,.wk .x{width:96px;height:144px;border-radius:10px;object-fit:cover;box-shadow:0 8px 20px rgba(0,0,0,.4);background:#2c2c2e}
.wk .on{outline:4px solid #0a84ff;outline-offset:3px}
.cp{margin-top:auto;display:flex;gap:18px;flex:none}.cp img,.cp .x{width:150px;height:225px;border-radius:12px;object-fit:cover;box-shadow:0 10px 24px rgba(0,0,0,.45);background:#2c2c2e}
.x{display:flex;align-items:center;justify-content:center;padding:10px;text-align:center;font-size:18px;font-weight:700;color:rgba(255,255,255,.75)}
.cbg{position:absolute;inset:0;background:radial-gradient(circle at 15% 10%,rgba(10,132,255,.45),rgba(10,132,255,0) 60%),#0b0b0f}
`;
const img = (src, cls, alt = "") => (src ? `<img class="${cls}" src="${esc(src)}">` : `<div class="${cls} x">${esc(alt)}</div>`);
const brand = `<div class="brand"><img src="${ICON}">片刻</div>`;
function html(d) {
  if (d.type === "film") {
    const bg = d.poster ? `<img class="bg" src="${esc(d.poster)}"><div class="sh"></div>` : `<div class="cbg"></div>`;
    const po = d.poster ? `<img class="po" src="${esc(d.poster)}" data-alt="${esc(d.title)}">` : `<div class="po none">${esc(d.title)}</div>`;
    const sub = [d.en, d.year].filter(Boolean).join("・");
    return `${bg}${po}<div class="r">${brand}<h1 data-fit>${esc(d.title)}</h1>${sub ? `<div class="o">${esc(sub)}</div>` : ""}
      ${d.info || d.rs ? `<div class="i">${esc(d.info)}${d.rs ? ` <span class="tag">${esc(d.rs)}</span>` : ""}</div>` : ""}
      <div class="st"><span>${esc(d.status)}</span>${d.sub ? `<span class="g">${esc(d.sub)}</span>` : ""}</div>
      ${d.ratings.length ? `<div class="rt">${d.ratings.map((x) => `<div class="b"><b>${esc(x.v)}</b><i>${esc(x.l)}</i></div>`).join("")}</div>` : d.intro ? `<div class="in">${esc(d.intro)}</div>` : ""}</div>`;
  }
  if (d.type === "person") {
    const bg = d.photo ? `<img class="bg" src="${esc(d.photo)}"><div class="sh"></div>` : `<div class="cbg"></div>`;
    const ph = d.photo ? `<img class="ph" src="${esc(d.photo.replace("/w500/", "/w600_and_h600_face/"))}" data-alt="${esc(Array.from(d.name)[0] || "")}">` : `<div class="ph none">${esc(Array.from(d.name)[0] || "")}</div>`;
    const sub = [d.orig, ...d.roles].filter(Boolean).join("・");
    return `${bg}${ph}<div class="r">${brand}<h1 data-fit>${esc(d.name)}</h1>${sub ? `<div class="o">${esc(sub)}</div>` : ""}
      ${d.pill ? `<div class="st"><span>${esc(d.pill.st)}</span><span class="g">${esc(d.pill.t)}</span></div>` : ""}
      ${d.works.length ? `<div class="wkt">近期作品</div><div class="wk">${d.works.map((w) => img(w.p, w.on ? "on" : "", w.t)).join("")}</div>` : ""}</div>`;
  }
  // 影城
  return `<div class="cbg"></div><div class="r wide">${brand}<h1 data-fit>${esc(d.name)}</h1>
    <div class="o">${esc([d.city, d.n ? `${d.day} 放映 ${d.n} 部電影` : ""].filter(Boolean).join("・"))}</div>
    ${d.posters.length ? `<div class="cp">${d.posters.map((x) => img(x.p, "", x.t)).join("")}</div>` : ""}</div>`;
}

// 上一份對照表裡、這次沒有的：最近 30 天還出現過的照舊留著（之前分享出去的連結還看得到那張圖）
const out = { at: now, m: {}, x: {}, f: {}, c: {}, pe: {} };
const keep = new Set();
const fresh = [];
for (const j of jobs) {
  const h = hashOf(j.data), old = (prev[j.kind] || {})[j.key];
  const same = old && old.h === h && old.i === j.file;
  out[j.kind][j.key] = { t: j.t, d: j.d, i: j.file, h, s: now, ...(j.kind === "pe" ? { pp: j.pp, pa: j.pa } : {}) };
  if (!same) fresh.push(j);
}
for (const kind of ["m", "f", "c", "pe"]) for (const [k, e] of Object.entries(prev[kind] || {})) if (!out[kind][k] && e && e.i && now - (e.s || 0) < KEEP_DAYS * DAY) out[kind][k] = e;
for (const [k, e] of Object.entries(prev.x || {})) if (out.m[e] && !out.x[k]) out.x[k] = e;
Object.assign(out.x, filmAlias);
console.log(`要畫 ${fresh.length} 張（上限 ${MAX_DRAW}）`);

fs.mkdirSync(outDir, { recursive: true });
let drawn = 0;
if (fresh.length) {
  let chromium;
  // GitHub Actions 只裝 playwright-core（用內建的 Google Chrome，不另外下載瀏覽器）；本機有裝 playwright 的用它
  const req = createRequire(import.meta.url);
  for (const name of ["playwright-core", "playwright"]) { try { ({ chromium } = req(name)); break; } catch (_) {} }
  if (!chromium) throw new Error("找不到 playwright-core");
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const fonts = ["400", "700", "900"].map((w) => `<link rel="stylesheet" href="file://${FONT}${w}.css">`).join("");
  fs.writeFileSync(path.join(outDir, ".og.html"), `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8">${fonts}<style>${CSS}</style></head><body><div class="og" id="og"></div></body></html>`);
  await page.goto("file://" + path.resolve(outDir, ".og.html"));
  const until = Date.now() + BUDGET;
  for (const j of fresh) {
    if (drawn >= MAX_DRAW || Date.now() > until) break;
    try {
      await page.evaluate(async (h) => {
        const og = document.getElementById("og");
        og.innerHTML = h;
        // 圖片載不出來的換成灰底（不要留破圖的圖示）
        await Promise.race([Promise.all([...og.querySelectorAll("img")].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = im.onerror = r; })))), new Promise((r) => setTimeout(r, 12000))]);
        for (const im of og.querySelectorAll("img")) {
          if (im.naturalWidth) continue;
          // 海報、照片載不出來：換成寫著片名（名字第一個字）的色塊，不要留一塊空白
          if (im.classList.contains("po") || im.classList.contains("ph")) { const x = document.createElement("div"); x.className = im.className + " none"; x.textContent = im.dataset.alt || ""; im.replaceWith(x); }
          else im.style.visibility = "hidden";
        }
        // 影展的劇照是橫的：照原本的比例擺，不裁成直的
        const po = og.querySelector("img.po");
        if (po && po.naturalWidth > po.naturalHeight * 1.1) { po.classList.add("wide"); po.style.height = Math.round(334 * po.naturalHeight / po.naturalWidth) + "px"; po.style.top = Math.round(315 - (334 * po.naturalHeight / po.naturalWidth) / 2) + "px"; }
        await document.fonts.ready;
        // 片名太長：縮小到最多兩行
        for (const el of og.querySelectorAll("[data-fit]")) { let s = 68; while (s > 36 && (el.scrollHeight > s * 1.14 * 2 + 4 || el.scrollWidth > el.clientWidth + 1)) { s -= 4; el.style.fontSize = s + "px"; } }
        await document.fonts.ready;
      }, html(j.data));
      const file = path.join(outDir, j.file);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      await page.screenshot({ path: file, type: "jpeg", quality: 82 });
      drawn++;
    } catch (e) {
      console.log(`畫不出來：${j.kind} ${j.key}（${String(e).slice(0, 120)}）`);
      delete out[j.kind][j.key]; // 下一輪再畫
    }
  }
  // 時間或張數到了、還沒畫的：先不列進對照表（上一份有的照舊用上一張），下一輪再畫
  for (const j of fresh.slice(drawn)) { const old = (prev[j.kind] || {})[j.key]; if (old && old.i) out[j.kind][j.key] = old; else delete out[j.kind][j.key]; }
  await browser.close();
  fs.rmSync(path.join(outDir, ".og.html"), { force: true });
}
for (const [k, e] of Object.entries(out.x)) if (!out.m[e]) delete out.x[k];

// ── 歷年電影、過去的影展片（上面沒畫圖的）：分享出去也要有那部片的標題和海報 ──
await (async () => {
  const { ix, years } = await core.loadFilmIndex();
  if (years.length < 1000) { console.log(`歷年片單太短（${years.length}），沿用分支上原本的`); return; }
  const shards = Array.from({ length: OLD_SHARDS }, () => ({}));
  const put = (key, e) => { const s = shards[oldShard(key)]; (s[key] ||= []).push(e); };
  const seen = new Set();
  let n = 0;
  for (const x of years.slice().sort((a, b) => String(b.release || "").localeCompare(String(a.release || "")))) { // 新的在前：同一部片重映過，用最近那一次
    const title = x.name, release = String(x.release || "");
    const f = core.filmIdIn(ix, title, release), id = f.src && /^tt\d+$/.test(f.fid) ? f.fid : "";
    const tk = nt(title), once = tk + "|" + (id || release.slice(0, 4));
    if (!tk || seen.has(once)) continue;
    seen.add(once);
    const poster = big(await core.serverPoster(title, release).catch(() => ""));
    const genres = (await core.movieGenres(title, release).catch(() => [])).slice(0, 3);
    const bd = core.boxDay(x); // 正式上映日（官方登記的可能是上映前特映的日期）
    const e = { t: `《${title}》｜片刻`, d: [bd.un || !rel(bd.d) ? "" : `${rel(bd.d)}${bd.ap ? " 當週" : " "}上映`, genres.join("｜")].filter(Boolean).join("・") + "。評分、簡介、片友的貼文都在片刻。", ...(poster ? { p: poster } : {}), ...(id ? { id } : {}) };
    if (e.d.startsWith("。")) e.d = e.d.slice(1);
    put(tk, e);
    if (id) put(id, e);
    n++;
  }
  // 影展片：主檔（今年）和各年的檔
  const files = [fest, ...(await Promise.all((fest.years || []).map((y) => getJson(`festival-${y.y || y}.json`))))];
  let fn = 0;
  for (const file of files) for (const f of (file && file.festivals) || []) for (const film of f.films || []) {
    const key = `${f.id}/${film.id}`;
    if (!f.id || !film.id || !film.title || seen.has("f:" + key)) continue;
    seen.add("f:" + key);
    const poster = big((await core.serverPoster(film.title).catch(() => "")) || film.poster || "");
    put(key, { t: `《${film.title}》｜${f.name}｜片刻`, d: [f.name, film.mins ? `${film.mins} 分鐘` : ""].filter(Boolean).join("・") + "。簡介、片友的貼文都在片刻。", ...(poster ? { p: poster } : {}) });
    fn++;
  }
  fs.mkdirSync(path.join(outDir, "old"), { recursive: true });
  shards.forEach((s, i) => fs.writeFileSync(path.join(outDir, "old", i + ".json"), JSON.stringify(s)));
  console.log(`歷年電影 ${n} 部、影展片 ${fn} 部（只有標題和海報）`);
})().catch((e) => console.log("歷年電影的預覽資料這次略過：" + String(e).slice(0, 200)));
for (const kind of ["m", "f", "c", "pe"]) for (const e of Object.values(out[kind])) keep.add(e.i);
fs.writeFileSync(path.join(outDir, "og.json"), JSON.stringify(out));
fs.writeFileSync(path.join(outDir, "keep.txt"), [...keep].sort().join("\n") + "\n");
console.log(`畫好 ${drawn} 張；對照表 電影 ${Object.keys(out.m).length}・影展片 ${Object.keys(out.f).length}・影城 ${Object.keys(out.c).length}・影人 ${Object.keys(out.pe).length}`);
