// 管理員認定歷年電影後：伺服器等 5 分鐘啟動一次流程、手機只重抓需要的檔（不上網）。執行：node test/catchup.mjs
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { buildSync } from "esbuild";
import { PushHub, ratingsWant } from "../web/push.js";
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const realNow = Date.now; let clock = Date.parse("2026-12-24T18:00:00Z"); Date.now = () => clock;
const MIN = 60e3, H = 60 * MIN;

// ── 伺服器 ──
const im = { id: "tt0070047", ry: 2020 };
eq("要不要跑：App 說的算；沒帶的看上映年；沒有認定不跑", [ratingsWant({ im, yr: true }), ratingsWant({ im, yr: false }), ratingsWant({ im }, 2026), ratingsWant({ im: { id: "tt1", ry: 2026 } }, 2026), ratingsWant({ im: { id: "tt1" } }, 2026), ratingsWant({ yr: true })], [true, false, true, false, false, false]);
const kv = new Map(); let alarm = null; const ran = [];
const db = new DatabaseSync(":memory:");
const sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
const hub = new PushHub({ storage: { sql, get: async (k) => kv.get(k), put: async (k, v) => void kv.set(k, v), delete: async (k) => kv.delete(k), getAlarm: async () => alarm, setAlarm: async (t) => { alarm = t; } }, waitUntil() {} }, { GH_DISPATCH_TOKEN: "x" });
globalThis.fetch = async (u) => { ran.push(String(u).match(/workflows\/([\w.-]+)\//)[1]); return new Response(null, { status: 204 }); };
const ring = async () => { alarm = null; await hub.alarm(); };
const t0 = clock;
await hub.ratingsSoon(); clock += 3 * MIN; await hub.ratingsSoon();
eq("連續認定：時間不往後延", alarm - t0, 5 * MIN);
await ring();
eq("別的事先叫醒計時器：不提早跑，時間照舊", [ran, alarm - t0], [[], 5 * MIN]);
clock = t0 + 5 * MIN; await ring();
eq("時間到：只跑一次", ran, ["ratings.yml"]);
clock += MIN; await ring();
eq("之後不再跑", [ran.length, alarm], [1, null]);
await hub.ratingsSoon(); clock += 6 * MIN; await ring();
eq("下一次認定再跑一次", ran.length, 2);

// ── 手機 ──
const NAME = "大法師：公開完整版", REL = "2020-10-30", K = "大法師公開完整版|2020";
const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"test"' } });
const code = Buffer.from(built.outputFiles[0].text).toString("base64");
const ver = async (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 16);
const day = () => Math.floor(clock / 86400e3);
const files = {}; let got = [], n = 0;
const idents = { 大法師公開完整版: { id: "tt0070047", name: "The Exorcist", year: 1973, ry: 2020 } };
const cache = {};
/** 重新打開 App：記憶體清空、手機上的快取留著 */
const open = async () => {
  const c = await import(`data:text/javascript;base64,${code}#${n++}`);
  c.setPlatform({
    fetchText: async (url) => {
      const f = url.replace(/\?.*$/, "").split("/").pop(); got.push(f);
      if (f === "genre-over") return { status: 200, body: JSON.stringify({ over: {}, posters: {}, idents }) };
      if (f === "versions.json") return { status: 200, body: JSON.stringify({ v: 1, f: Object.fromEntries(await Promise.all(Object.entries(files).map(async ([k, v]) => [k, await ver(v)]))) }) };
      return files[f] ? { status: 200, body: files[f] } : { status: 404, body: "" };
    },
    dataVersion: ver, runInWebView: async () => null, loadSettingsJSON: async () => null, saveSettingsJSON() {},
    cacheGet: (k) => cache[k] ?? null, cacheSet: (k, v) => { cache[k] = v; }, cachedImage: () => null, cacheImage: async () => null,
  });
  c.setMetaEnabled(false); got = [];
  return c;
};
const big = () => got.filter((f) => /^(ratings-years|intro-2020)\.json$/.test(f));
const page = async (c, name = NAME) => { await c.yearCatchUp(name, REL); return (await c.loadIntro(name, REL)).intro; };
files["ratings-years.json"] = JSON.stringify({ total: 2, miss: { [K]: day() }, ratings: { "別部|2020": { id: "tt0000001", a: day() } } });
files["intro-2020.json"] = JSON.stringify({ "別部|2020": { t: "別部的簡介" } });
let c = await open();
eq("還沒查好：沒有簡介", await page(c), "");
eq("送出認定：這部要另外跑", (await c.withYr({ op: "genre-apply", m: "大法師公開完整版", im })).yr, true);
eq("編號沒變、不在總表、只改類別：不用", [(await c.withYr({ m: "別部", im: { id: "tt0000001", ry: 2020 } })).yr, (await c.withYr({ m: "沒有這部", im })).yr, (await c.withYr({ m: "別部", g: [27] })).yr], [false, false, undefined]);
got = []; clock += 6 * MIN;
eq("伺服器還沒好：只問清單，不重抓大檔", [await page(c), big()], ["", []]);
got = []; clock += MIN; await page(c);
eq("5 分鐘內再開：連清單都不問", got.filter((f) => f === "versions.json"), []);
files["ratings-years.json"] = JSON.stringify({ total: 2, miss: {}, ratings: { "別部|2020": { id: "tt0000001", a: day() }, [K]: { id: "tt0070047", a: day(), tm: 9552, m: 7.7, mn: 9146 } } });
files["intro-2020.json"] = JSON.stringify({ "別部|2020": { t: "別部的簡介" }, [K]: { t: "大法師的簡介" } });
got = []; clock += 6 * MIN;
eq("伺服器好了：不用重開 App 就看得到，兩個檔各抓一次", [await page(c), big()], ["大法師的簡介", ["ratings-years.json", "intro-2020.json"]]);
clock += 10 * MIN; c = await open();
eq("之後再開：不重抓", [await page(c), big()], ["大法師的簡介", []]);
c = await open();
eq("沒有認定的片：不多問", [await page(c, "別部"), got.filter((f) => f !== "genre-over")], ["別部的簡介", []]);
clock += 26 * H; c = await open(); await page(c);
eq("隔天：最多問清單，大檔不重抓", big(), []);
clock += 26 * H; c = await open(); await page(c); got = []; clock += 10 * MIN; await page(c);
eq("跟上之後：不再一直問", got.filter((f) => f !== "genre-over"), []);
Date.now = realNow;
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
