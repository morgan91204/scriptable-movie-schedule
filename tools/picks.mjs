// 每月主題的推薦片單（使用者定的，2026-12：找片、看片、寫貼文都在主題頁做完，每個月都是）。tools/month.mjs 最後呼叫，一天整理一次。
//   歷史不忘：人工挑的 tools/hist.json；其他主題：名單裡 IMDb 評分高、現在在台灣串流看得到的 24 部
//   平台來自 TMDB 的 watch/providers（資料是 JustWatch 的，畫面要註明）。w = 訂閱或免費、r = 租借或購買
// 輸出 picks-<主題>.json：{ id, d: 哪一天整理的, v, films: [{ g, t, i, n, y, m, rt, s, p, w, r, k: [片名鍵…] }] }
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const LIMIT = 24, TRY = 70;
const TOKEN = (process.env.TMDB_TOKEN || "").trim();
/** 平台的名字：同一家的不同方案、頻道併成一個；只列台灣常用的，不認得的不列 */
const NAMES = [[/^Netflix/i, "Netflix"], [/^Disney/i, "Disney+"], [/^Amazon Prime Video/i, "Prime Video"], [/^Apple TV (Plus|\+)/i, "Apple TV+"], [/^Apple TV/i, "Apple TV"], [/^Catchplay/i, "CATCHPLAY+"], [/^LINE TV/i, "LINE TV"], [/^PTS/i, "公視+"], [/^(HBO )?Max\b|^HBO Max/i, "HBO Max"], [/^Google Play/i, "Google Play"], [/^my ?video/i, "MyVideo"], [/^Hami/i, "Hami Video"], [/^friDay/i, "friDay 影音"], [/^MUBI/i, "MUBI"], [/^Gaga/i, "GagaOOLala"], [/^Crunchyroll/i, "Crunchyroll"]];
export const provider = (n) => (NAMES.find(([re]) => re.test(n)) || [0, ""])[1];
const names = (...lists) => [...new Set(lists.flatMap((l) => l || []).sort((a, b) => (a.display_priority || 0) - (b.display_priority || 0)).map((x) => provider(x.provider_name)).filter(Boolean))];

const mem = new Map();
/** 一部片在 TMDB 的資料和台灣看得到的平台；查不到回 null */
function detail(id) {
  if (!mem.has(id)) mem.set(id, (async () => {
    for (let n = 0; n < 2; n++) {
      try {
        const r = await fetch(`https://api.themoviedb.org/3/movie/${id}?language=zh-TW&append_to_response=watch/providers`, { headers: { accept: "application/json", Authorization: "Bearer " + TOKEN }, signal: AbortSignal.timeout(20000) });
        if (r.status === 404) return null;
        if (r.ok) { const d = await r.json(), w = ((d["watch/providers"] || {}).results || {}).TW || {}, sub = names(w.flatrate, w.free, w.ads); return { d, w: sub, r: names(w.rent, w.buy).filter((x) => !sub.includes(x)) }; }
        if (r.status !== 429) return null;
      } catch (_) {}
      await new Promise((ok) => setTimeout(ok, 1500));
    }
    return null;
  })());
  return mem.get(id);
}
const all = async (list, f, n = 6) => { const out = []; for (let i = 0; i < list.length; i += n) out.push(...(await Promise.all(list.slice(i, i + n).map(f)))); return out; };

/** films = tools/month.mjs 整理的每一部（k 片名鍵、id IMDb 編號、tm TMDB 編號、name、i 評分、v 人數）；rules = 主題 → 條件；prev(檔名) = 上一份 */
export async function picks({ films, rules, out, prev, keyOf, skip, today }) {
  const hist = JSON.parse(fs.readFileSync(new URL("./hist.json", import.meta.url), "utf8")).films;
  const v = crypto.createHash("sha1").update("1" + JSON.stringify(hist)).digest("hex").slice(0, 8);
  const by = new Map(); // IMDb 編號 → 台灣資料裡用過的片名鍵
  for (const f of films) if (f.id && f.k && !skip(f.name)) by.set(f.id, (by.get(f.id) || new Set()).add(f.k));
  const keys = (i, ...names) => [...new Set([...(by.get(i) || []), ...names.filter(Boolean).map(keyOf)])].filter(Boolean).sort();
  const save = (id, list) => { fs.writeFileSync(path.join(out, `picks-${id}.json`), JSON.stringify({ id, d: today, v, films: list })); console.log(`  推薦片單 ${id}：${list.length} 部`); };
  const fresh = async (id) => { const p = await prev(`picks-${id}.json`); return { p, ok: !!(p && p.d === today && p.v === v) }; };

  const h = await fresh("hist");
  let list = h.p && h.ok ? h.p.films : null;
  if (!list) {
    const old = new Map(((h.p && h.p.films) || []).map((x) => [x.t, x]));
    list = await all(hist, async (x) => { const t = await detail(x.t), o = old.get(x.t) || {}; return { ...x, p: (t && t.d.poster_path) || o.p || "", w: t ? t.w : o.w || [], r: t ? t.r : o.r || [], k: keys(x.i, x.n, t && t.d.title) }; });
    save("hist", list);
  }
  const good = (f) => (f.v * f.i + 20000 * 6.5) / (f.v + 20000); // 評分的人少的往平均靠
  for (const [id, ok] of Object.entries(rules)) {
    if ((await fresh(id)).ok) continue;
    const seen = new Set(), pool = films.filter((f) => f.tm && f.id && f.i >= 6.5 && f.v >= (id === "tw" ? 100 : 1000) && !skip(f.name) && ok(f)).sort((a, b) => good(b) - good(a)).filter((f) => !seen.has(f.id) && seen.add(f.id)).slice(0, TRY);
    const got = [];
    for (let i = 0; i < pool.length && got.length < LIMIT; i += 6) for (const x of await all(pool.slice(i, i + 6), async (f) => ({ f, t: await detail(f.tm) }))) {
      if (!x.t || !x.t.w.length || got.length >= LIMIT) continue;
      const { f, t } = x;
      got.push({ g: "pick", t: f.tm, i: f.id, n: /[\u4e00-\u9fff]/.test(t.d.title || "") ? t.d.title : f.name, y: f.y || Number(String(t.d.release_date || "").slice(0, 4)) || 0, m: (t.d.genres || []).slice(0, 2).map((g) => g.name).join("、"), rt: t.d.runtime || 0, p: t.d.poster_path || "", w: t.w, r: t.r, k: keys(f.id, f.name, t.d.title) });
    }
    if (got.length) save(id, got); else console.log(`  推薦片單 ${id}：這次沒有，沿用上一份`);
  }
  return list;
}
