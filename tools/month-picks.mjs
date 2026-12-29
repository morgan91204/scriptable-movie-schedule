// 人工挑的每月片單（tools/ama.json）→ 發佈用的 theme-<代號>.json。給 tools/month.mjs 用，測試在 test/month.mjs
/** t 編號、k 片名鍵、f 要列出來的每一部。只放站長核對過語言來源的（ok 有日期） */
export function picksOf(list, keyOf) {
  const f = list.filter((x) => x.ok).map((x) => ({ t: x.t, k: x.k || keyOf(x.n) + (x.dup ? `〔${x.y}〕` : ""), n: x.n, y: x.y, l: x.l, s: x.s, ...(x.w ? { w: x.w } : {}), ...(x.v ? { v: x.v } : {}) }));
  return { t: f.map((x) => x.t), k: [...new Set(f.map((x) => x.k))].sort(), f };
}
/** 開始之後只加不刪：已經發佈的片有一部不見了（拿到徽章的人會被收回），就沿用發佈的那一份 */
export const keepOld = (old, next, started) => !!(started && old && Array.isArray(old.t) && old.t.some((t) => !next.t.includes(t)));
