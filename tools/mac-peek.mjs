// 還沒寫解析的影城：把 Mac Mini 讀到的頁面瘦身後放到 mac-peek 分支，寫解析時看格式用（repo 是公開的，所以不放整頁）。
// 用法：node tools/mac-peek.mjs <Mac 的資料夾> <輸出資料夾>
// 只留場次表會用到的部分：拿掉 <head>、樣式、圖片、svg、註解、頁首頁尾選單；<script> 只留看起來有日期或時間的（場次常放在程式碼的資料裡）。
// 解析寫好的影城從 PEEK 拿掉；都寫好了這個分支就會是空的。
import fs from "node:fs";
import path from "node:path";

const PEEK = /^(uch|jn|vn|ximen|zl|yl)-[\w-]+\.html$/;
const [src, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
// 頁面上點了才載入的資料（例如喜樂今日點日期才出現那一天的時間）從哪裡拿：程式檔的網址、和看起來在跟伺服器要資料的程式碼留在最後
const jsHints = (h) => {
  const src = [...h.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/gi)].map((m) => m[1]);
  const inl = [...h.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).filter((js) => /ajax|\.aspx|\.ashx|fetch\(|XMLHttpRequest|\$\.(get|post)\b|UserSelectDate|tdd_d/i.test(js));
  return src.length || inl.length ? `\n<pre id="pk-js">${[...src.map((u) => "src: " + u), ...inl.map((js) => js.trim().slice(0, 6000))].join("\n----\n").replace(/</g, "&lt;")}</pre>` : "";
};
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
  const h = fs.readFileSync(path.join(src, f), "utf8"), s = slim(h) + (/^ximen-0\.html$/.test(f) ? jsHints(h) : "");
  fs.writeFileSync(path.join(out, f), s);
  const at = path.join(src, f.replace(/\.html$/, ".at"));
  if (fs.existsSync(at)) fs.copyFileSync(at, path.join(out, path.basename(at)));
  n++; before += h.length; after += s.length;
}
// 廳別探測（2026-12-10）：威秀、新光的頁面有沒有寫廳名。各挑兩間，只留含「廳」字的片段（去掉標籤，前後幾個字），不放整頁
const HALL = /^(vs-(?:\d+|m\d+)|sk-\d+)\.html$/;
const hallFiles = (fs.existsSync(src) ? fs.readdirSync(src) : []).filter((f) => HALL.test(f)).sort();
const pick = [...hallFiles.filter((f) => f.startsWith("vs-")).slice(0, 2), ...hallFiles.filter((f) => f.startsWith("sk-")).slice(0, 2)];
for (const f of pick) {
  const h = fs.readFileSync(path.join(src, f), "utf8").replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, " ");
  const snip = [...new Set([...h.matchAll(/[^\n]{0,160}廳[^\n]{0,80}/g)].map((m) => m[0].replace(/\s+/g, " ").trim()))].slice(0, 60);
  const raw = [...new Set([...h.matchAll(/class="[^"]*(?:hall|room|screen|theater|auditorium)[^"]*"[^>]*>[^<]{0,40}/gi)].map((m) => m[0]))].slice(0, 30);
  fs.writeFileSync(path.join(out, "hall-" + f.replace(/\.html$/, ".txt")), [...snip, "----", ...raw].join("\n").replace(/</g, "&lt;"));
}
if (fs.existsSync(path.join(src, "log.txt"))) fs.copyFileSync(path.join(src, "log.txt"), path.join(out, "mac-log.txt")); // Mac 那一輪的 log
console.log(`還沒寫解析的影城頁面：${n} 頁（${Math.round(before / 1024)}KB → ${Math.round(after / 1024)}KB）`);
