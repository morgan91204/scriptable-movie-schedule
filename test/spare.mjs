// 備援場次（tools/spare.mjs）：場次通變空、官網讀不到、兩邊都沒有、真的停業；影城頁和電影頁都要看得到，其他影城不變。
// 還有「平常有場次的影城今天 0 場」的管理員通知（web/push.js 的 zeroPlan）。不上網。執行：node test/spare.mjs
import { buildSync } from "esbuild";
import { DOMParser } from "linkedom";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { AT_NOTICE, KEEP_MS, countToday, keepDay, spareOf } from "../tools/spare.mjs";
import { PushHub, handleMac, zeroPlan } from "../web/push.js";
const src = new URL("../src", import.meta.url).pathname, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "spare-")), out = path.join(tmp, "core.mjs");
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: src, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "true" } });
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(a)}\n    應該 ${JSON.stringify(b)}`}`); };
const H = 3600e3, now = Date.now(), MI = "miramar-dazhi", VS = "vscinemas-jingzhan", A = "高寮大劫", B = "沙丘:第三部";
const base = await import(out), D = Array.from({ length: 7 }, (_, i) => base.addDays(base.todayTPE(), i));
const F = (title, ...times) => ({ title, runtime: 100, rating: "", versions: [{ label: "數位", times }] });
const day = (d, movies, more = {}) => ({ date: d, dates: D.slice(0, 3), address: "地址", booking: "", movies, ...more });

// ── 沿用上一份 ──
const prevs = [{ updated: now - 2 * H, days: { x: { [D[0]]: day(D[0], [F(A, "10:00")]), [D[1]]: day(D[1], []) } } }, { updated: now - 5 * H, days: { x: { [D[1]]: day(D[1], [F(B, "11:00")]) } } }];
eq("沿用：記下真的讀到的時間", keepDay(prevs, "x", D[0], now).kept, now - 2 * H);
eq("沿用：近期檔是空的，用遠期檔的", keepDay(prevs, "x", D[1], now).movies[0].title, B);
const again = [{ updated: now, days: { x: { [D[0]]: day(D[0], [F(A, "10:00")], { kept: now - KEEP_MS + H }) } } }];
eq("沿用：一輪一輪接著沿用，時間不重算", keepDay(again, "x", D[0], now).kept, now - KEEP_MS + H);
eq("沿用：滿 26 小時就不留", keepDay(again, "x", D[0], now + H), null);

// ── 真的跑一次 tools/tw.mjs（場次通是假的）──
{
  const ids = [MI, "gone-one", "down-one", ...Array.from({ length: 37 }, (_, i) => `showtimes-t${i}`)];
  const stub = `const ids=${JSON.stringify(ids)},A=${JSON.stringify(A)},D=${JSON.stringify(D)};
globalThis.fetch=async(u)=>{u=String(u);const R=(b,s=200)=>new Response(b,{status:s});
if(u==="https://twshowtimes.com/cinemas/")return R("<html><body><h2>台北市</h2>"+ids.map(i=>'<a href="/cinemas/'+i+'/"><h3>'+i+'</h3><p>中山區</p></a>').join("")+"</body></html>");
const m=/twshowtimes\\.com\\/cinemas\\/([^/]+)\\/(\\d{4}-\\d\\d-\\d\\d)\\/$/.exec(u);if(!m||m[1]==="down-one")throw new Error("no");
const empty=m[1]==="${MI}"||m[1]==="gone-one";
return R('<html><body><h1>'+m[1]+'</h1><h2>'+m[2]+' 片單</h2>'+(empty?"":D.map(d=>'<a href="/cinemas/'+m[1]+'/'+d+'/">x</a>').join("")+'<div class="card"><div class="card-title">'+A+'</div><div class="flex flex-wrap items-center gap-2"><span>數位</span><span class="font-mono">12:00</span></div></div>')+"</body></html>");};`;
  const f = (n) => path.join(tmp, n), put = (n, x) => fs.writeFileSync(f(n), typeof x === "string" ? x : JSON.stringify(x));
  put("stub.mjs", stub);
  const old = (k) => ({ [D[0]]: day(D[0], [F(B, "09:00")], k ? { kept: k } : {}) });
  put("pn.json", { updated: now - H, days: { [MI]: old(), "gone-one": old(now - 27 * H), "down-one": old(), "showtimes-t0": old() } });
  put("pf.json", { updated: now - 7 * H, from: D[2], days: { [MI]: { [D[1]]: day(D[1], [F(B, "09:30")]) } } });
  const r = spawnSync(process.execPath, ["--import", f("stub.mjs"), new URL("../tools/tw.mjs", import.meta.url).pathname, f("pn.json"), f("pf.json"), f("n.json"), f("f.json"), "", f("o.json")], { encoding: "utf8", timeout: 60000, env: { ...process.env, TMDB_TOKEN: "", MAC_DIR: "", HTTPS_PROXY: "http://127.0.0.1:9", https_proxy: "http://127.0.0.1:9" } });
  if (!fs.existsSync(f("n.json"))) { bad++; console.log("✗ tools/tw.mjs 沒有寫出檔案", r.stdout.slice(-800), r.stderr.slice(-800)); }
  else {
    const n = JSON.parse(fs.readFileSync(f("n.json"), "utf8")).days, t = (id, d) => (n[id]?.[d]?.movies || []).map((m) => m.title + " " + m.versions[0].times);
    eq("tw.mjs：變空的那一天沿用上一份，明天從遠期檔接過來", [t(MI, D[0]), t(MI, D[1]), n[MI][D[0]].kept], [[B + " 09:00"], [B + " 09:30"], now - H]);
    eq("tw.mjs：超過期限的不沿用", t("gone-one", D[0]), []);
    eq("tw.mjs：整間讀不到也沿用", t("down-one", D[0]), [B + " 09:00"]);
    eq("tw.mjs：讀得到的照新的、不帶 kept", [t("showtimes-t0", D[0]), "kept" in n["showtimes-t0"][D[0]]], [[A + " 12:00"], false]);
  }
}

// ── 場次通斷線太久：沿用的近期檔沒有今天，不可以當成每間都 0 場回報 ──
{
  const f = (n, x) => { const p = path.join(tmp, "z", n); fs.mkdirSync(path.dirname(p), { recursive: true }); if (x) fs.writeFileSync(p, JSON.stringify(x)); return p; };
  f("stub.mjs"); fs.writeFileSync(f("stub.mjs"), `globalThis.fetch=async(u)=>{if(/\\/zero$/.test(String(u))){console.log("有回報");return new Response("{}");}throw new TypeError("fetch failed");};`);
  f("list.json", { list: Array.from({ length: 64 }, (_, i) => ({ id: "t" + i, name: "測試" + i, city: "台北市", district: "中山區", address: "" })) });
  const go = (d) => {
    f("tw-near.json", { updated: now - 40 * H, days: { t0: { [d]: day(d, [F(A, "13:00")]) } } }); f("st.json", { updated: now, cinemas: {} });
    return spawnSync(process.execPath, ["--import", f("stub.mjs"), new URL("../tools/spare.mjs", import.meta.url).pathname, path.join(tmp, "z"), f("st.json")], { encoding: "utf8", timeout: 60000, env: { ...process.env, TW_CINEMAS: f("list.json"), MAC_KEY: "k", HTTPS_PROXY: "http://127.0.0.1:9", https_proxy: "http://127.0.0.1:9" } }).stdout;
  };
  eq("斷線時用上一份影城清單：近期檔有今天才回報，只剩昨天的不回報", [D[0], base.addDays(D[0], -1)].map((d) => /有回報/.test(go(d))), [true, false]);
}

// ── App 看到什麼 ──
const list = [[MI, "美麗華大直影城"], [VS, "台北京站威秀影城"], ...Array.from({ length: 64 }, (_, i) => ["century-t" + i, "測試" + i])].map(([id, name]) => ({ id, name, city: "台北市", district: "中山區", address: "", url: "https://x.invalid/" + id, source: "tw" }));
/** near、far、official、at：美麗華那幾天的片單；其他影城固定有 A（今天、明天、後天） */
async function app({ near = {}, far = {}, official = null, at = {}, tool = true }) {
  const days = (ds, mine) => Object.fromEntries([...list.map((c) => c.id).filter((id) => id !== MI).map((id) => [id, Object.fromEntries(ds.map((d) => [d, day(d, [F(A, "13:00", "20:00")])]))]), [MI, mine]]);
  const f = { near: { updated: now, days: days(D.slice(0, 2), near) }, far: { updated: now, from: D[2], days: days(D.slice(2, 3), far) },
    at: { updated: now, theaters: [], days: { t02d05: Object.fromEntries(Object.entries(at).map(([d, m]) => [d, { name: "美麗華大直", address: "", site: "", date: d, movies: m }])) } },
    showtimes: { updated: now, cinemas: { [VS]: { schedules: { [D[0]]: [F(A, "13:00", "20:00")] } }, ...(official ? { [MI]: { schedules: official, at: now } } : {}) } } };
  const c = await import(`${out}?${Math.random()}`), mem = {};
  const spare = tool ? spareOf(c, f) : {};
  if (Object.keys(spare).length) f.showtimes.spare = spare;
  const film = (t) => ({ slug: t, title: t, en: "", rating: "", runtime: 100, cinemaCount: 1, comingSoon: false });
  const head = (t) => ({ title: t, en: "", rating: "", runtime: 100, date: D[0], dates: D.slice(0, 3), image: "", intro: "", director: "", cast: "", cids: [] });
  const files = { "showtimes.json": f.showtimes, "at.json": f.at, "tw-near.json": f.near, "tw-far.json": f.far, "tw-movies.json": { updated: now, list: [film(A), film(B)], heads: { [A]: head(A), [B]: head(B) } } };
  c.setPlatform({ cacheGet: (k) => mem[k] ?? null, cacheSet: (k, v) => { mem[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON() {}, cachedImage: () => null, cacheImage: async () => null,
    runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
    fetchText: async (u) => { const n = u.split("?")[0].split("/").pop(); if (files[n]) return { status: 200, body: JSON.stringify(files[n]) }; if (u === "https://twshowtimes.com/cinemas/") return { status: 200, body: `<html><body><h2>台北市</h2>${list.map((x) => `<a href="/cinemas/${x.id}/"><h3>${x.name}</h3><p>中山區</p></a>`).join("")}</body></html>` }; return { status: 502, body: "" }; } });
  const mi = list[0], flat = (ms) => ms.flatMap((m) => m.versions.map((v) => `${m.title} ${v.times}`)).sort();
  const page = async (cin) => { const r = await c.datesOf(cin).catch(() => null); if (!r) return null; const o = {}; for (const d of r.dates) o[d] = flat((await c.moviesOf(cin, d).catch(() => ({ movies: [] }))).movies); return { days: o, notice: r.notice }; };
  const film1 = async (t, d) => { const x = await c.movieDay(t, d).catch(() => null); const hit = x && x.date === d && x.cinemas.find((y) => y.id === MI); return hit ? hit.versions.flatMap((v) => v.times).join() : ""; };
  const count = countToday(c, list, f)[MI].n;
  return { spare, page: await page(mi), others: [await page(list[1]), await page(list[2])], film1, count };
}
const E0 = { [D[0]]: day(D[0], [], { dates: [D[0]] }) };
const good = await app({ near: { [D[0]]: day(D[0], [F(A, "10:00")]), [D[1]]: day(D[1], [F(A, "10:10")]) }, far: { [D[2]]: day(D[2], [F(A, "10:20")]) }, at: { [D[0]]: [F(A, "09:00")] } });
eq("平常：不用備援，開眼不會混進來", [good.spare, good.page.days[D[0]], good.page.notice], [{}, [A + " 10:00"], ""]);

const kept = await app({ near: { [D[0]]: day(D[0], [F(A, "10:00")], { kept: now - H }), [D[1]]: day(D[1], [F(A, "10:10")], { kept: now - H, dates: [D[0]] }) } });
eq("場次通變空：影城頁看得到沿用的兩天", kept.page.days, { [D[0]]: [A + " 10:00"], [D[1]]: [A + " 10:10"], [D[2]]: [] });
eq("場次通變空：電影頁也看得到", [await kept.film1(A, D[0]), await kept.film1(A, D[1])], ["10:00", "10:10"]);

const noOff = await app({ near: { [D[0]]: day(D[0], [F(A, "10:00")]) }, official: null });
eq("官網讀不到、場次通有：照場次通", [noOff.spare, noOff.page.days[D[0]]], [{}, [A + " 10:00"]]);
const onlyOff = await app({ near: E0, official: { [D[0]]: [F(A, "10:00")], [D[1]]: [F(A, "11:00")] }, at: { [D[0]]: [F(A, "09:00")] } });
eq("場次通變空、官網有：照官網，不用開眼", [onlyOff.spare, onlyOff.page.days], [{}, { [D[0]]: [A + " 10:00"], [D[1]]: [A + " 11:00"] }]);

const far = await app({ near: E0, far: { [D[2]]: day(D[2], [F(B, "19:00")], { dates: [D[2]] }) } });
eq("遠期檔有、今天的頁面沒列：日期列出來", far.page.days[D[2]], [B + " 19:00"]);
eq("遠期那天的電影頁也有", await far.film1(B, D[2]), "19:00");

const at = await app({ near: E0, far: { [D[2]]: day(D[2], [F(B, "19:00")], { dates: [D[2]] }) }, at: { [D[0]]: [F(A, "10:30", "00:20")], [D[1]]: [F(A, "11:30")], [D[2]]: [F("沙丘：第三部", "19:00", "22:00")] } });
eq("兩邊都沒有：用開眼，寫明來源", at.page, { days: { [D[0]]: [A + " 10:30,00:20"], [D[1]]: [A + " 11:30"], [D[2]]: [B + " 19:00,22:00"] }, notice: AT_NOTICE });
eq("兩邊都沒有：電影頁看得到開眼的（片名對成場次通的寫法）", [await at.film1(A, D[0]), await at.film1(A, D[1]), await at.film1(B, D[2])], ["10:30,00:20", "11:30", "19:00,22:00"]);
const missing = await app({ near: {}, at: { [D[0]]: [F(A, "10:30")] } });
eq("場次通連影城頁都讀不到：一樣用開眼", missing.page.days, { [D[0]]: [A + " 10:30"] });

const shut = await app({ near: E0 });
eq("真的停業、超過期限：沒有場次，也不留舊的", [shut.spare, shut.page.days, shut.page.notice, shut.count], [{}, { [D[0]]: [] }, "", 0]);
eq("真的停業：電影頁沒有這一間", await shut.film1(A, D[0]), "");
eq("今天的場數：備援的也算", [at.count > 0, kept.count > 0], [true, true]);
eq("其他影城每一種情況都不變", [kept, far, at, missing, shut].every((x) => JSON.stringify(x.others) === JSON.stringify(good.others)) && good.others[0].days[D[0]].length === 1, true);

// ── 通知管理員 ──
const dd = (n) => base.addDays("2026-12-27", n), full = { mm: { n: 5, name: "美麗華大直影城" }, kk: { n: 5, name: "甲" } };
let st = {}; for (let i = -7; i < 0; i++) st = zeroPlan(full, st, dd(i), 12, now, false).st;
const zero = { ...full, mm: { n: 0, name: "美麗華大直影城" } }, z = (s, o = {}) => zeroPlan(o.c || zero, s, o.day || dd(0), o.hour ?? 12, now, !!o.night);
eq("0 場：通知", z(st).note.title, "美麗華大直影城今天沒有場次");
eq("恢復前不重複", [z(z(st).st).note, z(z(st).st, { day: dd(1) }).note], [null, null]);
eq("恢復了就清掉", z(z(st).st, { c: full }).st.sent, {});
eq("夜間不發、不記；早上補", [z(st, { night: true }).note, z(st, { night: true }).st.sent, !!z(z(st, { night: true }).st).note], [null, {}, true]);
eq("清晨先不判斷", z(st, { hour: 9 }).note, null);
eq("今天有過場次、晚上演完：不算", z(z(st, { c: full }).st).note, null);
eq("還不知道平常有沒有：不通知", z({}).note, null);
const off7 = structuredClone(st); off7.days.mm = off7.days.mm.filter((d) => d !== dd(-7));
eq("固定這天公休（上星期同一天也沒有）：不通知", z(off7).note, null);
eq("好幾間合成一則", z(st, { c: { mm: zero.mm, kk: { n: 0, name: "甲" } } }).note.title, "有 2 間影城今天沒有場次");
{
  const kv = new Map(), db = new DatabaseSync(":memory:"), sql = { exec(q, ...a) { const s = db.prepare(q); const rows = s.columns().length ? s.all(...a) : (s.run(...a), []); return { toArray: () => rows }; } };
  const env = { PUSH_ANY_HOUR: "1", MAC_KEY: "k".repeat(20) };
  const hub = new PushHub({ storage: { sql, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k) }, waitUntil() {} }, env), sent = [];
  hub.adminPush = async (n) => { sent.push(n.tag); return 1; };
  env.PUSH = { idFromName: () => 1, get: () => ({ fetch: (r) => hub.fetch(r) }) };
  const t = base.todayTPE(); kv.set("zero", { days: { mm: Array.from({ length: 7 }, (_, i) => base.addDays(t, i - 7)) }, sent: {} });
  const post = async (b, key = env.MAC_KEY) => (await handleMac(new Request("https://x.invalid/api/mac/zero", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: JSON.stringify(b) }), env, "/api/mac/zero")).status;
  eq("伺服器：收到兩次只通知一次；格式、金鑰不對不收", [await post({ day: t, cinemas: zero }), await post({ day: t, cinemas: zero }), await post({ day: t, cinemas: { mm: { n: "x" } } }), await post({ day: t, cinemas: zero }, "bad"), sent], [200, 200, 400, 401, ["admin-zero"]]);
}
fs.rmSync(tmp, { recursive: true });
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
