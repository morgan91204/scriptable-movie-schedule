// 依電影找場次：電影清單 → 電影頁 → 影城 → 場次 → 加入行事曆。
// 不寫死片名和日期（會跟著上映的片變）：點本週票房第一名、清單上第一間有場次的影城
import { tap, dump, waitFor, saved, closeUI } from "./mock.mjs";
const driver = (async () => {
  await tap(/依電影找場次/);
  await tap(/^1\S/); // 本週票房第一名
  await waitFor(/威秀/);
  await dump("電影頁");
  await tap(/^\d+\/\d+(明天|[一二三四五六日])$/); // 明天（今天晚上跑的話，今天的場次可能都過了）
  await waitFor(/^\d\d:\d\d$/);
  await dump("明天");
  await tap(/^\d\d:\d\d$/);
  await dump("確認");
  await tap(/加入行事曆/);
  closeUI();
})().catch((e) => { console.error("❌", e.message); process.exit(1); });
await import("../dist/app.mjs");
await driver;
for (const e of saved) console.log("\n寫入：", e.title, e.startDate.toISOString(), "|", e.location, "\n" + e.notes);
process.exit(0);
