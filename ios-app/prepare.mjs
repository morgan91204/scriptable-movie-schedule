// 準備打包進 iOS App（ios-app/www/）、Android App（android/app/src/main/assets/public/）的網頁內容：
// 網頁版建置好的首頁和程式（web/public/，由 build.sh 產生、已提交）＋分享圖卡的字型；
// 首頁多設 window.__API_BASE（伺服器網址，見 web/shim.ts），拿掉只給網站用的流量統計、manifest。
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pub = path.join(here, "..", "web", "public");
// Android App 用同一份：node ios-app/prepare.mjs android/app/src/main/assets/public
const out = process.argv[2] ? path.resolve(process.argv[2]) : path.join(here, "www");
const SITE = "https://movietimetw.com";

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
// 程式和首頁裡寫到的站內圖檔（"/invite-hall.jpg" 這種）一律跟著打包，新增圖片不用再改這裡；檔案不在 web/public/ 就停下來，不要包出破圖的 App
const used = ["app.js", "index.html"].flatMap((f) => [...fs.readFileSync(path.join(pub, f), "utf8").matchAll(/["'`(]\/([\w-]+\.(?:jpe?g|png|webp|svg|gif))\b/g)].map((m) => m[1]));
const files = [...new Set(["app.js", "badge3d.js", /* 立體徽章，app.js 用到才讀 */ "icon-180.png", "icon-192.png", "tmdb.svg", ...used])];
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

if (process.argv[2]) fs.copyFileSync(path.join(here, "..", "android", "webview.html"), path.join(out, "webview.html")); // Android：WebView 太舊時的說明

// App 自己換新版用的清單（LiveCore.java／LiveCore.swift）：這一份的版本和每個檔的指紋。字型不列（幾百個檔、幾乎不變，一律用 App 裡的）
{
  const { version: v } = JSON.parse(fs.readFileSync(path.join(here, "..", "dist", "version.json"), "utf8"));
  must(fs.readFileSync(path.join(out, "app.js"), "utf8").includes(v), `app.js 裡的版本 ${v}（dist/version.json 跟 app.js 不是同一次建置的）`);
  const list = [...files, "index.html"].sort().map((f) => { const b = fs.readFileSync(path.join(out, f)); return ["/" + f, [crypto.createHash("sha256").update(b).digest("hex"), b.length]]; });
  fs.writeFileSync(path.join(out, "live.json"), JSON.stringify({ v, need: JSON.parse(fs.readFileSync(path.join(here, "live-need.json"), "utf8")), files: Object.fromEntries(list), ...(process.env.LIVE_HOLD === "1" ? { hold: true } : {}) })); // LIVE_HOLD=1：測試版（wip/ 分支），不自動換成正式站放出的程式
}

const size = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`${path.relative(process.cwd(), out)} 準備好了：${(size(out) / 1048576).toFixed(1)} MB`);
