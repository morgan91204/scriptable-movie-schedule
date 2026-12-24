// 從 Firebase 的 google-services.json（環境變數 J）取出 Android App 接 Google 推播要用的四個值，交給後面的建置步驟（android/app/build.gradle）。
// 沒設定就不動，App 照樣建置得出來，只是通知開不了。值不印在紀錄裡
import fs from "node:fs";
const raw = process.env.J || "";
const done = (push) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `push=${push}\n`); };
if (!raw.trim()) { console.log("::warning::還沒設定 GOOGLE_SERVICES_JSON：這一版收不到通知（步驟在 docs/play-store/push.md）"); done(""); process.exit(0); }
let j;
try { j = JSON.parse(raw); } catch (_) { console.log("::error::GOOGLE_SERVICES_JSON 不是完整的 JSON，請整份重貼一次"); process.exit(1); }
const c = (j.client || []).find((x) => x?.client_info?.android_client_info?.package_name === "com.movietimetw.app");
if (!c) { console.log("::error::GOOGLE_SERVICES_JSON 裡沒有 com.movietimetw.app 這個 App，請確認在 Firebase 登記的套件名稱"); process.exit(1); }
const v = { FCM_PROJECT: j.project_info?.project_id, FCM_SENDER: j.project_info?.project_number, FCM_APP: c.client_info.mobilesdk_app_id, FCM_KEY: c.api_key?.[0]?.current_key };
for (const [k, x] of Object.entries(v)) if (!/^[\w:.-]{4,200}$/.test(String(x || ""))) { console.log(`::error::GOOGLE_SERVICES_JSON 少了 ${k}`); process.exit(1); }
if (process.env.GITHUB_ENV) fs.appendFileSync(process.env.GITHUB_ENV, Object.entries(v).map(([k, x]) => `${k}=${x}\n`).join(""));
console.log("Google 推播的專案設定讀到了"); done("1");
