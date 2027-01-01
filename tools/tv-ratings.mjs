// 影集的爛番茄、爆米花、IMDb（tv-ratings.json）：每輪只查一些，規則在 docs/rules/tv.md。App 不讀這些網站，只讀這份檔。
// 查哪些：影集頁籤上的（tv.json）＋有人打開過的（網頁伺服器的 /api/mac/tv-due，只有編號、英文片名、首播日）。
// 爛番茄：先用維基數據對 IMDb 編號（不靠片名猜）；對不到才用英文片名猜網址，頁面上的片名要完全相同、首播日差 7 天以內才收。
// 被擋（403、429）那一輪就停，不重試、不換別的方式。
// 用法：node tools/tv-ratings.mjs <上次的 tv-ratings.json> <tv.json> <輸出檔>；MAC_KEY 沒有就只查頁籤上的。TV_RT_MAX=一輪最多幾頁（預設 60）
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { rtSlugs } from "./wikidata.mjs";

const norm = (t) => String(t || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]/g, "");
export const slugOf = (t) => String(t || "").normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const near = (a, b) => !!a && !!b && Math.abs(Date.parse(a) - Date.parse(b)) <= 7 * 864e5;
/** 爛番茄的影集頁 → { name, d 首播日, t 影評分數, c 新鮮認證, ta 平均, tn 幾則, p 爆米花, h 認證, pn 幾人 }；不是整部影集的頁回 null */
export function rtParse(html) {
  const pick = (re) => { try { return JSON.parse((html.match(re) || [])[1] || ""); } catch (_) { return null; } };
  const ld = pick(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/), sc = pick(/<script[^>]*id="media-scorecard-json"[^>]*>([\s\S]*?)<\/script>/);
  if (!ld || ld["@type"] !== "TVSeries" || !sc) return null;
  const c = sc.criticsScore || {}, a = sc.audienceScore || {}, pct = (x) => (/\d/.test(String(x.scorePercent || "")) ? Number(String(x.scorePercent).replace(/\D/g, "")) : undefined);
  const band = String(a.bandedRatingCount || ""), n = band.match(/[\d,]+\+?/), series = ld.partOfSeries || ld;
  const o = { t: pct(c), c: c.certified ? 1 : undefined, ta: Number(c.averageRating) || undefined, tn: Number(c.reviewCount || c.ratingCount) || undefined, p: pct(a), h: a.certified ? 1 : undefined, pn: n ? (/fewer/i.test(band) ? "<" : "") + n[0] : undefined };
  if (o.t === undefined) delete o.ta;
  return { name: String(ld.name || series.name || ""), d: String(series.startDate || ld.startDate || "").slice(0, 10), s: JSON.parse(JSON.stringify(o)) };
}
/** 幾天後重查：找不到爛番茄頁 30、播出中或首播 60 天內 7、已完結 90、其他 30 */
export const waitOf = (rec, show, today) => (!rec.u ? (show.d && today - Date.parse(show.d) / 864e5 < 60 ? 7 : 30) : show.st === 1 || (show.d && today - Date.parse(show.d) / 864e5 < 60) ? 7 : show.st === 2 ? 90 : 30);

/** 一輪。io：page(slug) → { status, html }、imdb(tt) → { status, i, v }、wd(ids) → 對照或 null、gap 每頁隔多久 */
export async function round(prev, shows, today, max, io) {
  const out = { ...prev }, log = { page: 0, hit: 0, none: 0, imdb: 0, stop: "", imdbStop: "" };
  const due = shows.filter((s) => { const r = out[s.id]; return !r || today - r.a >= waitOf(r, s, today); }).sort((a, b) => ((out[a.id] || {}).a || 0) - ((out[b.id] || {}).a || 0)).slice(0, max);
  const wd = due.some((s) => s.im) ? await io.wd([...new Set(due.map((s) => s.im).filter(Boolean))]) : {};
  const wait = () => new Promise((r) => setTimeout(r, io.gap));
  for (const s of due) {
    if (log.stop || log.page >= max) break;
    const old = out[s.id] || {}, known = (wd && wd[s.im]) || [], slug = slugOf(s.e);
    const tries = [...new Set([old.u, ...known].filter(Boolean))].map((u) => [u, true]);
    if (!tries.length && slug && s.d) tries.push([slug, false], [`${slug}_${s.d.slice(0, 4)}`, false]);
    let hit = null, err = false;
    for (const [u, sure] of tries.slice(0, 3)) {
      log.page++;
      const r = await io.page(u).catch(() => ({ status: 0 }));
      await wait();
      if (r.status === 403 || r.status === 429) { log.stop = String(r.status); break; }
      if (r.status !== 200) { if (r.status !== 404) err = true; continue; }
      const p = rtParse(r.html);
      if (p && (sure || (norm(p.name) === norm(s.e) && near(p.d, s.d)))) { hit = { u, ...p.s }; break; }
    }
    if (log.stop) break;
    if (err && !hit) continue; // 連線問題：下一輪再試
    const rec = { ...(hit || {}), a: today };
    if (old.i) { rec.i = old.i; rec.v = old.v; }
    if (s.im && !log.imdbStop) {
      const r = await io.imdb(s.im).catch(() => ({ status: 0 }));
      if (r.status === 403 || r.status === 429) log.imdbStop = String(r.status); else if (r.i) { rec.i = r.i; rec.v = r.v; log.imdb++; }
    }
    hit ? log.hit++ : log.none++;
    out[s.id] = rec;
  }
  const live = new Set(shows.map((s) => String(s.id)));
  for (const id of Object.keys(out)) if (!live.has(id) && today - out[id].a > 180) delete out[id]; // 半年沒人看、也不在頁籤上的拿掉
  return { out, log, due: due.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , prevF, tvF, outF] = process.argv, read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };
  const tv = read(tvF), by = new Map();
  for (const [id, f] of Object.entries((tv && tv.f) || {})) by.set(Number(id), { id: Number(id), im: f.im || "", e: f.e || "", d: f.d || "", st: 0 });
  if (process.env.MAC_KEY) {
    const r = await fetch((process.env.MAC_API || "https://movietimetw.com/api/mac") + "/tv-due", { headers: { authorization: "Bearer " + process.env.MAC_KEY, "user-agent": "data-fetch" }, signal: AbortSignal.timeout(30000) }).catch(() => null);
    const list = r && r.ok ? (await r.json()).list : null;
    if (Array.isArray(list)) for (const s of list) by.set(s.id, s); else console.log("網頁伺服器沒有回清單，這一輪只查頁籤上的");
  }
  const H = { "user-agent": "Mozilla/5.0", accept: "text/html" };
  const { out, log, due } = await round((read(prevF) || {}).r || {}, [...by.values()], Math.floor(Date.now() / 864e5), Number(process.env.TV_RT_MAX) || 60, {
    gap: 1500, wd: (ids) => rtSlugs(ids, "tv"),
    page: async (u) => { const r = await fetch("https://www.rottentomatoes.com/tv/" + u, { headers: H, signal: AbortSignal.timeout(25000) }); return { status: r.status, html: r.status === 200 ? await r.text() : "" }; },
    imdb: async (tt) => {
      const r = await fetch(`https://p.media-imdb.com/static-content/documents/v1/title/${tt}/ratings%3Fjsonp=imdb.rating.run:imdb.api.title.ratings/data.json`, { headers: H, signal: AbortSignal.timeout(20000) });
      const t = r.status === 200 ? await r.text() : "", i = Number((t.match(/"rating":\s*([\d.]+)/) || [])[1]) || 0, v = Number((t.match(/"ratingCount":\s*(\d+)/) || [])[1]) || 0;
      return { status: r.status, i, v };
    },
  });
  fs.writeFileSync(outF, JSON.stringify({ r: out }) + "\n");
  const all = Object.values(out);
  console.log(`影集評分：要查 ${due} 部，讀了 ${log.page} 頁，找到 ${log.hit}、沒有 ${log.none}、IMDb ${log.imdb}${log.stop ? "；爛番茄擋了（" + log.stop + "），這一輪先停" : ""}${log.imdbStop ? "；IMDb 擋了（" + log.imdbStop + "）" : ""}`);
  console.log(`累計 ${all.length} 部：有番茄 ${all.filter((x) => x.t !== undefined).length}、有爆米花 ${all.filter((x) => x.p !== undefined).length}、有 IMDb ${all.filter((x) => x.i).length}`);
}
