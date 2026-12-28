// 場次通沒有上映日的片，用即將上映片單上同一部的（電影頁跟首頁寫同一天）；認片寧缺勿錯。node test/soon-day.mjs
import { buildSync } from "esbuild";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
import { soonFinder } from "../tools/film-id.mjs";
const out = path.join(os.tmpdir(), `soon-day-${process.pid}.mjs`);
buildSync({ stdin: { contents: 'export * from "./core"; export { setPlatform } from "./platform";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", outfile: out, logLevel: "error", define: { APP_VERSION: '"t"' } });
const c = await import(out); fs.unlinkSync(out);
const url = (code) => `https://www.atmovies.com.tw/movie/${code}/`;
const of = soonFinder(c, {
  films: [
    { title: "憤怒鳥玩電影3：全家總動員", release: "2026-12-31", en: "The Angry Birds Movie 3", url: url("faen32557122") },
    { title: "正義女聲", release: "2026-12-31", en: "", url: url("ffjp41816871") },
    { title: "天羅地網", release: "2027-03-05", en: "New", url: url("fnew11111111") },
    { title: "只知道哪週", release: "2027-01-08", approx: true, en: "Week", url: url("fwek22222222") },
  ],
  more: [{ title: "照TMDB補的", release: "2027-02-01", tt: "tt3333333" }],
  tmdb: { faen32557122: { tt: "tt32557122" }, fnew11111111: { tt: "tt11111111" } },
});
let bad = 0;
const eq = (n, got, want) => { const ok = got === want; if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}：${got}${ok ? "" : `（應該是 ${want}）`}`); };
const day = (t, im) => { const x = of(t, im); return x ? x.release : null; };
eq("編號相同", day("憤怒鳥玩電影3:全家總動員", { id: "tt32557122" }), "2026-12-31");
eq("編號相同、片名不同", day("憤怒鳥3", { id: "tt32557122" }), "2026-12-31");
eq("兩邊都沒有編號、片名相同", day("正義女聲"), "2026-12-31");
eq("片名只有一部分相同", day("正義女"), null);
eq("片名相同、編號不同", day("天羅地網", { id: "tt0155267", year: 1999 }), null);
eq("片單沒有編號、認定的是舊片", day("正義女聲", { id: "tt0000001", year: 1999 }), null);
eq("黑白版不套", day("憤怒鳥玩電影3:全家總動員 黑白版", { id: "tt32557122" }), null);
eq("只知道哪一週的不給日期", day("只知道哪週"), "");
eq("照 TMDB 補的不用", day("照TMDB補的", { id: "tt3333333" }), null);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
