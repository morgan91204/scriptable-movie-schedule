// 開眼場次表的片名有亂碼問號：用同一頁片單上的正確寫法。node test/at-title.mjs
import { buildSync } from "esbuild";
import { DOMParser } from "linkedom";
const js = buildSync({ entryPoints: [new URL("../src/parsers.ts", import.meta.url).pathname], bundle: true, write: false, format: "esm" }).outputFiles[0].text;
const { parseAtDay } = await import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `：${JSON.stringify(a)}，應該是 ${JSON.stringify(b)}`}`); };
const page = (titles, list) => parseAtDay(new DOMParser().parseFromString(`<html><head>${list ? `<script type="application/ld+json">{"description": "上映影片：${list.map((t) => `【${t}】`).join(",")}"}</script>` : ""}</head><body><h3>2027/01/01</h3>${titles.map((t) => `<ul id="theaterShowtimeTable"><li class="filmTitle"><a>${t}</a></li><li>13:30</li></ul>`).join("")}</body></html>`, "text/html")).movies.map((m) => m.title);
eq("亂碼換成正確的片名", page(["?本龍一?永恆的迴響", "黑球"], ["黑球", "坂本龍一・永恆的迴響"]), ["坂本龍一・永恆的迴響", "黑球"]);
eq("破折號變成問號的也換回來", page(["Last Man ?全盲搜查官? 劇場版"], ["Last Man －全盲搜查官－ 劇場版"]), ["Last Man －全盲搜查官－ 劇場版"]);
eq("本來就有問號的不動", page(["你是誰?我是誰"], ["你是誰?我是誰", "你是誰！我是誰"]), ["你是誰?我是誰"]);
eq("兩部都符合、字數不同、剩下的字太少、沒有片單：不換", [page(["?本龍一?迴響"], ["坂本龍一・迴響", "山本龍一・迴響"]), page(["?本龍一?迴響"], ["坂本龍一的永恆迴響"]), page(["?本?"], ["坂本龍"]), page(["?本龍一?迴響"], null)], [["?本龍一?迴響"], ["?本龍一?迴響"], ["?本?"], ["?本龍一?迴響"]]);
console.log(bad ? bad + " 項不對" : "全部通過"); process.exit(bad ? 1 : 0);
