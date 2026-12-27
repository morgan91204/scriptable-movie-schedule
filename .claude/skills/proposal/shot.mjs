// 拍提案的獨立 HTML 原型，字一律用思源黑體；字沒載到就停，不用替代字交差。
// node shot.mjs <建好的 web/site> <原型.html> <輸出資料夾> [寬度,…] [light|dark|both]
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const [, , site, html, out, ww = "320,390,768,1280", mode = "both"] = process.argv;
if (!out) { console.error("用法：node shot.mjs <web/site> <原型.html> <輸出資料夾> [寬度,…] [light|dark|both]"); process.exit(2); }
if (!fs.existsSync(path.join(site, "fonts/nst.css"))) { console.error("找不到字型：" + site + "/fonts/nst.css（先跑 npm ci 和 ./build.sh）"); process.exit(2); }
const { chromium } = createRequire(import.meta.url)("playwright");
const TYPE = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2" };
const dir = path.resolve(path.dirname(html)), roots = [dir, path.resolve(site)]; // 先找原型旁邊的圖，再找網站的檔（字型、圖）
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, "http://x").pathname);
  const f = roots.map((d) => path.join(d, u)).find((f, i) => f.startsWith(roots[i] + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile());
  if (!f) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPE[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
});
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok));
const b = await chromium.launch(); let bad = 0;
try {
  fs.mkdirSync(out, { recursive: true });
  for (const w of ww.split(",").map(Number)) for (const s of mode === "both" ? ["light", "dark"] : [mode]) {
    const p = await b.newPage({ viewport: { width: w, height: w >= 768 ? 900 : 844 }, deviceScaleFactor: 2, colorScheme: s });
    await p.goto(`http://127.0.0.1:${srv.address().port}/${encodeURIComponent(path.basename(html))}`, { waitUntil: "load" });
    await p.addStyleTag({ url: "/fonts/nst.css" });
    await p.addStyleTag({ content: `:root{--font:"Noto Sans TC",sans-serif!important}*,*::before,*::after{font-family:"Noto Sans TC",sans-serif!important}` });
    await p.waitForTimeout(300); await p.evaluate(() => document.fonts.ready);
    const r = await p.evaluate(() => ({ font: [...document.fonts].some((f) => f.family.includes("Noto Sans TC") && f.status === "loaded"), over: document.documentElement.scrollWidth - innerWidth }));
    if (!r.font) throw new Error("思源黑體沒有載到");
    const f = path.join(out, `${path.basename(html, ".html")}-${w}-${s}.png`);
    await p.screenshot({ path: f, fullPage: true }); await p.close();
    if (r.over > 0) bad = 1;
    console.log((r.over > 0 ? `✗ 橫向超出 ${r.over}px ` : "✓ ") + f);
  }
} finally { await b.close(); srv.close(); }
process.exit(bad);
