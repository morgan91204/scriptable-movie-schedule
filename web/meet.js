// 揪人看電影（使用者定的，2026-12）：揪的人挑 1～5 場，朋友從連結勾能去的，最後由揪的人選一場決定。
// 規則都在這裡；App 端的畫面在 src/main.tsx 的 meetFormView／meetView。測試：node test/meet.mjs
// - 揪的人要登入、有暱稱；朋友不用登入（填名字），登入的直接帶暱稱和頭像。
// - 代號 10 碼、猜不到；最後一場過後 MEET_KEEP 天整筆刪掉（meetSweep，每小時跟著 run() 跑）。
// - 拿到連結的人看得到每一位的名字和勾了哪幾場；帳號識別碼、裝置代號一律不輸出。
const PUSH_DAY = 20; // 同一次揪人一天最多推播幾次「有人回覆」（跟人數上限一樣）
export const MEET_SHOWS = 5, MEET_PEOPLE = 20, MEET_DAY = 10, MEET_NOTE = 40, MEET_NAME = 12, MEET_KEEP = 7 * 864e5;
const ANS_DAY = 40, MEET_ANS_DAY = 200; // 回覆次數：一個人一天、一次揪人一天
const ID = /^[A-Za-z0-9]{10}$/;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const one = (sql, q, ...a) => sql.exec(q, ...a).toArray()[0] || null;
const all = (sql, q, ...a) => sql.exec(q, ...a).toArray();
/** 網址、聯絡方式：跟貼文擋的規則一樣（worker/index.js 的 noteHasContact），名字再多擋 @ */
const CONTACT = /https?:|www\.|[a-z0-9-]+\.(com|net|org|tw|cc|io|me|ly|gg|xyz|shop|top)\b|\d{8,}|(?:line|ig|telegram|tg|賴)\s*(?:id)?\s*[:：@]|@\w/i;
const text = (t, n) => Array.from(String(t || "").replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, " ").replace(/\s+/g, " ").trim()).slice(0, n).join("");

export function meetInit(sql) {
  sql.exec("CREATE TABLE IF NOT EXISTS meets (id TEXT PRIMARY KEY, uid TEXT NOT NULL, shows TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', pick INTEGER NOT NULL DEFAULT -1, at INTEGER NOT NULL, exp INTEGER NOT NULL)");
  sql.exec("CREATE INDEX IF NOT EXISTS meets_uid ON meets (uid)");
  sql.exec("CREATE INDEX IF NOT EXISTS meets_exp ON meets (exp)");
  // who = 誰（登入的是帳號，沒登入的是裝置代號雜湊過的 d:…）；picks = 勾了哪幾場（JSON，空的 = 都不行）
  sql.exec("CREATE TABLE IF NOT EXISTS meet_ans (id INTEGER PRIMARY KEY AUTOINCREMENT, mid TEXT NOT NULL, who TEXT NOT NULL, uid TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', picks TEXT NOT NULL DEFAULT '[]', at INTEGER NOT NULL)");
  sql.exec("CREATE UNIQUE INDEX IF NOT EXISTS meet_ans_who ON meet_ans (mid, who)");
  sql.exec("CREATE INDEX IF NOT EXISTS meet_ans_uid ON meet_ans (uid)");
  sql.exec("CREATE TABLE IF NOT EXISTS meet_quota (k TEXT PRIMARY KEY, start INTEGER NOT NULL, n INTEGER NOT NULL)");
}
function quota(sql, k, max) {
  const now = Date.now(), q = one(sql, "SELECT start, n FROM meet_quota WHERE k = ?", k);
  if (!q || now - q.start > 864e5) { sql.exec("INSERT INTO meet_quota (k, start, n) VALUES (?, ?, 1) ON CONFLICT(k) DO UPDATE SET start = excluded.start, n = 1", k, now); return true; }
  if (q.n >= max) return false;
  sql.exec("UPDATE meet_quota SET n = n + 1 WHERE k = ?", k);
  return true;
}
function drop(sql, id) {
  sql.exec("DELETE FROM meet_ans WHERE mid = ?", id);
  sql.exec("DELETE FROM activity WHERE kind IN ('meet', 'meetset') AND k = ?", id);
  sql.exec("DELETE FROM meets WHERE id = ?", id);
}
/** 最近幾位回覆的人（通知上寫的名字）、一共幾位 */
function namesOf(sql, mid) {
  const rows = all(sql, "SELECT a.name, u.name AS un FROM meet_ans a LEFT JOIN users u ON u.uid = a.uid WHERE a.mid = ? ORDER BY a.at DESC", mid);
  return { n: rows.length, names: rows.slice(0, 3).map((t) => t.un || t.name).join("、") };
}
/** 有人的回覆不見了（收回、被拿掉、刪除帳號）：揪的人通知頁上那一筆的名字和人數跟著改，不留他的名字 */
function renote(sql, mid) {
  const { n, names } = namesOf(sql, mid);
  if (n) sql.exec("UPDATE activity SET note = ?, x = ? WHERE kind = 'meet' AND k = ?", n, names, mid);
  else sql.exec("DELETE FROM activity WHERE kind = 'meet' AND k = ?", mid);
}
/** 過期的整筆刪掉（網頁伺服器每小時跑） */
export function meetSweep(sql, now = Date.now()) {
  const old = all(sql, "SELECT id FROM meets WHERE exp < ? LIMIT 200", now);
  for (const r of old) drop(sql, r.id);
  sql.exec("DELETE FROM meet_quota WHERE start < ?", now - 2 * 864e5);
  return old.length;
}
/** 刪除帳號：我揪的整筆刪、我的回覆刪 */
export function meetWipe(sql, uid) {
  for (const r of all(sql, "SELECT id FROM meets WHERE uid = ?", uid)) drop(sql, r.id);
  const mids = all(sql, "SELECT DISTINCT mid FROM meet_ans WHERE uid = ?", uid);
  sql.exec("DELETE FROM meet_ans WHERE uid = ?", uid);
  for (const r of mids) renote(sql, r.mid);
  sql.exec("DELETE FROM meet_quota WHERE k IN (?, ?)", "p:" + uid, "w:" + uid);
  sql.exec("DELETE FROM meet_quota WHERE k LIKE 'n:%' AND substr(k, -?) = ?", uid.length + 1, ":" + uid);
}
/** 進行中的揪人幾次（我揪的、我回覆過的）：「我」頁有的時候才放入口 */
export const meetCount = (sql, uid, now = Date.now()) => one(sql, "SELECT COUNT(*) AS c FROM (SELECT id FROM meets WHERE uid = ? AND exp > ? UNION SELECT m.id FROM meets m JOIN meet_ans a ON a.mid = m.id WHERE a.uid = ? AND m.exp > ?)", uid, now, uid, now).c;
/** App 送來的場次：格式不對的整筆不收。s／e = 開演、散場的時間（毫秒） */
function showsOf(list, now) {
  if (!Array.isArray(list) || !list.length || list.length > MEET_SHOWS) return null;
  const out = [], seen = new Set();
  for (const x of list) {
    if (!x || !/^[\w.-]{1,40}$/.test(String(x.c || "")) || !/^\d{4}-\d\d-\d\d$/.test(String(x.d || "")) || !/^\d\d:\d\d$/.test(String(x.t || ""))) return null;
    const f = text(x.f, 80), v = text(x.v, 40), s = Math.round(Number(x.s)), e = Math.round(Number(x.e));
    if (!f || CONTACT.test(v) || /https?:|www\./i.test(f)) return null;
    if (!(s > now - 6e5 && s < now + 120 * 864e5) || !(e > s && e - s < 12 * 3600e3)) return null;
    const key = [x.c, x.d, x.t, f, v].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ c: String(x.c), d: String(x.d), t: String(x.t), f, v, s, e, ...(/^tt\d{6,10}$/.test(String(x.i || "")) ? { i: String(x.i) } : {}) });
  }
  return out.sort((a, b) => a.s - b.s);
}
const filmOf = (shows) => (new Set(shows.map((x) => x.f)).size === 1 ? shows[0].f : "");

/** 揪人的各種動作。x = social.js 那邊的共用東西：{ uid, me, need, userOut, noBadge, notify, pushTo, blockedEither, codeOf, okDev, hash } */
export async function meet(hub, sql, op, b, x) {
  const { uid, me } = x, now = Date.now();
  if (op === "meet-put") {
    const no = x.need(); if (no) return no;
    if (!me) return json({ error: "need name" }, 409);
    if (me.hidden) return json({ error: "not found" }, 404);
    const shows = showsOf(b.shows, now), note = text(b.note, MEET_NOTE);
    if (!shows) return json({ error: "這幾場有的已經開演或讀不到，重新挑一次" }, 400);
    if (CONTACT.test(note)) return json({ error: "no links" }, 422);
    // 同一份內容 10 分鐘內再送一次（沒收到回應又按）：回原本那一筆
    const same = one(sql, "SELECT id FROM meets WHERE uid = ? AND shows = ? AND note = ? AND at > ?", uid, JSON.stringify(shows), note, now - 6e5);
    if (same) return json({ ok: true, id: same.id });
    if (!quota(sql, "p:" + uid, MEET_DAY)) return json({ error: `一天最多揪 ${MEET_DAY} 次，明天再揪` }, 429);
    const ABC = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let id = "";
    do id = Array.from(crypto.getRandomValues(new Uint8Array(10)), (r) => ABC[r % ABC.length]).join(""); while (one(sql, "SELECT 1 AS x FROM meets WHERE id = ?", id));
    sql.exec("INSERT INTO meets (id, uid, shows, note, pick, at, exp) VALUES (?, ?, ?, ?, -1, ?, ?)", id, uid, JSON.stringify(shows), note, now, Math.max(...shows.map((s) => s.e)) + MEET_KEEP);
    return json({ ok: true, id });
  }
  if (op === "meet-mine") {
    // 我揪的、我回覆過的（還沒過期的），新的在前
    const no = x.need(); if (no) return no;
    const rows = all(sql, "SELECT * FROM meets WHERE uid = ? AND exp > ? UNION SELECT m.* FROM meets m JOIN meet_ans a ON a.mid = m.id WHERE a.uid = ? AND m.exp > ? ORDER BY at DESC LIMIT 20", uid, now, uid, now);
    const list = [];
    for (const r of rows) {
      const u = r.uid === uid ? me : one(sql, "SELECT * FROM users WHERE uid = ?", r.uid);
      if (!u || u.hidden || (r.uid !== uid && x.blockedEither(sql, r.uid, uid))) continue;
      const shows = JSON.parse(r.shows);
      list.push({ id: r.id, ...(r.uid === uid ? { own: 1 } : { by: u.name }), f: filmOf(shows), sn: shows.length, n: one(sql, "SELECT COUNT(*) AS c FROM meet_ans WHERE mid = ?", r.id).c, ...(shows[r.pick] ? { pick: shows[r.pick] } : {}), end: Math.max(...shows.map((s) => s.e)) });
    }
    return json({ ok: true, list });
  }
  // ── 以下都是某一次揪人 ──
  const r = ID.test(String(b.id || "")) ? one(sql, "SELECT * FROM meets WHERE id = ? AND exp > ?", String(b.id), now) : null;
  const by = r ? one(sql, "SELECT * FROM users WHERE uid = ?", r.uid) : null;
  if (!r || !by || by.hidden || (uid && uid !== r.uid && x.blockedEither(sql, r.uid, uid))) return json({ error: "not found" }, 404);
  const own = !!uid && uid === r.uid, shows = JSON.parse(r.shows);
  // 我是誰：登入的是帳號；這台裝置沒登入時回覆過的也認得（帶 d）
  const dev = x.okDev(b.d) && b.d !== "og-preview" ? "d:" + (await x.hash("meet|" + b.d)).slice(0, 40) : "";
  const mineOf = () => (own ? null : (uid && one(sql, "SELECT * FROM meet_ans WHERE mid = ? AND who = ?", r.id, uid)) || (dev && one(sql, "SELECT * FROM meet_ans WHERE mid = ? AND who = ?", r.id, dev)) || null);
  const show = () => {
    const cur = one(sql, "SELECT pick FROM meets WHERE id = ?", r.id), mine = mineOf();
    const card = (u) => x.userOut(u.pub || u.uid === uid ? u : x.noBadge(u)); // 不公開帳號的徽章不給沒追蹤的人看
    const ans = all(sql, "SELECT * FROM meet_ans WHERE mid = ? ORDER BY at", r.id).map((a) => {
      const u = a.uid ? one(sql, "SELECT * FROM users WHERE uid = ?", a.uid) : null;
      const mutual = uid && a.uid && a.uid !== uid && one(sql, "SELECT 1 AS x FROM follows f1 JOIN follows f2 ON f2.a = f1.b AND f2.b = f1.a WHERE f1.a = ? AND f1.b = ?", uid, a.uid);
      return { id: a.id, name: u && !u.hidden ? u.name : a.name || "片友", picks: JSON.parse(a.picks), ...(u && !u.hidden ? { user: card(u) } : {}), ...(mine && mine.id === a.id ? { me: 1 } : {}), ...(mutual ? { mf: 1 } : {}) };
    });
    const bmf = uid && !own && one(sql, "SELECT 1 AS x FROM follows f1 JOIN follows f2 ON f2.a = f1.b AND f2.b = f1.a WHERE f1.a = ? AND f1.b = ?", uid, r.uid);
    return { ok: true, id: r.id, by: card(by), ...(bmf ? { bmf: 1 } : {}), shows, note: r.note, pick: cur ? cur.pick : -1, ans, ...(own ? { own: 1 } : {}), ...(me ? { me: me.name } : {}), max: MEET_PEOPLE,
      ...(own || me ? {} : { code: x.codeOf(sql, by) }) }; // 還沒有暱稱的人：回覆完想用片刻時，算揪的人邀請的（跟個人頁連結上的短代號同一個）
  };
  if (op === "meet-get") return json(show());
  if (op === "meet-ans" || op === "meet-unans") {
    if (own) return json({ error: "你是揪的人，每一場都算你一份" }, 400);
    const who = uid && me ? uid : dev;
    if (!who) return json({ error: "bad request" }, 400);
    const had = mineOf();
    if (op === "meet-unans") {
      if (had) sql.exec("DELETE FROM meet_ans WHERE id = ?", had.id);
      if (uid && dev) sql.exec("DELETE FROM meet_ans WHERE mid = ? AND who = ?", r.id, dev);
      renote(sql, r.id);
      return json(show());
    }
    const old = had ? JSON.parse(had.picks) : [];
    const picks = [...new Set((Array.isArray(b.picks) ? b.picks : []).map(Number))].filter((i) => Number.isInteger(i) && shows[i] && (shows[i].s > now || old.includes(i))).sort((p, q) => p - q);
    if (!picks.length && !b.no) return json({ error: "這幾場已經開演了" }, 400);
    let name = "";
    if (who !== uid) {
      name = text(b.name, 40);
      if (!name) return json({ error: "填一下你的名字，大家才知道是誰" }, 400);
      if (Array.from(name).length > MEET_NAME) return json({ error: `名字最多 ${MEET_NAME} 個字` }, 400);
      if (CONTACT.test(name)) return json({ error: "名字不能放網址或聯絡方式" }, 422);
      const low = name.toLowerCase(), taken = all(sql, "SELECT a.id, a.name, u.name AS un FROM meet_ans a LEFT JOIN users u ON u.uid = a.uid WHERE a.mid = ?", r.id);
      if (low === by.name.toLowerCase() || taken.some((t) => (!had || t.id !== had.id) && String(t.un || t.name).toLowerCase() === low)) return json({ error: "這個名字已經有人用了，換一個" }, 409);
    }
    if (!had && one(sql, "SELECT COUNT(*) AS c FROM meet_ans WHERE mid = ?", r.id).c >= MEET_PEOPLE) return json({ error: `這次已經有 ${MEET_PEOPLE} 位回覆，滿了` }, 409);
    const same = had && had.who === who && had.name === name && had.picks === JSON.stringify(picks);
    if (!same) {
      if (!quota(sql, "w:" + who, ANS_DAY) || !quota(sql, "m:" + r.id, MEET_ANS_DAY)) return json({ error: "too many" }, 429);
      const isUid = who === uid ? uid : "";
      if (had) sql.exec("UPDATE meet_ans SET who = ?, uid = ?, name = ?, picks = ? WHERE id = ?", who, isUid, name, JSON.stringify(picks), had.id);
      else sql.exec("INSERT INTO meet_ans (mid, who, uid, name, picks, at) VALUES (?, ?, ?, ?, ?, ?)", r.id, who, isUid, name, JSON.stringify(picks), now);
      if (!had) {
        // 通知揪的人：一次揪人在通知清單只留一列（更新人數和名字），推播同一個標籤，後來的蓋掉前面的
        const { n, names } = namesOf(sql, r.id), film = filmOf(shows);
        sql.exec("DELETE FROM activity WHERE \"to\" = ? AND kind = 'meet' AND k = ?", r.uid.slice(0, 40), r.id);
        const nid = x.notify(sql, r.uid.slice(0, 40), "meet", isUid || "d:meet", { k: r.id, title: film || "電影", note: n, x: names });
        // 同一個人（這台裝置）反覆收回再回覆，只推播第一次；通知清單照樣更新
        if (nid && quota(sql, "n:" + r.id + ":" + who, 1) && quota(sql, "n:" + r.id, PUSH_DAY)) await x.pushTo(hub, sql, r.uid.slice(0, 40), "meet", isUid, () => ({ title: `${n} 位回覆了你的揪人`, body: `${names}${n > 3 ? " 等人" : ""}回覆了${film ? `《${film}》` : "一起看電影"}`, tag: "meet:" + r.id }), true, nid);
      }
    }
    return json(show());
  }
  // ── 只有揪的人能做 ──
  if (!own) return x.need() || json({ error: "not found" }, 404);
  if (op === "meet-del") { drop(sql, r.id); return json({ ok: true }); }
  if (op === "meet-kick") { sql.exec("DELETE FROM meet_ans WHERE mid = ? AND id = ?", r.id, Number(b.aid) || 0); renote(sql, r.id); return json(show()); }
  if (op === "meet-pick") {
    const n = Number(b.n);
    if (n === -1) { sql.exec("UPDATE meets SET pick = -1 WHERE id = ?", r.id); sql.exec("DELETE FROM activity WHERE kind = 'meetset' AND k = ?", r.id); return json(show()); }
    if (!Number.isInteger(n) || !shows[n]) return json({ error: "bad request" }, 400);
    if (shows[n].s <= now) return json({ error: "這一場已經開演了" }, 400);
    if (r.pick === n) return json(show());
    if (!quota(sql, "s:" + r.id, 10)) return json({ error: "too many" }, 429); // 決定會通知大家：改來改去一天最多 10 次
    sql.exec("UPDATE meets SET pick = ? WHERE id = ?", n, r.id);
    sql.exec("DELETE FROM activity WHERE kind = 'meetset' AND k = ?", r.id);
    const s = shows[n], day = new Date(s.s + 288e5);
    const when = `${day.getUTCMonth() + 1}/${day.getUTCDate()}（${"日一二三四五六"[day.getUTCDay()]}）${s.t}`;
    // 只通知登入的、而且有一場能去的人；其他人收不到，App 會請揪的人把結果再傳一次
    for (const a of all(sql, "SELECT uid, picks FROM meet_ans WHERE mid = ? AND uid != ''", r.id)) {
      if (a.picks === "[]") continue;
      const to = a.uid.slice(0, 40), nid = x.notify(sql, to, "meetset", uid, { k: r.id, title: s.f, x: when });
      if (nid) await x.pushTo(hub, sql, to, "meet", uid, (who) => ({ title: `${who}決定了場次`, body: `《${s.f}》${when}`, tag: "meet:" + r.id }), true, nid);
    }
    return json(show());
  }
  return json({ error: "bad request" }, 400);
}
