// 官網來源的影城：同時要用的共用一次讀取、光點台北不由手機逐頁猜網址（不上網，假的平台）。執行：node test/official.mjs
import { build } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { pathToFileURL } from "node:url";
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "official-")), out = path.join(dir, "core.mjs");
await build({ stdin: { contents: 'export * from "./src/core.ts"; export { setPlatform } from "./src/platform.ts";', resolveDir: new URL("../", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"', IS_WEB: "true", RETIRED: "false" } });
let bad = 0;
const eq = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log((ok ? "✓ " : "✗ ") + name + (ok ? "" : `\n    得到 ${JSON.stringify(got)}\n    應該 ${JSON.stringify(want)}`)); };
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
const movie = [{ title: "測試片", runtime: 90, versions: [{ label: "官方場次", times: ["23:59"] }] }];
let seq = 0;
/** 一台新的手機：official(第幾毫秒回、內容；null = 讀不到) */
async function phone(official, after = 0) {
  const box = { official };
  const core = await import(pathToFileURL(out).href + "?n=" + ++seq), hits = [], cache = {};
  core.setPlatform({
    fetchText: async (url) => {
      hits.push(url);
      if (/\/official\.json/.test(url) && box.official) { await new Promise((k) => setTimeout(k, after)); return { status: 200, body: JSON.stringify(box.official) }; }
      await new Promise((k) => setTimeout(k, 20));
      if (box.at && /t02a08\/a02\/$/.test(url)) return { status: 200, body: "AT" };
      return { status: 404, body: "" };
    },
    runInWebView: async (js) => (/var hs=\["AT"\]/.test(js) ? JSON.stringify({ ok: true, v: [{ date: today, dates: [today], address: "", movies: movie }] }) : '{"ok":true,"v":[]}'), cacheGet: (k) => cache[k] ?? null, cacheSet: (k, v) => { cache[k] = v; }, loadSettingsJSON: async () => null, saveSettingsJSON: () => {}, cachedImage: (u) => u, cacheImage: async (u) => u,
  });
  const n = (re) => hits.filter((u) => re.test(u)).length;
  return { core, n, box, of: (id) => core.EXTRA.find((x) => x.id === id) };
}
const five = (p, id) => Promise.all([1, 2, 3, 4, 5].map(() => p.core.datesOf(p.of(id)).then((d) => d.dates, (e) => e.message)));
const file = (schedules) => ({ updated: Date.now(), cinemas: { "spot-taipei": { schedules, notice: "" } } });
await Promise.all([
  (async () => { const p = await phone(file({ [today]: movie })); eq("資料流程那一份有：直接用", [await five(p, "spot-taipei"), p.n(/spot\.org/)], [Array(5).fill([today]), 0]); })(),
  (async () => { const p = await phone(file({ "2020-01-01": movie })); eq("官網本來就沒有今天以後的場次：回空的", [await five(p, "spot-taipei"), p.n(/spot\.org/)], [Array(5).fill([]), 0]); })(),
  (async () => { const p = await phone(file({ [today]: movie }), 8000); eq("網路慢（8 秒才下載完）：等它，不自己猜網址", [await five(p, "spot-taipei"), p.n(/spot\.org/)], [Array(5).fill([today]), 0]); })(),
  (async () => { const p = await phone(null), r = await five(p, "spot-taipei"); eq("完全讀不到：說明讀不到，不猜網址", [new Set(r).size, /暫時讀不到/.test(r[0]), p.n(/spot\.org/)], [1, true, 0]);
    p.box.official = file({ [today]: movie }); await new Promise((k) => setTimeout(k, 10500)); eq("網路好了再按重試：讀得到", await five(p, "spot-taipei"), Array(5).fill([today])); })(),
  (async () => { const p = await phone(null); await five(p, "eslite"); eq("誠品讀不到：五個畫面同時要，只讀一次", p.n(/eslite/), 1); await five(p, "eslite"); eq("馬上再要：10 秒內不重試", p.n(/eslite/), 1); })(),
  (async () => { const p = await phone(null); p.box.at = true; const r = await five(p, "eslite"); eq("誠品官網跳真人驗證：改用開眼，官網只問一次", [r[0], p.n(/eslite/), p.n(/t02a08/)], [[today], 1, 5]); })(),
]);
fs.rmSync(dir, { recursive: true, force: true });
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
