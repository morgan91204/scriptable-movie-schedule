// 影人頁的頭貼：照片跟頁面一起出現，不先閃出名字的第一個字；載得慢先放灰底圓圈再淡入；載不到、沒有照片才顯示字。
// 用法：先開一個伺服器放 web/public（預設 http://localhost:8123），再 node test/person-face.mjs [網址]
import { createRequire } from "node:module";
import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const url = process.argv[2] || "http://localhost:8123/", b = await chromium.launch();
const pic = fs.readFileSync(new URL("../web/public/icon-192.png", import.meta.url));
let bad = 0;
const ok = (n, v, more) => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
// ms = 照片多久才到（-1 = 載不到）；p = 照片路徑；noFace = 照臉裁好的那一張載不到
async function run(ms, p = "/abcdefgh.jpg", noFace = false) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 } });
  await c.addInitScript(() => {
    window.__log = []; let last = "";
    const see = () => {
      const av = document.querySelector(".pp-av.big"); let s = "";
      if (av) { const i = av.querySelector("img"), t = av.querySelector("i"), shown = i && i.complete && i.naturalWidth && getComputedStyle(i).display !== "none"; s = !t || getComputedStyle(t).visibility !== "hidden" ? "字" : shown ? "照片" : "灰底"; }
      if (s && s !== last) { last = s; window.__log.push(s); }
      requestAnimationFrame(see);
    };
    requestAnimationFrame(see);
  });
  await c.route((u) => u.hostname !== "localhost" || u.pathname.startsWith("/api/"), async (r) => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith("/social/person")) return r.fulfill({ json: { ok: true, person: { id: 31, name: "湯姆漢克斯", p, b: "", films: [{ id: 13, t: "阿甘正傳", y: 1994, p: "", r: 1 }] } } });
    if (u.pathname.startsWith("/api/")) return r.fulfill({ json: { ok: true } });
    if (u.pathname.endsWith("/abcdefgh.jpg") && ms >= 0 && !(noFace && u.pathname.includes("_face"))) { await new Promise((k) => setTimeout(k, ms)); return r.fulfill({ contentType: "image/png", body: pic }).catch(() => 0); }
    return r.abort();
  });
  const g = await c.newPage(), errs = []; g.on("pageerror", (e) => errs.push(e.message));
  await g.goto(url + "?pe=31"); await g.locator(".pp-av.big").waitFor(); await g.waitForTimeout(Math.max(0, ms) + 700);
  await g.locator(".pp-head .fav").first().click(); await g.waitForTimeout(500); // 按收藏會原地重畫：頭貼不可以變
  const r = { log: await g.evaluate(() => window.__log), op: await g.evaluate(() => { const i = document.querySelector(".pp-av.big img"); return i ? getComputedStyle(i).opacity : ""; }), errs };
  await c.close(); return r;
}
const [fast, slow, fail, none, whole] = await Promise.all([run(120), run(1500), run(-1), run(0, ""), run(100, undefined, true)]);
ok("照片 0.12 秒到：一出現就是照片", fast.log.join() === "照片" && fast.op === "1", fast);
ok("照片 1.5 秒才到：先灰底、再換成照片，不閃字", slow.log.join() === "灰底,照片" && slow.op === "1", slow);
ok("照片載不到：顯示名字的第一個字", fail.log.at(-1) === "字" && !fail.log.includes("照片"), fail);
ok("裁好的載不到：換整張照片，不閃字", whole.log.join() === "照片" && whole.op === "1", whole);
ok("沒有照片：直接顯示字", none.log.join() === "字", none);
ok("沒有程式錯誤", ![fast, slow, fail, none, whole].some((x) => x.errs.length), [fast, slow, fail, none, whole].map((x) => x.errs));
await b.close(); process.exit(bad ? 1 : 0);
