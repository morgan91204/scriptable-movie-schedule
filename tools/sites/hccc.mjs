// 花蓮鐵道電影院（開眼 t03804）：https://film.hccc.gov.tw/?page_id=4916（場次表）
// 兩個地方寫場次：上面的輪播（片名＋「12/10(四)19:30、12/15(二)19:30」），和下面的清單（「12/10（四）19:30《日光》」，含免費推廣場）。
// 兩個都讀、同一場只算一次；清單裡沒有《片名》的（座談、對談）不算
const URL = "https://film.hccc.gov.tw/?page_id=4916";
export default async function (ctx) {
  const { get, add, tidy, text, today } = ctx;
  const html = await get(URL);
  const schedules = {};
  if (!html) return schedules;
  const y0 = Number(today.slice(0, 4)), m0 = Number(today.slice(5, 7));
  const day = (mo, d) => `${Number(mo) < m0 - 6 ? y0 + 1 : y0}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const put = (title, mo, d, hh, mm) => {
    const dd = day(mo, d);
    if (title && dd >= today) add(schedules, dd, tidy(title), 0, "", "一般場", `${hh.padStart(2, "0")}:${mm}`);
  };
  // 輪播
  for (const s of html.matchAll(/elementor-slide-heading">([\s\S]*?)<\/div><div class="elementor-slide-description">([\s\S]*?)<\/div>/g)) {
    const title = text(s[1]);
    for (const t of text(s[2]).matchAll(/(\d{1,2})\/(\d{1,2})\s*[（(][^)）]*[)）]\s*(\d{1,2}):(\d\d)/g)) put(title, t[1], t[2], t[3], t[4]);
  }
  // 清單：一行一場
  for (const line of html.split(/<br\s*\/?>|<\/p>/i)) {
    const t = /(\d{1,2})\/(\d{1,2})\s*[（(][^)）]*[)）]\s*(\d{1,2}):(\d\d)/.exec(text(line));
    const name = /《([^》]+)》/.exec(text(line));
    if (t && name) put(name[1], t[1], t[2], t[3], t[4]);
  }
  return schedules;
}
