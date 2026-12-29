// 女性影展的年份：影展結束後官網把這一屆加進「歷屆」選單、場次頁還沒換時，不可以多算一年。node test/wmw-year.mjs
import assert from "node:assert/strict";
import { womenMakeWaves, wmwSame } from "../tools/festival.mjs";

const page = (menu, ids) => `${menu.map((y) => `<li><a href="https://www.wmw.org.tw/tw/archivefilm/1">${y}</a></li>`).join("")}
<div class="day-event-title"><span>光點華山1廳</span></div><article class="day-calendar-wrap"><section class="day-events site24"></section></article>
<script>var events = ${JSON.stringify(ids.map((id, i) => ({ date: `10/${16 + i}`, site: "site24", start: 380, times: 91, film: `<li><a href="https://www.wmw.org.tw/tw/film/${id}">片${id}</a></li>`, custom_title: "", info: "護P|91min", state: true })))};</script>`;
const edition = (year, ids) => ({ id: `wmw-${year}`, films: ids.map((id) => ({ id: String(id), poster: "https://x/" + id + ".jpg", trailer: "", intro: "", credits: "導演：甲" })) });
let site = "", archive = null, asked = [];
globalThis.fetch = async (u) => {
  u = String(u); asked.push(u);
  if (u.includes("/tw/category/9")) return new Response(site);
  if (u.includes("/festival-")) return archive === 500 ? new Response("", { status: 500 }) : archive ? new Response(JSON.stringify({ festivals: [archive] })) : new Response("", { status: 404 });
  return new Response("<html></html>");
};
process.env.FESTIVAL_BASE = "https://data.test";
const go = async (name, menu, ids, prev, arch, want) => {
  site = page(menu, ids); archive = arch; asked = [];
  const r = await womenMakeWaves(prev);
  assert.equal(r.id, want, name); assert.equal(r.start, `${want.slice(4)}-10-16`, name);
  console.log("✓ " + name); return r;
};
const A = [1, 2, 3, 4], B = [11, 12, 13, 14];
await go("影展前：選單還沒有這一屆", [2025, 2024], A, [], edition(2025, [91, 92]), "wmw-2026");
await go("結束後選單加了這一屆，主檔還有", [2026, 2025], A, [edition(2026, A)], null, "wmw-2026");
const r = await go("跨年後主檔清掉了，看那一年的存檔", [2026, 2025], A, [], edition(2026, A), "wmw-2026");
assert.equal(r.films[0].poster, "https://x/1.jpg");
assert.ok(!asked.some((u) => u.includes("/tw/film/")), "存過的片不用重讀介紹頁"); console.log("✓ 劇照沿用存檔的，不重讀");
await go("官網換成下一屆", [2026, 2025], B, [], edition(2026, A), "wmw-2027");
await go("從沒存過", [2026, 2025], [21], [], null, "wmw-2027");
archive = 500; site = page([2026], A);
await assert.rejects(() => womenMakeWaves([]), /存檔讀不到/); console.log("✓ 存檔讀不到：算這次失敗，不猜年份");
assert.ok(wmwSame([{ id: "p-1-2" }, { id: "3" }], edition(2026, [1, 2, 9])) && !wmwSame([{ id: "5" }], edition(2026, A)) && !wmwSame([], edition(2026, A)));
console.log("✓ 加減幾部、短片合輯也認得出同一屆");
