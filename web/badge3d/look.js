// 每一枚徽章的顏色、圖案、背面刻的字（徽章代號 → 3D 模型要的資料）。名稱、主題的圖案照 src/badge.ts，不另外寫一份
import * as T from 'three';
import {badgeOf,monthBadge,THEMES} from '../../src/badge.ts';
const ROUND={
  first:{c:'#2f62f0',metal:'#e4e8f2',cut:'rays',p:'M12 4v16M4 12h16M6.8 6.8l10.4 10.4M17.2 6.8 6.8 17.2'},
  moon:{c:'#5b43d6',metal:'#e2e8f3',cut:'rings',clap:1,zoom:.96},
  night:{c:'#16275f',metal:'#c3cbe2',cut:'night',solid:1,p:'M19 14.5A7.8 7.8 0 0 1 9.5 5a7.8 7.8 0 1 0 9.5 9.5z'},
};
/** 底紋跟圖案有關：放射、同心、波紋、格線 */
const CUT={ama:'rings',start:'rays',joy:'rings',top:'rays',anim:'waves',home:'rings',love:'rings',act:'waves',ghost:'waves',old:'rings',real:'rays',tw:'waves',year:'grid'},SOLID={top:1,love:1};
const theme=t=>({key:t.id,...(t.id==='hist'?{lily:1}:{}),c:t.c,p:t.p,cut:CUT[t.id]||'rings',solid:SOLID[t.id],metal:'#'+new T.Color('#e2e6f0').lerp(new T.Color(t.c),.14).getHexString(),need:t.need||2});
/** id = 徽章代號；date = 拿到的日期（刻在背面；沒有就不刻） */
export function look(id,date=''){
  const b=badgeOf(id),m=monthBadge(id);
  if(m)return{...theme(m.t),name:m.t.name,how:`${m.y} 年 ${m.m} 月寫 ${m.t.need||2} 部`,date};
  return b&&ROUND[id]?{...ROUND[id],name:b.name,need:b.need,how:b.how,date}:null;
}
/** 收藏盒的小圖要拍哪幾枚（順序跟 src/badge.ts 的 PICS 一樣）；每月限定的不帶年月（管理員可以換月份） */
export const all=()=>[...Object.keys(ROUND).map(id=>look(id)),...THEMES.map(theme)];
