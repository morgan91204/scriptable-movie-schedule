// 人工片單（1 月「阿嬤講的話」這類）每一部的海報、片長、哪裡看得到：照 TMDB 編號查，一天一次。跟名單分開放（theme-<代號>-x.json），名單變不變才不受它影響。
// 規則在 tools/month-picks.mjs（extraOf、mergeExtra）；App 讀的地方是 src/core.ts 的 loadThemeExtra。
// 用法：node tools/month-extra.mjs <這次的 themes 資料夾> <streams-tw.json> <上一份所在的資料夾>    環境變數 TMDB_TOKEN
//   上一份讀不到就當成第一次。今天已經查完整的不查、不輸出（data 分支上的那一份照舊）
import fs from "node:fs";
import path from "node:path";
import { tmdbGet } from "./tmdb-fresh.mjs";
import { extraOf, mergeExtra, today } from "./month-picks.mjs";

const [dir, twPath, prevDir] = process.argv.slice(2), day = today();
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (_) { return null; } };
if (!process.env.TMDB_TOKEN) { console.log("片單的海報、平台：沒有設定 TMDB_TOKEN，略過"); process.exit(0); }
const get = tmdbGet(process.env.TMDB_TOKEN), tw = read(twPath);
for (const name of fs.readdirSync(dir).filter((x) => /^theme-[a-z]+\.json$/.test(x))) {
  const list = read(path.join(dir, name));
  if (!list || !Array.isArray(list.t)) continue; // 不是人工片單
  const file = name.replace(".json", "-x.json"), old = (read(path.join(prevDir, file)) || {}).f || {}, got = {};
  const ask = list.t.filter((t) => !old[t] || old[t].d !== day);
  if (!ask.length) { console.log(`  ${list.id}：今天查過了`); continue; }
  const bad = [];
  for (const t of ask) {
    try { const d = await get(`/movie/${t}?language=zh-TW&append_to_response=watch/providers`); if (d && d.id === t) got[t] = extraOf(d, tw, day); else bad.push(t); }
    catch (e) { bad.push(`${t}（${e.message}）`); }
  }
  if (!Object.keys(got).length) { console.log(`  ${list.id}：這次都沒查到，沿用上一份`); continue; }
  const f = mergeExtra(old, got, list.t, day);
  fs.writeFileSync(path.join(dir, file), JSON.stringify({ id: list.id, updated: day * 864e5 - 8 * 3600e3 /* 今天 0 點：內容沒變就不會多推一次 */, f }));
  const v = Object.values(f), n = (g) => v.filter(g).length;
  console.log(`  ${list.id}：${v.length}／${list.t.length} 部，海報 ${n((x) => x.p)}、片長 ${n((x) => x.m)}、看得到 ${n((x) => x.s.length || x.r.length || x.b.length)}${bad.length ? `；沒查到 ${bad.join("、")}` : ""}`);
}
