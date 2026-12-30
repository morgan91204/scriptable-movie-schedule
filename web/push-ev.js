// 特別場通知（使用者定的，2026-12-30；規則在 docs/rules/push-usage.md）：純粹的判斷和文字，不連網。測試 test/ev-push.mjs
// 資料是 notify.json 每部片的 ev（種類 → 日期 → 影城編號，見 tools/notify-ev.mjs）
const uniq = (a) => [...new Set(a)], md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
const days = (a) => { const l = uniq(a).sort(); return l.length > 3 ? md(l[0]) + " 起" : l.map(md).join("、"); };
const strs = (a, n, len) => (Array.isArray(a) ? a : []).slice(0, n).map((c) => String(c).slice(0, len)).filter(Boolean);
/** 算哪些影城：收藏影城、縣市可以一起選；都沒有 = 全台 */
export const evScope = (raw) => ({ fav: !!(raw && raw.fav), cities: strs(raw && raw.cities, 25, 12) });
/** 選的範圍裡、今天起的特別場：[{ i: 影城編號, d: 日期, k: 種類, mine: 是不是收藏影城 }] */
export function evRows(m, data, scope, cinemas, today) {
  const out = [], cs = data.cs || [], cc = data.cc || [], all = !scope.fav && !scope.cities.length;
  for (const [k, at] of Object.entries((m && m.ev) || {})) for (const [d, l] of Object.entries(at)) if (d >= today) for (const i of l) {
    const mine = cinemas.indexOf(cs[i]) >= 0;
    if (all || (scope.fav && mine) || scope.cities.indexOf(cc[i]) >= 0) out.push({ i, d, k, mine });
  }
  return out;
}
/** 哪幾種該通知。had = 這部片的紀錄（種類 → [最後一天, 排進過收藏影城]）。
 *  同一種只通知一次；第一次排進收藏影城、或原本的都演完又排了新的，再一次。
 *  不照「上一輪有沒有」判斷：場次來源偶爾少讀一天，再出現時不可以當成新的 */
export function evPlan(rows, had, today) {
  const now = {}, keep = {}, fresh = [];
  for (const { d, k, mine } of rows) { const x = (now[k] ||= ["", 0]); if (d > x[0]) x[0] = d; if (mine) x[1] = 1; }
  for (const [k, x] of Object.entries(had || {})) if (x[0] >= today) keep[k] = x;
  const all = { ...keep };
  for (const [k, x] of Object.entries(now)) {
    const o = keep[k];
    all[k] = [o && o[0] > x[0] ? o[0] : x[0], (o && o[1]) || x[1]];
    if (!o || (x[1] && !o[1])) fresh.push(k); else keep[k] = all[k];
  }
  return { fresh, keep, all }; // keep = 還沒發時要記的；all = 發過（或不用發）之後要記的
}
/** 通知的字。寫出影城名時，種類和日期都只寫那一間自己的，免得有人跑錯天。day = 點下去要開的那一天；mine = 寫出來的是收藏影城 */
export function evNote(rows, data) {
  const cn = data.cn || [], cc = data.cc || [];
  const kindsOf = (rs) => { const g = {}; for (const r of rs) (g[r.k] ||= []).push(r.d); const first = (k) => g[k].slice().sort()[0]; return Object.keys(g).sort((a, b) => (a === "特別場") - (b === "特別場") || first(a).localeCompare(first(b)) || g[b].length - g[a].length); };
  const when = (rs) => {
    const k = kindsOf(rs), at = (x) => days(rs.filter((r) => r.k === x).map((r) => r.d)), all = uniq(rs.map((r) => r.d)).sort(), two = k.slice(0, 2);
    if (k.length > 2) return `${two.join("、")}等 ${k.length} 種，${all.length > 1 ? md(all[0]) + " 起" : md(all[0])}`;
    return k.every((x) => at(x) === at(k[0])) ? `${two.join("、")} ${at(k[0])}` : two.map((x) => `${x} ${at(x)}`).join("，");
  };
  const ids = uniq(rows.map((r) => r.i)), of = (i) => rows.filter((r) => r.i === i), first = (i) => of(i).map((r) => r.d).sort()[0];
  const mine = ids.filter((i) => of(i)[0].mine).sort((a, b) => first(a).localeCompare(first(b)))[0], one = ids.length === 1 ? ids[0] : mine;
  const name = (i) => { const n = cn[i] || "影城", c = cc[i] || ""; return i === mine || !c || n.includes(c.slice(0, 2)) ? n : c + n; }; // 不是收藏的影城：名稱看不出在哪裡的補上縣市
  const kinds = kindsOf(rows), kind = kinds.length === 1 ? kinds[0] : "特別場";
  if (one !== undefined) return { kind, body: `${when(of(one))}：${name(one)}${ids.length > 1 ? `，另外 ${ids.length - 1} 間也有特別場` : ""}。`, day: first(one), mine: mine !== undefined };
  const sig = (i) => uniq(of(i).map((r) => r.d + r.k)).sort().join(), same = ids.every((i) => sig(i) === sig(ids[0]));
  return { kind, body: `${when(rows)}：${same && ids.length === 2 ? ids.map(name).join("、") : `${ids.length} 間影城${same ? "" : "，各間場次不同"}`}。`, day: rows.map((r) => r.d).sort()[0], mine: false };
}
