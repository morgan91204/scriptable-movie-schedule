// 影集：搜尋、影集頁的資料（簡介、演職員、預告、海報、台灣的平台）、清單要的片名海報。規則在 docs/rules/tv.md
// 用到才向 TMDB 查、查了才存；有自己的每日上限，不佔電影的。頁籤的三份清單不在這裡（資料流程做成 tv.json，見 tools/tv.mjs）
//   tv-find   { q }        找影集（片名）→ list
//   tv-show   { id }       一部影集 → show（沒有這一部、或是不收的 → null）
//   tv-twin   { t }        電影頁的「同名影集」：片名完全相同的那一部 → show（沒有、或今天的額度用完 → null）
//   tv-brief  { ids }      一批影集的片名、年份、國家、海報（收藏、待看、片單、貼文卡用）→ shows
import { briefOf, nameKey, notOurs, pickPoster, showOf, showPath, twProviders } from "../tools/tv-core.mjs";
import SKIP from "../tools/tv-skip.mjs";

const DAY = 864e5, TV_DAY = 3000, TWIN_DAY = 2000, // TWIN_DAY：「同名影集」自己一份額度（使用者定的，2027-01-01），用完只是那一列不出現，不佔搜尋的
   BRIEF_MAX = 60, BRIEF_NEW = 12; // BRIEF_NEW：清單一次最多新查幾部，其他的下次再補
const KEEP = 150 * DAY; // TMDB 的資料不可以存超過 6 個月：沒有人再打開的，150 天就刪掉
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const okId = (x) => Number.isInteger(x) && x > 0 && x < 1e9;
const today = (now) => new Date(now + 8 * 36e5).toISOString().slice(0, 10);

/** tv_cache：k = s:<編號> 影集頁的資料／p:<編號> 台灣的平台／q:<關鍵字> 搜尋結果／w:<片名> 同名影集／#<日期> 今天問了幾次（#w<日期> 是同名影集的） */
export function tvInit(sql) {
  sql.exec("CREATE TABLE IF NOT EXISTS tv_cache (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)");
  sql.exec("CREATE INDEX IF NOT EXISTS tv_cache_at ON tv_cache (at)");
}
const get = (sql, k) => { const r = sql.exec("SELECT v, at FROM tv_cache WHERE k = ?", k).toArray()[0]; return r ? { v: JSON.parse(r.v), at: r.at } : null; };
const put = (sql, k, v, now) => sql.exec("INSERT INTO tv_cache (k, v, at) VALUES (?, ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at", k, JSON.stringify(v), now);

async function ask(env, sql, path, now, pool = "#", max = TV_DAY) {
  const token = String(env.TMDB_TOKEN || "").trim();
  if (!token) throw new Error("no tmdb");
  const day = pool + new Date(now).toISOString().slice(0, 10), n = Number((get(sql, day) || {}).v) || 0;
  if (n >= max) throw new Error("busy");
  put(sql, day, n + 1, now);
  const v3 = /^[0-9a-f]{32}$/i.test(token);
  const r = await fetch((env.TMDB_BASE || "https://api.themoviedb.org/3") + path + (v3 ? (path.includes("?") ? "&" : "?") + "api_key=" + token : ""), { headers: { accept: "application/json", ...(v3 ? {} : { authorization: "Bearer " + token }) } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("tmdb " + r.status);
  return r.json();
}
/** 播出中、或首播 60 天內的 7 天重查一次，其他 30 天 */
const ttl = (s, now) => (!s ? 7 : s.st === 1 || (s.d && Date.parse(s.d) > now - 60 * DAY) ? 7 : 30) * DAY;

/** 一部影集的資料；沒有這一部或不收的回 null。TMDB 一時連不上就用舊的 */
export async function tvShow(env, sql, id, now = Date.now()) {
  const k = "s:" + id, old = get(sql, k);
  if (old && now - old.at < ttl(old.v, now)) return pvFresh(env, sql, old, now);
  let d;
  try { d = await ask(env, sql, showPath(id), now); } catch (e) { if (old) return old.v; throw e; }
  const s = d && !notOurs(d) ? showOf(d, today(now), SKIP.poster) : null;
  put(sql, k, s, now);
  if (s) put(sql, "p:" + id, s.pv, now);
  return s;
}
/** 平台一天查一次（資料本身不用那麼常重查） */
async function pvFresh(env, sql, old, now) {
  const s = old.v;
  if (!s) return s;
  const k = "p:" + s.id, p = get(sql, k);
  if (p && now - p.at < DAY) return { ...s, pv: p.v };
  try {
    const d = await ask(env, sql, `/tv/${s.id}/watch/providers`, now), pv = twProviders(d && d.results && d.results.TW);
    put(sql, k, pv, now);
    return { ...s, pv };
  } catch (_) { return p ? { ...s, pv: p.v } : s; }
}
const short = (s) => ({ id: s.id, t: s.t, y: Number(String(s.d || "").slice(0, 4)) || 0, c: s.c || "", p: s.p || "", a: (s.g || []).includes(16) ? 1 : 0, ...(s.o ? { o: s.o } : {}) });

export async function tvFind(env, sql, q, now = Date.now(), pool = "#", max = TV_DAY) {
  const k = "q:" + q.toLowerCase(), old = get(sql, k);
  if (old && now - old.at < 7 * DAY) return old.v;
  let d;
  try { d = await ask(env, sql, "/search/tv?language=zh-TW&include_adult=false&query=" + encodeURIComponent(q), now, pool, max); } catch (e) { if (old) return old.v; throw e; }
  const out = ((d && d.results) || []).filter((x) => x && okId(x.id) && !notOurs(x)).map(briefOf).filter((x) => x.t).slice(0, 20);
  for (const x of out) { if (SKIP.poster.includes(x.p)) x.p = ""; if (x.o === x.t) delete x.o; }
  put(sql, k, out, now);
  return out;
}
/** 電影頁的「同名影集」：片名完全相同的影集（有好幾部就拿 TMDB 排最前面的）。查過的 30 天內不再問；額度用完、TMDB 連不上就當沒有，不存、不報錯 */
export async function tvTwin(env, sql, t, now = Date.now()) {
  const key = nameKey(t), k = "w:" + key, old = get(sql, k);
  if (!key) return null;
  if (old && now - old.at < 30 * DAY) return old.v;
  let list;
  try { list = await tvFind(env, sql, t, now, "#w", TWIN_DAY); } catch (_) { return old ? old.v : null; }
  const hit = list.find((x) => nameKey(x.t) === key) || null;
  put(sql, k, hit, now);
  return hit;
}
/** 一批影集的片名、海報：存過的直接給（不管多舊），沒有的一次最多新查 BRIEF_NEW 部。查不到的那幾部不列 */
export async function tvBriefs(env, sql, ids, now = Date.now()) {
  const out = {}, miss = [];
  for (const id of ids) { const o = get(sql, "s:" + id); if (o && o.v) out[id] = short(o.v); else if (!o) miss.push(id); }
  await Promise.all(miss.slice(0, BRIEF_NEW).map(async (id) => { const s = await tvShow(env, sql, id, now).catch(() => null); if (s) out[id] = short(s); }));
  return out;
}
/** 評分流程要查爛番茄、IMDb 的影集：有人打開過、還存著的。只有編號、英文片名、首播日 */
export const tvDue = (sql) => sql.exec("SELECT v FROM tv_cache WHERE k >= 's:' AND k < 's;' ORDER BY at DESC LIMIT 2000").toArray().map((r) => JSON.parse(r.v)).filter(Boolean)
  .map((s) => ({ id: s.id, im: s.im || "", e: s.e || "", d: s.d || "", st: s.st || 0 }));
/** 每天夜裡：過期的搜尋結果、平台、計數，和快滿半年沒更新的影集資料刪掉 */
export function tvSweep(sql, now = Date.now()) {
  sql.exec("DELETE FROM tv_cache WHERE at < ?", now - KEEP);
  sql.exec("DELETE FROM tv_cache WHERE at < ? AND (k >= 'q:' AND k < 'q;' OR k >= 'p:' AND k < 'p;' OR k >= '#' AND k < '$')", now - 8 * DAY);
}

export async function tv(hub, sql, op, b, tmErr) {
  try {
    if (op === "tv-find") {
      const q = String(b.q || "").normalize("NFKC").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
      if (!q || q.length > 60) return json({ error: "bad request" }, 400);
      return json({ ok: true, list: await tvFind(hub.env, sql, q) });
    }
    if (op === "tv-twin") {
      const t = String(b.t || "").normalize("NFKC").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
      if (!t || t.length > 60) return json({ error: "bad request" }, 400);
      return json({ ok: true, show: await tvTwin(hub.env, sql, t) });
    }
    if (op === "tv-show") return okId(b.id) ? json({ ok: true, show: await tvShow(hub.env, sql, b.id) }) : json({ error: "bad request" }, 400);
    if (op === "tv-brief") {
      const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).filter(okId))].slice(0, BRIEF_MAX);
      return ids.length ? json({ ok: true, shows: await tvBriefs(hub.env, sql, ids) }) : json({ error: "bad request" }, 400);
    }
  } catch (e) { return tmErr(e); }
  return json({ error: "not found" }, 404);
}
