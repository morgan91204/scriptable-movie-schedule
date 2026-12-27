// 每部片的正式上映日：長期記下來，並先跟官方票房資料的每一筆配好。
// 官方票房資料的上映日多半是「第一次有票房」的那天，有搶先場、特映的片會比正式上映日早，之後有些會改、有些一直不改
// （《我的棋王爺爺》官方 2026/12/13，正式 2027/2/6）。知道正式日期的來源（即將上映片單、場次通）片子一上映或下檔就不再提供，
// 所以要自己留著，App 才不會一上映就退回官方那個日期。只影響顯示：票房資料的日期是各份資料對照用的鍵，不去改它。
// 輸出兩份：release-log.json（完整紀錄，只給這支程式接著用）、box-release.json（配好的結果，App 讀這份）。
// 用法：node tools/release-log.mjs <上一份 release-log.json> <上一份 box-release.json> <upcoming.json> <meta.json> <輸出 release-log.json> <輸出 box-release.json>
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DAY = 86400e3, ISO = /^\d{4}-\d\d-\d\d$/, TT = /^tt\d{6,10}$/;
const diff = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / DAY); // a 比 b 晚幾天
const SETTLED = 7; // 上映超過一週才算定案，之後同一次上映的日期只小幅修正、不會被當成延期
const SAME_RUN = 60; // 差在這個天數以內是同一次上映
const STALE = 14; // 還沒上映、來源又超過兩週沒再列出來的：可能延期或取消，日期不能當真

/** 這一輪各來源說的上映日：[{ t 片名, k 片名鍵, i IMDb 編號, d 日期, a 只知道哪一週 }]，同一部片只留最可信的一筆
 *  （還看得到的上映中資料、管理員更正過的 → 即將上映片單 → 剛上映的片） */
export function observed(up, meta, core, today) {
  const out = [], have = new Set(), old = new Date(Date.parse(today) - 400 * DAY).toISOString().slice(0, 10);
  const put = (o) => {
    if (!o.t || /口述影像/.test(o.t) || !ISO.test(o.d || "") || o.d < old || core.comboLike(o.t)) return;
    const ks = ["k:" + o.k, ...(o.i ? [`${o.i}|${core.isMono(o.t) ? 1 : 0}`] : [])];
    if (ks.some((k) => have.has(k))) return;
    ks.forEach((k) => have.add(k));
    out.push(o);
  };
  for (const [k, e] of Object.entries((meta && meta.movies) || {})) {
    if (!e || !e.rd) continue;
    if (!e.rd0 && Date.now() - (e.seen || 0) > 3 * DAY) continue; // 早就沒在演的：記過的就好
    put({ t: k, k: core.communityKey(k), i: e.im && TT.test(e.im.id || "") ? e.im.id : "", d: String(e.rd).slice(0, 10), a: 0 });
  }
  const tm = (up && up.tmdb) || {};
  for (const f of (up && up.films) || []) {
    const code = (String(f.url || "").match(/\/(f[a-z]{3}\d{7,8})\//) || [])[1] || "", tt = code && tm[code] ? tm[code].tt || "" : "";
    put({ t: f.title, k: core.communityKey(f.title), i: TT.test(tt) ? tt : "", d: f.release, a: f.approx ? 1 : 0 });
  }
  for (const f of (up && up.recent) || []) put({ t: f.title, k: core.communityKey(f.title), i: "", d: f.release, a: 0 });
  return out;
}

/** 併進長期紀錄。一筆 = { t, k, i?, r: [[日期, 1 = 只知道哪一週]…由舊到新], s: 最近一次有來源列出它的日期 } */
export function mergeLog(prev, obs, core, today) {
  const films = ((prev && prev.films) || []).map((f) => ({ ...f, r: f.r.map((x) => [...x]) }));
  for (const o of obs) {
    const mono = core.isMono(o.t);
    const f = (o.i && films.find((x) => x.i === o.i && core.isMono(x.t) === mono)) || films.find((x) => x.k === o.k && !(x.i && o.i && x.i !== o.i));
    const run = o.a ? [o.d, 1] : [o.d];
    if (!f) { films.push({ t: o.t, k: o.k, ...(o.i ? { i: o.i } : {}), r: [run], s: today }); continue; }
    if (o.i && !f.i) f.i = o.i;
    f.s = today;
    const last = f.r[f.r.length - 1], settled = diff(today, last[0]) >= SETTLED;
    if (!settled || Math.abs(diff(o.d, last[0])) <= SAME_RUN) { if (!(o.a && !last[1] && Math.abs(diff(o.d, last[0])) <= 10)) f.r[f.r.length - 1] = run; } // 已經有確切日期的，不被「哪一週」蓋掉
    else if (o.d > last[0]) f.r.push(run); // 定案之後又有一個晚很多的：是另一次上映（重映），原本那次留著
  }
  return films.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : (a.i || "") < (b.i || "") ? -1 : 1));
}

/** 票房資料的這一筆，正式上映日是哪一天（跟官方一樣、認不出來都回傳 null） */
export function runOf(x, runs) {
  if (runs.some(([d]) => d <= x.release && diff(x.release, d) <= 30)) return null; // 官方那天就是（或晚幾天才有票房）
  const n = runs.find(([d]) => d > x.release);
  if (!n) return null;
  const days = diff(n[0], x.release);
  // 差得越遠越可能是「上映過、之後又要重映」：超過 45 天的只收零星幾場的（影展、特映）
  return days <= 45 || (days <= 400 && (x.theaters || 0) <= 5 && (x.tickets || 0) <= 2000) ? n : null;
}
/** 每一筆票房資料 → [正式上映日, 1 = 只知道哪一週／2 = 日期可能變了（來源不再列出）]；只列跟官方不同的 */
export function matchBox(films, box, idOf, core, today) {
  const byK = {}, byI = {}, out = {};
  for (const f of films) { (byK[f.k] ||= []).push(f); if (f.i) (byI[f.i] ||= []).push(f); }
  for (const x of box) {
    if (!x.release || core.rerunByName(x.name) || core.comboLike(x.name)) continue;
    const k = core.communityKey(x.name), id = idOf(x.name, Number(x.release.slice(0, 4))), mono = core.isMono(x.name);
    const same = id ? (byI[id] || []).filter((f) => core.isMono(f.t) === mono) : [];
    const c = same.length ? same : (byK[k] || []).filter((f) => !(id && f.i && f.i !== id)); // 有編號就照編號；有一邊沒有編號才用片名鍵
    if (c.length !== 1) continue;
    const n = runOf(x, c[0].r);
    if (n) out[`${x.name}|${x.release}`] = n[0] > today && diff(today, c[0].s) > STALE ? [n[0], 2] : n[1] ? [n[0], 1] : [n[0]];
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith("release-log.mjs")) {
  const [pLog, pBox, pUp, pMeta, oLog, oBox] = process.argv.slice(2);
  const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
  const prev = fs.existsSync(pLog) ? read(pLog) : null, prevBox = fs.existsSync(pBox) ? read(pBox) : null; // 檔案壞掉就讓它出錯、這次不寫：不可以當成沒有而從頭建
  const { buildSync } = await import("esbuild");
  const { loadKnown } = await import("./film-id.mjs");
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "rel-")), "core.mjs");
  buildSync({ stdin: { contents: 'export * from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: tmp, logLevel: "error", define: { APP_VERSION: '"server"', IS_WEB: "false" } });
  const core = await import(tmp);
  const known = await loadKnown(core, []);
  const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);
  const films = mergeLog(prev, observed(read(pUp), read(pMeta), core, today), core, today);
  const from = films.reduce((m, f) => (f.r[0][0] < m ? f.r[0][0] : m), today), low = new Date(Date.parse(from) - 400 * DAY).toISOString().slice(0, 10);
  const years = read(new URL("../dist/boxoffice-years.json", import.meta.url)).years;
  const box = Object.values(years).flat().filter((x) => x.release >= low).map((x) => ({ ...x, tickets: x.k || 0 }));
  const map = matchBox(films, box, (t, y) => (known.identOf(t, y) || {}).id || "", core, today);
  const same = prevBox && JSON.stringify(prevBox.box) === JSON.stringify(map);
  fs.writeFileSync(oLog, JSON.stringify({ films }) + "\n");
  fs.writeFileSync(oBox, JSON.stringify({ updated: same ? prevBox.updated : Date.now(), box: map }) + "\n"); // 內容沒變就不換時間：不用重新發佈
  console.log(`正式上映日：記了 ${films.length} 部；票房資料裡跟官方日期不同的 ${Object.keys(map).length} 筆${same ? "（沒變）" : ""}`);
  if (!same) for (const [k, v] of Object.entries(map)) if (!prevBox || JSON.stringify(prevBox.box[k]) !== JSON.stringify(v)) console.log(`  ${k} → ${v[0]}${v[1] === 1 ? " 當週" : v[1] === 2 ? "（日期未定）" : ""}`);
}
