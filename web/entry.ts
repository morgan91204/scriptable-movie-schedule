// 網頁版入口：先裝好瀏覽器版的 Scriptable 全域物件，等手機上的資料快取讀進記憶體（web/shim.ts 的 __cacheReady，最多 1.5 秒），再執行同一份 App
import "./shim";
await (globalThis as unknown as { __cacheReady?: Promise<void> }).__cacheReady;
await import("../src/main");
