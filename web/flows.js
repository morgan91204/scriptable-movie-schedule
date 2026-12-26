// 各個 GitHub 排程上一次跑、上一次成功是什麼時候：「排程狀況」（worker.js 的 dataStatus）和管理員的落後通知（push.js 的 flowAlert）共用這一份查法。
const REPO = "morgan91204/scriptable-movie-schedule";
const BAD = ["failure", "timed_out", "startup_failure"];
/** 查一個排程。last = 最近一次（可能還在跑）；ok = 最近一次成功是幾點跑完的（0 = 沒有成功紀錄）；fails = 最近一次成功之後失敗了幾次。
 *  問不到（連不上、逾時、被拒）回 error。asked = 對外連了幾次 */
export async function flowState(id, env) {
  let asked = 0;
  const ask = async (q) => {
    const go = (token) => { asked++; return fetch(`https://api.github.com/repos/${REPO}/actions/workflows/${id}.yml/runs?${q}`, { headers: { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "scheduler", ...(token ? { authorization: `Bearer ${token}` } : {}) }, signal: AbortSignal.timeout(8000) }); };
    let r = await go(env.GH_DISPATCH_TOKEN);
    // 權杖過期或失效時排程也啟動不了，正是要通知的時候：紀錄本來就是公開的，不帶權杖再問一次
    if (env.GH_DISPATCH_TOKEN && (r.status === 401 || r.status === 403)) r = await go("");
    if (r.status !== 200) throw Object.assign(new Error("github"), { status: r.status });
    const list = (await r.json()).workflow_runs;
    if (!Array.isArray(list)) throw new Error("github");
    return list.map((x) => ({ at: Date.parse(x.created_at) || 0, end: Date.parse(x.updated_at) || 0, state: x.status === "completed" ? String(x.conclusion || "") : "running" }));
  };
  try {
    const runs = await ask("per_page=12");
    const i = runs.findIndex((x) => x.state === "success");
    // 最近 12 次都沒成功（每小時跑的壞一個晚上就會這樣）：另外問最後一次成功是什麼時候，不然會被當成讀不到
    const ok = i >= 0 ? runs[i] : runs.length ? (await ask("status=success&per_page=1"))[0] : null;
    return { asked, state: { id, last: runs[0] || null, ok: ok ? ok.end : 0, fails: runs.slice(0, i >= 0 ? i : runs.length).filter((x) => BAD.includes(x.state)).length } };
  } catch (e) { return { asked, state: { id, error: (e && e.status) || 0 } }; }
}
