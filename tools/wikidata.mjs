// 維基數據（Wikidata）的公開對照表：IMDb 編號 → 爛番茄的電影頁、各串流平台的片號。用編號查，不靠片名猜。
// 只有伺服器的資料流程（GitHub Actions）會用，App 不會直接連維基數據。
// 維基媒體規定請求要附聯絡方式，所以這裡的用戶端名稱帶了網站網址——這是「對外請求不帶識別資料」的唯一例外（見 CLAUDE.md），不要拿掉、也不要用在別的服務。
const UA = "twmovietime-data/1.0 (https://movietimetw.com)";
const API = "https://query.wikidata.org/sparql";
/** 一批 IMDb 編號（最多 200 個）→ { 編號: [爛番茄頁的代稱…] }；維基數據沒有的編號是空陣列。
 *  kind：m 電影頁（預設）、tv 影集頁（整部的，不含單季；使用者同意影集也可以查，2027-01-01）。
 *  被限速或出錯回 null（呼叫的人這一輪就停，不重試；下一輪再查） */
export async function rtSlugs(ids, kind = "m") {
  const list = ids.filter((x) => /^tt\d{6,10}$/.test(x)).slice(0, 200);
  if (!list.length) return {};
  const query = `SELECT ?i ?r WHERE { VALUES ?i { ${list.map((x) => `"${x}"`).join(" ")} } ?f wdt:P345 ?i . ?f wdt:P1258 ?r }`;
  let r;
  try { r = await fetch(API, { method: "POST", headers: { "user-agent": UA, accept: "application/sparql-results+json", "content-type": "application/x-www-form-urlencoded" }, body: "query=" + encodeURIComponent(query), signal: AbortSignal.timeout(60000) }); } catch (_) { return null; }
  if (r.status !== 200) return null;
  let d;
  try { d = await r.json(); } catch (_) { return null; }
  const out = Object.fromEntries(list.map((x) => [x, []]));
  for (const row of (d.results && d.results.bindings) || []) {
    const id = row.i && row.i.value, m = String((row.r && row.r.value) || "").match(kind === "tv" ? /^tv\/([\w-]{1,120})$/ : /^m\/([\w-]{1,120})$/); // 電影只收 m/…、影集只收 tv/…
    if (out[id] && m && out[id].indexOf(m[1]) < 0) out[id].push(m[1]);
  }
  return out;
}
/** 各串流平台的片號：平台代號 → [維基數據的欄位, 片號的格式]。Disney+ 先用新的網址（browse/entity-…），沒有才用舊的 */
const PLAT = { n: [["P1874", /^\d{5,10}$/]], d: [["P13902", /^entity-[\w-]{30,45}$/], ["P7595", /^\w{8,20}$/]], a: [["P9586", /^umc\.cmc\.\w{15,30}$/]], m: [["P7299", /^\d{1,8}$/]] };
/** 維基數據的查詢結果 → { IMDb 編號: { n, d, a, m } }；同一個欄位有兩個以上不同的片號就不用（不知道哪個對） */
export function platIds(rows) {
  const all = {}, out = {};
  for (const r of rows) { const o = ((all[r.i.value] ||= {})[r.p.value.split("/").pop()] ||= new Set()); o.add(r.v.value); }
  for (const [id, x] of Object.entries(all)) for (const [k, ps] of Object.entries(PLAT)) for (const [p, re] of ps) {
    const v = [...(x[p] || [])].filter((s) => re.test(s));
    if (v.length !== 1 || (out[id] && out[id][k])) continue;
    (out[id] ||= {})[k] = v[0];
  }
  return out;
}
/** 一批 IMDb 編號（最多 400 個）→ 各平台的片號；被限速或出錯回 null（這一輪就停，不重試） */
export async function streamIds(ids) {
  const list = ids.filter((x) => /^tt\d{6,10}$/.test(x)).slice(0, 400);
  if (!list.length) return {};
  const query = `SELECT ?i ?p ?v WHERE { VALUES ?i { ${list.map((x) => `"${x}"`).join(" ")} } VALUES ?p { ${Object.values(PLAT).flat().map(([p]) => "wdt:" + p).join(" ")} } ?f wdt:P345 ?i ; ?p ?v }`;
  try {
    const r = await fetch(API, { method: "POST", headers: { "user-agent": UA, accept: "application/sparql-results+json", "content-type": "application/x-www-form-urlencoded" }, body: "query=" + encodeURIComponent(query), signal: AbortSignal.timeout(60000) });
    return r.status === 200 ? platIds((await r.json()).results.bindings) : null;
  } catch (_) { return null; }
}
