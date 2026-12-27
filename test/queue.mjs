// 要排隊才進得去的官網（tools/queue.mjs）：不用排、排到了、等不到、排到了又被轉回去。用法：node test/queue.mjs
import http from "node:http";
import { createRequire } from "node:module";
import { readQueued } from "../tools/queue.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
let mode = "", hits = [], polls = 0, A, B;
const page = (s, b) => { s.setHeader("content-type", "text/html; charset=utf-8"); s.end(b); };
const site = http.createServer((q, s) => {
  const u = new URL(q.url, "http://x"), inn = /in=1/.test(q.headers.cookie || "");
  if (u.pathname === "/favicon.ico") return s.end();
  hits.push(u.pathname);
  if (u.pathname === "/enter") { s.writeHead(302, { location: "/", ...(mode === "bounce" ? {} : { "set-cookie": "in=1; path=/" }) }); return s.end(); }
  if (u.pathname === "/") return page(s, "首頁");
  if (mode !== "open" && !inn) { s.writeHead(302, { location: B }); return s.end(); }
  page(s, mode === "empty" ? "公告" : '<div class="timetable_list row">場次</div>');
});
const wait = http.createServer((q, s) => {
  if (q.url === "/status") { polls++; return s.end(mode !== "never" && polls >= 3 ? A + "/enter" : ""); }
  page(s, `<b id="waiting-count">7</b><script>setInterval(async()=>{const t=await(await fetch("/status")).text();if(t)location.replace(t)},200)</script>`);
});
await new Promise((d) => site.listen(0, "127.0.0.1", d)); await new Promise((d) => wait.listen(0, "localhost", d));
A = `http://127.0.0.1:${site.address().port}`; B = `http://localhost:${wait.address().port}/`;
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
let bad = 0;
const ok = (n, v, m) => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(m)); };
const run = async (m, max = 5000) => { mode = m; hits = []; polls = 0; return readQueued(A + "/t", { max, mark: "timetable_list", browser: b }); };
let r = await run("open"); ok("不用排隊：直接讀到、只開一頁", r.html.includes("場次") && hits.length === 1 && r.people === null, [r, hits]);
r = await run("queue"); ok("排到了：從首頁再開一次場次表", r.html.includes("場次") && r.people === 7 && hits.join() === "/t,/enter,/,/t", [r, hits]);
r = await run("never", 1500); ok("等不到：時間到就停、不重試", !r.html && r.why === "沒等到" && hits.length === 1, [r, hits]);
r = await run("bounce"); ok("排到了又被轉回去：放棄、不再排", !r.html && r.why.includes("轉回去") && hits.join() === "/t,/enter,/,/t", [r, hits]);
r = await run("empty"); ok("進去了但沒有場次表：不當成讀到", !r.html && r.why.includes("沒有場次表"), r);
await b.close(); site.close(); wait.close(); site.closeAllConnections(); wait.closeAllConnections();
console.log(bad ? `${bad} 項沒過` : "全部通過"); process.exit(bad ? 1 : 0);
