// 請 Claude 讀場次圖失敗時怎麼算（tools/fbsched.mjs、tools/zs73.mjs 共用；測試 test/read-retry.mjs）。
// 使用者定的，2026-12-30：呼叫失敗的不算讀過、下一輪再試；那張圖自己的問題最多 READ_MAX 次，環境的問題不扣次數、修好會自動補讀；
// 連續 3 輪失敗通知管理員（規則在 web/push.js 的 readFailPlan）。
export const READ_MAX = 3;
/** 這次失敗是環境的問題（env：套件、金鑰、額度、模型設定、連線、對方伺服器）還是那張圖自己的；why 是給人看的原因，不含對方回的原文 */
export function failOf(e) {
  const code = String((e && e.code) || (e && e.cause && e.cause.code) || ""), msg = String((e && e.message) || e), st = Number(e && e.status) || 0;
  const env = (why) => ({ env: true, why }), pic = (why) => ({ env: false, why });
  if (/MODULE_NOT_FOUND/.test(code)) return env("讀圖的套件沒有裝好");
  if (e && e.http) return e.http === 429 || e.http >= 500 ? env("圖的網站暫時連不上") : pic(`圖下載不到（${e.http}）`);
  if (st === 401 || st === 403 || /api[ _-]?key|authentication/i.test(msg) && !st) return env("金鑰不能用");
  if (st === 402 || /credit balance|billing/i.test(msg)) return env("額度用完了");
  if (st === 404) return env("模型設定不對");
  if (st === 408 || st === 409 || st === 429 || st >= 500) return env("讀圖服務忙線或暫時故障");
  if (st) return pic("讀圖服務不接受這張圖");
  if (/^(APIConnection|Timeout|Abort)/.test((e && e.constructor && e.constructor.name) || "") || /^(Timeout|Abort)Error$/.test((e && e.name) || "") || /fetch failed|connection error|terminated/i.test(msg)) return env("連線失敗");
  return pic("讀出來的內容不完整");
}
/** 記一次失敗。fails＝{ 代號: { n 扣了幾次, at } }；回傳這一張是不是到上限、不再讀了 */
export function noteFail(fails, key, f, now = Date.now()) {
  const x = (fails[key] ||= { n: 0, at: 0 });
  x.at = now;
  if (!f.env) x.n++;
  return x.n >= READ_MAX;
}
/** 這一輪的結果：有失敗就把連續失敗的輪數加一，有讀而且都成功就歸零，沒有要讀的不動。st＝{ run, why, gave } 存在各自的資料檔。
 *  連續失敗、或剛恢復時告訴網頁伺服器（要不要通知由它決定；MAC_KEY） */
export async function closeRound(st, { code, name, tries, bad }) {
  const was = Number(st.run) || 0;
  if (bad) { st.run = was + 1; st.why = bad.why; } else if (tries) { st.run = 0; delete st.why; }
  if (!process.env.MAC_KEY || (st.run < READ_MAX && was < READ_MAX) || (!st.run && !was)) return;
  try {
    const r = await fetch(`${process.env.MAC_API || "https://app.twmovietime.workers.dev/api/mac"}/readfail`, { method: "POST", headers: { authorization: `Bearer ${process.env.MAC_KEY}`, "content-type": "application/json", "user-agent": "data-fetch" }, body: JSON.stringify({ code, name, run: st.run, why: st.why || "" }), signal: AbortSignal.timeout(20000) });
    console.log(`${name}讀圖連續失敗 ${st.run} 輪：伺服器回應 ${r.status}`);
    if (!r.ok && !st.run) st.run = was; // 「恢復了」沒送到：留著，下一輪再說一次
  } catch (e) { console.log(`${name}讀圖失敗的通知：這次略過（${e.message}）`); if (!st.run) st.run = was; }
}
