// 準備打包進 iOS App 的網頁內容（ios-app/www/）：
// 網頁版建置好的首頁和程式（web/public/，由 build.sh 產生、已提交）＋分享圖卡的字型；
// 首頁多設 window.__API_BASE（伺服器網址，見 web/shim.ts），拿掉只給網站用的流量統計、manifest。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(here, "..", "web", "public");
const out = path.join(here, "www");
const SITE = "https://movietimetw.com";

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
// 程式和首頁裡寫到的站內圖檔（"/invite-hall.jpg" 這種）一律跟著打包，新增圖片不用再改這裡；檔案不在 web/public/ 就停下來，不要包出破圖的 App
const used = ["app.js", "index.html"].flatMap((f) => [...fs.readFileSync(path.join(pub, f), "utf8").matchAll(/["'`(]\/([\w-]+\.(?:jpe?g|png|webp|svg|gif))\b/g)].map((m) => m[1]));
const files = [...new Set(["app.js", "icon-180.png", "icon-192.png", "tmdb.svg", ...used])];
for (const f of files) {
  if (!fs.existsSync(path.join(pub, f))) throw new Error(`程式用到 /${f}，但 web/public/ 沒有這個檔`);
  fs.copyFileSync(path.join(pub, f), path.join(out, f));
}
console.log("一起打包：" + files.join("、"));

let html = fs.readFileSync(path.join(pub, "index.html"), "utf8");
const must = (ok, what) => { if (!ok) throw new Error("web/public/index.html 的格式變了，找不到：" + what); };
// 伺服器網址要在 app.js 之前設好
const tag = html.match(/<script[^>]*\bsrc="app\.js[^"]*"[^>]*><\/script>/);
must(tag, "app.js 的 script 標籤");
html = html.replace(tag[0], `<script>window.__API_BASE=${JSON.stringify(SITE)};</script>\n${tag[0]}`);
// Cloudflare 流量統計只算網站；App 不放
html = html.replace(/^.*static\.cloudflareinsights\.com.*\n/m, "");
must(!/cloudflareinsights/.test(html), "流量統計那一行（要整行拿掉）");
html = html.replace(/^<link rel="manifest"[^\n]*\n/m, "");
html = html.replace("</body>", () => `<script>setInterval(function(){var v=document.querySelector("p.version");if(v){if(!window.__z){window.__z=1;v.scrollIntoView({block:"center"});}return;}var q=[].slice.call(document.querySelectorAll("button")),t=function(r){return q.filter(function(b){return r.test(b.textContent.trim())})[0]};var g=document.querySelector("button[aria-label=設定]")||t(/^(稍後再說|跳過|先不要|先不用|略過|知道了|設定)$/)||t(/^個人頁$/);if(g)g.click();},1500)</script></body>`);
fs.writeFileSync(path.join(out, "index.html"), html);

// 分享圖卡、觀影紀念票的字型（思源黑體，SIL OFL）：跟 build.sh 放到網站 /fonts/ 的是同一份
const nst = path.join(here, "node_modules", "@fontsource", "noto-sans-tc");
fs.mkdirSync(path.join(out, "fonts", "nst"), { recursive: true });
// nst9.css 是疊在圖片上的大標題（放映廳銀幕、會員頁；src/main.tsx 的 imgFont）
for (const [name, weights] of [["nst.css", [400, 600, 700]], ["nst9.css", [900]]]) {
  let css = "";
  for (const w of weights) {
    for (const f of fs.readdirSync(path.join(nst, "files"))) if (new RegExp(`^noto-sans-tc-.*-${w}-normal\\.woff2$`).test(f)) fs.copyFileSync(path.join(nst, "files", f), path.join(out, "fonts", "nst", f));
    css += fs.readFileSync(path.join(nst, `${w}.css`), "utf8");
  }
  css = css.replace(/url\(\.\/files\//g, "url(/fonts/nst/").replace(/, url\([^)]*\.woff\)[^;]*/g, "");
  must(!/\.woff\)/.test(css) && /url\(\/fonts\/nst\//.test(css), "字型 CSS 的網址");
  fs.writeFileSync(path.join(out, "fonts", name), css);
}
fs.copyFileSync(path.join(nst, "LICENSE"), path.join(out, "fonts", "OFL.txt"));

const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`ios-app/www 準備好了：${(size(out) / 1048576).toFixed(1)} MB`);
