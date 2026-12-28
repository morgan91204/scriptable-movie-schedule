// 定期重查 TMDB 的試跑：從現在的資料裡抽幾部真的去問 TMDB，列出海報、簡介、演職員會有什麼變化。不寫回、不發佈。
// 抽法：照查詢日排好（上線後的順序），平均抽，各上映年都會抽到；名單固定，重跑是同一批。
// 用法：TMDB_TOKEN=… node tools/tmdb-try.mjs <放資料的資料夾（data 分支的檔）> [幾部，預設 100] [另外一定要查的鍵,…] > 結果.json
import fs from "node:fs";
import { buildSync } from "esbuild";
import { askFilm, checkPoster, freshRating, posterFilm, quotaOf, today, tmdbGet, BASE_DAY, WEEK } from "./tmdb-fresh.mjs";
import { loadKnown } from "./film-id.mjs";
const [dir, n = "100", also = ""] = process.argv.slice(2), read = (f) => JSON.parse(fs.readFileSync(`${dir}/${f}`, "utf8"));
const built = buildSync({ stdin: { contents: 'export { normTitle, communityKey } from "./core";', resolveDir: new URL("../src", import.meta.url).pathname, loader: "ts" }, bundle: true, format: "esm", write: false, platform: "neutral", define: { APP_VERSION: '"server"' } });
const core = await import("data:text/javascript;base64," + Buffer.from(built.outputFiles[0].text).toString("base64"));
const known = await loadKnown(core), { ratings } = read("ratings-years.json"), { posters } = read("posters.json"), intros = {}, day = today();
const intro = (k) => (intros[k.split("|").pop()] ||= read(`intro-${k.split("|").pop()}.json`))[k];
const have = Object.keys(ratings).filter((k) => ratings[k].tm || ratings[k].m || intro(k)), extra = also ? also.split(",") : [];
const byYear = have.sort((a, b) => a.split("|").pop().localeCompare(b.split("|").pop()) || (a < b ? -1 : 1)), want = Number(n), step = byYear.length / want; // 同一天的有四千多筆：照上映年平均抽
const list = Array.from(new Set([...extra, ...Array.from({ length: want }, (_, i) => byYear[Math.floor(i * step + step / 2)])])).slice(0, want);
const get = tmdbGet(process.env.TMDB_TOKEN || "x"), out = [], q = list.slice();
const names = (s) => String(s || "").split("、").filter(Boolean);
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let k = q.shift(); k; k = q.shift()) {
    const [name, y] = k.split("|"), rec = ratings[k], io = known.identOf(name, Number(y), ["admin"]), row = { k, tm: (rec || {}).tm || 0, id: (rec || {}).id || "", ...(io ? { admin: io.id } : {}) }; out.push(row);
    try {
      if (rec) {
        const was = intro(k) || {}, r = await freshRating(get, { k, rec, intro: was, admin: !!io, origOf: (o, zh) => (o && o !== zh && core.normTitle(o) !== name ? o : "") });
        row.how = r.how; Object.assign(row, r.blank && r.blank.length ? { blank: r.blank } : {}, r.moved ? { moved: r.moved } : {}, r.other ? { other: r.other } : {});
        if (r.how !== "gone") {
          if ((was.t || "") !== (r.intro.t || "")) row.intro = [was.t || "", r.intro.t || ""];
          for (const f of ["d", "c", "pr", "w"]) if ((was[f] || "") !== (r.intro[f] || "")) { const a = names(was[f]), b = names(r.intro[f]); (row.people ||= {})[f] = { out: a.filter((x) => !b.includes(x)), in: b.filter((x) => !a.includes(x)) }; }
          if (JSON.stringify(was.i || []) !== JSON.stringify(r.intro.i || [])) row.ids = 1;
          if ((was.o || "") !== (r.intro.o || "")) row.orig = [was.o || "", r.intro.o || ""];
          for (const f of ["m", "g", "y"]) if (JSON.stringify(rec[f]) !== JSON.stringify(r.rec[f])) (row.rate ||= {})[f] = [rec[f], r.rec[f]];
        }
      }
      if (posters[k]) {
        const who = posterFilm(k, posters, ratings, (t, yy) => known.identOf(t, yy)), a = who && (await askFilm(get, who.tm, who.id, "external_ids"));
        if (!a || !a.d) row.poster = "查不到"; else { const p = await checkPoster(get, a.d, posters[k]); row.poster = p === posters[k] ? (a.d.poster_path === p ? "一樣" : "還在，不換") : p ? [posters[k], p] : "空白，留舊的"; }
        if (who && who.sib) row.sib = who.sib;
      } else row.poster = "本來就沒有";
    } catch (e) { row.err = e.message; }
  }
}));
const at = (k) => ratings[k].a || BASE_DAY;
console.log(JSON.stringify({ day, perWeek: { 評分與簡介: quotaOf(have.map(at), day, WEEK), 海報: quotaOf(Object.keys(posters).map(() => BASE_DAY), day, WEEK) }, list: out.sort((a, b) => list.indexOf(a.k) - list.indexOf(b.k)) }, null, 1));
