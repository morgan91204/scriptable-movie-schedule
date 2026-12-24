// 存進 Cloudflare 之前先試：用服務帳戶的金鑰送一則「只檢查、不真的送」給不存在的裝置。Google 說「裝置代號不對」＝金鑰和專案都對。
// 走的是伺服器正式用的那一段（web/push.js 的 fcmSend）：410 ＝ 代號不對。只印狀態，不印金鑰
import { fcmSend } from "../web/push.js";
const stop = (m) => { console.log("::error::" + m); process.exit(1); };
let sa, gs;
try { sa = JSON.parse(process.env.SA || ""); } catch (_) { stop("FCM_SERVICE_ACCOUNT_JSON 沒設定，或不是完整的 JSON"); }
try { gs = JSON.parse(process.env.GS || ""); } catch (_) { stop("GOOGLE_SERVICES_JSON 沒設定，或不是完整的 JSON"); }
if (!sa.private_key || !sa.client_email || !sa.project_id) stop("FCM_SERVICE_ACCOUNT_JSON 不像服務帳戶的金鑰（要有 private_key、client_email、project_id）");
if (sa.project_id !== gs.project_info?.project_id) stop("兩份檔案不是同一個 Firebase 專案");
const st = await fcmSend({ endpoint: "https://fcm.googleapis.com/app/" + "x".repeat(140) }, { title: "test", body: "test" }, { FCM_SA: JSON.stringify(sa) });
if (st === 0) stop("Google 不收這把金鑰（換不到通行證）：請重新產生一把");
if (st === 403) stop("金鑰沒有送推播的權限，或專案還沒開 Firebase Cloud Messaging API（V1）");
if (st !== 410) stop("Google 回應 " + st + "，跟預期的不一樣");
console.log("金鑰可以用");
