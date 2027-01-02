// 電影資料的每週備份（tools/backup-data.sh）：在本機的測試程式庫真的跑一次。正常、過期的會刪、讀不到、真的沒有分支、檔案太少。
// 也試 tools/publish-data.sh 會把停用的檔（notes.json）從 data 分支拿掉。不上網。執行：node test/backup-data.mjs
import { spawnSync } from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const ROOT = new URL("..", import.meta.url).pathname, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "backup-"));
let bad = 0, no = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(a)}\n    應該 ${JSON.stringify(b)}`}`); };
const env = { ...process.env, GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@t.invalid", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@t.invalid", GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null", BACKUP_DAY: "2027-01-04", BACKUP_WAIT: "0", DATA_BACKOFF: "0" };
const git = (cwd, ...a) => { const r = spawnSync("git", a, { cwd, env, encoding: "utf8" }); if (r.status) throw new Error(`git ${a.join(" ")}：${r.stderr}`); return r.stdout.trim(); };
/** 一個遠端（data 有 n 個檔、img 有 2 個）和一個工作用的程式庫；tags＝遠端原本就有的標籤 */
function repo({ data = 12, img = true, tags = [] } = {}) {
  const d = path.join(tmp, String(++no)), far = `${d}/far.git`, seed = `${d}/seed`, work = `${d}/work`;
  fs.mkdirSync(seed, { recursive: true });
  git(d, "init", "-q", "--bare", far); git(seed, "init", "-q", "-b", "main"); git(seed, "remote", "add", "origin", far);
  const put = (b, n) => { git(seed, "checkout", "-q", "--orphan", b); for (let i = 0; i < n; i++) fs.writeFileSync(`${seed}/${b}${i}.json`, `${b}${i}`); git(seed, "add", "-A"); git(seed, "commit", "-q", "-m", b); git(seed, "push", "-q", "origin", b); git(seed, "rm", "-rqf", "."); };
  put("main", 1); if (data) put("data", data); if (img) put("img", 2);
  for (const t of tags) git(seed, "push", "-q", "origin", `main:refs/tags/${t}`);
  git(d, "clone", "-q", "-b", "main", far, work);
  return { far, work };
}
const run = (r, more = {}) => { const x = spawnSync("bash", [`${ROOT}tools/backup-data.sh`], { cwd: r.work, env: { ...env, ...more }, encoding: "utf8", timeout: 60000 }); return { code: x.status, out: x.stdout + x.stderr }; };
const tags = (r) => git(r.far, "tag", "-l").split("\n").filter(Boolean);
const W = (d) => [`backup/weekly-${d}-data`, `backup/weekly-${d}-img`];

{
  const r = repo({ tags: [...W("2026-11-24"), ...W("2026-12-07"), ...W("2026-12-14"), ...W("2026-12-21"), ...W("2026-12-28"), "backup/monthly-2026-11-data", "backup/monthly-2026-11-img", "backup/monthly-2026-12-data", "v1.0", "backup/other"] });
  const x = run(r);
  eq("正常：成功", x.code, 0);
  eq("正常：每月的、滿 28 天的刪掉，最近 4 週和別的標籤留著", tags(r), ["backup/other", ...W("2026-12-14"), ...W("2026-12-21"), ...W("2026-12-28"), ...W("2027-01-04"), "v1.0"]);
  eq("正常：標籤就是分支當時的內容", [git(r.far, "rev-parse", "backup/weekly-2027-01-04-data"), git(r.far, "rev-parse", "backup/weekly-2027-01-04-img")], [git(r.far, "rev-parse", "data"), git(r.far, "rev-parse", "img")]);
  eq("同一天再跑一次也成功", run(r).code, 0);
}
{
  const old = W("2026-12-28"), r = repo({ tags: [...old, "backup/monthly-2026-11-data"] });
  git(r.work, "remote", "set-url", "origin", path.join(tmp, "nowhere.git"));
  const x = run(r);
  eq("連不上遠端：失敗，講清楚是讀不到", [x.code, /讀不到 data 分支/.test(x.out), /讀不到 img 分支/.test(x.out), /沒有 \w+ 分支，略過/.test(x.out)], [1, true, true, false]);
  eq("連不上遠端：原本的標籤都在", tags(r), ["backup/monthly-2026-11-data", ...old]);
}
{
  const r = repo({ data: 3, tags: W("2026-12-28") }), x = run(r);
  eq("data 只有 3 個檔：失敗", [x.code, /data 分支只有 3 個檔/.test(x.out)], [1, true]);
  eq("data 只有 3 個檔：img 照樣備份，data 舊的備份還在", tags(r), [...W("2026-12-28"), "backup/weekly-2027-01-04-img"]);
}
{
  // 只有 data 讀不到（第一次之後的請求都正常）：用假的 git 擋掉 data
  const r = repo(), bin = path.join(tmp, "bin"), real = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
  fs.mkdirSync(bin); fs.writeFileSync(`${bin}/git`, `#!/bin/sh\ncase "$*" in *refs/heads/data*) exit 128;; esac\nexec ${real} "$@"\n`, { mode: 0o755 });
  const x = run(r, { PATH: `${bin}:${process.env.PATH}` });
  eq("只有 data 讀不到：img 照樣備份，最後回報失敗", [x.code, tags(r)], [1, ["backup/weekly-2027-01-04-img"]]);
}
{
  const r = repo({ img: false }), x = run(r);
  eq("真的沒有 img 分支：略過，算成功", [x.code, /沒有 img 分支，略過/.test(x.out), tags(r)], [0, true, ["backup/weekly-2027-01-04-data"]]);
}
{
  // 以前的備份裡有 notes.json：只拿掉那一個檔，其他的內容、日期都不變；沒有的標籤不動
  const r = repo({ tags: W("2026-12-21") }), T = "backup/weekly-2026-12-28-data";
  git(r.work, "fetch", "-q", "origin", "data"); git(r.work, "checkout", "-q", "-B", "old", "FETCH_HEAD");
  fs.writeFileSync(`${r.work}/notes.json`, "貼文"); git(r.work, "add", "-A"); git(r.work, "commit", "-q", "-m", "x", "--date=2026-12-28T03:00:00+08:00"); git(r.work, "push", "-q", "origin", `old:refs/tags/${T}`);
  const old = git(r.far, "rev-parse", T), other = git(r.far, "rev-parse", W("2026-12-21")[0]), when = git(r.far, "log", "-1", "--format=%cI", T);
  git(r.work, "checkout", "-q", "main");
  const x = run(r), now = git(r.far, "rev-parse", T);
  eq("舊備份裡的 notes.json：只少這一個檔，日期照舊，不接到含貼文的舊版本", [x.code, git(r.far, "diff", "--name-status", old, now), git(r.far, "log", "-1", "--format=%cI", T), git(r.far, "rev-list", "--count", T)], [0, "D\tnotes.json", when, "1"]);
  eq("沒有 notes.json 的標籤不動；再跑一次不再重打", [git(r.far, "rev-parse", W("2026-12-21")[0]), run(r).code, git(r.far, "rev-parse", T)], [other, 0, now]);
}
// ── 停用的檔從 data 分支拿掉 ──
{
  const r = repo({ img: false }), stage = path.join(tmp, "stage"), f = (n, s) => { const p = path.join(tmp, n); fs.writeFileSync(p, s); return p; };
  const pub = (...a) => spawnSync("sh", [`${ROOT}tools/publish-data.sh`, ...a], { cwd: r.work, env: { ...env, DATA_STAGE: stage }, encoding: "utf8" });
  const files = () => git(r.far, "ls-tree", "--name-only", "data").split("\n");
  // 先放一份以前留下的 notes.json（直接寫進分支）
  git(r.work, "fetch", "-q", "origin", "data"); git(r.work, "checkout", "-q", "-B", "data", "FETCH_HEAD");
  fs.writeFileSync(`${r.work}/notes.json`, "{}"); git(r.work, "add", "-A"); git(r.work, "commit", "-q", "-m", "x"); git(r.work, "push", "-q", "origin", "data");
  const had = files().includes("notes.json");
  pub(f("a.json", "1"), "data0.json", "更新資料"); const x = pub("--flush");
  const v = JSON.parse(git(r.far, "show", "data:versions.json")).f;
  eq("發佈別的檔時，舊的 notes.json 一起拿掉，其他的檔都在", [had, x.status, files().includes("notes.json"), files().filter((n) => /^data\d/.test(n)).length, "notes.json" in v, git(r.far, "show", "data:data0.json")], [true, 0, false, 12, false, "1"]);
  eq("notes.json 不能再發佈", [pub(f("n.json", "{}"), "notes.json", "x").status, fs.existsSync(`${stage}/notes.json`)], [1, false]);
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} 項沒過` : "都通過");
process.exit(bad ? 1 : 0);
