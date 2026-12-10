// 還沒寫解析的影城：把 Mac Mini 讀到的頁面瘦身後放到 mac-peek 分支，寫解析時看格式用（repo 是公開的，所以不放整頁）。
// 用法：node tools/mac-peek.mjs <Mac 的資料夾> <輸出資料夾>
// 只留場次表會用到的部分：拿掉 <head>、樣式、圖片、svg、註解、頁首頁尾選單；<script> 只留看起來有日期或時間的（場次常放在程式碼的資料裡）。
// 解析寫好的影城從 PEEK 拿掉；都寫好了這個分支就會是空的。
import fs from "node:fs";
import path from "node:path";

const PEEK = /^(uch|jn|mn|vn|ximen|zl|tfai|yl)-[\w-]+\.html$/;
const [src, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const slim = (h) => h
  .replace(/<!--[\s\S]*?-->/g, (m, i) => (i === 0 ? m : "")) // 開頭那一個是存檔時的網址（哪一天、哪一間），留著
  .replace(/<head[\s\S]*?<\/head>/i, "")
  .replace(/<(style|svg|noscript|iframe|header|footer|nav)\b[\s\S]*?<\/\1>/gi, "")
  .replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (m, js) => (/\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2}|\b\d{1,2}:\d\d\b/.test(js) ? m : ""))
  .replace(/<(img|link|meta|source|input type="hidden")\b[^>]*>/gi, "")
  .replace(/\s(style|srcset|onclick|onload|data-src)="[^"]*"/gi, "")
  .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n");
let n = 0, before = 0, after = 0;
for (const f of fs.existsSync(src) ? fs.readdirSync(src) : []) {
  if (!PEEK.test(f)) continue;
  const h = fs.readFileSync(path.join(src, f), "utf8"), s = slim(h);
  fs.writeFileSync(path.join(out, f), s);
  const at = path.join(src, f.replace(/\.html$/, ".at"));
  if (fs.existsSync(at)) fs.copyFileSync(at, path.join(out, path.basename(at)));
  n++; before += h.length; after += s.length;
}
if (fs.existsSync(path.join(src, "log.txt"))) fs.copyFileSync(path.join(src, "log.txt"), path.join(out, "mac-log.txt")); // Mac 那一輪的 log
console.log(`還沒寫解析的影城頁面：${n} 頁（${Math.round(before / 1024)}KB → ${Math.round(after / 1024)}KB）`);
