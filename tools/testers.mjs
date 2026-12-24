// iPhone 測試群組（TestFlight「朋友測試」）總共幾個人：問 Apple 一次，把數字交給網頁伺服器，管理員專區「用量」看得到（使用者要的，2026-12-24）。
// 只送 GET、只要人數和狀態，不要名字和 email；這個程式庫是公開的，數字不可以印在紀錄裡。
// 用法：node tools/testers.mjs [--check]    --check 只確認查得到，不送出
// 需要 ASC_KEY_ID、ASC_ISSUER_ID、ASC_KEY_P8（上傳 App 的那一把）；送出另外要 MAC_KEY
import { createPrivateKey, sign } from "node:crypto";

const E = process.env, check = process.argv.includes("--check"), API = "https://api.appstoreconnect.apple.com/v1/";
const off = (why) => { console.log("測試人數：" + why); process.exit(check ? 1 : 0); };
if (!E.ASC_KEY_ID || !E.ASC_ISSUER_ID || !E.ASC_KEY_P8 || (!check && !E.MAC_KEY)) off("沒有金鑰，略過");

/** 把每個人的狀態數成人數：{ n: 總數, by: { 狀態: 幾人 } } */
const count = (list) => { const by = {}; for (const t of list) { const s = String((t.attributes || {}).state || "").replace(/[^A-Z_]/g, "").slice(0, 24) || "UNKNOWN"; by[s] = (by[s] || 0) + 1; } return { n: list.length, by }; };
try {
  const b64 = (x) => Buffer.from(x).toString("base64url"), now = Math.floor(Date.now() / 1000);
  const head = b64(JSON.stringify({ alg: "ES256", kid: E.ASC_KEY_ID.trim(), typ: "JWT" })) + "." + b64(JSON.stringify({ iss: E.ASC_ISSUER_ID.trim(), iat: now, exp: now + 300, aud: "appstoreconnect-v1" }));
  const token = head + "." + sign("sha256", Buffer.from(head), { key: createPrivateKey(E.ASC_KEY_P8.trim() + "\n"), dsaEncoding: "ieee-p1363" }).toString("base64url");
  const get = async (url) => {
    const r = await fetch(url, { headers: { authorization: "Bearer " + token }, signal: AbortSignal.timeout(30000) });
    if (r.status !== 200) throw new Error(`Apple 回應 ${r.status}`);
    return r.json();
  };
  const app = (await get(API + "apps?filter[bundleId]=com.movietimetw.app&fields[apps]=bundleId")).data[0].id;
  const group = (await get(API + `apps/${app}/betaGroups?fields[betaGroups]=name`)).data.find((g) => g.attributes.name === "朋友測試");
  if (!group) off("找不到測試群組");
  const list = [];
  let next = API + `betaGroups/${group.id}/betaTesters?limit=200&fields[betaTesters]=state`;
  for (let i = 0; next && i < 60; i++) { const p = await get(next); list.push(...p.data); next = (p.links || {}).next || ""; if (next && !next.startsWith(API)) throw new Error("下一頁的網址不對"); }
  if (next) throw new Error("人太多，沒有讀完");
  const out = count(list);
  if (check) { console.log(`測試人數：查得到（狀態有 ${Object.keys(out.by).sort().join("、") || "沒有"}）`); process.exit(0); }
  const r = await fetch("https://movietimetw.com/api/mac/testers", { method: "POST", headers: { authorization: "Bearer " + E.MAC_KEY, "content-type": "application/json" }, body: JSON.stringify(out), signal: AbortSignal.timeout(30000) });
  console.log(`測試人數：伺服器回應 ${r.status}`);
} catch (e) { off("這次略過（" + (e.message || e) + "）"); }
