// 2027 元旦公告（使用者同意的一次性例外，發完就刪）：由「元旦公告」流程（.github/workflows/newyear-news.yml，手動執行）帶管理金鑰跑。
// check 只確認登入和內容、不發；send 等到台灣時間 9:00 才發。執行紀錄是公開的：不印台數。
const SITE = process.env.NEWS_SITE || "https://movietimetw.com", key = process.env.HUB_ADMIN_KEY || "", go = process.argv[2] === "send";
const AT = Date.parse("2027-01-01T09:00:00+08:00"), END = AT + 3 * 3600e3;
const NOTE = { title: "新年快樂！元旦打算做些什麼？", body: "不如就來看些電影吧！1 月片單「阿嬤講的話」挑了 20 部台語、客語、原住民族語和台灣手語的電影，找一部來看。", url: "/?tab=month", aud: "all", inapp: true };
if (key.length < 16) throw new Error("沒有管理金鑰（ADMIN_KEY）");
const post = async (path, body) => { const r = await fetch(`${SITE}/api/sync/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) }); return { status: r.status, data: await r.json().catch(() => ({})) }; };
if (go) {
  if (Date.now() > END) throw new Error("已經過了中午，不發");
  if (AT - Date.now() > 30 * 60e3) throw new Error("還太早：8:30 以後再啟動");
  const wait = AT - Date.now();
  if (wait > 0) { console.log(`等到 9:00（${Math.round(wait / 1000)} 秒）`); await new Promise((ok) => setTimeout(ok, wait)); }
}
const login = await post("admin-key", { key });
if (login.status !== 200 || !login.data.token) throw new Error(`管理金鑰登入沒有成功（${login.status}）`);
const token = login.data.token, bc = (x) => post("users", { token, body: { op: "broadcast", ...x } });
try {
  const l = await bc({ list: true });
  if (l.status !== 200) throw new Error(`讀不到公告列表（${l.status}）`);
  const sent = (l.data.log || []).some((x) => x.title === NOTE.title && x.at > AT - 12 * 3600e3);
  const live = l.data.notice;
  console.log(`發過了：${sent ? "是" : "否"}；上一則還在送：${l.data.job ? "是" : "否"}；首頁上現在有公告：${live ? "有" : "沒有"}`);
  if (sent) console.log("同一則已經發過，不再發");
  else {
    const r = await bc({ ...NOTE, ...(go ? { go: true } : {}) });
    if (r.status !== 200 || !r.data.ok) throw new Error(`沒有成功（${r.status}）${r.data.error || ""}`);
    if (go && r.data.night) throw new Error("伺服器說現在是夜間，會延後送");
    console.log(go ? "發出去了" : `只確認、沒有發；符合的裝置：${r.data.total ? "有" : "沒有"}；今天已經發過 ${r.data.today} 則`);
    if (go) {
      for (let i = 0; i < 20; i++) { await new Promise((ok) => setTimeout(ok, 3000)); const c = await bc({ list: true }), x = (c.data.log || []).find((y) => y.title === NOTE.title); if (x && x.done) { console.log(`送完了；首頁卡片：${c.data.notice?.title === NOTE.title ? "有放" : "沒放"}；打開：${x.url}`); break; } if (i === 19) console.log("一分鐘了還在分批送"); }
    }
  }
} finally { await post("logout", { token }).catch(() => null); }
