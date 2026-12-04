// in89 豪華影城官網的完整場次：2026-12 比對，場次通每間 in89 都少列 6～10 部片（多半是新上映的），
// 兩邊都有的片時刻幾乎一樣，不一樣的是官網比較新。所以 in89 以官網為準（App 端見 core.OFFICIAL_FIRST）。
// 官網每間影城有一份公開的片單（一個請求就有全部片、7 天的場次），每小時讀一次，整理成跟場次通一樣的格式，
// 併進 showtimes.json（跟秀泰、國賓同一個檔：影城代碼 → 日期 → 片單）。只讀公開的片單，不碰訂票、會員。
// 用法：node tools/in89.mjs <這次的 tw-near.json> <這次的 showtimes.json（會直接改寫；沒有就從上一份開始）> [上一次發佈的 showtimes.json]
//   IN89_SAMPLE=<資料夾>：測試用，改讀存好的片單（<分店>.json）
import fs from "node:fs";

const [nearPath, outPath, prevPath = ""] = process.argv.slice(2);
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
// 官網每間分店的資料網址是「<分店>.in89.com.tw」，場次通的影城代碼是「in89-<分店>」
const BRANCHES = ["taoyuan", "fengyuan", "chiayi", "pier2", "talee", "penghu"];

const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
const near = read(nearPath), prev = read(prevPath);
const out = read(outPath) || (prev ? { ...prev } : null) || { cinemas: {} };
if (typeof out.cinemas !== "object") out.cinemas = {};
const save = () => fs.writeFileSync(outPath, JSON.stringify(out) + "\n");
const today = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

async function load(branch) {
  if (process.env.IN89_SAMPLE) return read(`${process.env.IN89_SAMPLE}/${branch}.json`);
  try {
    const r = await fetch(`https://${branch}.in89.com.tw/api/api_movie.php?method=getMovies`, {
      method: "POST",
      headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "Accept-Language": "zh-TW,zh;q=0.9" },
      body: "method=getMovies",
      signal: AbortSignal.timeout(30000),
    });
    return r.status === 200 ? await r.json() : null;
  } catch (_) { return null; }
}

// 片名寫法跟場次通對齊（半形的冒號、括號、驚嘆號、問號；拿掉書名號）
const tidy = (s) => String(s || "").replace(/[《》]/g, "").replace(/：/g, ":").replace(/（/g, "(").replace(/）/g, ")").replace(/！/g, "!").replace(/？/g, "?").replace(/\s+/g, " ").trim();
// 比對用：只留文字和數字
const plain = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
// 場次通所有影城的片名（比對字 → 場次通的寫法）：官網的片名對得上就用場次通的寫法，App 才接得到同一部片的頁
const twTitle = {};
for (const days of Object.values(near?.days || {}))
  for (const d of Object.values(days || {}))
    for (const m of d?.movies || []) { const k = plain(m.title); if (k && !twTitle[k]) twTitle[k] = m.title; }
/** 官網片名 → [片名, 版本前面要加的字]。片名後面括號裡的（2026重映）場次通放在版本那邊 */
function nameOf(raw) {
  let t = tidy(raw), pre = "";
  if (twTitle[plain(t)]) return [twTitle[plain(t)], ""]; // 場次通也是連括號一起寫
  const p = t.match(/^(.+?)\s*\(([^()]*(?:重映|修復|紀念|版)[^()]*)\)$/);
  if (p) { t = p[1].trim(); pre = p[2].trim(); }
  return [twTitle[plain(t)] || t, pre];
}

let got = 0, shows = 0, films = 0, kept = 0;
const notes = [];
for (const b of BRANCHES) {
  const id = "in89-" + b;
  if (near && near.days && !near.days[id]) { notes.push(`${b} 不在場次通`); continue; } // 場次通沒有這間（改名或關了）：不補
  const j = await load(b);
  if (!j || !Array.isArray(j.showing_movies)) {
    // 這次讀不到：上一份還有今天以後的就沿用
    const old = prev?.cinemas?.[id];
    if (old && Object.keys(old.schedules || {}).some((d) => d >= today)) { out.cinemas[id] = old; kept++; }
    notes.push(`${b} 讀不到`);
    continue;
  }
  const schedules = {};
  for (const m of j.showing_movies) {
    const [title, pre] = nameOf(m.cn_name);
    if (!title) continue;
    const label = [pre, m.movie_play_desc, m.movie_lang_desc].map((x) => String(x || "").trim()).filter(Boolean).join(" ") || "一般場";
    for (const s of m.stages || []) {
      const at = String(s.movie_show_time || "").match(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d)/);
      if (!at || at[1] < today) continue;
      const day = schedules[at[1]] || (schedules[at[1]] = []);
      let mv = day.find((x) => x.title === title);
      if (!mv) day.push((mv = { title, runtime: Number(m.play_duration) || 0, rating: /級$/.test(m.movie_age_desc || "") ? m.movie_age_desc : "", versions: [] }));
      let v = mv.versions.find((x) => x.label === label);
      if (!v) mv.versions.push((v = { label, times: [] }));
      if (v.times.indexOf(at[2]) < 0) { v.times.push(at[2]); shows++; }
    }
  }
  for (const day of Object.values(schedules)) { films += day.length; for (const m of day) for (const v of m.versions) v.times.sort(); }
  if (Object.keys(schedules).length) { out.cinemas[id] = { schedules }; got++; }
  else delete out.cinemas[id];
}
if (got) out.in89At = Date.now();
else if (prev?.in89At) out.in89At = prev.in89At;
save();
console.log(`in89 官網場次：${BRANCHES.length} 間讀到 ${got} 間（沿用上一份 ${kept} 間），共 ${shows} 場、${films} 部次${notes.length ? "；" + notes.join("、") : ""}`);
