// 兩台裝置都改過的同步：合併規則（src/core.ts 的 syncJoin…）和伺服器的版本檢查（web/push.js 的 /sync/put）。不連網。執行：node test/sync-join.mjs
// 整個流程（斷線、關掉重開、補傳）用真的瀏覽器測：test/sync-two.mjs
import { buildSync } from "esbuild";
import crypto from "node:crypto"; import { DatabaseSync } from "node:sqlite";
import { PushHub } from "../web/push.js";
let bad = 0; const eq = (n, g, w) => { const y = JSON.stringify(g) === JSON.stringify(w); if (!y) bad++; console.log((y ? "✓ " : "✗ ") + n + (y ? "" : `\n    得到 ${JSON.stringify(g)}\n    應該 ${JSON.stringify(w)}`)); };
const b = buildSync({ stdin: { contents: 'export * from "./src/core"; export { setPlatform } from "./src/platform";', resolveDir: new URL("..", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { __APP_VERSION__: '"t"' } });
const c = await import("data:text/javascript;base64," + Buffer.from(b.outputFiles[0].text).toString("base64"));
c.setPlatform({ fetchText: async () => ({ status: 404, body: "" }), cacheGet: () => null, cacheSet() {}, saveSettingsJSON() {}, loadSettingsJSON: async () => null });
const F = (t, at, o = {}) => ({ key: t, title: t, at, ...o }), P = (id, at = 1) => ({ id, name: "影人" + id, at });
const S = (o = {}, mt) => c.syncRead({ favorites: [], ads: 10, ...o }, {}, mt);
const J = (b, m, t, at = 1000) => c.syncJoin(b, m, t, at), keys = (l) => l.map((x) => x.key || x.id || x.t || x).sort();

// 五種清單都一樣：兩邊各加、各拿掉
for (const [k, X, name] of [["favMovies", F, "收藏電影"], ["watch", F, "待看"], ["favPeople", (n, at) => P({ 甲: 1, 乙: 2, 丙: 3, 丁: 4 }[n], at), "影人"], ["favorites", (n) => "id-" + n, "影城"], ["favIssuers", (n) => n + "影業", "發行商"]]) {
  const [A, B, C, D] = ["甲", "乙", "丙", "丁"].map((n, i) => X(n, i + 1)), one = (...l) => S({ [k]: l }), got = (d) => keys(d[k]);
  eq(`${name}：兩台各加一個，兩個都在`, got(J(one(A), one(A, B), one(A, C))), keys([A, B, C]));
  eq(`${name}：這台拿掉、那台加，拿掉的不回來`, got(J(one(A, B), one(B), one(A, B, C))), keys([B, C]));
  eq(`${name}：那台拿掉、這台加，拿掉的不回來`, got(J(one(A, B), one(A, B, C), one(B))), keys([B, C]));
  eq(`${name}：兩台拿掉不同的`, got(J(one(A, B, C), one(B, C), one(A, C))), keys([C]));
  eq(`${name}：只有那台改過、只有這台改過`, [got(J(one(A), one(A), one(D))), got(J(one(A), one(D), one(A)))], [keys([D]), keys([D])]);
  eq(`${name}：全部拿掉`, got(J(one(A, B), one(), one(A, B, C))), keys([C]));
  eq(`${name}：再合一次結果一樣`, (() => { const t = one(A, C), n = J(one(A), one(A, B), t); return c.syncSig(J(t, n, t)[k]) === c.syncSig(n[k]); })(), true);
  // 上傳了但不知道有沒有成功，接著又拿掉
  const sent = one(A, B);
  eq(`${name}：上次其實有傳到，之後拿掉的不回來`, got(J(c.syncSent(one(A), sent, one(A, B, C)), one(A), one(A, B, C))), keys([A, C]));
  eq(`${name}：上次其實沒傳到，照樣留著`, got(J(c.syncSent(one(A), sent, one(A, C)), sent, one(A, C))), keys([A, B, C]));
}
eq("拿掉又加回來、那台也拿掉：留著", keys(J(S({ favMovies: [F("甲", 1)] }), S({ favMovies: [F("甲", 9)] }), S()).favMovies), ["甲"]);
eq("新加的排前面", J(S({ favMovies: [F("甲", 1)] }), S({ favMovies: [F("乙", 3), F("甲", 1)] }), S({ favMovies: [F("丙", 2), F("甲", 1)] })).favMovies.map((f) => f.key), ["乙", "丙", "甲"]);
// 同名的兩部片
const O = F("失樂園", 1, { fid: "tt0120120", y: 1997 }), N = F("失樂園", 2, { fid: "tt38771856", y: 2027 });
eq("同名的兩部，兩台各收一部：都在", keys(J(S(), S({ favMovies: [O] }), S({ favMovies: [N] })).favMovies), ["失樂園〔1997〕", "失樂園〔2027〕"]);
eq("拿掉舊的那部、那台收了新的那部：只剩新的", J(S({ favMovies: [O] }), S(), S({ favMovies: [{ ...N, key: "失樂園〔2027〕" }, { ...O, key: "失樂園〔1997〕" }] })).favMovies.map((f) => f.fid), ["tt38771856"]);
eq("片名不同的特別場各留各的", keys(J(S(), S({ favMovies: [F("特別場甲", 2, { title: "特別場-甲" })] }), S({ favMovies: [F("甲", 1)] })).favMovies), ["特別場甲", "甲"].sort());
eq("這台補了編號、出品年（不是新增）：那台拿掉就不在", J(S({ favMovies: [F("失樂園", 1)] }), S({ favMovies: [O] }), S({ favMovies: [F("乙", 5)] })).favMovies.map((f) => f.key), ["乙"]);
eq("管理員換了編號、代號：不會變兩筆", J(S({ favMovies: [F("甲", 1, { fid: "tt0000001" })] }), S({ favMovies: [F("丙", 4), F("甲", 1, { fid: "tt0000001" })] }), S({ favMovies: [F("乙代號", 1, { title: "甲", fid: "tt0000002" })] })).favMovies.map((f) => [f.key, f.fid]), [["丙", undefined], ["乙代號", "tt0000002"]]);
// 單一設定
const base = S({ ads: 10, afterOff: false });
eq("甲改通知、乙改片前預留：兩個都留", (() => { const d = J(base, S({ ads: 15 }, { ads: 50 }), S({ ads: 10, notify: { open: false } }, { notify: 60 })); return [d.ads, d.notify, d.mt]; })(), [15, { open: false }, { ads: 50, notify: 60 }]);
eq("兩台都改：晚改的留下", [J(base, S({ ads: 15 }, { ads: 50 }), S({ ads: 20 }, { ads: 60 })).ads, J(base, S({ ads: 15 }, { ads: 70 }), S({ ads: 20 }, { ads: 60 })).ads], [20, 15]);
eq("斷線時改的照當時的時間算，不是上傳的時間", J(base, S({ ads: 15 }, { ads: 50 }), S({ ads: 20 }, { ads: 60 }), 40).ads, 20);
eq("那台是舊版（沒記時間）：看存進伺服器的時間", [J(base, S({ ads: 15 }, { ads: 50 }), S({ ads: 20 }), 60).ads, J(base, S({ ads: 15 }, { ads: 70 }), S({ ads: 20 }), 60).ads], [20, 15]);
eq("開關關掉再打開也算改過", J(S({ calPlain: false }, { calPlain: 10 }), S({ calPlain: false }, { calPlain: 80 }), S({ calPlain: true }, { calPlain: 60 })).calPlain, false);
eq("收藏要不要公開、地圖、行事曆名稱", (() => { const d = J(base, S({ favPub: { m: true }, calPlain: true }, { favPub: 5, calPlain: 5 }), S({ maps: "google" }, { maps: 9 })); return [d.favPub.m, d.maps, d.calPlain]; })(), [true, "google", true]);
// 散場提醒的場次
const W = (t, o = {}) => ({ t, s: 1, e: 2, c: "x", ...o });
eq("加入行事曆的場次：兩台各加、各按", J(S({ plans: [W("甲")] }), S({ plans: [W("乙"), W("甲", { off: 1 })] }), S({ plans: [W("丙"), W("甲", { sh: 7 })] })).plans.map((p) => [p.t, p.off, p.sh]), [["乙", null, null], ["丙", null, null], ["甲", 1, 7]].map((x) => x.map((y) => (y === null ? undefined : y))));
eq("換版前就登入的裝置：上次同步之後加的留著，其餘照伺服器", (() => { const m = S({ favMovies: [F("新", 900), F("舊", 100)] }), t = S({ favMovies: [F("別台", 500)] }); return keys(J(c.syncGuess(m, 400), m, t).favMovies); })(), keys([F("新"), F("別台")]));
eq("套用到這台：待看的海報留著、提醒的物件是同一個", (() => { const p = W("甲"), s = { favorites: [], ads: 10, watch: [F("甲", 1, { poster: "https://x/1.jpg" })], plans: [p] }; c.syncInto(s, S({ watch: [F("乙", 2), F("甲", 1)], plans: [W("甲", { off: 1 })] })); return [s.watch.map((f) => f.poster || ""), s.plans[0] === p, p.off]; })(), [["", "https://x/1.jpg"], true, 1]);

// 伺服器：版本檢查
{
  const kv = new Map(), tok = "a".repeat(64), db = new DatabaseSync(":memory:"), storage = { sql: { exec(q, ...a) { const t = db.prepare(q); const rows = t.columns().length ? t.all(...a) : (t.run(...a), []); return { toArray: () => rows }; } }, get: async (k) => structuredClone(kv.get(k)), put: async (k, v) => void kv.set(k, structuredClone(v)), delete: async (k) => kv.delete(k), list: async () => new Map(), setAlarm: async () => {}, getAlarm: async () => null };
  const hub = new PushHub({ storage, waitUntil() {}, blockConcurrencyWhile: (f) => f() }, {});
  kv.set("t:" + crypto.createHash("sha256").update(tok).digest("hex"), { uid: "u1", at: 1 });
  const call = async (path, body) => { const r = await hub.fetch(new Request("https://x" + path, { method: "POST", body: JSON.stringify({ token: tok, ...body }) })); return { code: r.status, ...(await r.json()) }; };
  const r1 = await call("/sync/put", { data: { ads: 5 }, at: 0 });
  eq("第一次上傳：收下", [r1.code, r1.ok, kv.get("u:u1").at === r1.at], [200, true, true]);
  const r2 = await call("/sync/put", { data: { ads: 10 }, at: r1.at }), r3 = await call("/sync/put", { data: { ads: 15 }, at: r1.at });
  eq("依據的版本對：收下，版本往前", [r2.ok, r2.at > r1.at], [true, true]);
  eq("依據的版本舊了：退回最新的內容，不覆蓋", [r3.code, r3.ok, r3.stale, r3.data, r3.at === r2.at, kv.get("u:u1").data.ads], [409, false, 1, { ads: 10 }, true, 10]);
  eq("登入後連不上、沒看過帳號裡的（版本 0）：也退回", (await call("/sync/put", { data: {}, at: 0 })).stale, 1);
  const r4 = await call("/sync/put", { data: { ads: 20 } });
  eq("舊版 App 沒附版本：照舊收下", [r4.ok, kv.get("u:u1").data.ads], [true, 20]);
  await call("/sync/put", { data: { mt: { ads: Date.now() + 9e8, maps: 5 } }, at: r4.at });
  eq("時鐘快的裝置：時間最多算到現在", [kv.get("u:u1").data.mt.ads <= Date.now() + 5, kv.get("u:u1").data.mt.maps], [true, 5]);
}
console.log(bad ? `\n${bad} 項不對` : "\n全部通過"); process.exit(bad ? 1 : 0);
