// 以前刪掉的帳號留下的意見回饋：先列筆數，確認後才刪。只印筆數（執行紀錄是公開的），不印內容和代號。
// 由「清理已刪除帳號的意見回饋」（.github/workflows/fb-gone.yml，手動執行）帶管理金鑰跑。用法：HUB_ADMIN_KEY=… node tools/fb-gone.mjs [delete]
const SITE = process.env.FB_SITE || "https://movietimetw.com", key = process.env.HUB_ADMIN_KEY || "", go = process.argv[2] === "delete";
if (key.length < 16) throw new Error("沒有管理金鑰（ADMIN_KEY）");
const post = async (path, body) => { const r = await fetch(`${SITE}/api/sync/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) }); return { status: r.status, data: await r.json().catch(() => ({})) }; };
const login = await post("admin-key", { key });
if (login.status !== 200 || !login.data.token) throw new Error(`管理金鑰登入沒有成功（${login.status}）`);
const token = login.data.token;
try {
  const { status, data: d } = await post("fb", { token, body: { op: "gone", go } });
  if (status !== 200 || typeof d.gone !== "number") throw new Error(`沒有成功（${status}）：網頁版伺服器可能還是舊版`);
  console.log(`帳號已經刪掉、回饋還在的：${d.gone} 則（${d.accounts} 個帳號）${go ? `，這次刪掉 ${d.deleted} 則` : "，這次只算、沒有刪"}`);
  console.log(`帳號還在、但不在它清單裡的：${d.back} 則（可能是刪掉後又回來的，只列出、不刪）`);
} finally { await post("logout", { token }).catch(() => null); }
