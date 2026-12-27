// 週票房的接續規則（tools/boxoffice.mjs 用；測試 test/box-release.mjs）。
// 週票房 =「這週累計 − 上週累計」，用「片名|上映日」認同一筆。可是官方常把上映日從第一次有票房那天改成正式上映日，
// 鍵一變就找不到上週那一筆，會把整筆累計當成這一週的（《善男信女》2026-12-06 那週：累計 146.6 萬，實際當週只有 34.3 萬）。
// 所以鍵對不到時再找一次：片名、國別相同，上週有、這週不見了，累計和票數都沒有變少，日期差在 120 天內，而且只有一筆符合。
const key = (f) => f.name + "|" + f.release;
const DAYS = 120;
const gap = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400e3;

/** before 裡跟 f 是同一筆、只是官方改了上映日的那一筆；has = 這一週的鍵裡有沒有；認不出來回傳 null（寧缺勿錯） */
export function movedFrom(f, before, has) {
  const c = before.filter((b) => b.name === f.name && b.release !== f.release && !has(key(b)) && b.total > 0 && b.total <= f.total
    && (!b.country || !f.country || b.country === f.country) && !(b.tickets > 0 && f.tickets > 0 && b.tickets > f.tickets) && gap(b.release, f.release) <= DAYS);
  return c.length === 1 ? c[0] : null;
}
/** 上週快照 → 找這一週每一筆在上週是哪一筆的函式 */
export function prevFinder(before, now) {
  const by = new Map(before.map((f) => [key(f), f])), keys = new Set(now.map(key));
  // 這週同名的新鍵有兩筆以上：分不出是哪一筆改了日期，不接
  const fresh = {};
  for (const f of now) if (!by.has(key(f))) fresh[f.name] = (fresh[f.name] || 0) + 1;
  return (f) => by.get(key(f)) || (fresh[f.name] === 1 ? movedFrom(f, before, (k) => keys.has(k)) : null);
}
/** 修正以前存下來的各週排行：把「整筆累計當成當週」的改回相減的數字，重新排名次。沒有要改的原樣傳回（可以重跑）。
 *  排行只列那一週有賣出票的片，所以往前找最近一次出現的那一筆，中間沒出現的週就是沒有賣出票、累計不變 */
export function fixWeeks(weeks) {
  const asc = weeks.slice().sort((a, b) => a.end.localeCompare(b.end)), out = [], fixed = [];
  const last = new Map(); // 片名|上映日 → 最近一次的那一筆
  for (const w of asc) {
    const has = new Set(w.list.map(key)), before = Array.from(last.values());
    const find = prevFinder(before, w.list);
    let touched = false;
    const list = w.list.map((x) => {
      if (last.has(key(x)) || x.week !== x.total) return x; // 只有「當週＝累計」的才可能是接錯的
      const p = find(x);
      if (!p) return x;
      touched = true;
      const { since: _s, ...rest } = x;
      fixed.push({ end: w.end, name: x.name, from: x.week, to: x.total - p.total, was: p.release, now: x.release });
      return { ...rest, week: x.total - p.total };
    });
    for (const x of list) { for (const [k, p] of last) if (p.name === x.name && !has.has(k) && k !== key(x) && fixed.some((r) => r.end === w.end && r.name === x.name)) last.delete(k); last.set(key(x), x); }
    out.push(touched ? { ...w, list: list.filter((x) => x.week > 0).sort((a, b) => b.week - a.week).map((x, i) => ({ ...x, rank: i + 1 })) } : w);
  }
  return { weeks: out.reverse(), fixed };
}
