// 喜樂時代影城高雄總圖店（century-kaohsiung）：https://ksml.centuryasia.com.tw/ticket_online.aspx
// 「網路訂票」頁分 4 頁（?page=0..3），每部片只帶「第一個放映日」的場次；其他日期要一部片一天問一次
// （Ajax/ProgramMovieTime.ashx，跟頁面上點日期一樣）。一天有 30 幾部片，全部問完要 200 個請求，
// 所以照日期先後問，最多 LIMIT 個；只收「那一天每部片都讀到了」的日期（只讀到一半的那天不收，免得片單缺片）。
// 版本：「五廳 數位英語」→「5廳 數位 英語」（廳留著，使用者要的；App 比對版本時 versionKey 會把廳拿掉）
const BASE = "https://ksml.centuryasia.com.tw";
const LIMIT = 120; // 6 小時一次，約 4～5 天份（整輪的請求上限見 chains.mjs 的 MAX_REQ）
const LANG = { 國語: "華語", 中文: "華語", 華語: "華語", 菲語: "菲律賓語" };
const NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/** 中文數字（一～九十九）→ 阿拉伯數字：「十三」→ 13、「二十」→ 20 */
const zhNum = (z) => { const m = /^([一二三四五六七八九]?)(十?)([一二三四五六七八九]?)$/.exec(z); return m && z ? (m[2] ? (NUM[m[1]] || 1) * 10 : 0) + (NUM[m[3]] || 0) + (m[2] ? 0 : NUM[m[1]] || 0) : 0; };
const ver = (s) => {
  let v = String(s || "").trim();
  const h = /^(\S*廳)\s*/.exec(v);
  if (h) v = v.slice(h[0].length);
  const hall = h ? h[1].replace(/^第?([一二三四五六七八九十]{1,3})廳$/, (x, n) => (zhNum(n) ? zhNum(n) + "廳" : x)) : "";
  const m = /^(數位|IMAX|4DX|3D)?\s*(.*)$/.exec(v);
  const fmt = m[1] || "", rest = (m[2] || "").trim();
  const lang = LANG[rest] || rest;
  return [hall, fmt, lang].filter(Boolean).join(" ") || "一般場";
};

export default async function (ctx) {
  const { get, add, tidy, text, today, ratingOf } = ctx;
  const schedules = {};
  const films = {}; // 節目代碼 → { title, runtime, rating, dates: [], got: Set }
  const put = (pid, day, room, time) => {
    const f = films[pid];
    if (!f || day < today) return;
    // 凌晨場（<05:00）：官網列在前一個營業日，場次通的影城放實際日期
    const d = time < "05:00" ? ctx.nextDay(day) : day;
    add(schedules, d, f.title, f.runtime, f.rating, ver(room), time);
  };
  for (let p = 0; p < 4; p++) {
    const html = await get(`${BASE}/ticket_online.aspx?page=${p}`);
    if (!html) continue;
    for (const box of html.split('<section class="tickets_movie_time_box"').slice(1)) {
      const pid = (/^\s*id="(\d+)"/.exec(box) || [])[1];
      const title = tidy(text((/<div class="times_title">([\s\S]*?)<\/div>/.exec(box) || [])[1]));
      if (!pid || !title) continue;
      const rt = /movie_rating_system">(\d+)H(\d+)M/.exec(box);
      const runtime = rt ? Number(rt[1]) * 60 + Number(rt[2]) : 0;
      const rating = ratingOf((/class="running_time">([^<]*)/.exec(box) || [])[1]);
      const dates = [...box.matchAll(/class="tdd_d" value="(\d{4})\/(\d\d)\/(\d\d)"/g)].map((m) => `${m[1]}-${m[2]}-${m[3]}`);
      const first = (/tickets_date_ing"[^>]*><span class="tdd_d" value="(\d{4})\/(\d\d)\/(\d\d)"/.exec(box) || []).slice(1).join("-");
      films[pid] = { title, runtime, rating, dates, got: new Set() };
      if (!first) continue;
      films[pid].got.add(first);
      for (const g of box.split('<div class="tickets_date_csbox">').slice(1)) {
        const room = text((/class="tickets_date_cs">([^<]*)/.exec(g) || [])[1]);
        for (const t of g.matchAll(/<li[^>]*>(\d\d:\d\d)<\/li>/g)) put(pid, first, room, t[1]);
      }
    }
  }
  // 其他日期：照日期先後問，最多 LIMIT 個
  const todo = [];
  for (const [pid, f] of Object.entries(films)) for (const d of f.dates) if (d >= today && !f.got.has(d)) todo.push([d, pid]);
  todo.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  let n = 0;
  for (const [d, pid] of todo) {
    if (n++ >= LIMIT) break;
    const body = new URLSearchParams({ Date: d.replace(/-/g, "/"), ProgramID: pid }).toString();
    const r = await get(`${BASE}/Ajax/ProgramMovieTime.ashx`, { body, headers: { "Content-Type": "application/x-www-form-urlencoded" } });
    let data = null;
    try { data = JSON.parse(r); } catch (_) {}
    if (!Array.isArray(data)) continue;
    films[pid].got.add(d);
    for (const g of data) for (const t of g.TimeList || []) if (/^\d\d:\d\d$/.test(t.Time)) put(pid, d, g.RoomName_CodeName, t.Time);
  }
  // 只留每部片都讀到的日期（凌晨場搬過去的那天也算在內：看原本那天）
  const complete = (d) => Object.values(films).every((f) => f.dates.indexOf(d) < 0 || f.got.has(d));
  const days = new Set(Object.values(films).flatMap((f) => f.dates));
  for (const d of Object.keys(schedules)) {
    const src = days.has(d) ? d : null;
    if (src && !complete(src)) delete schedules[d];
  }
  return schedules;
}
