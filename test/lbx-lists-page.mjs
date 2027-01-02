// 從 Letterboxd 匯入片單，實際點一遍：預設只有自己看得到、改公開、同名不勾、勾掉對錯的片、上限、伺服器擋介紹、滿了。用法：./build.sh 之後 node test/lbx-lists-page.mjs [截圖資料夾]
// 匯出檔是自己造的；資料讀正式網站的，帳號、片單、片名對照是假的
import fs from "node:fs";
import { launch, demo, open, settle } from "../tools/promo-shots.mjs";
import { listCsv, zip } from "./lbx-lists.mjs";
const site = "https://movietimetw.com", root = new URL("../web/site", import.meta.url).pathname, out = process.argv[2];
const b = await launch(), d = await demo(); let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(v ? "✓" : "✗", n, v ? "" : JSON.stringify(more)); };
const F = d.social.listFull.rainday1.films.slice(0, 5), EN = F.map((_, i) => `Film ${i}`), line = (i) => `${EN[i]},2020`;
const start = async (files, { w = 390, scheme = "light", noName = false, have = [], fail = {} } = {}) => {
  const sent = [], asked = [], net = { priv: 0, match: 0 }, bb = { newContext: async (o) => { const c = await b.newContext(o); await c.route((u) => u.origin === site && (u.pathname === "/" || u.pathname === "/app.js"), (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: root + (p === "/" ? "/index.html" : p) }); }); return c; } };
  const p = await open(bb, d, { site, url: "/", inn: true, set: { textTourSeen: true }, scale: out ? 2 : 1, w, h: 844, scheme });
  p.on("pageerror", (e) => ok("沒有錯誤", false, String(e)));
  await p.context().route((u) => /^\/api\/social\/(lists|list-save|list-priv|lbx-match|me)$/.test(u.pathname), (r) => {
    const op = new URL(r.request().url()).pathname.split("/").pop(), x = JSON.parse(r.request().postData());
    if (op === "me") return r.fulfill({ json: { ok: true, ...d.social.me, ...(noName ? { user: null } : {}) } });
    if (op === "lists") return r.fulfill({ json: { ok: true, self: true, max: 30, list: have.map((t, i) => ({ code: "old" + i, t, nf: 1, n: 0, up: 1, f: [] })) } });
    if (op === "list-priv" && fail.priv && !net.priv++) return r.abort();
    if (op === "list-priv") return r.fulfill({ json: { ok: true, pv: [F[1].k] } });
    if (op === "lbx-match" && fail.match) return r.fulfill({ status: 503, json: { error: "no tmdb" } });
    if (op === "lbx-match") { asked.push(...x.items); return r.fulfill({ json: { ok: true, list: x.items.map((it) => { const i = EN.indexOf(it.n); return i < 0 ? null : { zh: F[i].t, imdb: F[i].i || "", y: 2020 }; }).map((v, j) => (/^同名/.test(x.items[j].n) ? { zh: "查無此片甲", imdb: x.items[j].y === "1950" ? "tt9999999" : "", y: Number(x.items[j].y) } : v)) } }); }
    sent.push(x); const why = fail[x.t] && fail[x.t](x);
    return why ? r.fulfill({ status: 422, json: { error: why } }) : r.fulfill({ json: { ok: true, list: { code: "n", t: x.t, nf: x.films.length, n: 0, up: 1, films: x.films, by: {} } } });
  });
  p.sent = sent; p.asked = asked; await settle(p, 1200);
  await p.locator(".tabbar .tab", { hasText: "個人頁" }).click(); await settle(p, 900); await p.locator("[aria-label=設定],.bar button").last().click(); await settle(p, 900);
  await p.locator("#root .item", { hasText: "從 Letterboxd 匯入" }).first().click(); await p.locator(".lb-pick input").waitFor({ state: "attached" });
  await p.locator(".lb-pick input").setInputFiles({ name: "letterboxd.zip", mimeType: "application/zip", buffer: zip(files) });
  await p.locator(".bar-title", { hasText: "確認要匯入的" }).waitFor({ timeout: 30000 }); await settle(p, 500); return p;
};
const row = (p, t) => p.locator(".lb", { has: p.locator(".lb-top b", { hasText: new RegExp("^" + t + "$") }) }), onOf = (l) => l.locator(".lb-ck").getAttribute("aria-pressed").then((x) => x === "true");
const shot = async (p, n) => { if (!out) return; fs.mkdirSync(out, { recursive: true }); await p.screenshot({ path: `${out}/${n}.png` }); };
const wide = (p) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const files = {
  "lists/null-1.csv": listCsv("下雨天看的片", "慢慢看", [line(0), line(1), line(2), "查無此片,1999", line(0)], "2026-12-30"),
  "lists/a.csv": listCsv("名字很長很長很長很長的一份片單看看會不會換行或被切掉真的很長", "看 https://boxd.it/x", [line(3)], "2026-12-20"),
  "lists/b.csv": listCsv("重複的", "", [line(4)], "2026-12-10"), "lists/c.csv": listCsv("都對不到", "", ["查無此片,1999"], "2026-12-01"),
};
const runs = [];
for (const w of [390, 320]) for (const scheme of ["light", "dark"]) runs.push((async () => {
  const p = await start(files, { w, scheme, have: ["重複的"], fail: { "下雨天看的片": (x) => (x.x ? "no links" : "") } }), A = row(p, "下雨天看的片"), at = `${w} ${scheme}：`;
  ok(at + "同一部片只問一次", p.asked.length === 6, p.asked);
  ok(at + "有對到的勾好，同名、都對不到的不勾", (await onOf(A)) && (await p.locator(".lb-ck[aria-pressed=true]").count()) === 2 && !(await onOf(row(p, "重複的"))) && !(await onOf(row(p, "都對不到"))));
  ok(at + "預設只有自己看得到", (await p.locator(".lb-seg button.on").allInnerTexts()).every((t) => t === "只有自己看得到"));
  ok(at + "幾部、幾部對不到", (await A.locator(".lb-sub").first().innerText()) === "3 部・1 部對不到片名", await A.innerText());
  ok(at + "有連結的介紹寫明不帶", (await p.locator(".lb").nth(1).innerText()).includes("介紹裡有連結，不會帶進來。"));
  await shot(p, `list-${w}-${scheme}`);
  await A.getByText("公開", { exact: true }).click(); await p.waitForTimeout(300); ok(at + "改公開：說有私人的片", (await A.innerText()).includes("有 1 部你設成只有自己看得到，會出現在片單。"), await A.innerText());
  await A.getByText("看有哪些片").click(); await A.locator(".lb-films button").nth(2).click(); await p.waitForTimeout(300); ok(at + "勾掉一部：部數跟著變、列出對不到的", (await A.locator(".lb-sub").first().innerText()).startsWith("2 部") && (await A.innerText()).includes("查無此片（1999）"), await A.innerText());
  ok(at + "沒有橫向超出", (await wide(p)) <= 0, await wide(p)); await shot(p, `open-${w}-${scheme}`);
  await row(p, "都對不到").locator(".lb-ck").click(); await p.waitForTimeout(300); ok(at + "沒有片的勾不起來", !(await onOf(row(p, "都對不到"))));
  ok(at + "按鈕寫幾份", (await p.locator(".nt-form .btn").last().innerText()) === "匯入 2 份片單", await p.locator(".nt-form .btn").last().innerText());
  await p.locator(".bar-save").click(); await p.locator(".bar-title", { hasText: "匯入完成" }).waitFor(); await settle(p, 500);
  const s = p.sent; ok(at + "送出三次：最新的最後建，介紹被擋就拿掉再試", s.length === 3 && !s[0].x && s[0].priv === 1 && s[1].x === "慢慢看" && s[2].x === "" && s[2].priv === 0 && s[2].films.map((f) => f.k).join() === [F[0].k, F[1].k].join(), s);
  const t = await p.locator(".page").last().innerText(); ok(at + "結果", t.includes("建立片單\n2 份") && t.includes("「下雨天看的片」有建立，但介紹裡有連結") && t.includes("看我的片單"), t); await shot(p, `done-${w}-${scheme}`);
  await p.context().close();
})());
await Promise.all(runs.splice(0, 2)); await Promise.all(runs.splice(0));
const many = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`lists/${i}.csv`, listCsv(`第${i}份`, "", [line(i % 5)], `2026-12-${String(28 - i).padStart(2, "0")}`)]));
await Promise.all([(async () => {
  const p = await start(many, { fail: { 第8份: () => "too many" } }); ok("一次最多勾 10 份", (await p.locator(".lb-ck[aria-pressed=true]").count()) === 10);
  await row(p, "第11份").locator(".lb-ck").click(); await p.locator(".toast").waitFor(); ok("第 11 份：說上限", (await p.locator(".toast").innerText()).includes("一天最多新增 10 份") && !(await onOf(row(p, "第11份"))));
  await p.locator(".bar-save").click(); await p.locator(".bar-title", { hasText: "匯入完成" }).waitFor(); await settle(p, 400);
  const t = await p.locator(".page").last().innerText(); ok("今天滿了就停，其他寫明沒建立", p.sent.length === 2 && t.includes("建立片單\n1 份") && (t.match(/沒有建立：今天新增的片單滿了/g) || []).length === 9, t); await p.context().close();
})(), (async () => {
  const p = await start(files, { noName: true }); ok("沒有暱稱：都不勾、說要先取暱稱", !(await p.locator(".lb-ck[aria-pressed=true]").count()) && (await p.locator(".page").last().innerText()).includes("先到個人頁取好暱稱")); await p.context().close();
  const q = await start(files, { have: Array.from({ length: 29 }, (_, i) => "舊的" + i) }); ok("只剩一份的空位：只勾一份", (await q.locator(".lb-ck[aria-pressed=true]").count()) === 1); await q.context().close();
  const s = await start({ "lists/a.csv": listCsv("同名的", "", ["同名,1950", "同名,2018", line(1)]) }, { fail: { priv: 1 } }), A = row(s, "同名的");
  ok("同名不同年、分不出來的：列出來，不默默不見", (await A.innerText()).includes("2 部・1 部對不到片名"), await A.innerText());
  await A.getByText("公開", { exact: true }).click(); await s.locator(".toast").waitFor(); ok("查不到有沒有私人的片：不改成公開", (await A.locator(".lb-seg button.on").innerText()) === "只有自己看得到");
  await A.getByText("公開", { exact: true }).click(); await s.waitForTimeout(600); ok("再按一次查到了：改公開、有提醒", (await A.innerText()).includes("有 1 部你設成只有自己看得到"), await A.innerText()); await s.context().close();
  const u = await start(files, { fail: { match: 1 } }); ok("對照失敗：說幾份片單沒匯入", (await u.locator(".page").last().innerText()).includes("檔案裡的 4 份片單還沒對完片名"), await u.locator(".page").last().innerText()); await u.context().close();
})()]);
await b.close(); console.log(bad ? `${bad} 項沒過` : "都通過"); process.exit(bad ? 1 : 0);
