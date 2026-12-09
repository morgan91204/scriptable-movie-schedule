// 清水時代數位3D影城（開眼 at-t04426）：時刻表按「12月07日~12月11日」這種區間分頁（showtimes=編號），區間裡每天同一套時間；
// 一個區間的片分好幾頁（pageNum_times_sort=0、1、2…）。片名後面「(數位版)中文版」是版本；時間後面的「(中文)」「(英文)」是那一場的語言
const LANG = { 中文: "華語", 國語: "華語", 英文: "英語", 日文: "日語", 韓文: "韓語", 台語: "台語", 粵語: "粵語" };
const RATING = [[/普遍/, "普遍級"], [/保護/, "保護級"], [/12/, "輔12級"], [/15/, "輔15級"], [/限制/, "限制級"]];
export default async function (ctx) {
  const { get, add, tidy, text, today } = ctx;
  const base = "https://www.timescinema.com.tw/times.php";
  const schedules = {};
  const home = await get(base);
  const ranges = [...home.matchAll(/href="times\.php\?showtimes=(\d+)[^"]*"[^>]*>\s*(\d+)月(\d+)日\s*~\s*(\d+)月(\d+)日/g)];
  const year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7));
  const ymd = (m, d) => `${Number(m) < month - 6 ? year + 1 : year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  for (const r of ranges) {
    const from = ymd(r[2], r[3]), to = ymd(r[4], r[5]);
    if (to < today) continue;
    const days = [];
    for (let d = from; d <= to && days.length < 14; d = new Date(Date.parse(d + "T00:00:00Z") + 864e5).toISOString().slice(0, 10)) if (d >= today) days.push(d);
    let html = await get(`${base}?showtimes=${r[1]}&pageNum_times_sort=0`);
    const last = Math.max(0, ...[...html.matchAll(/pageNum_times_sort=(\d+)/g)].map((x) => Number(x[1])));
    for (let p = 0; p <= Math.min(last, 8); p++) {
      if (p) html = await get(`${base}?showtimes=${r[1]}&pageNum_times_sort=${p}`);
      for (const b of html.split('<div class="times_sort_title">').slice(1)) {
        const blk = b.split('<div class="times_sort">')[0];
        let title = tidy(text(blk.split("</div>")[0]));
        let fmt = "", lang = "";
        const v = /\((數位|2D|3D|IMAX)版?\)/.exec(title);
        if (v) { fmt = v[1] === "2D" || v[1] === "數位" ? "數位" : v[1]; title = title.replace(v[0], ""); }
        const lv = /(中英文|中文|國語|英文|日文|韓文|台語|粵語)版\s*$/.exec(title);
        if (lv) { if (LANG[lv[1]]) lang = LANG[lv[1]]; title = title.slice(0, lv.index); }
        title = tidy(title);
        if (!title) continue;
        const rt = /片長：\s*(?:(\d+)\s*時)?\s*(\d+)\s*分/.exec(blk);
        const runtime = rt ? Number(rt[1] || 0) * 60 + Number(rt[2]) : 0;
        const rv = (/片長：[^<]*<span[^>]*>\(([^)]*)\)/.exec(blk) || [])[1] || "";
        const rating = (RATING.find(([re]) => re.test(rv)) || [])[1] || "";
        for (const td of blk.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)) {
          const c = text(td[1]);
          const t = /(\d{1,2}:\d\d)/.exec(c);
          if (!t) continue;
          const l = (/\((中文|國語|英文|日文|韓文|台語|粵語)\)/.exec(c) || [])[1];
          const lab = [fmt, (l && LANG[l]) || lang].filter(Boolean).join(" ") || "一般場";
          for (const d of days) add(schedules, d, title, runtime, rating, lab, t[1].padStart(5, "0"));
        }
      }
    }
  }
  return schedules;
}
