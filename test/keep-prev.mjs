// 場次通連不上（503、斷線）時：資料流程沿用上一份、後面照常做、最後整輪失敗。
// 真的跑 tools/keep-prev.sh 和 tools/meta.mjs、at.mjs、tw.mjs、notify.mjs；每個網站都是假的，不上網。執行：node test/keep-prev.mjs
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const ROOT = new URL("..", import.meta.url).pathname, tmp = fs.mkdtempSync(path.join(os.tmpdir(), "keep-"));
let bad = 0;
const eq = (n, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); if (!ok) bad++; console.log(`${ok ? "✓" : "✗"} ${n}${ok ? "" : `\n    得到 ${JSON.stringify(a)}\n    應該 ${JSON.stringify(b)}`}`); };
const tpe = (n) => new Date(Date.now() + 8 * 3600e3 + n * 864e5).toISOString().slice(0, 10), D = [0, 1, 2, 3].map(tpe);

// ── 包裝指令本身 ──
{
  const d = path.join(tmp, "sh"); fs.mkdirSync(d);
  const f = (n, s) => { if (s !== undefined) fs.writeFileSync(`${d}/${n}`, s); return `${d}/${n}`; }, get = (n) => { try { return fs.readFileSync(f(n), "utf8"); } catch (_) { return null; } };
  const sh = (...a) => spawnSync("sh", [`${ROOT}tools/keep-prev.sh`, ...a], { env: { ...process.env, RUNNER_TEMP: d }, encoding: "utf8" }).status;
  f("old", '{"v":"上一份"}');
  eq("成功：不動輸出，檢查通過", [sh("甲", `${f("old")}:${f("a")}`, "--", "sh", "-c", `echo '{"v":1}' > "${f("a")}"`), get("a"), sh("--check")], [0, '{"v":1}\n', 0]);
  eq("失敗、沒寫檔：用上一份，這一步算成功", [sh("乙", `${f("old")}:${f("b")}`, "--", "false"), get("b")], [0, get("old")]);
  eq("失敗、寫到一半：換成上一份", [sh("乙", `${f("old")}:${f("c")}`, "--", "sh", "-c", `printf '{"v":' > "${f("c")}"; exit 1`), get("c")], [0, get("old")]);
  eq("失敗、但已經寫好一份完整的：留著新的", [sh("乙", `${f("old")}:${f("e")}`, "--", "sh", "-c", `echo '{"v":2}' > "${f("e")}"; exit 1`), get("e")], [0, '{"v":2}\n']);
  eq("失敗、沒有上一份：不留檔", [sh("乙", `${f("none")}:${f("g")}`, "--", "false"), get("g")], [0, null]);
  eq("有失敗過：最後的檢查讓整輪失敗", sh("--check"), 1);
}
// ── meta.yml：三步都包著，檢查放在最後、前面失敗也會跑 ──
{
  const yml = fs.readFileSync(`${ROOT}.github/workflows/meta.yml`, "utf8"), runs = yml.split("\n").filter((l) => /node tools\/(meta|at|tw)\.mjs/.test(l));
  eq("meta.yml：用到場次通的三步都有 keep-prev.sh", runs.map((l) => /tools\/keep-prev\.sh \S+ .* -- node tools\//.test(l)), [true, true, true]);
  eq("meta.yml：最後一步是檢查", /if: always\(\)\n\s+run: tools\/keep-prev\.sh --check\s*$/.test(yml), true);
}

// ── 真的程式 ──
fs.writeFileSync(`${tmp}/stub.mjs`, `const mode=process.env.TWMODE,D=${JSON.stringify(D)},ids=Array.from({length:40},(_,i)=>"showtimes-t"+i);let n=0;
process.on("exit",()=>console.log("場次通請求 "+n));
globalThis.fetch=async(u)=>{u=String(u);const R=(b,s=200)=>new Response(b,{status:s});
if(/twshowtimes\\.com/.test(u)){n++;
 if(mode==="503")return R("x",503);if(mode==="down")throw new TypeError("fetch failed");
 if(/\\/cinemas\\/$/.test(u))return R("<html><body><h2>台北市</h2>"+ids.map(i=>'<a href="/cinemas/'+i+'/"><h3>'+i+'</h3><p>中山區</p></a>').join("")+"</body></html>");
 if(mode==="half")throw new TypeError("fetch failed");
 const m=/cinemas\\/([^/]+)\\/(\\d{4}-\\d\\d-\\d\\d)\\/$/.exec(u);if(!m)return R("x",503);
 return R('<html><body><h1>'+m[1]+'</h1><h2>'+m[2]+' 片單</h2>'+D.map(d=>'<a href="/cinemas/'+m[1]+'/'+d+'/">x</a>').join("")+'<div class="card"><div class="card-title">甲</div><div class="flex flex-wrap items-center gap-2"><span>數位</span><span class="font-mono">23:00</span></div></div></body></html>');}
if(/data\\/tw-movies\\.json/.test(u))return R(JSON.stringify({updated:Date.now(),list:Array.from({length:30},(_,i)=>({title:"片"+"甲乙丙丁戊己庚辛壬癸"[i%10]+i,slug:"s"+i,cinemaCount:5,runtime:100})),heads:{}}));
throw new TypeError("no network: "+u);};`);
const run = (tool, mode, args, env = {}) => new Promise((done) => {
  const p = spawn(process.execPath, ["--import", `${tmp}/stub.mjs`, `${ROOT}tools/${tool}.mjs`, ...args], { env: { ...process.env, TWMODE: mode, TMDB_TOKEN: "", MAC_DIR: "", MAC_KEY: "", TW_CINEMAS: "", HTTPS_PROXY: "http://127.0.0.1:9", https_proxy: "http://127.0.0.1:9", ...env }, timeout: 60e3 });
  let out = ""; p.stdout.on("data", (x) => (out += x)); p.stderr.on("data", (x) => (out += x)); p.on("close", (code) => done({ code, out }));
});
const J = (n, x) => { fs.writeFileSync(`${tmp}/${n}`, JSON.stringify(x)); return `${tmp}/${n}`; }, has = (n) => fs.existsSync(`${tmp}/${n}`), rd = (n) => JSON.parse(fs.readFileSync(`${tmp}/${n}`, "utf8"));
const near = J("pn.json", { updated: Date.now() - 3600e3, days: {} }), P = (m, n) => `${tmp}/${m}-${n}`;
const tw = (m) => run("tw", m, [near, `${tmp}/none`, P(m, "near"), P(m, "far"), `${tmp}/none`, P(m, "off"), P(m, "movies"), P(m, "cinemas")]);
const modes = ["503", "down"], got = {};
await Promise.all([
  ...modes.flatMap((m) => [
    run("meta", m, [`${tmp}/none`, P(m, "meta")]).then((r) => (got["meta" + m] = r)),
    run("at", m, [`${tmp}/none`, P(m, "at")]).then((r) => (got["at" + m] = r)),
    tw(m).then((r) => (got["tw" + m] = r)),
  ]), tw("half").then((r) => (got.half = r)), tw("ok").then((r) => (got.ok = r)),
]);
for (const m of modes) {
  eq(`${m}：meta.mjs、at.mjs 失敗，不寫檔`, [got["meta" + m].code, has(`${m}-meta`), got["at" + m].code, has(`${m}-at`)], [1, false, 1, false]);
  eq(`${m}：tw.mjs 場次、片單、影城清單都不寫，結束代碼 1，但有去讀官網來源`, [got["tw" + m].code, ...["near", "far", "movies", "cinemas"].map((n) => has(`${m}-${n}`)), /官網來源/.test(got["tw" + m].out)], [1, false, false, false, false, true]);
}
eq("清單讀得到、場次全部斷線：不寫場次、不一間一間等，結束代碼 1", [got.half.code, has("half-near"), has("half-far"), Number(/場次通請求 (\d+)/.exec(got.half.out)[1]) < 30], [1, false, false, true]);
eq("正常：場次和影城清單都寫，結束代碼 0", [got.ok.code, Object.keys(rd("ok-near").days).length, rd("ok-cinemas").list.length, has("ok-far")], [0, 40, 40, true]);

// ── 通知資料：場次通斷線時用上一份影城清單；連清單都沒有就不寫 ──
const note = (n, env) => run("notify", "down", [`${tmp}/none`, `${tmp}/none`, `${tmp}/${n}`, `${tmp}/ok-near`], env);
const [a, b] = await Promise.all([note("n1", { TW_CINEMAS: `${tmp}/ok-cinemas` }), note("n2")]);
eq("notify.mjs：用上一份影城清單照常寫", [a.code, has("n1"), /明細這次沒有/.test(a.out)], [0, true, false]);
eq("notify.mjs：沒有清單就不寫，不蓋掉上一份", [b.code, has("n2")], [0, false]);
if (bad) for (const k of Object.keys(got)) console.log(`── ${k} ──\n${got[k].out.slice(-600)}`);
if (bad) console.log(a.out.slice(-800), b.out.slice(-800));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} 項沒過` : "都通過");
process.exit(bad ? 1 : 0);
