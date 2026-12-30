// 通知資料裡的特別場（海報場、特典場、應援場…）：每部片哪一種、哪一天、哪幾間。tools/notify.mjs 用，測試 test/ev-push.mjs。
// 場次來源跟 App 一樣的規則：秀泰、in89、新光整天照官網；其他連鎖以官網為主、場次通補（core.mergeChain）；場次通沒有的戲院讀 official.json。
// 新光沒有官網資料時不看場次通（那邊把五間的片混在一起，見 core 的 SK_AT）。
/** 每間影城每一天的片單：[[影城代碼, 日期, 片單]]。少了哪一份就當沒有，要不要發由 evReady 決定 */
export function eventDays(core, { near, far, show, off }, today) {
  const out = [], tw = {};
  for (const f of [far, near]) for (const [id, days] of Object.entries((f && f.days) || {})) for (const [d, day] of Object.entries(days || {})) (tw[id] ||= {})[d] = (day && day.movies) || []; // 近期檔比較新，蓋過遠期檔
  const chain = (show && show.cinemas) || {};
  for (const id of new Set([...Object.keys(tw), ...Object.keys(chain)])) {
    // 凌晨場跟 App 一樣列在前一晚：官網那份（開眼的 at- 除外）和場次通大部分影城寫實際日期，先移過去，不然同一場會變成兩天、點通知還會開到沒有那一場的日子
    const raw = (chain[id] && chain[id].schedules) || {}, a = core.twOwnDay(id) ? core.lateHome(tw[id] || {}) : tw[id] || {}, b = id.startsWith("at-") ? raw : core.lateHome(raw);
    for (const d of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (d < today) continue;
      const site = b[d] && b[d].length ? b[d] : null;
      if (!site && /^skcinemas-/.test(id)) continue;
      const clean = site && site.map((m) => ({ ...m, versions: core.dropEventDup(m.versions || []) }));
      out.push([id, d, !site ? a[d] : core.OFFICIAL_FIRST.test(id) || !a[d] ? clean : core.mergeChain(a[d], site)]);
    }
  }
  for (const [id, c] of Object.entries((off && off.cinemas) || {})) for (const [d, l] of Object.entries((c && c.schedules) || {})) if (d >= today && !chain[id] && !tw[id]) out.push([id, d, l || []]);
  return out;
}
/** 三份連鎖的場次都在才算數：少一份時這一輪不記也不發，免得把「沒讀到」當成「沒有」，下一輪又當成新的 */
export const evReady = ({ near, far, show }) => [near, far, show].every((f) => !!f && Object.keys(f.days || f.cinemas || {}).length > 0);
/** 一部片在一間影城的一天有哪幾種特別場。片名上寫的（「海報場 跑趴男孩」）那一頁全部都算；now = 今天的「時:分」，已經開演的不算（別天是空字串） */
export function eventKinds(core, id, d, m, now = "") {
  const word = core.eventWordOf(m.title), kinds = new Set();
  for (const v of core.showMark(id, d, m.title, m.versions || [])) {
    if (now && !(v.times || []).some((t) => t > now || core.isLate(t))) continue;
    const k = core.labelEvent(core.zhLabel(v.label || ""))[0] || word;
    if (k) kinds.add(k);
  }
  return [...kinds];
}
