// 影展片用 TMDB 補的海報：照編號定期重查（TMDB 的資料不可以存超過 6 個月，規則在 tools/tmdb-fresh.mjs）。tools/festival.mjs 每次跑都呼叫。
//   map  = festival.json 的 tmdbPosters：片名鍵 → { p: 海報, at: 哪一刻向 TMDB 查到的（毫秒）, id: TMDB 編號, q: 哪一天找過編號但找不到 }
//   st   = festival.json 的 tmdbFresh：{ t, x, run, late（同 tmdb-fresh.mjs）, swap: { 舊海報: 換成哪一張（空的 = 拿掉） } }
// 海報抄在每一年的影展檔裡，所以換掉的先記在 swap，等每一年的檔都換好才清掉（清掉由 festival.mjs 做）。測試 test/fest-poster.mjs
import { askFilm, checkPoster, freshRun, today, WEEK } from "./tmdb-fresh.mjs";

export const TMDB_IMG = "https://image.tmdb.org/t/p/w342";
/** 以前只記了海報、沒記編號的：用片名搜尋，但一定要「我們存的那一張海報就在那一部底下」才算同一部，不靠片名認 */
export async function findId(get, title, p) {
  const hits = ((await get(`/search/movie?language=zh-TW&query=${encodeURIComponent(title)}`)) || {}).results || [];
  const same = hits.find((x) => x && x.poster_path === p);
  if (same) return Number(same.id) || 0;
  for (const x of hits.slice(0, 8)) if ((((await get(`/movie/${Number(x.id)}/images`)) || {}).posters || []).some((i) => i && i.file_path === p)) return Number(x.id) || 0;
  return 0;
}
/** 重查一批。titleOf = 片名鍵 → 原本的片名 */
export async function festFresh(map, st, get, { now = Date.now(), titleOf = (k) => k, gap = 60 } = {}) {
  const day = today(now), swap = (st.swap ||= {}), keys = Object.keys(map).filter((k) => map[k].p || (st.x || {})[k]);
  const put = (k, p) => { const o = map[k].p; if (o && o !== p) { for (const a in swap) if (swap[a] === o) swap[a] = p; swap[o] = p; } if (p) delete swap[p]; map[k].p = p; }; // 放回來的那一張不可以再被換掉
  const fill = async (k) => { const id = await findId(get, titleOf(k), map[k].p); if (id) { map[k].id = id; delete map[k].q; } else map[k].q = day; };
  let bad = 0, named = 0;
  for (const k of keys) { // 沒記編號的先補（只有以前查的那一批；找不到的一週後再找）
    if (map[k].id || !map[k].p || (map[k].q && day - map[k].q < WEEK) || bad >= 3) continue;
    try { await fill(k); if (map[k].id) named++; } catch (_) { bad++; }
    if (gap) await new Promise((f) => setTimeout(f, gap));
  }
  const out = await freshRun(st, keys, (k) => today(map[k].at), day, {
    every: WEEK, gap,
    one: async (k, force) => {
      if (!map[k].id) return "gone";
      const { d } = await askFilm(get, map[k].id, "", "external_ids");
      if (!d) return "gone";
      const p = await checkPoster(get, d, map[k].p);
      if (!p && !force) return "blank";
      put(k, p); map[k].at = now;
      return "ok";
    },
    drop: (k) => { put(k, ""); map[k].at = now; },
  });
  delete st.at; st.late = out.late; // 查詢日記在每一筆的 at
  return { ...out, named, noId: keys.filter((k) => map[k].p && !map[k].id) };
}
/** 影展資料裡抄的海報照 swap 換掉；回傳換了幾部 */
export function swapPosters(festivals, swap) {
  let n = 0;
  for (const f of festivals || []) for (const x of f.films || []) {
    const u = x.poster || "";
    if (!u.startsWith(TMDB_IMG + "/")) continue;
    const to = swap[u.slice(TMDB_IMG.length)];
    if (to === undefined) continue;
    if (to) x.poster = TMDB_IMG + to; else delete x.poster;
    n++;
  }
  return n;
}
