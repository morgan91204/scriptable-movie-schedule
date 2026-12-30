// TMDB 搜得到、但片名看起來不一樣的片：比對別名和各國譯名（上映中、即將上映、官網來源、歷年海報、歷年評分共用）。
// TMDB 沒有登記台灣片名的片，搜尋結果的片名會是原文（《馬屁王》→「아부의 왕」），只比顯示片名和原文片名會當成沒找到；
// 可是 TMDB 是用別名搜到它的，把別名拿出來比就知道是同一部。片名要一字不差（標點、空白不算），再用上映年或片長確認；兩部一樣有把握就放棄。
import fs from "node:fs";
const yearOf = (x) => Number(String((x && x.release_date) || "").slice(0, 4)) || 0;

/** 片長對得上嗎：null = 沒得比。slack：戲院給的是「開始到結束」的時段（含休息、映後），可以比片長多幾分鐘 */
export function runtimeOk(film, shown, slack = 3) {
  if (!(film > 0) || !(shown > 0)) return null;
  return shown - film <= slack && film - shown <= 3;
}

/** 從候選裡挑出那一部，挑不出來回傳 null。cands：[{ year, regions: [別名相同的國家], rt: runtimeOk 的結果 }] */
export function pickAlias(cands, year, short = false) {
  const ok = cands.filter((c) => c.regions.length && c.rt !== false && !(year && c.year > year + 1));
  // 上映年差一年以內：哪一國的別名都算；有兩部時挑年份比較近、比較多國家這樣叫的
  const near = year ? ok.filter((c) => c.year && Math.abs(c.year - year) <= 1) : [];
  if (near.length) {
    const rank = (c) => [Math.abs(c.year - year), -c.regions.length];
    near.sort((a, b) => rank(a)[0] - rank(b)[0] || rank(a)[1] - rank(b)[1]);
    return near[1] && String(rank(near[0])) === String(rank(near[1])) ? null : near[0];
  }
  // 年份對不上（老片重映）或不知道：台灣就叫這個名字，或片長也對得上，而且只有一部。
  // 一兩個字的片名（short）太容易撞名（泰國片《永恆》≠ 漫威《永恆族》的別名「永恆」），一定要片長也對得上
  const sure = ok.filter((c) => (c.regions.includes("TW") && (!short || c.rt === true)) || (!year && c.rt === true));
  return sure.length === 1 ? sure[0] : null;
}

/** pool：TMDB 搜尋結果。get(路徑)：問 TMDB。回傳搜尋結果的那一筆，或 null */
export async function aliasFind(core, get, title, pool, { year = 0, runtime = 0, slack = 3 } = {}) {
  const same = (s) => core.normTitle(String(s || "")).replace(/[^\p{L}\p{N}]/gu, "").replace(/臺/g, "台").replace(/祕/g, "秘").replace(/爲/g, "為");
  const want = new Set([title, ...core.searchTitles(title)].map(same).filter((s) => s.length >= (/[\u3400-\u9fff]/.test(s) ? 2 : 4)));
  if (!want.size) return null;
  // 片名中間的點、標點各家寫法不同（「愛・慕」「愛‧慕」）：TMDB 照原樣搜不到時，把標點換成空白再搜一次
  const q = core.baseTitle(title).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (!pool.length && q && q !== title) pool = ((await get(`/search/movie?language=zh-TW&query=${encodeURIComponent(q)}`)).results || []).slice(0, 5);
  const seen = new Set(), cands = [];
  for (const x of pool) {
    if (!x || !x.id || seen.has(x.id) || seen.size >= 8) continue;
    seen.add(x.id);
    if (year && yearOf(x) > year + 1) continue;
    const d = await get(`/movie/${x.id}?append_to_response=alternative_titles,translations`);
    if (!d) continue;
    const names = [...((d.alternative_titles || {}).titles || []).map((a) => [a.iso_3166_1, a.title]), ...((d.translations || {}).translations || []).map((a) => [a.iso_3166_1, a.data && a.data.title])];
    for (const t of [x.title, x.original_title]) names.push(["-", t]);
    const regions = [...new Set(names.filter((n) => n[1] && want.has(same(n[1]))).map((n) => n[0]))];
    cands.push({ x, year: yearOf(x), regions, rt: runtimeOk(Number(d.runtime) || 0, runtime, slack) });
  }
  const hit = pickAlias(cands, year, /[\u3400-\u9fff]/.test(title) && Math.max(...[...want].map((s) => s.length)) <= 2);
  return hit ? hit.x : null;
}

// ── 人工查證過的片（tools/film-hint.json）：TMDB 連中文別名都沒有，規則認不出來。t 片名（標點不算）、rt 片長（片名太短時用，要一樣）、ry 台灣上映年（歷年電影用，要一樣）、
//    id IMDb 編號、tm／tv TMDB 的電影／影集編號（影集只拿海報）、y 推出的年份（TMDB 記的可能是別國後來上映的那年）、why 怎麼查證的。管理員的認定優先
//    no: 1 ＝ 查證過以前配的是別部片、正確的在 TMDB 上找不到：清成空白，也不再用片名去找（一定要有 ry）
const HINTS = JSON.parse(fs.readFileSync(new URL("./film-hint.json", import.meta.url), "utf8"));
export function hintOf(core, title, runtime = 0, year = 0) {
  const plain = (s) => core.normTitle(s).replace(/[^\p{L}\p{N}]/gu, ""), k = plain(title);
  return HINTS.find((h) => plain(h.t) === k && (!h.rt || h.rt.includes(Number(runtime) || 0)) && (!h.ry || h.ry === Number(year))) || null;
}
/** 問 TMDB 這一筆（電影或影集），語言繁中 */
export const hintFilm = (get, h) => get(h.tm ? `/movie/${h.tm}?language=zh-TW` : `/tv/${h.tv}?language=zh-TW`);

// ── 用片名找是哪一部（上映中、歷年評分、歷年海報共用同一個 findFilm，不要各自另寫一套挑法）──
// 官方票房的國別 → TMDB 的國家代號。中國、香港、澳門常互相登記，當成同一組；蘇聯、捷克斯洛伐克、東德這些舊國名算進現在的
const NATIONS = { 中國大陸: "CN", 中國: "CN", 大陸: "CN", 香港: "CN", 澳門: "CN", 中華民國: "TW", 台灣: "TW", 日本: "JP", 日: "JP", 韓國: "KR", 南韓: "KR", 美國: "US", 美: "US", 英國: "GB", 英: "GB", 法國: "FR", 法: "FR", France: "FR", 德國: "DE", 德: "DE", 西德: "DE", Germany: "DE", 義大利: "IT", 義: "IT", 西班牙: "ES", 西: "ES", 俄羅斯: "RU", 泰國: "TH", 印度: "IN", 印尼: "ID", 越南: "VN", 馬來西亞: "MY", 新加坡: "SG", 菲律賓: "PH", 柬埔寨: "KH", 蒙古: "MN", 不丹: "BT", 尼泊爾: "NP", 斯里蘭卡: "LK", 巴基斯坦: "PK", 阿富汗: "AF", 伊朗: "IR", 伊拉克: "IQ", 以色列: "IL", 巴勒斯坦: "PS", 黎巴嫩: "LB", 約旦: "JO", 葉門: "YE", 土耳其: "TR", 埃及: "EG", 摩洛哥: "MA", 突尼西亞: "TN", 阿爾及利亞: "DZ", 蘇丹: "SD", 澳洲: "AU", 澳大利亞: "AU", 澳大利: "AU", Australia: "AU", 紐西蘭: "NZ", 加拿大: "CA", 墨西哥: "MX", 巴西: "BR", 阿根廷: "AR", 智利: "CL", 秘魯: "PE", 哥倫比亞: "CO", 玻利維亞: "BO", 巴拉圭: "PY", 委內瑞拉: "VE", 瓜地馬拉: "GT", 哥斯大黎加: "CR", 巴拿馬: "PA", 多明尼加共和國: "DO", 古巴: "CU", 比利時: "BE", 荷蘭: "NL", 盧森堡: "LU", 瑞士: "CH", 奧地利: "AT", 葡萄牙: "PT", 希臘: "GR", 賽普勒斯: "CY", 愛爾蘭: "IE", 冰島: "IS", 丹麥: "DK", 瑞典: "SE", 挪威: "NO", 芬蘭: "FI", 波蘭: "PL", 捷克: "CZ", 斯洛伐克: "SK", 匈牙利: "HU", 羅馬尼亞: "RO", 保加利亞: "BG", 塞爾維亞: "RS", 南斯拉夫: "RS", 克羅埃西亞: "HR", 斯洛維尼亞: "SI", 馬其頓: "MK", 北馬其頓: "MK", 烏克蘭: "UA", 白俄羅斯: "BY", 立陶宛: "LT", 拉脫維亞: "LV", 愛沙尼亞: "EE", 喬治亞: "GE", 亞美尼亞: "AM", 阿拉伯聯合大公國: "AE" };
const SAME_NATION = { HK: "CN", MO: "CN", SU: "RU", XC: "CZ", XG: "DE", YU: "RS", CS: "RS" };
/** 官方票房寫的國別（「法國/德國」「中華民國##中華民國/新加坡」）→ 國家代號；認不得的不列 */
export const nationsOf = (s) => [...new Set(String(s || "").split(/[\/、,，#\s]+/).map((x) => NATIONS[x]).filter(Boolean))];
const tmdbNations = (d) => [...new Set([...(d.origin_country || []), ...(d.production_countries || []).map((c) => c && c.iso_3166_1)].filter(Boolean).map((c) => SAME_NATION[c] || c))];

const days = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 864e5;
const SHORT = 30; // 幾分鐘以下算短片
const TW_NEAR = 30; // 票房登記日多半是第一次有票房那天，跟 TMDB 的台灣上映日差在這個天數內算同一次上映
/** 片名一字不差的有好幾部時挑哪一部；分不出來回傳 null（寧缺勿錯，不挑「最多人評分的」：有名的那部常常不是這一部）。
 *  cands：[{ year, date 最早推出的日期, tw: [台灣上映日], nations: [國家代號], mins 片長, rt: runtimeOk 的結果 }]
 *  順序（使用者定的，2026-12-29）：台灣上映日接近票房登記日 → 國別 → 片長 → 只有一部是這一年的；都分不出來就留空 */
export function pickSame(cands, { release = "", year = 0, nations = [] } = {}) {
  const day = /^\d{4}-\d\d-\d\d/.test(release) ? release.slice(0, 10) : "";
  if (day) {
    const at = cands.map((c) => ({ c, n: Math.min(...(c.tw || []).map((d) => days(d, day)), Infinity) })).filter((x) => x.n <= TW_NEAR).sort((a, b) => a.n - b.n);
    if (at.length && !(at[1] && at[1].n === at[0].n)) return at[0].c;
  }
  let left = cands.filter((c) => !(c.mins > 0 && c.mins < SHORT)); // 有正片時不看短片（院線票房很少是短片）
  if (!left.length) left = cands;
  const home = (l) => { // 國別對得上的；TMDB 沒寫國別的，沒有別部對得上時才看
    if (!nations.length) return l;
    const ok = l.filter((c) => c.nations.some((n) => nations.includes(n)));
    return ok.length ? ok : l.filter((c) => !c.nations.length);
  };
  // 登記日過了兩個月以上才第一次公開的，多半不是這一部；其他的都不可能時才看（官方有時登記得比正式上映早）
  const late = (c) => !!(day && c.date && (Date.parse(c.date) - Date.parse(day)) / 864e5 > 60);
  const now = home(left.filter((c) => !late(c)));
  left = now.length ? now : home(left.filter(late));
  if (left.length > 1) { const rt = left.filter((c) => c.rt === true); if (rt.length) left = rt; }
  if (left.length > 1 && year) left = left.filter((c) => c.year && Math.abs(c.year - year) <= 1);
  return left.length === 1 ? left[0] : null;
}

/** 片名一字不差的只有一部，但國別看得出是別部片。官方寫的常是發行國（日片《盜夢偵探》寫英國），所以只有這兩種才算：
 *  那一部是華語片、官方寫的卻不是（《沉默》美國片 ≠ 2016 的中國片）；官方寫台灣、中國、日本、韓國，那一部不是而且年份差超過一年（國片《BIG》≠ 1988 的 Big）。
 *  台灣上映日對得上的不算 */
export function clash(c, { release = "", year = 0, nations = [] } = {}) {
  if (!c.nations.length || !nations.length || c.nations.some((n) => nations.includes(n))) return false;
  if ((c.tw || []).some((d) => days(d, release) <= TW_NEAR)) return false;
  const zh = (n) => n === "TW" || n === "CN";
  if (c.nations.some(zh) && nations.some(zh)) return false;
  return c.nations.every(zh) || (nations.every((n) => zh(n) || n === "JP" || n === "KR") && !(c.year && year && Math.abs(c.year - year) <= 1));
}

/** 用片名向 TMDB 找是哪一部：片名一字不差（同名的由 pickSame 挑）→ 寬鬆比對 → 別名。回傳搜尋結果的那一筆，找不到或分不出來回傳 null。
 *  release 上映日（或票房登記日）、year 上映年、country 官方票房的國別、runtime 片長；知道多少給多少 */
export async function findFilm(core, get, title, { release = "", year = Number(String(release).slice(0, 4)) || 0, country = "", runtime = 0, slack = 3 } = {}) {
  title = core.origTitle(title); // 黑白版照原版找
  const same = (s) => core.normTitle(String(s || "")).replace(/[^\p{L}\p{N}]/gu, "").replace(/臺/g, "台").replace(/祕/g, "秘").replace(/爲/g, "為").replace(/沈/g, "沉");
  const tries = core.searchTitles(title), want = new Set([title, ...tries].map(same).filter(Boolean));
  const pool = [], no = new Set(); // pool：每種寫法搜尋結果的前 5 筆（片名沒有一字不差時，拿來做寬鬆比對、比別名）；no：國別看得出是別部片的
  // 比台灣上映年還晚一年以上才推出的片不可能是這一部（多半是後來的同名片、翻拍）：《陽光姐妹淘》2018 是韓國原版，不是 2021 的中國翻拍
  const search = async (q, more = "") => ((await get(`/search/movie?language=zh-TW&query=${encodeURIComponent(q)}${more}`)).results || []).filter((x) => !year || !yearOf(x) || yearOf(x) <= year + 1);
  const exact = (l) => l.filter((x) => want.has(same(x.title)) || want.has(same(x.original_title)));
  const at = { release, year, nations: nationsOf(country) };
  const choose = async (hits) => {
    const cands = [];
    for (const x of hits.slice(0, 12)) {
      const d = await get(`/movie/${x.id}?append_to_response=release_dates`);
      if (!d) continue;
      const tw = (((d.release_dates || {}).results || []).find((r) => r.iso_3166_1 === "TW") || {}).release_dates || [];
      cands.push({ x, year: yearOf(x), date: String(x.release_date || ""), mins: Number(d.runtime) || 0, tw: tw.filter((r) => r.type <= 3).map((r) => String(r.release_date).slice(0, 10)), nations: tmdbNations(d), rt: runtimeOk(Number(d.runtime) || 0, runtime, slack) });
    }
    if (cands.length !== 1) return pickSame(cands, at);
    if (!clash(cands[0], at)) return cands[0];
    no.add(cands[0].x.id);
    return null;
  };
  for (const q of new Set([...tries, title].filter(Boolean))) {
    const res = await search(q), hits = exact(res);
    pool.push(...res.slice(0, 5));
    if (!hits.length) continue;
    let hit = await choose(hits);
    if (!hit && year) { // 片名很短的，那一年的常排不進第一頁：指定年份再找一次
      const more = exact(await search(q, `&year=${year}`)).filter((x) => !hits.some((h) => h.id === x.id));
      if (more.length) hit = await choose([...hits.filter((x) => !no.has(x.id)), ...more]);
    }
    if (hit) return hit.x;
    if (!hits.every((x) => no.has(x.id))) return null; // 分不出來
  }
  for (let i = pool.length - 1; i >= 0; i--) if (no.has(pool[i].id)) pool.splice(i, 1);
  // 片名沒有一字不差的：寬鬆比對（全形半形、標點、TMDB 多標的集數、字序不同，見 core.looseSameFilm）。
  // 一定要知道上映年、而且差一年以內；最有把握的那一筆才採用，兩筆一樣有把握就放棄（寧可對不到，不要對錯）
  if (year) {
    const seen = new Set();
    const cands = pool.filter((x) => x && x.id && !seen.has(x.id) && seen.add(x.id) && yearOf(x) && Math.abs(yearOf(x) - year) <= 1)
      .map((x) => ({ x, sc: Math.max(core.looseSameFilm(title, x.title), core.looseSameFilm(title, x.original_title)) }))
      .filter((c) => c.sc > 0).sort((a, b) => b.sc - a.sc);
    if (cands.length && !(cands[1] && cands[1].sc === cands[0].sc)) return cands[0].x;
  }
  return aliasFind(core, get, title, pool, { year, runtime, slack }); // 顯示的片名都對不上：比對別名、各國譯名
}

export const KANA = /[\u3040-\u30ff]/;
/** TMDB 的中文片名。沒有中文片名時它回原文：日文片名也有漢字，不可以當成中文（《死靈陷阱》變成「死霊の罠」）。沒有就回空字串 */
export function twTitle(x) {
  const t = String((x && x.title) || "");
  if (!/[\u3400-\u9fff]/.test(t) || KANA.test(t)) return "";
  return t === x.original_title && x.original_language && !/^(zh|cn|nan)/.test(x.original_language) ? "" : t;
}
