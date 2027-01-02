// Letterboxd 片名對照：用英文比、同名才算、同名同年分不出來就放棄（不上網，TMDB 的回應是假的）。執行：node test/lbx-match.mjs
import { DatabaseSync } from "node:sqlite";
import { social, socialInit } from "../web/social.js";
const db = new DatabaseSync(":memory:"), sql = { exec(q, ...a) { const st = db.prepare(q); const rows = st.columns().length ? st.all(...a) : (st.run(...a), []); return { toArray: () => rows }; } };
socialInit(sql);
const sha = async (s) => Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))).toString("hex"), token = await sha("t"), kv = new Map([["t:" + (await sha(token)), { uid: await sha("u") }]]);
const M = (id, title, y, votes, zh) => ({ id, title, original_title: title, release_date: `${y}-05-01`, vote_count: votes, zh });
const DB = [M(1, "Yi Yi", 2000, 900, "一一"), M(2, "Yi Yi Nian Nian", 2000, 1, "想一年年"), M(3, "Your Name.", 2016, 9000, "你的名字"), M(4, "Twin", 2010, 30, "雙一"), M(5, "Twin", 2010, 28, "雙二"), M(6, "Big One", 2010, 5000, "大的"), M(7, "Big One", 2010, 3, "小的"),
  M(8, "Amélie", 2001, 9000, "艾蜜莉"), M(9, "Making of Foo", 2005, 2, "花絮"), M(10, "Remake", 1950, 50, "舊版"), M(11, "Remake", 2018, 50, "新版")];
let langs = [], calls = 0;
globalThis.fetch = async (u) => { calls++; const x = new URL(u), d = x.pathname.match(/\/movie\/(\d+)$/); if (d) { const m = DB[d[1] - 1]; return Response.json({ title: m.zh, release_date: m.release_date, imdb_id: "tt000000" + m.id }); }
  langs.push(x.searchParams.get("language")); const n = (t) => t.normalize("NFKD").replace(/[^\w ]/g, "").toLowerCase(), q = n(x.searchParams.get("query")), y = x.searchParams.get("primary_release_year"); return Response.json({ results: DB.filter((m) => n(m.title).includes(q) && (!y || m.release_date.startsWith(y))).reverse() }); };
const hub = { env: { TMDB_TOKEN: "proxy" }, bump() {}, usageAccount() {}, adminSess: async () => false, state: { waitUntil() {}, storage: { sql, get: async (k) => kv.get(k) } } };
const ask = async (n, y) => { const r = (await (await social(hub, "/social/lbx-match", { token, items: [{ n, y }] })).json()).list[0]; return r && r.zh; };
let bad = 0; const eq = (n, got, want) => { const ok = got === want; if (!ok) bad++; console.log(ok ? "✓" : "✗", n, ok ? "" : `得到 ${got}，應該 ${want}`); };
eq("同名的才算，不拿第一筆", await ask("Yi Yi", "2000"), "一一"); eq("用英文查", langs.every((l) => l === "en-US"), true);
eq("標點不影響", await ask("Your Name", "2016"), "你的名字"); eq("重音符號不影響", await ask("Amelie", "2001"), "艾蜜莉");
eq("年份差一年也算", await ask("Your Name.", "2017"), "你的名字"); eq("同名不同年：照年份", await ask("Remake", "1950"), "舊版"); eq("年份差太多不算", await ask("Yi Yi", "2010"), null);
eq("同名同年分不出來：放棄", await ask("Twin", "2010"), null); eq("同名同年、一部明顯有名", await ask("Big One", "2010"), "大的");
eq("只有一個結果、年份一樣", await ask("Foo", "2005"), "花絮"); eq("只有一個結果、年份不一樣", await ask("Foo", "2004"), null);
const c = calls; await ask("Yi Yi", "2000"); eq("查過的不再查", calls, c);
console.log(bad ? `${bad} 項沒過` : "都通過"); process.exit(bad ? 1 : 0);
