// 關於、隱私權政策、服務條款、刪除帳號這幾頁：從 App 打開的，「返回」「片刻」「回到片刻」要回到 App，不是開網頁版。
// ・iPhone App 用 Safari 開 www.movietimetw.com 的這一頁（web/shim.ts 的 openUrl）：同一個網域裡點連結，iOS 不會跳 App；
//   從 www. 點到 movietimetw.com 算不同網域，通用連結才會開 App（web/worker.js 的 apple-app-site-association，首頁要帶參數）。沒裝 App 就是網頁版首頁
// ・Android App 一樣開 www. 的這一頁，連回去用 /s?open=…（App 只收 /s、/movie、/cinema 的連結：首頁也收的話，在瀏覽器登入回來會被帶進 App）
// ・還沒更新的舊版 Android App 在 App 自己的畫面裡換頁（sessionStorage 的 ms:twa），連回首頁就是 App
// 一般網頁打開的不改
(function () {
  var www = /^www\./.test(location.hostname), twa = false;
  try { twa = sessionStorage.getItem("ms:twa") === "1"; } catch (e) {}
  if (!www && !twa) return;
  var to = { "/": "app", "/movies": "movies", "/movies/soon": "soon", "/cinemas": "cinemas" };
  document.querySelectorAll("a[href]").forEach(function (a) {
    var k = to[a.getAttribute("href")];
    if (!k) return;
    a.href = (www ? "https://movietimetw.com" : "") + (www && /Android/.test(navigator.userAgent) ? "/s" : "/") + "?open=" + k;
    // 按「返回」時 onclick 會先試著回上一頁；真的要去首頁的才不用還原離開前那一頁
    if (!a.classList.contains("back")) a.addEventListener("click", function () { try { sessionStorage.removeItem("ms:restore"); } catch (e) {} });
  });
})();
