/** App 上架了沒：沒上架的留空／false，網頁上就不出現下載提示（商店那一頁還不存在）。
 *  正式上架後改這裡就好，建置時會一起帶到首頁的 iPhone 原生橫幅和 manifest（build.sh）、給搜尋引擎讀的頁面（tools/pages.mjs）：
 *  ios = App Store 的數字編號（App Store Connect → App 資訊 →「Apple ID」）；play = Google Play 正式版上架了 */
export const STORES = { ios: "", play: false };
/** 正在開放測試的 App：網頁版首頁邀請大家去 /test/ 安裝（src/main.tsx 的 testTip）。正式上架（上面的 STORES 填了）那個系統就自動停止；要提早收掉改成 false */
export const TESTING = { ios: true, android: true };
export const testOpen = (os: "ios" | "android"): boolean => TESTING[os] && !storeUrl(os);
export const APP_ID = "com.movietimetw.app";
export const storeUrl = (os: "ios" | "android"): string =>
  os === "ios" ? (/^\d+$/.test(STORES.ios) ? `https://apps.apple.com/app/id${STORES.ios}` : "") : STORES.play ? `https://play.google.com/store/apps/details?id=${APP_ID}` : "";
