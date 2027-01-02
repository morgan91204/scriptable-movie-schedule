// 「確認電影」的示範資料和假伺服器（會記住做過什麼）：test/audit-page.mjs、截圖共用。片名是真的電影，筆數是假的，不連正式伺服器
const key = (t) => t.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const YR = { "美女與野獸|1991": { id: "tt0101414", y: 1991 }, "美女與野獸|2017": { id: "tt2771200", y: 2017 }, "神隱少女|2001": { id: "tt0245429", y: 2001 }, "神隱少女25周年紀念|2026": { id: "tt0245429", y: 2001 } };
const C = (id, t, o, y, p, g = [18]) => ({ id, t, o, y, p, g, rt: 110 });
const FIND = { "10號艙房的女人": [C(1290879, "10 號艙房的女人", "The Woman in Cabin 10", 2025, "/9oPpcS03a2gcgKE3UYJlpGos7ya.jpg", [53])], 有了: [C(1210377, "沒有一頓火鍋解決不了的事", "没有一顿火锅解决不了的事", 2024, "/3phypLODskon1fw3XSq9InwOx7h.jpg"), C(1032239, "有了？！", "有了？！", 2022, "/nupEhsGG5f55Ff4O9pSkgcPEBfx.jpg", [35])], romyandmicheleshighschoolreunion: [], 我只剩下勇敢: [C(1866902, "我只剩下勇敢", "我只剩下勇敢", 2027, ""), C(228970, "那時候，我只剩下勇敢", "Wild", 2014, "")] };
const TT = { tt0101414: C(10020, "美女與野獸", "Beauty and the Beast", 1991, "/eydiEgZV8uHLb7KkqX0K4BQjaGK.jpg"), tt2771200: C(321612, "美女與野獸", "Beauty and the Beast", 2017, "/6GYlyAzf62iGmXX4w0bsEniozES.jpg"), tt0245429: C(129, "神隱少女", "千と千尋の神隠し", 2001, "/qIVSUzgVfg1citQeZdBDGKTinUb.jpg") };
const IM = { 228970: "tt2305051", 1290879: "tt7130300", 1032239: "tt24725906", 1210377: "tt29999999" };
export function auditDemo(o = {}) {
  const box = {}; for (const k of Object.keys(YR)) { const [name, y] = k.split("|"); (box[y] ||= []).push({ name: name === "神隱少女25周年紀念" ? "神隱少女_25周年紀念" : name, release: `${y}-05-01`, total: 1 }); }
  const R = (title, x) => ({ k: key(title), title, diary: 0, rated: 0, notes: 0, gifts: 0, favs: 0, fest: 0, ...x });
  const s = { over: { over: {}, posters: {}, idents: {}, alias: {}, fw: {} }, marks: { later: o.later || [], done: [] }, merges: [], calls: [], down: false,
    rows: o.empty ? [] : [R("美女與野獸", { diary: 11, rated: 11, notes: 3, fids: { tt0101414: 2, tt2771200: 5 }, idn: 7 }), R("神隱少女", { diary: 20, rated: 20, notes: 6, idn: 20 }), R("神隱少女_25周年紀念", { diary: 3, rated: 3, notes: 1 }), R("10號艙房的女人", { diary: 2, rated: 2 }), R("有了", { diary: 1, rated: 1 }), R("Romy and Michele's High School Reunion", { diary: 1, rated: 1, k: "romyandmicheleshighschoolreunion", title: "romyandmicheleshighschoolreunion" }), R("我只剩下勇敢", { favs: 2 }), { ...R("影集", { diary: 2 }), k: "tv:73223", title: "tv:73223" }] };
  const files = { "ratings-years.json": { ratings: YR }, "boxoffice-years.json": { years: box }, "boxoffice.json": { list: [] }, "community10.json": { movies: {} }, "meta.json": { updated: Date.now(), movies: {}, cbTodo: o.empty ? [] : ["魔戒三部曲馬拉松場"] } };
  const N = { entries: 0, gifts: 0, both: 0, favs: 0, votes: 0, notes: 0 };
  const users = (q) => {
    if (s.down) return { error: "伺服器暫時沒有回應" };
    if (q.op === "film-audit") return { ok: true, users: 48, list: s.rows, merges: s.merges, late: [], marks: s.marks };
    if (q.op === "film-can") return { ok: true, found: Object.fromEntries(q.list.map((x) => [x.k, (x.t.map((t) => FIND[t]).find((l) => l && l.length) || []).map((c) => ({ ...c, im: !!IM[c.id] }))])) };
    if (q.op === "audit-mark") { const m = s.marks; if (q.later) { m.later = m.later.filter((c) => c !== q.later); if (q.on) m.later.unshift(q.later); } else if (q.add) { m.later = m.later.filter((c) => c !== q.add.c); m.done.unshift(q.add); } else m.done = m.done.filter((d) => d.c !== q.drop); return { ok: true, marks: m }; }
    if (q.op === "fid-apply") return { ok: true, entries: 0, gifts: 0, favs: 0, list: [] };
    if (q.op === "film-move") {
      const row = s.rows.find((r) => r.k === (q.kind === "unmerge" ? q.to : q.from)), n = q.kind === "merge" || q.kind === "unmerge" ? { entries: 3, votes: 3, notes: 1, both: 1 } : { entries: (row && row.fids && row.fids[q.fid]) || 0, votes: (row && row.fids && row.fids[q.fid]) || 0 };
      if (q.go) {
        s.calls.push(`${q.kind} ${q.fid} ${q.from}→${q.to}${q.nf ? " " + q.nf : ""}`);
        if (q.kind === "merge") { s.over.fw[q.from] = q.to; s.merges.unshift({ from: q.from, to: q.to, fid: q.fid, at: Date.now(), both: 1 }); }
        if (q.kind === "unmerge") { delete s.over.fw[q.to]; s.merges = s.merges.filter((g) => g.from !== q.to); }
        if (q.kind === "split") s.over.alias[q.fid] = q.to; if (q.kind === "unsplit") delete s.over.alias[q.fid];
        if (q.kind === "retag" && row) { row.fids[q.nf] = (row.fids[q.nf] || 0) + (row.fids[q.fid] || 0); delete row.fids[q.fid]; }
      }
      return { ok: true, ...N, ...n };
    }
    return { ok: true, list: [] };
  };
  const admin = (q) => {
    if (q.op === "genre-apply") { s.calls.push(`genre-apply ${q.m} ${q.im ? q.im.id : ""}`); if (q.g.length) s.over.over[q.m] = q.g; else delete s.over.over[q.m]; if (q.p) s.over.posters[q.m] = q.p; if (q.im) s.over.idents[q.m] = q.im; }
    if (q.op === "ident-set") { s.calls.push(`ident-set ${q.m}`); if (q.im) s.over.idents[q.m] = q.im; else delete s.over.idents[q.m]; }
    if (q.op === "poster-set") { if (q.p) s.over.posters[q.m] = q.p; else delete s.over.posters[q.m]; }
    return { ok: true, result: { ok: true, list: [], pend: [], flagged: {} } };
  };
  /** 網址、送來的內容 → 回什麼（undefined = 不歸這裡管） */
  const reply = (url, body = {}) => {
    const u = decodeURIComponent(url), q = body.body || {};
    if (/\/api\/sync\/users$/.test(u)) return users(q); if (/\/api\/sync\/admin$/.test(u)) return admin(q);
    if (/\/v2\/genre-over/.test(u)) return s.over;
    if (/\/api\/data-status/.test(u)) return { at: Date.now(), flows: [{ id: "backup-user", ok: o.noBackup ? Date.now() - 2 * 864e5 : Date.now() }] };
    if (/genre-find$/.test(u)) return { ok: true, list: FIND[body.q] || [] };
    if (/genre-tt$/.test(u)) return { ok: true, hit: TT[body.tt] || null };
    if (/genre-ident$/.test(u)) return { ok: true, ident: IM[body.tid] ? { id: IM[body.tid], name: "x", year: 2025 } : null };
    const f = (u.match(/([\w-]+\.json)(\?|$)/) || [])[1]; if (f && files[f.replace("meta-app.json", "meta.json")]) return files[f.replace("meta-app.json", "meta.json")];
  };
  return Object.assign(s, { reply });
}
