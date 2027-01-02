// 片單和「今年看過」（使用者定的，2026-12-31；規則在 docs/rules/pages.md「片單、今年」）。App 端的畫面在 src/main.tsx 的 listView／listEditView／yearListView。
// 測試：node test/lists.mjs、node test/this-year.mjs
// - 片單跟著帳號走：公開帳號的誰都看得到，不公開帳號的只有它同意追蹤的人；每一份可以另外設「只有自己看得到」。每次讀都重新確認，不存「誰看得到」。
// - 看不到的一律回同一種「不見了」，不說是刪掉、沒公開還是被封鎖。
// - 每部片只存片名鍵 k、片名 t、編號 i、年份 y。y 只有沒編號的片才存（用來分開同名的片，來自台灣的上映年）；有編號的顯示時照編號查，不把 TMDB 的年份存著。
// - 管理員合併、分開、復原：片單裡的鍵不改寫，讀的時候用 keyNow 換成現在的鍵，復原後自己會回到原樣。
// - 別人看「今年」只用最近一次觀影（較早的日期只有本人看得到），也不含只有自己看得到的片。
import { FILM_SQL, isTv } from "../tools/tv-core.mjs";
export const LIST_MAX = 30, LIST_FILMS = 100, LIST_NAME = 30, LIST_TEXT = 200, LIST_DAY = 10, LIKE_DAY = 200, LIKED_PAGE = 20;
const FAN = 5; // 清單上疊幾張海報
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const one = (sql, q, ...a) => sql.exec(q, ...a).toArray()[0] || null;
const all = (sql, q, ...a) => sql.exec(q, ...a).toArray();
const CODE = /^[a-z0-9]{8}$/;
const ACT = (code) => "l:" + code; // 通知上記的是哪一份（加前綴才不會跟片名鍵撞在一起）
const gone = () => json({ error: "list gone" }, 404);
const TW = 8 * 3600e3;
export const thisYear = () => new Date(Date.now() + TW).getUTCFullYear();

export function listsInit(sql) {
  // code = 網址上的短代號；films = [{ k, t, i, y }]；nf = 幾部；n = 幾人喜歡；priv = 只有自己看得到；hidden = 站長隱藏；at 建立、up 內容更新的時間
  sql.exec("CREATE TABLE IF NOT EXISTS lists (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, uid TEXT NOT NULL, t TEXT NOT NULL, x TEXT NOT NULL DEFAULT '', films TEXT NOT NULL DEFAULT '[]', nf INTEGER NOT NULL DEFAULT 0, priv INTEGER NOT NULL DEFAULT 0, n INTEGER NOT NULL DEFAULT 0, hidden INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, up INTEGER NOT NULL)");
  sql.exec("CREATE INDEX IF NOT EXISTS lists_uid ON lists (uid, up)");
  sql.exec("CREATE TABLE IF NOT EXISTS list_likes (lid INTEGER NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (lid, by))");
  sql.exec("CREATE INDEX IF NOT EXISTS list_likes_by ON list_likes (by, at)");
  // 檢舉某一份片單：一個人對一份只算一次；管理員處理完就清掉
  sql.exec("CREATE TABLE IF NOT EXISTS list_reports (lid INTEGER NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (lid, by))");
}

const filmsOf = (r) => { try { const a = JSON.parse(r.films); return Array.isArray(a) ? a.filter((f) => f && f.k && f.t) : []; } catch (_) { return []; } };
/** 同一份片單裡的兩筆是不是同一部：都有正式編號就比編號，不然比鍵（年份差超過一年的是別部片）。黑白版的鍵不同，另算一部 */
const mono = (f) => /黑白版/.test(f.t);
const sameFilm = (a, b) => {
  if (mono(a) !== mono(b)) return false;
  if (a.i && b.i && a.i.slice(0, 2) === b.i.slice(0, 2)) return a.i === b.i;
  return a.k === b.k && !(a.y && b.y && Math.abs(a.y - b.y) > 1);
};
const uniq = (films) => { const out = []; for (const f of films) if (!out.some((o) => sameFilm(o, f))) out.push(f); return out; };
/** 現在的樣子：鍵換成現在存放的那個，沒編號的看管理員有沒有補過；換完變成同一部的只留第一筆（資料裡不刪） */
function filmsNow(ctx, films) {
  const { sql, keyNow } = ctx;
  return uniq(films.map((f) => {
    if (isTv(f.k)) return { k: f.k, t: f.t }; // 影集：鍵就是編號
    const k = keyNow(sql, f.k, f.i);
    const i = f.i || (one(sql, "SELECT fid FROM film_keys WHERE k = ?", k) || {}).fid || "";
    return { k, t: f.t, ...(/^(tt|tm)\d/.test(i) ? { i } : {}), ...(!i && f.y ? { y: f.y } : {}) };
  }));
}
/** App 送來的電影清單：格式不對的丟掉、同一部只留一筆。原本就在片單裡的沿用當初存的鍵（合併過的片，復原時才搬得回去） */
function filmsIn(ctx, list, old) {
  const { sql, keyNow, okKey, cleanTitle } = ctx, out = [];
  const was = old.map((f) => ({ f, now: { ...f, k: keyNow(sql, f.k, f.i) } }));
  for (const x of Array.isArray(list) ? list : []) {
    const t = cleanTitle(x && x.t), i = /^(tt\d{6,10}|tm\d{1,9})$/.test(String((x && x.i) || "")) ? x.i : "";
    if (!t || !x || !okKey(x.k)) continue;
    if (isTv(x.k)) { if (!out.some((o) => o.k === x.k)) out.push({ k: x.k, t }); continue; }
    const y = !i && Number.isInteger(x.y) && x.y > 1880 && x.y < 2100 ? x.y : 0;
    const f = { k: keyNow(sql, x.k, i), t, ...(i ? { i } : {}), ...(y ? { y } : {}) };
    if (out.some((o) => sameFilm({ ...o, k: keyNow(sql, o.k, o.i) }, f))) continue;
    const same = was.find((w) => sameFilm(w.now, f));
    out.push(same ? { ...f, k: same.f.k } : f);
  }
  return out;
}
/** 這份片單 viewer 看得到嗎。owner = 作者那一列 */
function open(ctx, viewer, r, owner) {
  if (!r || !owner) return false;
  if (r.uid === viewer) return true;
  return !r.priv && !r.hidden && !owner.hidden && !ctx.blockedBy(ctx.sql, r.uid, viewer) && ctx.canSee(ctx.sql, viewer, owner);
}
const userOf = (sql, uid) => one(sql, "SELECT * FROM users WHERE uid = ?", uid);
/** 清單上的一份：名稱、介紹、幾部、幾人喜歡、前幾部片（疊海報用） */
const cardOf = (ctx, r) => ({ code: r.code, t: r.t, ...(r.x ? { x: r.x } : {}), nf: r.nf, n: r.n, up: r.up, ...(r.priv ? { priv: 1 } : {}), ...(r.hidden ? { hidden: 1 } : {}), f: filmsNow(ctx, filmsOf(r).slice(0, FAN + 3)).slice(0, FAN) });
/** 個人頁的數字：公開的幾份（自己的算全部） */
export const listCount = (sql, uid, onlyPublic) => one(sql, "SELECT COUNT(*) AS c FROM lists WHERE uid = ?" + (onlyPublic ? " AND priv = 0 AND hidden = 0" : ""), uid).c;
/** 別人個人頁那一排：公開的片單，最近更新的在前 */
export const listCards = (ctx, uid, self) => all(ctx.sql, "SELECT * FROM lists WHERE uid = ?" + (self ? "" : " AND priv = 0 AND hidden = 0") + " ORDER BY up DESC LIMIT " + LIST_MAX, uid).map((r) => cardOf(ctx, r));

function dropList(sql, r) {
  sql.exec("DELETE FROM list_likes WHERE lid = ?", r.id);
  sql.exec("DELETE FROM list_reports WHERE lid = ?", r.id);
  sql.exec("DELETE FROM activity WHERE \"to\" = ? AND kind = 'llike' AND k = ?", r.uid.slice(0, 40), ACT(r.code));
  sql.exec("DELETE FROM lists WHERE id = ?", r.id);
}
const recount = (sql, lid) => sql.exec("UPDATE lists SET n = (SELECT COUNT(*) FROM list_likes WHERE lid = ?) WHERE id = ?", lid, lid);
/** 刪除帳號：自己的片單（連同別人的喜歡）、自己按過的喜歡（那幾份的數字減回來）、檢舉 */
export function listsWipe(sql, uid) {
  for (const r of all(sql, "SELECT * FROM lists WHERE uid = ?", uid)) dropList(sql, r);
  const mine = all(sql, "SELECT lid FROM list_likes WHERE by = ?", uid);
  sql.exec("DELETE FROM list_likes WHERE by = ?", uid);
  for (const r of mine) recount(sql, r.lid);
  sql.exec("DELETE FROM list_reports WHERE by = ?", uid);
}
/** 封鎖：兩邊互相按的喜歡拿掉 */
export function listsCut(sql, a, b) {
  for (const [owner, by] of [[a, b], [b, a]]) for (const r of all(sql, "SELECT id FROM lists WHERE uid = ?", owner)) {
    if (!one(sql, "SELECT 1 AS x FROM list_likes WHERE lid = ? AND by = ?", r.id, by)) continue;
    sql.exec("DELETE FROM list_likes WHERE lid = ? AND by = ?", r.id, by);
    recount(sql, r.id);
  }
}
/** 改記編號：k 底下記著 fid 的片改成 nf（跟 fidRetag 一起跑，復原也走這裡）。片單是 JSON，要整張表找一次；只有管理員改認定時才會用到 */
export function listsRetag(sql, keyNow, k, fid, nf) {
  let n = 0;
  for (const r of all(sql, "SELECT id, films FROM lists WHERE instr(films, ?) > 0", JSON.stringify(fid))) {
    let hit = false;
    const films = filmsOf(r).map((f) => { if (f.i !== fid || keyNow(sql, f.k) !== k) return f; hit = true; return { ...f, i: nf }; });
    if (hit) { n++; sql.exec("UPDATE lists SET films = ? WHERE id = ?", JSON.stringify(films), r.id); }
  }
  return n;
}
/** 通知頁的那一列：哪一份片單（名稱照現在的）；收回了、片單不見了就不列 */
export function likeNote(sql, a) {
  const r = one(sql, "SELECT id, code, t FROM lists WHERE code = ?", String(a.k).slice(2));
  return r && one(sql, "SELECT 1 AS x FROM list_likes WHERE lid = ? AND by = ?", r.id, a.actor) ? { k: r.code, title: r.t } : null;
}
/** 管理員：被檢舉或已經隱藏的片單；隱藏、恢復、清掉檢舉 */
export function listsAdmin(ctx, b) {
  const { sql } = ctx;
  if (b.op !== "lists") {
    const r = one(sql, "SELECT id FROM lists WHERE code = ?", String(b.code || ""));
    if (!r) return json({ error: "找不到這份片單" }, 404);
    if (b.op === "list-hide") sql.exec("UPDATE lists SET hidden = ? WHERE id = ?", b.on ? 1 : 0, r.id);
    sql.exec("DELETE FROM list_reports WHERE lid = ?", r.id);
  }
  const rows = all(sql, "SELECT * FROM lists WHERE hidden = 1 OR id IN (SELECT lid FROM list_reports) ORDER BY up DESC LIMIT 100");
  return json({ ok: true, list: rows.map((r) => ({ ...cardOf(ctx, r), ...(r.priv ? { f: [] } : { films: filmsNow(ctx, filmsOf(r)) }) /* 審核要看得到裡面是哪些片；改成只有自己看得到的不帶 */, by: (userOf(sql, r.uid) || {}).name || "", rep: one(sql, "SELECT COUNT(*) AS c FROM list_reports WHERE lid = ?", r.id).c })) });
}

/** 這一年看過的（一部片一筆）。自己的：那一年裡最近的那一次（跟年度回顧同一個算法）；別人的：只看最近一次觀影 */
export function yearRows(ctx, uid, year, self) {
  const y = String(year), years = {}, rows = [];
  for (const r of all(ctx.sql, "SELECT * FROM entries WHERE uid = ? AND seen != '' AND " + FILM_SQL() + (self ? "" : " AND priv = 0"), uid)) {
    const vs = (self ? ctx.viewsOf(r) : [{ seen: r.seen, loc: r.loc, wth: r.wth, tm: r.tm }]).filter((v) => /^\d{4}-\d{2}/.test(v.seen || ""));
    for (const v of vs) years[v.seen.slice(0, 4)] = 1;
    const v = vs.filter((x) => x.seen.slice(0, 4) === y).sort((a, b) => (a.seen < b.seen ? 1 : a.seen > b.seen ? -1 : 0))[0];
    if (v) rows.push({ ...r, seen: v.seen, loc: v.loc || "", wth: v.wth || "", tm: v.tm || "", ...(v.seen === r.seen && v.loc === (r.loc || "") ? {} : { how: "" }) });
  }
  rows.sort((a, b) => (a.seen < b.seen ? 1 : a.seen > b.seen ? -1 : b.at - a.at));
  return { rows, years: Object.keys(years).map(Number) };
}

/** 回 null = 不是這裡的動作 */
export async function lists(ctx, op, b) {
  const { sql, uid, me, hub } = ctx;
  const need = () => json({ error: "not signed in" }, 401);
  if (op === "year-list") {
    const u = b.name ? one(sql, "SELECT * FROM users WHERE name = ?", String(b.name)) : me;
    if (b.name) {
      if (!u || (u.hidden && u.uid !== uid) || ctx.blockedBy(sql, u.uid, uid)) return json({ error: "not found" }, 404);
      if (!ctx.canSee(sql, uid, u)) return json({ error: "private" }, 403);
    } else if (!uid) return need();
    const who = u ? u.uid : uid, self = who === uid, now = thisYear(), year = Number(b.year) | 0 || now;
    if (year < 1900 || year > 2200) return json({ error: "bad year" }, 400);
    const { rows, years } = yearRows(ctx, who, year, self);
    return json({ ok: true, self, year, now, years: Array.from(new Set([now, ...years])).sort((x, y) => y - x), user: u ? ctx.userOut(u) : null, list: rows.map((r) => ctx.entrySlim(sql, uid, r)), ...(self ? { undated: one(sql, "SELECT COUNT(*) AS c FROM entries WHERE uid = ? AND (seen = '' OR seen = '?') AND " + FILM_SQL(), who).c } : {}) });
  }
  if (op === "lists") {
    if (b.liked) {
      // 喜歡的片單：只有自己看得到；作者改成不公開、停用、刪掉的就不列
      if (!uid) return need();
      const offset = Math.max(0, Number(b.offset) || 0);
      const rows = all(sql, "SELECT l.* FROM list_likes k JOIN lists l ON l.id = k.lid WHERE k.by = ? ORDER BY k.at DESC LIMIT " + (LIKED_PAGE + 1) + " OFFSET ?", uid, offset), more = rows.length > LIKED_PAGE;
      const list = rows.slice(0, LIKED_PAGE).map((r) => { const o = userOf(sql, r.uid); return open(ctx, uid, r, o) ? { ...cardOf(ctx, r), by: ctx.userOut(o) } : null; }).filter(Boolean);
      return json({ ok: true, list, more, next: offset + LIKED_PAGE });
    }
    const u = b.name ? one(sql, "SELECT * FROM users WHERE name = ?", String(b.name)) : me;
    if (b.name) {
      if (!u || (u.hidden && u.uid !== uid) || ctx.blockedBy(sql, u.uid, uid)) return json({ error: "not found" }, 404);
      if (!ctx.canSee(sql, uid, u)) return json({ error: "private" }, 403);
    } else if (!uid) return need();
    const self = !!u && u.uid === uid;
    // 「加入片單」的面板：只要每一份的名稱、部數、這部片在不在裡面
    if (b.has && self) {
      const [f] = filmsIn(ctx, [b.has], []);
      return json({ ok: true, list: all(sql, "SELECT * FROM lists WHERE uid = ? ORDER BY up DESC", uid).map((r) => ({ code: r.code, t: r.t, nf: r.nf, ...(r.priv ? { priv: 1 } : {}), ...(f && filmsNow(ctx, filmsOf(r)).some((x) => sameFilm(x, f)) ? { on: 1 } : {}) })) });
    }
    return json({ ok: true, self: !b.name || self, max: LIST_MAX, user: u ? ctx.userOut(u) : null, list: u ? listCards(ctx, u.uid, self) : [], ...(b.all && self ? { all: all(sql, "SELECT * FROM lists WHERE uid = ? ORDER BY up DESC", uid).map((r) => ({ t: r.t, x: r.x, films: filmsNow(ctx, filmsOf(r)) })) } : {}) });
  }
  // 挑進片單的片裡，哪幾部是自己設成「只有自己看得到」的（編輯時要提醒「會出現在片單」）
  if (op === "list-priv") {
    if (!uid) return need();
    const ks = (Array.isArray(b.films) ? b.films.slice(0, LIST_FILMS) : []).filter((f) => f && ctx.okKey(f.k));
    return json({ ok: true, pv: ks.filter((f) => one(sql, "SELECT 1 AS x FROM entries WHERE uid = ? AND k = ? AND priv = 1", uid, ctx.keyNow(sql, f.k, /^(tt|tm)\d/.test(f.i || "") ? f.i : ""))).map((f) => f.k) });
  }
  if (["list-get", "list-save", "list-add", "list-del", "list-like", "list-report"].indexOf(op) < 0) return null;
  const code = String(b.code || ""), r = CODE.test(code) ? one(sql, "SELECT * FROM lists WHERE code = ?", code) : null, owner = r ? userOf(sql, r.uid) : null;
  const show = (x) => {
    const mine = x.uid === uid, o = mine && me ? me : owner, films = filmsNow(ctx, filmsOf(x));
    return { code: x.code, t: x.t, ...(x.x ? { x: x.x } : {}), n: x.n, nf: films.length, up: x.up, films, by: ctx.userOut(o), ...(mine ? { mine: 1, ...(x.priv ? { priv: 1 } : {}), ...(x.hidden ? { hidden: 1 } : {}) } : {}), ...(o.pub && !o.hidden && !x.priv && !x.hidden ? { pub: 1 } : {}), ...(uid && !mine && one(sql, "SELECT 1 AS x FROM list_likes WHERE lid = ? AND by = ?", x.id, uid) ? { my: 1 } : {}) };
  };
  if (op === "list-get") {
    if (!open(ctx, uid, r, owner)) return gone();
    const list = show(r);
    if (list.nf !== r.nf) sql.exec("UPDATE lists SET nf = ? WHERE id = ?", list.nf, r.id); // 管理員合併、復原之後部數變了
    return json({ ok: true, list });
  }
  if (op === "list-report") {
    const by = uid || (ctx.okDev(b.d) ? "d:" + b.d : "");
    if (!by) return json({ error: "bad request" }, 400);
    if (!open(ctx, uid, r, owner) || r.uid === uid) return gone();
    if (await ctx.tooFast("rep")) return json({ error: "too many" }, 429);
    const had = one(sql, "SELECT 1 AS x FROM list_reports WHERE lid = ? AND by = ?", r.id, by);
    sql.exec("INSERT OR IGNORE INTO list_reports (lid, by, at) VALUES (?, ?, ?)", r.id, by, Date.now());
    if (!had) await hub.adminPush({ title: "有片單被檢舉", body: `「${r.t}」，到 管理員專區 → 被檢舉的片單 處理。`, tag: "admin:list" }).catch(() => 0);
    return json({ ok: true });
  }
  if (!uid) return need();
  if (op === "list-like") {
    if (!open(ctx, uid, r, owner) || ctx.blockedEither(sql, uid, r.uid)) return gone();
    if (r.uid === uid) return json({ error: "own list" }, 400);
    if (!ctx.quotaOk(sql, uid)) return json({ error: "too many" }, 429);
    const had = one(sql, "SELECT 1 AS x FROM list_likes WHERE lid = ? AND by = ?", r.id, uid), to = r.uid.slice(0, 40), k = ACT(r.code);
    if (b.on && !had) {
      if (one(sql, "SELECT COUNT(*) AS c FROM list_likes WHERE by = ? AND at > ?", uid, Date.now() - 864e5).c >= LIKE_DAY) return json({ error: "too many" }, 429);
      sql.exec("INSERT INTO list_likes (lid, by, at) VALUES (?, ?, ?)", r.id, uid, Date.now());
      // 作者看過那一則之後才收回、又再按：不再通知一次
      if (!one(sql, "SELECT 1 AS x FROM activity WHERE \"to\" = ? AND actor = ? AND k = ? AND kind = 'llike'", to, uid, k)) ctx.notify(sql, to, "llike", uid, { k, title: r.t });
    } else if (!b.on && had) {
      sql.exec("DELETE FROM list_likes WHERE lid = ? AND by = ?", r.id, uid);
      const seen = (one(sql, 'SELECT at FROM activity_seen WHERE "to" = ?', to) || { at: 0 }).at;
      sql.exec("DELETE FROM activity WHERE \"to\" = ? AND actor = ? AND k = ? AND kind = 'llike' AND at > ?", to, uid, k, seen); // 還沒看過的直接拿掉
    }
    recount(sql, r.id);
    return json({ ok: true, my: !!b.on, n: one(sql, "SELECT n FROM lists WHERE id = ?", r.id).n });
  }
  if (!me) return json({ error: "no profile" }, 400);
  if (code && (!r || r.uid !== uid)) return gone();
  if (op === "list-del") {
    if (!r) return gone();
    dropList(sql, r);
    return json({ ok: true });
  }
  // 一部片放進／拿出某一份：不用把整份送回來，兩台同時改也不會互相蓋掉。最後一部也拿得掉（留一份空的，不偷偷刪片單）
  if (op === "list-add") {
    if (!r) return gone();
    const [f] = filmsIn(ctx, [b.film], []);
    if (!f) return json({ error: "bad request" }, 400);
    const old = filmsOf(r), same = (x) => sameFilm({ ...x, k: ctx.keyNow(sql, x.k, x.i) }, f), had = old.some(same);
    if (had === !!b.on) return json({ ok: true, on: had, nf: r.nf });
    if (b.on && old.length >= LIST_FILMS) return json({ error: "too many films" }, 422);
    if (!ctx.quotaOk(sql, uid)) return json({ error: "too many" }, 429);
    const next = b.on ? [...old, f] : old.filter((x) => !same(x)), nf = filmsNow(ctx, next).length;
    sql.exec("UPDATE lists SET films = ?, nf = ?, up = ? WHERE id = ?", JSON.stringify(next), nf, Date.now(), r.id);
    return json({ ok: true, on: !!b.on, nf });
  }
  // list-save：沒有代號 = 新增
  const line = (v) => ctx.cleanTitle(String(v || "").normalize("NFC"));
  const t = line(b.t), x = ctx.cleanBio(b.x);
  if (!t) return json({ error: "no name" }, 422);
  if (Array.from(t).length > LIST_NAME || Array.from(x).length > LIST_TEXT) return json({ error: "too long" }, 422);
  if ([t, x].some((v) => ctx.bioHasContact(v) || ctx.LINKY.test(v))) return json({ error: "no links" }, 422);
  if (Array.isArray(b.films) && b.films.length > LIST_FILMS) return json({ error: "too many films" }, 422);
  const films = filmsIn(ctx, b.films, r ? filmsOf(r) : []);
  if (!films.length) return json({ error: "no films" }, 422);
  if (!ctx.quotaOk(sql, uid)) return json({ error: "too many" }, 429);
  const now = Date.now(), data = JSON.stringify(films), priv = b.priv ? 1 : 0;
  if (r) {
    sql.exec("UPDATE lists SET t = ?, x = ?, films = ?, nf = ?, priv = ?, up = ? WHERE id = ?", t, x, data, films.length, priv, now, r.id);
    return json({ ok: true, list: show(one(sql, "SELECT * FROM lists WHERE id = ?", r.id)) });
  }
  if (one(sql, "SELECT COUNT(*) AS c FROM lists WHERE uid = ?", uid).c >= LIST_MAX) return json({ error: "too many lists" }, 422);
  if (one(sql, "SELECT COUNT(*) AS c FROM lists WHERE uid = ? AND at > ?", uid, now - 864e5).c >= LIST_DAY) return json({ error: "too many" }, 429);
  const A = "abcdefghjkmnpqrstuvwxyz23456789";
  for (let i = 0; i < 6; i++) {
    const c = Array.from(crypto.getRandomValues(new Uint8Array(8)), (v) => A[v % A.length]).join("");
    try { sql.exec("INSERT INTO lists (code, uid, t, x, films, nf, priv, at, up) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", c, uid, t, x, data, films.length, priv, now, now); } catch (e) { if (/UNIQUE/i.test(String(e))) continue; throw e; } // 撞到別人的代號：再抽一次
    return json({ ok: true, list: show(one(sql, "SELECT * FROM lists WHERE code = ?", c)) });
  }
  return json({ error: "busy" }, 503);
}
