// 每天清晨自動放給手機 App（app-live.yml 的「自動」）：這一次要不要放。
//   - App 用到的程式跟上次放出的（或剛收回的）一樣：不放
//   - 現在這份程式在網站上還沒跑滿 HOURS 小時：不放，等下一天
// 暫停自動放出的開關在管理員專區「手機 App 換新版」（web/push.js 的 liveAuto，關著就不會啟動這個流程）
// 用法：node tools/live-auto.mjs（要有完整的提交紀錄、GH_TOKEN；app-live 分支最後一個提交的說明用 LAST 給）
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
export const HOURS = 6;
// 會打包進 App 的檔；伺服器的程式（web/*.js）、建置產生的 app.js（每次建置版本都不同）不算
const PATHS = ["src", "web/*.ts", "web/badge3d", "web/public", ":!web/public/app.js", ":!web/public/og.*", "ios-app/prepare.mjs", "ios-app/live-need.json", "build.sh", "package-lock.json"];
/** head = 現在的提交；last = 上次放出（或收回）的是哪個提交，不知道就空的；runs = 部署成功的紀錄，新的在前 [{ sha, at }]；same(a, b) = 兩個提交 App 用到的程式一不一樣 */
export function decide({ head, last, runs, now, same }) {
  if (last && same(last, head)) return { go: false, why: "跟上次放出的一樣，不用再放" };
  let since = 0;
  for (const r of runs) { if (!same(r.sha, head)) break; since = r.at; }
  if (!since) return { go: false, why: "現在的程式還沒有部署到網站" };
  const h = (now - since) / 3600e3;
  return h < HOURS ? { go: false, why: `在網站上才跑了 ${h.toFixed(1)} 小時，還沒滿 ${HOURS} 小時` } : { go: true, why: `在網站上跑了 ${h.toFixed(1)} 小時` };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const git = (...a) => spawnSync("git", a, { encoding: "utf8" });
  const memo = {}, same = (a, b) => (memo[a] ??= a === b || git("diff", "--quiet", a, b, "--", ...PATHS).status === 0);
  const head = git("rev-parse", "HEAD").stdout.trim(), last = (/^原始碼 ([0-9a-f]{40})$/m.exec(process.env.LAST || "") || [])[1] || "";
  const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/actions/workflows/deploy-web.yml/runs?branch=main&status=success&per_page=100`, { headers: { accept: "application/vnd.github+json", "user-agent": "scheduler", authorization: `Bearer ${process.env.GH_TOKEN}` } });
  if (!r.ok) throw new Error("讀不到部署紀錄：HTTP " + r.status);
  const runs = ((await r.json()).workflow_runs || []).map((x) => ({ sha: x.head_sha, at: Date.parse(x.updated_at) }));
  const d = decide({ head, last, runs, now: Date.now(), same });
  console.log(d.go ? "要放：" : "這次不放：", d.why);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `go=${d.go ? "yes" : "no"}\n`);
}
