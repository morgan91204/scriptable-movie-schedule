// 人名索引（people.json）：搜尋演員、導演、監製、編劇用。
// 不另外向 TMDB 抓一整批：只整理各條資料流程「本來就查過」的演職員（跟著同一個電影認定走）——
//   歷年電影：intro-<年>.json 每部片的 i（[導演, 演員, 監製, 編劇] 的 TMDB 人物編號，順序跟 d、c、pr、w 的名字一一對應）
//   上映中：meta.json 每部片的 pe；即將上映：upcoming.json 每部片的 pi
// 每次整份重組（不用另外維護）；人的原文名、照片路徑記在索引自己裡面，資料流程這一輪新查到的人從 PEOPLE_FRESH 的檔收進來。
// 兩條排程同時發佈、互相蓋掉時，會有人只剩中文名：這裡每一輪向 TMDB 補問幾百位（照人物編號問，不用名字猜）。
//
// 用法：node tools/people.mjs <資料夾> <輸出檔> <輸出檔（其餘的人）>
//   資料夾裡放 intro-*.json、meta.json、upcoming.json、people.json 和 people-more.json（上一份），沒有的那一項就略過。
// 整份有四萬多人、壓縮後 1MB 多，手機一次拿太重，所以分兩個檔：
//   people.json：兩部以上擔任要角（導演、監製、編劇、演員表前 10 位）的人（一萬多人，先讀；三部以上的才帶照片路徑，照片路徑壓不小）
//   people-more.json：其餘的人，包括只排在演員表後面的（不帶照片；接著在背景讀）。兩個檔的「參與的片」都指到 people.json 的 f。
// 格式：{ at, f: [片的代號…], p: [[人物編號, 中文名, 原文名, 照片路徑, 參與的片…]…] }
//   片的代號：歷年「片名鍵|上映年」、上映中「n|片名鍵」、即將上映「s|片名|上映日」
//   參與的片：f 的位置 × 16 ＋ 身分（1 演員、2 導演、4 監製、8 編劇，可以相加）
import fs from "node:fs";

const [dir, outPath, morePath] = process.argv.slice(2);
if (!dir || !outPath || !morePath) { console.error("用法：node tools/people.mjs <資料夾> <輸出檔> <輸出檔（其餘的人）>"); process.exit(1); }
const TOKEN = process.env.TMDB_TOKEN || "";
const read = (name, fallback) => { try { return JSON.parse(fs.readFileSync(`${dir}/${name}`, "utf8")); } catch (_) { return fallback; } };
const BITS = [2, 1, 4, 8]; // i 的四組依序是導演、演員、監製、編劇
const split = (s) => String(s || "").split("、").map((x) => x.trim());

const films = []; // 片的代號
const refs = new Map(); // 人物編號 → Map(片的位置 → 身分)
const lead = new Map(); // 人物編號 → 擔任要角（導演、監製、編劇、演員表前 10 位）的片。資料裡是完整的演員名單，用這個分先讀的檔和其餘的檔
const seenName = new Map(); // 人物編號 → 資料流程存的名字（索引裡沒有這個人時先用）
function add(code, e) {
  if (!e || !Array.isArray(e.i)) return;
  const names = [split(e.d), split(e.c), split(e.pr), split(e.w)];
  let idx = -1;
  e.i.forEach((ids, g) => {
    if (!Array.isArray(ids)) return;
    ids.forEach((raw, n) => {
      const id = Number(raw);
      if (!Number.isInteger(id) || id <= 0) return;
      if (idx < 0) { idx = films.length; films.push(code); }
      const m = refs.get(id) || refs.set(id, new Map()).get(id);
      m.set(idx, (m.get(idx) || 0) | BITS[g]);
      if (g !== 1 || n < 10) lead.set(id, (lead.get(id) || new Set()).add(idx)); // 導演、監製、編劇，或演員表排前 10 位
      if (names[g][n] && !seenName.has(id)) seenName.set(id, names[g][n]);
    });
  });
}

let years = 0, now = 0, soon = 0;
for (const name of fs.readdirSync(dir).filter((n) => /^intro-20\d{2}\.json$/.test(n)).sort()) {
  const d = read(name, {});
  for (const k of Object.keys(d)) { const before = films.length; add(k, d[k]); if (films.length > before) years++; }
}
const meta = read("meta.json", null);
for (const [k, e] of Object.entries((meta && meta.movies) || {})) { const before = films.length; add("n|" + k, e && e.pe); if (films.length > before) now++; }
const up = read("upcoming.json", null);
for (const f of [...((up && up.films) || []), ...((up && up.more) || [])]) { const before = films.length; add(`s|${f.title}|${f.release}`, { d: f.director, c: f.cast, pr: f.producer, w: f.writer, i: f.pi }); if (films.length > before) soon++; }

// 人的名字：上一份索引 → 這一輪資料流程新查到的（比較新，蓋過去）
const dict = new Map();
const okImg = (s) => (/^\/[\w.-]+$/.test(String(s || "")) ? String(s) : "");
const okName = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 40);
const prev = read("people.json", null);
const prevMore = read("people-more.json", null);
for (const p of [...((prev && prev.p) || []), ...((prevMore && prevMore.p) || [])]) if (Array.isArray(p) && Number.isInteger(p[0])) dict.set(p[0], [okName(p[1]), okName(p[2]), okImg(p[3])]);
// 檔裡沒帶照片路徑的人（作品少的）：之後作品變多時，照片要等資料流程再查到這個人、或下面補問時才有
const asked = new Set((prev && Array.isArray(prev.q) ? prev.q : []).map(Number)); // 補問過、TMDB 沒有更多資料的人：不再問
let fresh = 0;
try {
  for (const line of fs.readFileSync(process.env.PEOPLE_FRESH || "", "utf8").split("\n")) {
    if (!line) continue;
    try { const p = JSON.parse(line); if (Array.isArray(p) && Number.isInteger(p[0]) && okName(p[1])) { dict.set(p[0], [okName(p[1]), okName(p[2]), okImg(p[3])]); fresh++; } } catch (_) {}
  }
} catch (_) {}

// 索引裡沒有的人（另一條排程查到、發佈時被蓋掉的）：照編號向 TMDB 補問原文名和照片，一輪最多 300 位、3 分鐘
const lost = [...refs.keys()].filter((id) => !dict.has(id) && !asked.has(id));
let healed = 0;
if (TOKEN && lost.length) {
  const until = Date.now() + 3 * 60e3;
  for (const id of lost.slice(0, 300)) {
    if (Date.now() > until) break;
    try {
      const r = await fetch(`https://api.themoviedb.org/3/person/${id}?language=zh-TW`, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(20000) });
      if (r.status === 404) { asked.add(id); continue; }
      if (!r.ok) throw new Error("TMDB " + r.status);
      const d = await r.json();
      const zh = seenName.get(id) || okName(d.name), aka = Array.isArray(d.also_known_as) ? d.also_known_as.map(okName) : [];
      // /person 的 name 是這個人的主要名字（多半是原文）；中文名用資料流程當時存的
      const orig = okName(d.name) !== zh ? okName(d.name) : (aka.find((a) => a && a !== zh && /^[\x20-\x7eÀ-ɏ]+$/.test(a)) || "");
      dict.set(id, [zh, orig, okImg(d.profile_path)]);
      healed++;
    } catch (_) { /* 連線出錯：下一輪再補 */ }
    await new Promise((r) => setTimeout(r, 40));
  }
}

const people = [], more = [];
let noImg = 0;
for (const [id, m] of refs) {
  const d = dict.get(id) || [seenName.get(id) || "", "", ""];
  if (!d[0]) continue;
  const rs = [...m].sort((a, b) => a[0] - b[0]).map(([i, bits]) => i * 16 + bits);
  const orig = d[1] && d[1] !== d[0] ? d[1] : "";
  // 先讀的檔只放「兩部以上擔任要角」的人（跟只收 10 位演員那時候一樣大）；其餘的人（只有一部要角、或都排在演員表後面的）放另一個檔，在背景讀
  const top = lead.has(id) ? lead.get(id).size : 0;
  if (top >= 2) { if (top >= 3 && !d[2]) noImg++; people.push([id, d[0], orig, top >= 3 ? d[2] : "", ...rs]); }
  else more.push([id, d[0], orig, "", ...rs]);
}
const byCount = (a, b) => b.length - a.length || a[0] - b[0]; // 作品多的在前（搜尋時先看到）
people.sort(byCount); more.sort((a, b) => a[0] - b[0]);
const q = [...asked].filter((id) => refs.has(id)).sort((a, b) => a - b);
// 內容沒變就沿用上一份的時間（整個檔一模一樣，就不會每小時重新發佈一次）
const sameAs = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const at = prev && prevMore && sameAs(prev.f, films) && sameAs(prev.p, people) && sameAs(prevMore.p, more) && sameAs(prev.q || [], q) ? prev.at : Date.now();
fs.writeFileSync(outPath, JSON.stringify({ at, f: films, p: people, ...(q.length ? { q } : {}) }) + "\n");
fs.writeFileSync(morePath, JSON.stringify({ at, p: more }) + "\n");
const still = [...refs.keys()].filter((id) => !dict.has(id)).length;
const kb = (f) => Math.round(fs.statSync(f).size / 1024);
console.log(`人名索引：${people.length + more.length} 人（兩部以上 ${people.length}、一部 ${more.length}）、${films.length} 部片（歷年 ${years}、上映中 ${now}、即將上映 ${soon}）；這一輪新查到 ${fresh} 人次、補問 ${healed} 人，還有 ${still} 人只有中文名；檔案 ${kb(outPath)}KB＋${kb(morePath)}KB`);
