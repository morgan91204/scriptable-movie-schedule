// 即將上映的資料分兩份檔：第一次切換從舊檔接手、之後接回來都不少東西。不上網。node test/upcoming-src.mjs
import { splitUp, joinUp } from "../tools/upcoming-src.mjs";
let bad = 0;
const ok = (n, v, more = "") => { if (!v) bad++; console.log(`${v ? "✓" : "✗"} ${n}${v ? "" : "：" + JSON.stringify(more)}`); };
const url = (c) => `https://www.atmovies.com.tw/movie/${c}/`;
const old = { at: 5, source: "開眼電影網", films: [{ title: "甲", release: "2027-02-01", url: url("fa1112345678"), en: "A" }, { title: "乙", release: "2027-02-02", url: url("faen12345678"), en: "" }], recent: [{ title: "丙", release: "2027-01-01" }],
  tmdb: { faen12345678: { tt: "tt2345678", y: 2026, en: "乙原名", o: "簡介", at: 3, v: 5 }, fbbb87654321: { o: "查過沒有", at: 4 } }, dates: { faen12345678: { d: "2027-02-02", at: 1 } }, atIntro: { faen12345678: { t: "文案", at: 1 } }, extra: { fccc11112222: { title: "丁", release: "2027-03-01" } }, more: [{ title: "戊", tm: 9 }], tw: { 9: "2027-03-02" }, moreAt: 2 };
const { app, src } = splitUp(old);
ok("App 那一份只留要用的", !app.dates && !app.atIntro && !app.extra && JSON.stringify(app.tmdb) === '{"faen12345678":{"tt":"tt2345678","y":2026,"en":"乙原名"}}', app);
ok("片單、補的片、上映日照樣在", ["films", "recent", "more", "tw", "moreAt", "at", "source"].every((k) => JSON.stringify(app[k]) === JSON.stringify(old[k])));
const sort = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
ok("兩份接回來跟原本一樣", sort(joinUp(app, src)) === sort(old));
ok("第一次切換：還沒有另一份，從舊檔接手", joinUp(old, null) === old);
ok("另一份不見了：只剩編號的不當成查過", JSON.stringify(joinUp(app, null).tmdb) === "{}" && joinUp(app, null).films.length === 2 && !joinUp(app, null).dates);
ok("什麼都沒有", joinUp(null, null) === null);
console.log(bad ? `${bad} 項不對` : "全部通過"); process.exit(bad ? 1 : 0);
