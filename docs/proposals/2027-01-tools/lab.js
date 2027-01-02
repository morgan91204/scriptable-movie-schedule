// 徽章實驗台：同一枚徽章左邊現在、右邊加上去，用滑桿調（lil-gui），角落看每秒幾格（stats）
import {S} from './model-lab.js';
import {open} from '../../../web/badge3d/index.js';
import {stage as flag,TRANS} from '../2027-03-trans/flag3d.js';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import Stats from 'three/addons/libs/stats.module.js';
const $=q=>document.querySelector(q),st=$('#st'),line=$('#line'),who='小美';
const B={first:{id:'first',date:'2027/1/2'},moon:{id:'moon',date:'2027/1/2'},ama:{id:'m2027-01:ama',date:'2027/1/17',who},hist:{id:'m2027-02:hist',date:'2027/2/21',who},trans:{}};
let id='',now=null,fl=null,turn=0;
let busy=Promise.resolve();
/** 一枚一枚來：整頁只有一個畫布，兩枚同時開會互相關掉 */
function put(k){const me=++turn;id=k;show();st.classList.add('wait');return busy=busy.then(()=>me===turn&&swap(k,me));}
async function swap(k,me){if(now){now.close();now=null;}
  if(k==='trans'){fl||=flag({name:'跨性別現身日',who,how:'2027 限定款',date:'2027/3/27'},{colors:TRANS});fl.mount(st);fl.spin();now={close(){fl.cv.remove();}};}
  else{const x=await open(st,B[k]).catch(e=>{if(me===turn)$('#num').textContent='這台裝置開不了 3D：'+e.message;});if(!x)return;if(me!==turn){x.close();return;}now=x;x.show();}
  st.classList.remove('wait');window.__ready=k;}
const KIND={grain:['useGrain'],leaf:['useLeaf'],both:['useGrain','useLeaf']};let kind='both';
function show(){for(const b of document.querySelectorAll('[data-k]'))b.setAttribute('aria-pressed',String({id,kind,mode:S.mode}[b.dataset.k]===b.dataset.v));
  S.useGrain=KIND[kind].includes('useGrain');S.useLeaf=KIND[kind].includes('useLeaf');st.dataset.mode=S.mode;line.style.left=S.cut*100+'%';line.setAttribute('aria-valuenow',Math.round(S.cut*100));}
document.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;const{k,v}=b.dataset;if(k==='id'){if(v!==id)put(v);}else if(k==='kind')kind=v;else S.mode=v;show();});
const cut=x=>{S.cut=Math.min(.96,Math.max(.04,x));show();};let hold=false;
line.addEventListener('pointerdown',e=>{line.setPointerCapture(e.pointerId);hold=true;e.stopPropagation();});
line.addEventListener('pointermove',e=>{if(!hold)return;const b=st.getBoundingClientRect();cut((e.clientX-b.left)/b.width);});
for(const x of['pointerup','pointercancel'])line.addEventListener(x,()=>{hold=false;});
line.addEventListener('keydown',e=>{const d={ArrowLeft:-.05,ArrowRight:.05}[e.key];if(d){e.preventDefault();cut(S.cut+d);}});
const g=new GUI({container:$('#gui'),title:'微調',width:0});g.domElement.style.width='100%';
const a=g.addFolder('細紋');a.add(S,'grain',0,1.5,.01).name('深淺');a.add(S,'size',.3,2,.01).name('粗細');
const b=g.addFolder('樹影');b.add(S,'leaf',0,1,.01).name('深淺');b.add(S,'leafSize',.5,2.5,.01).name('葉子大小');b.add(S,'wind',0,3,.01).name('風');
const s=new Stats();s.dom.style.cssText='position:absolute;right:8px;top:8px;cursor:pointer;opacity:.85';st.append(s.dom);
(function tick(){requestAnimationFrame(tick);s.update();})();
setInterval(()=>{const i=S.info;if(i)$('#num').textContent=`每格 ${i.calls} 次繪製・${Math.round(i.tris/1000)} 千個三角形・${i.tex} 張貼圖`;},500);
/** 截圖、量速度用：換哪一枚、加哪一種、固定樹影的時間 */
window.__lab={S,put:async(k,m,o)=>{kind=m||kind;Object.assign(S,o);show();if(k!==id)await put(k);show();}};
put('ama');
