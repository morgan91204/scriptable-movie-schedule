// 官網前面有「線上排隊入場」頁的影城（美麗華）：照那一頁的指示等，輪到了讀一次場次表就離開（使用者同意的，2026-12-27）。
//   只開一頁，讓排隊頁自己的程式去問輪到了沒；不重新整理、不同時開好幾個、不留 cookie、不改瀏覽器的識別、不碰訂票。
//   等不到、輪到了又被轉回去排隊，都直接放棄（這一輪改用開眼的備援，tools/spare.mjs），下一輪再來。
import { createRequire } from "node:module";

/** 回傳 { html, why, waited（等了幾秒）, people（排隊頁寫的等候人數，不是名次） }；讀不到時 html 是空的 */
export async function readQueued(url, { max = 180e3, mark, browser } = {}) {
  const need = createRequire(import.meta.url), t0 = Date.now(), home = new URL(url).host;
  let b = browser, people = null;
  if (!b) {
    let pw = null;
    for (const n of ["playwright-core", "playwright"]) { try { pw = need(n); break; } catch (_) {} }
    if (!pw) return { html: "", why: "沒有瀏覽器可以用", waited: 0, people };
    b = await pw.chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  }
  const ctx = await b.newContext({ locale: "zh-TW" });
  const end = (html, why, waited) => ({ html, why, waited: Math.round(waited / 1000), people });
  try {
    const p = await ctx.newPage(), inside = () => { try { return new URL(p.url()).host === home; } catch (_) { return false; } };
    let res = await p.goto(url, { waitUntil: "domcontentloaded", timeout: 45e3 });
    const queued = !inside();
    if (queued) {
      people = await p.evaluate(() => Number(document.getElementById("waiting-count")?.textContent) || null).catch(() => null);
      try { await p.waitForURL((u) => u.host === home, { waitUntil: "domcontentloaded", timeout: max }); } catch (_) { return end("", "沒等到", Date.now() - t0); }
    }
    const waited = Date.now() - t0;
    // 輪到之後停在首頁：再開場次表，只開一次
    if (queued) res = await p.goto(url, { waitUntil: "domcontentloaded", timeout: 45e3 });
    if (!inside()) return end("", "進去後又被轉回去排隊", waited);
    const html = res ? await res.text() : ""; // 伺服器給的原始碼：頁面自己的程式會改寫內容，解析會對不上
    return html.includes(mark) ? end(html, "讀到了", waited) : end("", "進去了，但那一頁沒有場次表", waited);
  } catch (e) { return end("", `讀不到（${String(e.message).split("\n")[0].slice(0, 120)}）`, Date.now() - t0); }
  finally { await ctx.close().catch(() => {}); if (!browser) await b.close().catch(() => {}); }
}
