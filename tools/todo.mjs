// 待處理通知：把「電影編號盤點」頁上等管理員處理的項目算出來，交給網頁伺服器（web/push.js 的 todo），
// 有新的才通知管理員（一天最多一則、夜間不發，都由伺服器決定）。這裡只算、不改任何資料。
//   項目：連映場待指定（meta.json 的 cbTodo）、可以合併、可以分開、還沒有編號（規則在 src/core.ts 的 auditTodo，跟盤點頁同一套）
// 用法：node tools/todo.mjs <這次的 meta.json>      需要金鑰 MAC_KEY（跟 Mac Mini 那條路同一把）；沒有就略過
//   TODO_DRY=1：只列出項目，不回報（本機測試用）
import fs from "node:fs";
import { buildSync } from "esbuild";
import { DOMParser } from "linkedom";

const [metaPath = ""] = process.argv.slice(2);
const API = process.env.MAC_API || "https://app.twmovietime.workers.dev/api/mac";
const key = process.env.MAC_KEY || "", dry = !!process.env.TODO_DRY;
if (!key && !dry) { console.log("待處理通知：沒有金鑰（MAC_KEY），略過"); process.exit(0); }
const H = { authorization: `Bearer ${key}`, "user-agent": "pianke-data" };

const mem = {};
const platform = {
  fetchText: async (url, headers, opts) => { const r = await fetch(url, { headers, method: opts?.method || "GET", body: opts?.body, signal: AbortSignal.timeout(25000) }); return { status: r.status, body: await r.text() }; },
  runInWebView: async (body) => new Function("DOMParser", body)(DOMParser),
  loadSettingsJSON: async () => null,
  saveSettingsJSON() {},
  cacheGet: (k) => mem[k] ?? null,
  cacheSet: (k, v) => { mem[k] = v; },
  cachedImage: () => null,
  cacheImage: async () => null,
};
const built = buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
core.setPlatform(platform);

try {
  let list = [];
  if (key) {
    const r = await fetch(`${API}/audit`, { headers: H, signal: AbortSignal.timeout(30000) });
    if (r.status !== 200) { console.log(`待處理通知：伺服器回應 ${r.status}，略過`); process.exit(0); }
    list = (await r.json()).list || [];
  }
  const items = await core.auditTodo(list);
  let cb = [];
  try { cb = (JSON.parse(fs.readFileSync(metaPath, "utf8")).cbTodo || []).map((t) => `combo|${core.communityKey(t)}`); } catch (_) {}
  const all = [...cb, ...items];
  const n = (p) => all.filter((x) => x.startsWith(p + "|")).length;
  console.log(`待處理：連映待指定 ${n("combo")}、可以合併 ${n("merge")}、可以分開 ${n("split")}、還沒有編號 ${n("none")}（有使用者資料的片 ${list.length} 部）`);
  if (dry) { console.log(all.join("\n")); process.exit(0); }
  // 盤點清單是空的多半是讀取出了問題：不回報，免得伺服器以為項目都處理掉了、下次又當成新的
  if (!list.length) { console.log("待處理通知：盤點清單是空的，這次不回報"); process.exit(0); }
  const r = await fetch(`${API}/todo`, { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ items: all.slice(0, 2000) }), signal: AbortSignal.timeout(30000) });
  console.log(`待處理通知：伺服器回應 ${r.status} ${(await r.text()).slice(0, 200)}`);
} catch (e) {
  console.log(`待處理通知：這次略過（${e.message}）`);
}
