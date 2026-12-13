// 高雄市電影館（開眼 t07726）：https://kfa.kcg.gov.tw/tw/calendar（當月）、/tw/calendar/YYYYMM（其他月份）
// 月曆一天一格（calendar__body__day，other-month 是前後月份補的格子，不算），每場一個 programme：片名（中文＋英文）、時間、分級圖示（plus0/6/12/15/18）
const BASE = "https://kfa.kcg.gov.tw/tw/calendar";
const GRADE = { 0: "普遍級", 6: "保護級", 12: "輔12級", 15: "輔15級", 18: "限制級" };
export default async function (ctx) {
  const { get, add, tidy, text, today } = ctx;
  const schedules = {};
  const y0 = Number(today.slice(0, 4)), m0 = Number(today.slice(5, 7));
  // 這個月和下個月（月底時下個月常已經排好）
  for (let k = 0; k < 2; k++) {
    const y = m0 + k > 12 ? y0 + 1 : y0, m = ((m0 + k - 1) % 12) + 1;
    const ym = `${y}${String(m).padStart(2, "0")}`;
    const html = await get(k ? `${BASE}/${ym}` : BASE);
    if (!html) continue;
    const head = (/<h3 class="en en__title">(\d{4})\.(\d\d)<\/h3>/.exec(html) || []);
    if (head[1] && `${head[1]}${head[2]}` !== ym) continue; // 回到別的月份（還沒排）
    for (const cell of html.split(/<th class="calendar__body__day/).slice(1)) {
      if (/^[^>]*other-month/.test(cell)) continue;
      const dn = /calendar__body__day__number">\s*(\d{1,2})/.exec(cell);
      if (!dn) continue;
      const d = `${y}-${String(m).padStart(2, "0")}-${dn[1].padStart(2, "0")}`;
      if (d < today) continue;
      for (const p of cell.split('<div class="programme">').slice(1)) {
        // 「34街的奇蹟 Miracle on 34th Street」：拿掉後面的英文片名
        const raw = tidy(text((/programme__info__title">([\s\S]*?)<\/div>/.exec(p) || [])[1]));
        let title = raw.replace(/\s+[A-Za-z][^㐀-鿿]*$/, "").trim() || raw;
        // 「12月｜長短腳電影院—蘿拉的魔法鋼琴」：前面的月份和單元名稱不是片名（帶著就找不到海報、評分），單元名稱改放在場次的標籤
        let label = "一般場";
        const pre = /^(?:(\d{1,2})月\s*[｜|]\s*)?([^—｜|]{2,12})\s*—\s*(\S.*)$/.exec(title);
        if (pre && (pre[1] || /電影院$/.test(pre[2]))) { title = pre[3].trim(); label = pre[2].trim(); }
        else title = title.replace(/^\d{1,2}月\s*[｜|]\s*/, "").trim() || title;
        const t = /en__smalltitle">\s*(\d{1,2}:\d\d)/.exec(p);
        if (!title || !t) continue;
        const g = /film-grading[^"]*\bplus(\d+)/.exec(p);
        add(schedules, d, title, 0, (g && GRADE[g[1]]) || "", label, t[1].padStart(5, "0"));
      }
    }
  }
  return schedules;
}
