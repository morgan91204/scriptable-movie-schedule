// 片刻：日新戲院-統一廳（at-t03904）；休館時頁面沒有片，回傳空的（資料流程沿用上一份、App 照舊用開眼）
import { ilan } from "./ilan.inc.mjs";
export default (ctx) => ilan(ctx, "https://www.ilanmovie.com/index3.php");
