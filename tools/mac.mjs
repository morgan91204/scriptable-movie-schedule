// 站長的 Mac Mini 讀的官網場次（秀泰、新光、威秀擋雲端機房，住家網路的一般 Safari 讀得到；Mac 端程式在 tools/mac/）。
// Mac 每 2 小時把原始內容傳到網頁伺服器（web/push.js 的 handleMac），這裡用金鑰 MAC_KEY 拿回來：
//   node tools/mac.mjs fetch <資料夾>            下載各來源（6 小時內的才算數）：st.json（秀泰）、sk-<影城>.html（新光）、vs-<影城>.html（威秀），
//                                                 讀到的時間寫在 <來源>.at；沒有金鑰或伺服器讀不到就什麼都不做
//   node tools/mac.mjs stale <showtimes.json>     秀泰官網資料超過 26 小時沒更新：把秀泰的影城拿掉（App 照舊只用場次通），不要讓舊場次一直留著
import fs from "node:fs";
import zlib from "node:zlib";

const API = process.env.MAC_API || "https://app.twmovietime.workers.dev/api/mac";
const FRESH = 6 * 3600e3, ST_STALE = 26 * 3600e3;
const [cmd, a1] = process.argv.slice(2);
const read = (p) => { try { return JSON.parse(fs.readFileSync(p, "utf8")); } catch (_) { return null; } };

if (cmd === "fetch") {
  const key = process.env.MAC_KEY || "";
  if (!key) { console.log("Mac Mini：沒有金鑰（MAC_KEY），略過"); process.exit(0); }
  fs.mkdirSync(a1, { recursive: true });
  const H = { authorization: `Bearer ${key}`, "user-agent": "pianke-data" };
  let idx;
  try {
    const r = await fetch(`${API}/index`, { headers: H, signal: AbortSignal.timeout(30000) });
    if (r.status !== 200) { console.log(`Mac Mini：伺服器回應 ${r.status}，略過`); process.exit(0); }
    idx = await r.json();
  } catch (e) { console.log(`Mac Mini：讀不到伺服器（${e.message}），略過`); process.exit(0); }
  const got = [], old = [];
  for (const [src, v] of Object.entries(idx || {})) {
    if (!/^(st|sk-\d+|vs-m?\d+)$/.test(src)) continue;
    if (Date.now() - (Number(v.at) || 0) > FRESH) { old.push(src); continue; }
    try {
      const r = await fetch(`${API}/get/${src}`, { headers: H, signal: AbortSignal.timeout(60000) });
      if (r.status !== 200) continue;
      const body = zlib.gunzipSync(Buffer.from(await r.arrayBuffer()));
      fs.writeFileSync(`${a1}/${src}${src === "st" ? ".json" : ".html"}`, body);
      fs.writeFileSync(`${a1}/${src}.at`, String(Number(r.headers.get("x-at")) || v.at));
      got.push(src);
    } catch (_) {}
  }
  const at = Math.max(0, ...Object.values(idx || {}).map((v) => Number(v.at) || 0));
  console.log(`Mac Mini：最後一次上傳 ${at ? new Date(at + 8 * 3600e3).toISOString().slice(5, 16).replace("T", " ") : "沒有"}；拿到 ${got.length} 份（${got.join("、")}）${old.length ? `；太舊不用 ${old.length} 份` : ""}`);
} else if (cmd === "stale") {
  const d = read(a1);
  if (!d || typeof d.cinemas !== "object") process.exit(0);
  const at = Number(d.stAt || d.updated) || 0;
  if (Date.now() - at <= ST_STALE) process.exit(0);
  const ids = Object.keys(d.cinemas).filter((id) => /^showtimes-/.test(id));
  for (const id of ids) delete d.cinemas[id];
  fs.writeFileSync(a1, JSON.stringify(d) + "\n");
  console.log(`秀泰官網場次已經 ${Math.round((Date.now() - at) / 3600e3)} 小時沒更新：拿掉 ${ids.length} 間，App 照舊用場次通`);
} else {
  console.log("用法：node tools/mac.mjs fetch <資料夾> | stale <showtimes.json>");
  process.exit(1);
}
