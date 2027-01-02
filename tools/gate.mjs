// 部署前一定跑的測試（deploy-web.yml）：沒過就不部署。node tools/gate.mjs
// 只放不連網、不開瀏覽器、跟今天日期無關的，免得無故擋住部署；一支失敗會再跑一次，兩次都沒過才算。
// 其他測試（畫面、手機 App、會連網的）改到那一塊時自己跑。
import { spawn } from "node:child_process";
import os from "node:os";
const TESTS = `abuse admin-notes at-title audit backup-data badge base-poster body-cap box-facets box-release catchup deck ev-push fav-id fav-same fb-limit fcm feed fest-abroad fest-log fest-poster film-catch find-film headers
  flow-alert ids invite keep-prev late late-data lbx-lists lbx-match listing lists fav-name live-auto mac-alert meet mono month news notes-backup official only-at people-push people pick-now pick play-tracks privacy qr-login quick quick-run quick-fav ratings
  read-retry report-review rerun same-film schema search-alts short-lines show-ev show-review stub-review soon-day spare streams sync-join this-year tmdb-fresh trailer tv tv-app upcoming-src usage week-rail wipe-push wmw-year`.split(/\s+/);

const run = (t) => new Promise((done) => {
  const p = spawn(process.execPath, [`test/${t}.mjs`], { cwd: new URL("..", import.meta.url).pathname, timeout: 60e3 });
  let out = ""; p.stdout.on("data", (x) => (out += x)); p.stderr.on("data", (x) => (out += x));
  p.on("close", (code) => done({ ok: code === 0, out })); p.on("error", (e) => done({ ok: false, out: String(e) }));
});
const bad = [], queue = [...TESTS];
await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism()) }, async () => {
  for (let t; (t = queue.shift()); ) {
    let r = await run(t);
    if (!r.ok) { console.log(`${t}：第一次沒過，再跑一次`); r = await run(t); }
    if (!r.ok) { bad.push(t); console.log(`✗ ${t}\n${r.out.split("\n").filter((l) => l && !l.startsWith("✓")).slice(0, 20).join("\n")}`); }
  }
}));
console.log(bad.length ? `${bad.length} 支沒過：${bad.join("、")}` : `${TESTS.length} 支都通過`);
process.exit(bad.length ? 1 : 0);
