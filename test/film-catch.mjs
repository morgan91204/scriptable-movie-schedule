// 片庫裡缺海報的新片：有人打開就照編號重查、一天一次；IMDb 編號一起補、紀錄上的編號一起改記；手機存的那一份隔一天再問。不上網。執行：node test/film-catch.mjs
import { DatabaseSync } from "node:sqlite";
import { buildSync } from "esbuild";
import { socialInit, filmCatch, social } from "../web/social.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const DAY = 864e5, zh = "這是一段夠長的中文簡介內容，拿來測試用。".repeat(4);
const mk = () => { const db = new DatabaseSync(":memory:"), sql = { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows, [Symbol.iterator]: () => rows[Symbol.iterator]() }; } }; socialInit(sql); return sql; };
const add = (sql, id, title, o = {}) => sql.exec("INSERT INTO films (tmdb, title, imdb, y, p, g, intro, dir, cast, rt, cv, iq, at) VALUES (?, ?, ?, ?, ?, '[18]', ?, '導演甲', '演員甲', 0, 2, 1, ?)", id, title, o.imdb || "", o.y ?? 2027, o.p || "", zh, Date.now());
const film = (sql, id) => sql.exec("SELECT * FROM films WHERE tmdb = ?", id).toArray()[0];
const T = (id, o = {}) => ({ id, title: "片", original_title: "片", release_date: "2027-04-02", overview: zh, genres: [{ id: 18 }], runtime: 120, poster_path: "/new.jpg", imdb_id: "tt54156512", credits: { crew: [], cast: [] }, translations: { translations: [] }, ...o });
const now = Date.parse("2026-12-28T10:00:00Z");
{
  const sql = mk(); let n = 0, reply = async () => T(1, { poster_path: null, imdb_id: null });
  const go = (id, at) => filmCatch({}, sql, film(sql, id), at, async (p) => { n++; return reply(p); });
  add(sql, 1, "南榕");
  sql.exec("INSERT INTO entries (uid, k, title, fid, at) VALUES ('u', '南榕', '南榕', 'tm1', 1)"); sql.exec("INSERT INTO gifts (uid, k, title, kind, fid, at) VALUES ('u', '南榕', '南榕', 'poster', 'tm1', 1)");
  await go(1, now);
  eq("TMDB 還沒有海報：查過一次、內容不變", [n, film(sql, 1).p, film(sql, 1).imdb, film(sql, 1).dir], [1, "", "", "導演甲"]);
  await go(1, now + DAY / 2); eq("一天內不重查", n, 1);
  reply = async () => { throw new Error("tmdb 500"); };
  await go(1, now + DAY); eq("連不上：維持原樣", [n, film(sql, 1).p], [2, ""]);
  await go(1, now + DAY + 30 * 60e3); eq("連不上之後 1 小時內不再試", n, 2);
  reply = async () => T(1);
  const r = await go(1, now + DAY + 61 * 60e3);
  eq("有海報了：海報、編號、片長一起補，片名不動", [r.p, r.imdb, r.rt, r.title], ["/new.jpg", "tt54156512", 120, "南榕"]);
  eq("片友紀錄上的編號一起改", ["entries", "gifts"].map((t) => sql.exec(`SELECT fid FROM ${t}`).toArray()[0].fid), ["tt54156512", "tt54156512"]);
  n = 0; await go(1, now + 9 * DAY); eq("已經有海報的不查", n, 0);
  add(sql, 2, "老片", { y: 1990 }); await go(2, now); eq("老片不查", n, 0);
  add(sql, 3, "有編號的", { imdb: "tt9999999", y: 0 }); await go(3, now); eq("原本就有的 IMDb 編號不動", [film(sql, 3).p, film(sql, 3).imdb], ["/new.jpg", "tt9999999"]);
  add(sql, 4, "分開過的"); sql.exec("INSERT INTO film_alias (fid, k, at) VALUES ('tm4', '分開過的〔2027〕', 1)"); await go(4, now);
  eq("管理員用 tm 編號記了例外的：只補海報", [film(sql, 4).p, film(sql, 4).imdb], ["/new.jpg", ""]);
  add(sql, 5, "下架的"); reply = async () => null; eq("TMDB 沒有這一部了：維持原樣", (await go(5, now)).title, "下架的");
}
{ // 走真正的 film-get、film-open
  const sql = mk(), real = globalThis.fetch; let n = 0, down = false;
  globalThis.fetch = async (u) => { n++; return down ? new Response("", { status: 500 }) : Response.json(T(Number(String(u).match(/movie\/(\d+)/)[1]))); };
  for (let i = 1; i <= 5; i++) add(sql, i, "片" + i);
  const hub = { env: { TMDB_TOKEN: "x" }, state: { storage: { sql, get: async () => null } }, useAdd() {}, bump() {} };
  const call = async (op, b) => (await social(hub, "/social/" + op, b)).json();
  down = true; await call("film-get", { ts: [1, 2, 3, 4, 5].map((i) => "片" + i) }); eq("film-get：連不上時一次最多試 2 部", n, 2);
  down = false; n = 0;
  const d = await call("film-get", { ts: ["片1", "片3", "片4", "片5"] });
  eq("film-get：一次最多補 2 部，回來的就是新的", [n, d.list.map((f) => f.p)], [2, ["", "/new.jpg", "/new.jpg", ""]]);
  eq("film-open 先看一眼、打開：也會補", [(await call("film-open", { id: 5, peek: true })).film.p, (await call("film-open", { id: 5 })).film.id], ["/new.jpg", "tt54156512"]);
  globalThis.fetch = real;
}
{ // 手機
  const b = buildSync({ stdin: { contents: 'export * from "./src/core"; export { setPlatform } from "./src/platform";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"t"' } });
  const c = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
  const y = new Date().getFullYear() + 1, F = (title, o) => ({ tmdb: 1, title, id: "", o: "", y, p: "", g: [18], intro: "", director: "", cast: "", rt: 0, ...o });
  const mem = { "catalog.json": JSON.stringify({ films: { 南榕: F("南榕"), 老片: F("老片", { y: 1990 }), 有海報: F("有海報", { p: "/a.jpg" }) }, miss: {} }) };
  let asked = [], server = F("南榕");
  c.setPlatform({ fetchText: async (u, h, o) => { if (u.includes("film-get")) { asked.push(JSON.parse(o.body).ts); return { status: 200, body: JSON.stringify({ ok: true, list: [server] }) }; } return { status: 404, body: "" }; }, runInWebView: async () => null, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, cachedImage: () => null, cacheImage: async () => null });
  const all = ["南榕", "老片", "有海報"], clock = Date.now, skip = (ms) => { const t = clock() + ms; Date.now = () => t; };
  await c.catalogKnow(all); eq("手機：以前存的、缺海報的新片再問一次，其他的不問", asked, [["南榕"]]);
  eq("還沒有海報", await c.posterLight("南榕"), "");
  await c.catalogKnow(all); eq("一天內不再問", asked.length, 1);
  skip(DAY + 60e3); server = F("南榕", { p: "/new.jpg", id: "tt54156512" });
  await c.catalogKnow(all); eq("隔一天再問，拿到海報馬上換上（清單、電影頁同一張）", [asked.length, await c.posterLight("南榕"), await c.moviePoster("南榕")], [2, "https://image.tmdb.org/t/p/w342/new.jpg", "https://image.tmdb.org/t/p/w342/new.jpg"]);
  skip(3 * DAY); await c.catalogKnow(all); eq("有海報之後不再問", asked.length, 2);
  Date.now = clock;
}
console.log(bad ? `\n${bad} 個沒過` : "\n全部通過"); process.exit(bad ? 1 : 0);
