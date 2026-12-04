// 維基數據（Wikidata）的公開對照表：IMDb 編號 → 爛番茄的電影頁。用編號查，不靠片名猜。
// 只有伺服器的資料流程（GitHub Actions）會用，App 不會直接連維基數據。
// 維基媒體規定請求要附聯絡方式，所以這裡的用戶端名稱帶了網站網址——這是「對外請求不帶識別資料」的唯一例外（見 CLAUDE.md），不要拿掉、也不要用在別的服務。
const UA = "twmovietime-data/1.0 (https://app.twmovietime.workers.dev)";
const API = "https://query.wikidata.org/sparql";
/** 一批 IMDb 編號（最多 200 個）→ { 編號: [爛番茄電影頁的代稱…] }；維基數據沒有的編號是空陣列。
 *  被限速或出錯回 null（呼叫的人這一輪就停，不重試；下一輪再查） */
export async function rtSlugs(ids) {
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
    const id = row.i && row.i.value, m = String((row.r && row.r.value) || "").match(/^m\/([\w-]{1,120})$/); // 只收電影頁（m/…），影集頁不算
    if (out[id] && m && out[id].indexOf(m[1]) < 0) out[id].push(m[1]);
  }
  return out;
}
