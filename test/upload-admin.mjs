// 使用者上傳的照片：伺服器的檢舉、沒問題、拿掉、刪除紀錄，和「已經處理過」的回話。不上網。node test/upload-admin.mjs
import { DatabaseSync } from "node:sqlite";
import { social, socialInit } from "../web/social.js";
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(a)}\n    應該 ${JSON.stringify(b)}`}`); };
globalThis.fetch = async () => { throw new Error("不上網"); }; // ImgBB 刪不掉 → 標成要手動刪
const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((y) => y.toString(16).padStart(2, "0")).join("");
const db = new DatabaseSync(":memory:"), sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
socialInit(sql);
const kv = new Map(); let boss = false;
const hub = { env: {}, bump() {}, usageAccount() {}, isAdmin: async () => boss, adminSess: async () => boss, adminPush: async () => 0, socialPush: async () => 0, state: { waitUntil() {}, storage: { sql, get: async (k) => kv.get(k) } } };
const call = async (op, body = {}) => { const q = await social(hub, "/social/" + op, { token, ...body }); return { st: q.status, ...(await q.json()) }; };
const token = await sha("token|a"), uid = await sha("片刻|a"); kv.set("t:" + (await sha(token)), { uid });
const up = (url, more = {}) => { const v = { uid, url, del: "https://ibb.co/x/" + url, kind: "", at: Date.now(), gone: 0, ...more }; sql.exec(`INSERT INTO uploads (${Object.keys(v)}) VALUES (${Object.keys(v).map(() => "?")})`, ...Object.values(v)); };
up("a"); up("b"); up("c", { gone: 1, rm: 1 });
sql.exec("INSERT INTO upload_reports (url, by, at) VALUES ('a', 'z', 1), ('b', 'z', 1)");
eq("一般人不能看、不能處理", [(await call("upload-list")).st, (await call("upload-drop", { id: 1 })).st], [403, 403]);
boss = true;
const n = async () => (await call("upload-list", { count: 1 })).reported;
eq("被檢舉的算待處理、排前面", [await n(), (await call("upload-list")).list.map((x) => x.url)], [2, ["b", "a", "c"]]);
eq("沒問題：清掉檢舉，照片留著", [(await call("upload-keep", { id: 1 })).st, await n(), (await call("upload-list")).list.find((x) => x.url === "a").gone], [200, 1, 0]);
eq("拿掉但 ImgBB 沒刪成功：變成要手動刪", [await call("upload-drop", { id: 2 }).then((x) => [x.st, x.removed]), await n()], [[200, false], 1]);
eq("刪好了：不再待處理", [(await call("upload-rm-done", { id: 2 })).st, await n()], [200, 0]);
eq("刪掉紀錄", (await call("upload-forget", { id: 2 })).st, 200);
for (const op of ["upload-drop", "upload-keep", "upload-forget", "upload-swap"]) eq(`${op}：已經沒有的，說已經處理過`, await call(op, { id: 2, url: "a" }).then((x) => [x.st, x.error]), [404, "這張已經處理過了"]);
// 換海報挑圖：管理員可以照 TMDB 編號找（TMDB 沒連到 IMDb 編號的片）；一般人帶了也不算
hub.env.TMDB_TOKEN = "x"; const asks = [];
globalThis.fetch = async (u) => { asks.push(String(u)); return new Response(JSON.stringify(/\/find\//.test(u) ? { movie_results: [] } : { posters: [{ file_path: "/a.jpg", iso_639_1: "en", iso_3166_1: "US" }, { file_path: "/tw.jpg", iso_639_1: "zh", iso_3166_1: "TW" }] })); };
eq("IMDb 編號找不到，照 TMDB 編號找，台灣版排前面", await call("gift-wall", { imdb: "tt1234567", tm: 783740 }).then((x) => [x.list.map((y) => y.p), x.tmdb]), [["/tw.jpg", "/a.jpg"], 783740]);
eq("只有 TMDB 編號也可以", (await call("gift-wall", { imdb: "", tm: 783740 })).list.length, 2);
boss = false;
eq("一般人只能照 IMDb 編號", [(await call("gift-wall", { imdb: "", tm: 783740 })).st, (await call("gift-wall", { imdb: "tt1234567", tm: 783740 })).list], [400, []]);
console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
