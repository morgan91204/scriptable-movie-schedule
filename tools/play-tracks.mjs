// 這一次要送到 Google Play 的哪些測試軌（android.yml 的 play）。
//   - wip/ 分支：只送內部測試
//   - main：內部測試＋封閉測試；但內部測試上還放著 wip/ 分支的測試版（還沒合併進 main）時只送封閉測試，不把測試版蓋掉
// 加入內部測試的人只拿得到內部測試那一版（Google 的規則），所以封閉測試的版本號比較大也不會換掉測試版。
// 查不到內部測試上是什麼時當作有測試版：少送一次之後補得回來，蓋掉了就要重新建一版。
// 用法：node tools/play-tracks.mjs（REF、BOTH=true 一起換掉測試版、J＝Play 服務帳戶、GH_TOKEN、GITHUB_REPOSITORY）
import crypto from "node:crypto";
import fs from "node:fs";
import { pathToFileURL } from "node:url";

/** test = 內部測試上那一版是從哪個 wip/ 分支建的，而且還沒合併；不是測試版就空的；null = 查不到 */
export function decide({ ref, both, test }) {
  if (ref.startsWith("refs/heads/wip/")) return { tracks: "internal", why: "wip/ 分支：只送內部測試" };
  if (ref !== "refs/heads/main") throw new Error("只有 main 和 wip/ 分支可以送：" + ref);
  if (both) return { tracks: "internal,alpha", why: "指定兩個測試軌都換成這一版" };
  if (test === null) return { tracks: "alpha", why: "查不到內部測試上是哪一版：先只送封閉測試" };
  if (test) return { tracks: "alpha", why: `內部測試上是 ${test} 的測試版，還沒合併進 main：只送封閉測試，不蓋掉它` };
  return { tracks: "internal,alpha", why: "內部測試＋封閉測試" };
}
/** 內部測試上的版本代碼（＝android.yml 的執行編號）是不是還沒合併的測試版。find(編號) = 那一次執行 { branch, sha }；merged(sha) = 合併進 main 了沒 */
export async function testOn(codes, find, merged) {
  if (!codes.length) return "";
  const run = await find(Math.max(...codes));
  if (!run) return null;
  return run.branch.startsWith("wip/") && !(await merged(run.sha)) ? run.branch : "";
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { REF = "", BOTH = "", J = "", GH_TOKEN = "", GITHUB_REPOSITORY = "" } = process.env;
  const json = async (u, o = {}) => { const r = await fetch(u, { ...o, signal: AbortSignal.timeout(30e3) }); if (!r.ok) throw new Error(`${new URL(u).pathname}：HTTP ${r.status}`); return r.json(); };
  const gh = (p) => json(`https://api.github.com/repos/${GITHUB_REPOSITORY}/${p}`, { headers: { accept: "application/vnd.github+json", "user-agent": "scheduler", authorization: `Bearer ${GH_TOKEN}` } });
  const onInternal = async () => {
    const sa = JSON.parse(J), now = Math.floor(Date.now() / 1000), part = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const head = part({ alg: "RS256", typ: "JWT" }) + "." + part({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/androidpublisher", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 600 });
    const { access_token } = await json("https://oauth2.googleapis.com/token", { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + crypto.sign("RSA-SHA256", Buffer.from(head), sa.private_key).toString("base64url") }) });
    const { releases = [] } = await json("https://androidpublisher.googleapis.com/androidpublisher/v3/applications/com.movietimetw.app/tracks/internal/releases", { headers: { authorization: `Bearer ${access_token}` } });
    return releases.flatMap((r) => (r.activeArtifacts || []).map((a) => Number(a.versionCode))).filter(Boolean);
  };
  const find = async (n) => {
    for (let page = 1; page <= 10; page++) {
      const { workflow_runs: l = [] } = await gh(`actions/workflows/android.yml/runs?per_page=100&page=${page}`);
      const r = l.find((x) => x.run_number === n);
      if (r) return { branch: r.head_branch || "", sha: r.head_sha };
      if (!l.length || l.at(-1).run_number < n) return null;
    }
    return null;
  };
  const merged = async (sha) => ["behind", "identical"].includes((await gh(`compare/main...${sha}?per_page=1`)).status);
  let test = "";
  if (REF === "refs/heads/main" && BOTH !== "true") {
    try { const codes = await onInternal(); console.log("內部測試上的版本代碼：" + (codes.join("、") || "沒有")); test = await testOn(codes, find, merged); }
    catch (e) { console.log("::warning::" + e.message); test = null; }
  }
  const d = decide({ ref: REF, both: BOTH === "true", test });
  console.log(`::notice::送到 ${d.tracks}（${d.why}）`);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `tracks=${d.tracks}\n`);
}
