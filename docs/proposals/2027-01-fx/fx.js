// 新徽章（收音機、百合、兩面旗）和暱稱旁小圖示加效果前後的對照（原型，正式的 App 沒有用到）
import {S} from './model-fx.js';
import {stage as radio} from '../2027-01-ama/radio3d.js';
import {stage as lily} from '../2027-02-hist/gold/lily3d.js';
import {stage as flag,TRANS,RAINBOW} from '../2027-03-trans/flag3d.js';
import {badgeSvg} from '../../../src/badge.ts';
import LILY from '../2027-02-hist/gold/mini.svg';
import '../2027-03-trans/mini.js';
const $=q=>document.querySelector(q),st=$('#st'),line=$('#line'),who='小美';
const B={
  ama:{n:'阿嬤講的話',i:badgeSvg('m2027-01:ama'),f:()=>radio({name:'阿嬤講的話',who,how:'2027 年 1 月限定款',date:'2027/1/17'})},
  hist:{n:'歷史不忘',i:LILY,f:()=>lily({name:'歷史不忘',who,how:'2027 年 2 月限定款',date:'2027/2/21'})},
  trans:{n:'跨性別現身日',i:window.FLAG_MINI(window.FLAG_COLORS.trans),f:()=>flag({name:'跨性別現身日',who,how:'2027 限定款',date:'2027/3/27'},{colors:TRANS})},
  rainbow:{n:'國際不再恐同日',i:window.FLAG_MINI(window.FLAG_COLORS.rainbow),f:()=>flag({name:'國際不再恐同日',who,how:'2027 限定款',date:'2027/5/17'},{colors:RAINBOW})},
};
const P={id:'hist'};let now=null;
function put(id){P.id=id;if(now){now.cv.remove();}const b=B[id];if(!b.s)b.s=b.f();now=b.s;now.mount(st);st.prepend(now.cv);}
function show(){for(const b of document.querySelectorAll('[data-k]'))b.setAttribute('aria-pressed',(b.dataset.k==='id'?P.id:S[b.dataset.k])===b.dataset.v);
  st.dataset.mode=S.mode;line.style.left=S.cut*100+'%';line.setAttribute('aria-valuenow',Math.round(S.cut*100));}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const{k,v}=b.dataset;
  if(k==='id'){put(v);now.spin();}else if(k)S[k]=v;else if(b.id==='spin')now.spin();else if(b.id==='un')now.unlock();show();});
const cut=x=>{S.cut=Math.min(.96,Math.max(.04,x));show();};let hold=false;
line.addEventListener('pointerdown',e=>{line.setPointerCapture(e.pointerId);hold=true;e.stopPropagation();});
line.addEventListener('pointermove',e=>{if(!hold)return;const b=st.getBoundingClientRect();cut((e.clientX-b.left)/b.width);});
for(const x of['pointerup','pointercancel'])line.addEventListener(x,()=>{hold=false;});
line.addEventListener('keydown',e=>{const d={ArrowLeft:-.05,ArrowRight:.05}[e.key];if(d){e.preventDefault();cut(S.cut+d);}});
// 圖示：平面圖沒有 3D 反光，用變亮一下＋淡淡的外光來試
$('#ic').innerHTML=Object.values(B).map(b=>`<div class="ir"><span class="big">${b.i}</span><span class="nm">小美<i>${b.i}</i></span><span class="big fx">${b.i}</span><span class="nm">小美<i class="fx">${b.i}</i></span></div>`).join('');
put(P.id);show();now.spin();
/** 截圖用 */
window.__shot=(id,s,k,o)=>{Object.assign(S,s);if(P.id!==id)put(id);show();now.still(k,o);};
