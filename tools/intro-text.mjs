// 劇情簡介的把關（年度排行和即將上映的工具共用）：TMDB 的中文簡介是網友填的，品質不一，這裡只留適合直接顯示的。
// 不收的：太短（不到 20 個字）、沒有中文字、簡體字寫的（台灣使用者看了會覺得怪）、只有一句宣傳語的。
// 太長的在句號的地方截斷，不會停在句子中間。
// 只在簡體裡出現的常用字（繁體不會這樣寫；「里、后、台、松」這種兩邊都有的不算）
export const SIMPLIFIED = /[这们时对发说过还没为国开关见现长门问间头东车书电无业乐爱亲该让请谁热难师岁带张强个种样学实际认识进运动场讲话语词记录设备医药从众听观众们后来变战争历传统总经济团结导演员剧场戏]/g;
export const AMBIGUOUS = /[后台里松干面只系制余云向]/g; // 兩邊都有的字：不拿來判斷
/** 從 TMDB 的演職員資料取導演（最多 3 位）、主要演員（最多 10 位）、監製（Producer，最多 3 位）、編劇（Screenplay／Writer，最多 3 位）。
 *  名字用 TMDB 給的（多半有中文譯名，沒有的會是原文）；太長或空的不收。
 *  ids = [導演, 演員, 監製, 編劇] 的 TMDB 人物編號，順序跟名字一一對應（App 點名字時用編號認人，不用名字猜）；
 *  people = 這次看到的人 [編號, 中文名, 原文名, 照片路徑]（人名索引用，見 tools/people.mjs） */
export function creditsOf(credits) {
  const ok = (n) => { const t = String(n || "").replace(/\s+/g, " ").replace(/、/g, " ").trim(); return t && t.length <= 40 ? t : ""; };
  const people = {};
  const pick = (list, max) => {
    const out = [], seen = new Set();
    for (const c of list) {
      const id = Number(c && c.id), name = ok(c && c.name);
      if (!Number.isInteger(id) || id <= 0 || !name || seen.has(id) || out.some((x) => x.name === name)) continue;
      seen.add(id); out.push({ id, name });
      const orig = ok(c.original_name), img = /^\/[\w.-]+$/.test(c.profile_path || "") ? c.profile_path : "";
      people[id] = [id, name, orig && orig !== name ? orig : "", img];
      if (out.length >= max) break;
    }
    return out;
  };
  const crew = credits && Array.isArray(credits.crew) ? credits.crew : [];
  const d = pick(crew.filter((c) => c && c.job === "Director"), 3);
  const c = pick((credits && Array.isArray(credits.cast) ? credits.cast : []).slice().sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999)), Infinity); // 演員整份都收（不設上限），照 TMDB 的排序
  const pr = pick(crew.filter((x) => x && x.job === "Producer"), 3);
  const w = pick(crew.filter((x) => x && (x.job === "Screenplay" || x.job === "Writer")), 3);
  const names = (l) => l.map((x) => x.name).join("、"), idsOf = (l) => l.map((x) => x.id);
  return { director: names(d), cast: names(c), producer: names(pr), writer: names(w), ids: [idsOf(d), idsOf(c), idsOf(pr), idsOf(w)], people: Object.values(people) };
}
/** 演職員整理成存檔用的欄位：d 導演、c 演員、pr 監製、w 編劇、i 編號（都沒有就是空物件） */
export function creditFields(cr) {
  const has = cr && (cr.director || cr.cast || cr.producer || cr.writer);
  return { ...(cr && cr.director ? { d: cr.director } : {}), ...(cr && cr.cast ? { c: cr.cast } : {}), ...(cr && cr.producer ? { pr: cr.producer } : {}), ...(cr && cr.writer ? { w: cr.writer } : {}), ...(has && cr.ids ? { i: cr.ids } : {}) };
}
/** 把這次查到的人記到旁邊的檔（PEOPLE_FRESH 指到的檔，一行一筆）；人名索引的工具會收進去。沒設定就不記 */
export function notePeople(fs, cr) {
  const f = process.env.PEOPLE_FRESH;
  if (!f || !cr || !cr.people || !cr.people.length) return;
  try { fs.appendFileSync(f, cr.people.map((p) => JSON.stringify(p)).join("\n") + "\n"); } catch (_) {}
}
/** 整理一段簡介；不適合顯示就回傳空字串 */
export function cleanIntro(raw, max = 600) {
  let t = String(raw || "").replace(/\s+/g, " ").trim();
  if (t.length < 20 || !/[一-鿿]/.test(t)) return "";
  // 簡體字佔中文字的 3% 以上就當作簡體寫的
  const han = (t.match(/[一-鿿]/g) || []).length;
  const simp = (t.replace(AMBIGUOUS, "").match(SIMPLIFIED) || []).length;
  if (han && simp / han >= 0.03) return "";
  if (t.length > max) {
    const cut = t.slice(0, max);
    const end = Math.max(cut.lastIndexOf("。"), cut.lastIndexOf("！"), cut.lastIndexOf("？"));
    t = end >= max * 0.5 ? cut.slice(0, end + 1) : cut.replace(/[，、；：,\s]+$/, "") + "…";
  }
  return t;
}
/** 外文簡介（TMDB 沒有中文時）：整理空白、太長的在句點截斷。太短（不到 40 字）的不收 */
export function cleanForeignIntro(raw, max = 1200) {
  let t = String(raw || "").replace(/\s+/g, " ").trim();
  if (t.length < 40) return "";
  if (t.length > max) {
    const cut = t.slice(0, max);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "), cut.lastIndexOf("。"));
    t = end >= max * 0.5 ? cut.slice(0, end + 1) : cut.replace(/[,;:\s]+$/, "") + "…";
  }
  return t;
}
/** 照 TMDB 電影編號拿一段簡介（同一部片，不用片名找）：繁中（台灣）→ 繁中（香港）→ 英文 → 這部片的原文。
 *  origLang：這部片的原文語言（TMDB 的 original_language）。zhOverview：已經拿到的 zh-TW 簡介（/find?language=zh-TW 的 overview），有合格的就不用再問。
 *  回傳 { t, l }：中文的沒有 l；外文的 l 是語言代號（App 附「翻譯成繁體中文」）；都沒有回傳 {} */
export async function introAny(tmdbGet, tmId, zhOverview, origLang = "") {
  const zh = cleanIntro(zhOverview || "");
  if (zh) return { t: zh };
  const d = await tmdbGet(`/movie/${tmId}/translations`);
  const tr = Array.isArray(d && d.translations) ? d.translations : [];
  const ov = (x) => String((x && x.data && x.data.overview) || "");
  const of = (l, c) => tr.filter((x) => x && x.iso_639_1 === l && (!c || x.iso_3166_1 === c));
  for (const c of ["TW", "HK"]) for (const x of of("zh", c)) { const t = cleanIntro(ov(x)); if (t) return { t }; }
  for (const x of [...of("en", "US"), ...of("en")]) { const t = cleanForeignIntro(ov(x)); if (t) return { t, l: "en" }; }
  for (const x of tr) { if (x.iso_639_1 === "zh" || x.iso_639_1 !== origLang) continue; const t = cleanForeignIntro(ov(x)); if (t) return { t, l: String(x.iso_639_1 || "") }; }
  return {};
}
