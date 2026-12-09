// 片刻：台中日日新影城、親親戲院官網（同一家網站公司的版型）的場次查詢頁：一頁就有每部片每一天的場次。
// 一部片一塊（showtime-item），每天一個分頁（jump<編號>_<日期>），裡面每組「版本＋時間」：版本寫片名就是一般場，
// 其他寫「日語配音」「國 語發音」「英文」「2D-英語」「INFINITY VISION」。官網沒寫分級。凌晨場排在前一天那一頁（跟開眼一樣）
const LANG = { 國: "華語", 中文: "華語", 中: "華語", 華: "華語", 英: "英語", 英文: "英語", 日: "日語", 韓: "韓語", 台: "台語", 粵: "粵語" };
export async function web5000(ctx, url) {
  const { get, add, tidy, text, today } = ctx;
  const html = await get(url);
  const schedules = {};
  const verOf = (v, title) => {
    if (!v.trim() || tidy(v) === title) return "一般場";
    return v.split(/[-/｜|]+/).map((x) => x.replace(/\s+/g, "")).filter(Boolean).map((x) => {
      if (/^2D$|^數位$/i.test(x)) return "數位";
      const l = /^(國|中文|中|華|英|英文|日|韓|台|粵)(?:語|文)?(?:發音|配音|版)?$/.exec(x);
      return l ? LANG[l[1]] : tidy(x);
    }).join(" ");
  };
  for (const b of html.split('<div class="showtime-item"').slice(1)) {
    const title = tidy(text((/class="m_title">([^<]*)/.exec(b) || [])[1]));
    if (!title) continue;
    const runtime = Number((/片長：(?:\s|<\/?\w+>)*(\d+)/.exec(b) || [])[1]) || 0;
    for (const pane of b.split(/<div id="jump\d+_/).slice(1)) {
      const day = (/^(\d{4}-\d\d-\d\d)/.exec(pane) || [])[1];
      if (!day || day < today) continue;
      for (const g of pane.split("class='dateMovie'>").slice(1)) {
        const lab = verOf(text((/^<b>([\s\S]*?)<\/b>/.exec(g) || [])[1]), title);
        for (const t of g.matchAll(/class='float-left info'>\s*(\d{1,2}):(\d\d)/g)) add(schedules, day, title, runtime, "", lab, `${t[1].padStart(2, "0")}:${t[2]}`);
      }
    }
  }
  return schedules;
}
