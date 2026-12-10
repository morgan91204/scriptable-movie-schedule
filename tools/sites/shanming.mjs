// 埔里山明影城（開眼 at-t04902）：時刻查詢頁列出上映中的片（showtimes.php?id=N），每部片一頁，
// 時刻表寫成「12月4日(五) - 12月10日(四) 電影時刻表」這種區間，區間裡每天同一套時間（「11:30(C廳)」）
const LANG = { 中文: "華語", 國語: "華語", 英文: "英語", 日文: "日語", 韓文: "韓語", 台語: "台語", 粵語: "粵語", 中: "華語", 英: "英語", 日: "日語" };
const RATING = [[/普遍/, "普遍級"], [/保護/, "保護級"], [/12/, "輔12級"], [/15/, "輔15級"], [/限制/, "限制級"]];
export default async function (ctx) {
  const { get, add, tidy, text, today, withHall } = ctx;
  const base = "https://www.shanmingcinema.com.tw/";
  const schedules = {};
  const list = await get(`${base}showtimes.php`);
  const ids = [...new Set([...list.matchAll(/href="showtimes\.php\?id=(\d+)"/g)].map((m) => m[1]))].slice(0, 25);
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
  const ymd = (m, d) => `${Number(m) < month - 6 ? year + 1 : year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const next = (d) => new Date(Date.parse(d + "T00:00:00Z") + 864e5).toISOString().slice(0, 10);
  for (const id of ids) {
    const html = await get(`${base}showtimes.php?id=${id}`);
    let title = tidy(text((/<div class="showtimes-header">\s*<h1>([\s\S]*?)<\/h1>/.exec(html) || [])[1]));
    let fmt = "", lang = "";
    for (let m; (m = /^[(（]([^)）]{1,6})[)）]\s*/.exec(title)); title = title.slice(m[0].length)) {
      const x = m[1].replace(/版$/, "");
      if (/^(數位|2D)$/.test(x)) fmt = "數位";
      else if (LANG[x]) lang = LANG[x];
      else fmt = x;
    }
    const lv = /[(（]?(中文|國語|英文|日文|韓文)版[)）]?\s*$/.exec(title);
    if (lv) { lang = LANG[lv[1]]; title = title.slice(0, lv.index); }
    title = tidy(title);
    if (!title) continue;
    const rt = /片長：\s*(\d+)\s*時\s*(\d+)\s*分/.exec(html);
    const runtime = rt ? Number(rt[1]) * 60 + Number(rt[2]) : 0;
    const rv = (/級數：([^<]*)/.exec(html) || [])[1] || "";
    const rating = (RATING.find(([re]) => re.test(rv)) || [])[1] || "";
    for (const blk of html.split('<div class="showtimes-list">').slice(1)) {
      const r = /(\d+)月(\d+)日[^<-]*-\s*(\d+)月(\d+)日/.exec(blk);
      const one = r ? null : /(\d+)月(\d+)日/.exec(blk);
      if (!r && !one) continue;
      const from = r ? ymd(r[1], r[2]) : ymd(one[1], one[2]), to = r ? ymd(r[3], r[4]) : from;
      const days = [];
      for (let d = from; d <= to && days.length < 14; d = next(d)) if (d >= today) days.push(d);
      for (const it of blk.split("</div>")[0].matchAll(/<i class="item">([\s\S]*?)<\/i>/g)) {
        const c = text(it[1]);
        const t = /(\d{1,2}:\d\d)/.exec(c);
        if (!t) continue;
        const l = (/(中文|國語|英文|日文|韓文)/.exec(c) || [])[1];
        const hall = (/[(（]\s*([A-Za-z0-9]{1,3}|[^()（）\s]{1,4})\s*廳\s*[)）]/.exec(c) || [])[1];
        const lab = withHall(hall ? hall + "廳" : "", [fmt, (l && LANG[l]) || lang].filter(Boolean).join(" ") || "一般場");
        for (const d of days) add(schedules, d, title, runtime, rating, lab, t[1].padStart(5, "0"));
      }
    }
  }
  return schedules;
}
