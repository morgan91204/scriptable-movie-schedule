// 每月主題和當月限定徽章（使用者定的，2026-12）：一個月一個主題，當月為 2 部（有的主題 3 部）符合的片各寫一則貼文就有，過了月底拿不到。
// 主題的名稱、圖案在 src/badge.ts 的 THEMES（代號、順序要一樣，改一邊要改另一邊）；哪些片算由資料流程排（tools/month.mjs → data 分支的 theme-<代號>.json）。
//   month_got：誰拿到哪個月的。當月內刪了貼文就收回；過了月底就固定留著（補不回來，所以不收）。f = 讓他拿到的那幾部片（雙片票、分享影片用）
//   month_set：管理員換過主題的月份（只能換還沒開始的）
const RAW = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/";
export const MONTH_FROM = "2027-01", MONTH_NEED = 2;
const THEMES = [["ama", "阿嬤講的話"], ["hist", "歷史不忘", 3], ["top", "高分補課"], ["anim", "畫出來的世界"], ["home", "跟家人看"], ["love", "談戀愛"], ["act", "夏天的大銀幕"], ["ghost", "農曆七月"], ["old", "老片重看"], ["real", "真人真事"], ["tw", "台灣與影展"], ["year", "年度補課"], ["joy", "賀歲團圓"], ["start", "新年頭兩部"]]; // 前 12 個照月份，後面的備用（start 只能放 1 月）；第三欄 = 要寫幾部，沒寫 = 2
/** 片庫的片（場次、票房資料裡沒有的）不在名單上：看得出類別、年份的主題照建檔的資料判斷 */
const FILM_RULE = { joy: [35, 10751], anim: [16], home: [10751], love: [10749], act: [28, 12], ghost: [27, 53], real: [99, 36] };
const TPE = 8 * 3600e3;
const rows = (sql, q, ...a) => sql.exec(q, ...a).toArray();

export function monthInit(sql) {
  sql.exec("CREATE TABLE IF NOT EXISTS month_got (uid TEXT NOT NULL, m TEXT NOT NULL, th TEXT NOT NULL, f TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, m))");
  sql.exec("CREATE TABLE IF NOT EXISTS month_set (m TEXT PRIMARY KEY, th TEXT NOT NULL)");
  // bl = 最近拿到的是每月限定時，是哪一枚（空的 = 常設的那幾枚比較新）
  if (!rows(sql, "SELECT 1 FROM pragma_table_info('users') WHERE name = 'bl'").length) sql.exec("ALTER TABLE users ADD COLUMN bl TEXT NOT NULL DEFAULT ''");
}
const okM = (m) => /^20\d\d-(0[1-9]|1[0-2])$/.test(m);
export const monthOf = (at) => new Date(at + TPE).toISOString().slice(0, 7);
/** 這個月 1 日 00:00（台灣時間）*/
export const monthStart = (m) => Date.parse(m + "-01T00:00:00Z") - TPE;
export const monthAdd = (m, n) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5)) - 1 + n, 1)).toISOString().slice(0, 7);
/** 哪個月是哪個主題（還沒開始辦的月份回空的） */
export function monthTheme(sql, m) {
  if (!okM(m) || m < MONTH_FROM) return "";
  const s = rows(sql, "SELECT th FROM month_set WHERE m = ?", m)[0];
  return s && THEMES.some((t) => t[0] === s.th) ? s.th : THEMES[Number(m.slice(5)) - 1][0];
}
export const themeName = (th) => (THEMES.find((t) => t[0] === th) || ["", ""])[1];
/** 這個主題要寫幾部 */
export const needOf = (th) => (THEMES.find((t) => t[0] === th) || [])[2] || MONTH_NEED;
/** 徽章的代號：帶月份和主題，看代號就知道畫哪一枚（m2027-01:ama） */
export const monthId = (r) => `m${r.m}:${r.th}`;
export const monthIds = (sql, uid) => rows(sql, "SELECT m, th FROM month_got WHERE uid = ? ORDER BY m", uid).map(monthId);
export const monthWipe = (sql, uid) => sql.exec("DELETE FROM month_got WHERE uid = ?", uid);

/** 某個主題的名單（放記憶體 1 小時；抓不到就用手上的舊份，都沒有回 null：這次先不判斷） */
async function themeList(hub, th) {
  const mem = (hub.themes ||= {}), h = mem[th];
  if (h && Date.now() - h.at < 3600e3) return h;
  try {
    const r = await fetch(`${hub.env.THEME_URL_TEST || RAW}theme-${th}.json`, { signal: AbortSignal.timeout(8000) }); // THEME_URL_TEST：只有本機測試時設
    const d = r.ok ? await r.json() : null;
    if (d && Array.isArray(d.k)) return (mem[th] = { at: Date.now(), k: new Set(d.k), t: Array.isArray(d.t) ? new Set(d.t.map(Number)) : null, y: Object.fromEntries(Object.entries(d.y || {}).map(([y, l]) => [y, new Set(l)])) });
  } catch (_) {}
  if (h) h.at = Date.now() - 3000e3; // 10 分鐘後再試
  return h || null;
}
/** 這部片符合這個月的主題嗎（start 不看片種，另外看觀影日期） */
function fits(sql, list, th, m, k, title) {
  // 人工挑的片單：片庫裡有就只看 TMDB 編號，沒有的片名鍵要完全一樣（同名的別部片不算）。App 的 themeHas 一樣，改一邊要改另一邊
  if (list.t) { const f = title ? rows(sql, "SELECT tmdb FROM films WHERE title = ?", title)[0] : null; return f ? list.t.has(Number(f.tmdb)) : list.k.has(k); }
  const ks = [k, k.replace(/〔[^〕]*〕$/, ""), ...rows(sql, "SELECT k FROM key_fw WHERE t = ? LIMIT 5", k).map((r) => r.k)], y = m.slice(0, 4);
  if (ks.some((x) => list.k.has(x) || (list.y[y] && list.y[y].has(x)))) return true;
  const g = FILM_RULE[th];
  if (!title || !(g || th === "old")) return false;
  const f = rows(sql, "SELECT g, y FROM films WHERE title = ?", title)[0];
  if (!f) return false;
  if (th === "old") return f.y > 0 && f.y < Number(y) - 20;
  try { return JSON.parse(f.g || "[]").some((x) => g.indexOf(Number(x)) >= 0); } catch (_) { return false; }
}
const entryRow = (sql, uid, k) => rows(sql, "SELECT * FROM entries WHERE uid = ? AND k = ?", uid, k)[0] || null;
const seenIn = (e, m, viewsOf) => (e ? viewsOf(e).find((v) => String(v.seen).startsWith(m)) || null : null);

/** 這個人這個月算數的片（照發文順序，一部算一次）。名單讀不到回 null */
async function monthHits(hub, sql, uid, posts, m, th, viewsOf) {
  const from = monthStart(m), to = monthStart(monthAdd(m, 1)), seen = new Set(), out = [];
  const mine = posts.filter((p) => p.at >= from && p.at < to);
  if (!mine.length) return out;
  const list = th === "start" ? null : await themeList(hub, th);
  if (th !== "start" && !list) return null;
  for (const p of mine) {
    if (seen.has(p.k)) continue;
    seen.add(p.k);
    const e = entryRow(sql, uid, p.k), v = seenIn(e, m, viewsOf), title = e ? e.title : p.k;
    if (th === "start" ? !v : !fits(sql, list, th, m, p.k, title)) continue;
    out.push({ k: p.k, title, seen: v ? v.seen : e && /^\d{4}-/.test(e.seen) ? e.seen : "", at: p.at });
  }
  return out;
}
/** 重算這個月和上個月（上個月只補發、不收回）。posts = 評分伺服器給的、上個月 1 日以後的貼文。回傳這個月算數的片（還沒開始辦、讀不到名單回 null） */
export async function monthCount(hub, sql, uid, posts, viewsOf, now = Date.now()) {
  const cur = monthOf(now);
  let mine = null;
  for (const m of [monthAdd(cur, -1), cur]) {
    const th = monthTheme(sql, m);
    if (!th || !Array.isArray(posts)) continue;
    const had = rows(sql, "SELECT f FROM month_got WHERE uid = ? AND m = ?", uid, m)[0];
    if (m !== cur && had) continue;
    const hits = await monthHits(hub, sql, uid, posts, m, th, viewsOf);
    if (m === cur) mine = hits;
    if (!hits) continue;
    const need = needOf(th); // 照那個月的主題，不是照這個月
    if (hits.length >= need) {
      const f = hits.slice(0, need);
      sql.exec("INSERT INTO month_got (uid, m, th, f, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(uid, m) DO UPDATE SET th = excluded.th, f = excluded.f, at = excluded.at", uid, m, th, JSON.stringify(f), f[need - 1].at);
    } else if (m === cur && had) sql.exec("DELETE FROM month_got WHERE uid = ? AND m = ?", uid, m);
  }
  return mine;
}
/** 這個月的主題（個人頁那一列、主題頁上面那一塊）。還沒開始辦：回下一個月的，soon = 1 */
export function monthNow(sql, hits, now = Date.now()) {
  const cur = monthOf(now), m = cur < MONTH_FROM ? MONTH_FROM : cur, th = monthTheme(sql, m);
  if (cur < MONTH_FROM && monthAdd(cur, 1) !== MONTH_FROM) return null;
  return { m, th, need: needOf(th), ...(cur < MONTH_FROM ? { soon: 1 } : { left: Math.ceil((monthStart(monthAdd(m, 1)) - now) / 864e5) }), n: (hits || []).length, f: (hits || []).slice(0, 20).map((x) => ({ k: x.k, title: x.title })) };
}
/** 拿到過的每月限定（讓他拿到的那幾部也帶上） */
export const monthGot = (sql, uid) => rows(sql, "SELECT * FROM month_got WHERE uid = ? ORDER BY m", uid).map((r) => { let f = []; try { f = JSON.parse(r.f); } catch (_) {} return { id: monthId(r), at: r.at, f }; });
/** 看過、這個月還沒寫的片（主題頁）：start 是這個月看的，其他主題是記過但從來沒寫貼文的 */
export async function monthTodo(hub, sql, uid, posts, viewsOf, now = Date.now()) {
  const m = monthOf(now), th = monthTheme(sql, m);
  if (!th) return [];
  const list = th === "start" ? null : await themeList(hub, th);
  if (th !== "start" && !list) return [];
  const wrote = new Set((posts || []).filter((p) => p.at >= monthStart(m)).map((p) => p.k)), out = [];
  for (const e of rows(sql, "SELECT * FROM entries WHERE uid = ? AND priv = 0 AND substr(k, 1, 3) != 'tv:' ORDER BY CASE WHEN seen = '?' THEN '' ELSE seen END DESC, at DESC LIMIT 2000", uid)) {
    if (out.length >= 20) break;
    if (wrote.has(e.k)) continue;
    const v = seenIn(e, m, viewsOf);
    if (th === "start" ? !v : e.x || !fits(sql, list, th, m, e.k, e.title)) continue;
    out.push({ k: e.k, title: e.title, seen: v ? v.seen : e.seen });
  }
  return out;
}
/** 管理員：接下來 12 個月的主題；set = 換掉某個還沒開始的月份（空的 = 用回原本的） */
export function monthAdmin(sql, b, now = Date.now()) {
  const cur = monthOf(now), first = cur < MONTH_FROM ? MONTH_FROM : cur;
  if (b.m !== undefined) {
    const m = String(b.m), th = String(b.th || "");
    if (!okM(m) || m <= cur || m < MONTH_FROM || m > monthAdd(first, 11)) return { error: "started" };
    if (th && (!THEMES.some((t) => t[0] === th) || (th === "start" && !m.endsWith("-01")))) return { error: "bad request" };
    if (th) sql.exec("INSERT INTO month_set (m, th) VALUES (?, ?) ON CONFLICT(m) DO UPDATE SET th = excluded.th", m, th); else sql.exec("DELETE FROM month_set WHERE m = ?", m);
  }
  return { ok: true, list: Array.from({ length: 12 }, (_, i) => monthAdd(first, i)).map((m) => ({ m, th: monthTheme(sql, m), ...(m <= cur ? { on: 1 } : {}), got: rows(sql, "SELECT COUNT(*) AS c FROM month_got WHERE m = ?", m)[0].c })) };
}
/** 每週新片通知要多的那一句：每個月第一個星期四那一次才有；歷史不忘改在第二個（2027 年 2/4 是春節連假第一天，使用者定的） */
export function monthPushLine(sql, now = Date.now()) {
  const d = new Date(now + TPE), thu = d.getUTCDate() - ((d.getUTCDay() + 3) % 7);
  const m = monthOf(now), th = monthTheme(sql, m);
  const hist = th === "hist", on = hist ? thu >= 8 && thu <= 14 : thu >= 1 && thu <= 7;
  if (!th || !on) return "";
  return `${Number(m.slice(5))} 月主題「${themeName(th)}」：` + (hist || th === "ama" ? `為片單上的 ${needOf(th)} 部片寫貼文，拿徽章` : `寫 ${needOf(th)} 部拿限定徽章`);
}
