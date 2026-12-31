// 徽章「現在的樣子」和「加一點光、景深」的對照（原型，正式的 App 沒有用到）。
// 徽章、燈光直接用正式的 web/badge3d/，效果用 postprocessing（pmndrs，Zlib 授權，可以商用）
import {badge,maker,T} from '../../../web/badge3d/model.js';
import {look} from '../../../web/badge3d/look.js';
import {EffectComposer,RenderPass,EffectPass,BloomEffect,DepthOfFieldEffect,ToneMappingEffect,ToneMappingMode,BlendFunction} from 'postprocessing';
const $=q=>document.querySelector(q),BACK=Math.PI,REST=-.32,Z=4.75,calm=matchMedia('(prefers-reduced-motion:reduce)');
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x),lerp=(a,b,t)=>a+(b-a)*t;
const st=$('#st'),cv=$('#cv'),line=$('#line');
const {r,s,cam}=maker(cv);r.info.autoReset=false;
const n=new T.Vector3(-.32,1,0).normalize(),PL=[n,n.clone().negate(),n,n.clone().negate()].map(x=>new T.Plane(x.clone(),9));

// 光：只有比白色還亮的反光才會暈開（門檻 1），所以徽章整體的顏色不變
const bloom=new BloomEffect({blendFunction:BlendFunction.ADD,luminanceThreshold:1.1,luminanceSmoothing:.6,intensity:.3,radius:.5,levels:5});
const dof=new DepthOfFieldEffect(cam,{focusDistance:3,focusRange:.6,bokehScale:2.4,resolutionScale:.5});
const tone=()=>new ToneMappingEffect({mode:ToneMappingMode.NEUTRAL});
const mk=(...fx)=>{const c=new EffectComposer(r,{frameBufferType:T.HalfFloatType,multisampling:4});c.addPass(new RenderPass(s,cam));for(const f of fx)c.addPass(new EffectPass(cam,...f));return c;};
const far=mk([bloom,tone()]);
const bloom2=new BloomEffect({blendFunction:BlendFunction.ADD,luminanceThreshold:1.1,luminanceSmoothing:.6,intensity:.3,radius:.5,levels:5});
const near=mk([dof],[bloom2,tone()]);
const LV={a:.3,b:.8};

const S={id:'moon',act:'spin',mode:'split',lv:'a',cut:.5};
let g,u,t=0,last=0,a=REST,sp=0,goal=REST,drag=null,W=0,busy=false,hold=false;
const at=new T.Vector3(),look0=new T.Vector3();
function put(id){if(g){s.remove(g);u.dispose();}const b=look(id,'2026/12/31');g=badge(b);u=g.userData;u.need=b.need;s.add(g);u.clip(PL);}
function lay(){for(const q of PL)q.constant=9;u.real.visible=true;u.dark.visible=u.flash.visible=false;u.lit(u.need);g.position.y=0;g.scale.setScalar(1);cam.position.set(0,0,Z);cam.lookAt(0,0,0);bloom.intensity=bloom2.intensity=LV[S.lv];}
/** 第 k 秒的樣子；三段動作的動法跟 App 一樣（鏡頭走近是分享影片預定的運鏡） */
function pose(k){
  lay();
  if(S.act==='unlock'){
    const rise=ease(k/.8),y=1.35-2.7*ease((k-1)/.75),q=ease((k-1.55)/1.3),pop=Math.sin(Math.PI*Math.min(1,Math.max(0,(k-1.4)/1.2)));
    g.position.y=(1-rise)*-.9;g.scale.setScalar(.4+.6*rise+.1*pop);g.rotation.set(.1*q,-BACK*2*(1-q)+REST*q,0);
    u.lit(k<.55?u.need-1:u.need,k<.55?1:1+.9*Math.sin(Math.PI*Math.min(1,(k-.55)/.4)));
    if(k<3){u.dark.visible=u.flash.visible=true;PL[0].constant=-(y+.05);PL[1].constant=y+.05;PL[2].constant=-(y-.05);PL[3].constant=y+.05;}
    else g.rotation.y=REST+Math.sin((k-3)*.9)*.09;
    // 光只在解鎖那一下比較明顯，停下來就回到平常
    bloom.intensity=LV[S.lv]*(1+1.2*Math.max(0,pop));
  }else if(S.act==='near'){
    // 下緣珠子的特寫 → 往上走到圖案 → 拉遠看到整枚
    const p=ease(k/2.6),q=ease((k-3.2)/1.9);
    g.rotation.set(lerp(-.62,.1,q),lerp(lerp(-.5,.34,p),REST,q),0);g.updateMatrixWorld();
    look0.set(0,lerp(-.84,.1,p),.1).applyMatrix4(g.matrixWorld);
    cam.position.set(lerp(look0.x*.6,0,q),lerp(look0.y-.12,0,q),lerp(lerp(1.75,2.05,p),Z,q));at.set(lerp(look0.x,0,q),lerp(look0.y,0,q),lerp(look0.z,0,q));cam.lookAt(at);
    dof.cocMaterial.focusDistance=cam.position.distanceTo(at);dof.cocMaterial.focusRange=lerp(.42,2.2,q);dof.bokehScale=lerp(2.6,0,q);
  }else g.rotation.set(.1,a+(drag||calm.matches?0:Math.sin(k*.9)*.09),0);
  s.environmentRotation.set(0,calm.matches?0:Math.sin(k*.55)*.7,calm.matches?0:Math.sin(k*.4)*.25);
}
const LEN={spin:1e9,unlock:5.5,near:7};
const raw=()=>{r.setRenderTarget(null);r.clear();r.render(s,cam);};
const fx=()=>(S.act==='near'?near:far).render(0);
function paint(mode=S.mode){
  r.setScissorTest(false);
  if(mode==='raw')raw();else if(mode==='fx')fx();
  else{const x=Math.round(W*S.cut);r.setScissorTest(true);r.setScissor(0,0,x,W);raw();r.setScissor(x,0,W-x,W);fx();r.setScissorTest(false);}
}
function size(){const w=st.clientWidth;if(!w||w===W)return;W=w;r.setSize(w,w,false);far.setSize(w,w,false);near.setSize(w,w,false);cam.aspect=1;cam.updateProjectionMatrix();if(g){pose(t);paint();}}
function step(now){requestAnimationFrame(step);const dt=Math.min(Math.max(0,(now-last)/1e3),.05);last=now;if(document.hidden||busy||hold)return;
  t+=dt;if(S.act!=='spin'&&t>LEN[S.act]){t=0;if(calm.matches)act('spin');}
  if(S.act==='spin'&&!drag)for(let q=dt;q>0;q-=1/120){const h=Math.min(q,1/120);sp+=((goal-a)*34-sp*7.5)*h;a+=sp*h;}
  pose(t);paint();}
function act(x){S.act=x;t=0;if(x==='spin'){goal=REST;a=calm.matches?REST:REST-BACK*2;sp=0;}show();}
function show(){for(const b of document.querySelectorAll('[data-k]'))b.setAttribute('aria-pressed',S[b.dataset.k]===b.dataset.v);
  st.dataset.mode=S.mode;line.style.left=S.cut*100+'%';}
document.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||busy)return;const{k,v}=b.dataset;
  if(k==='act')return act(v);S[k]=v;if(k==='id'){put(v);act(S.act);}show();});
const near0=x=>REST+Math.round((x-REST)/BACK)*BACK;
st.addEventListener('pointerdown',e=>{if(busy||e.button>0)return;st.setPointerCapture(e.pointerId);drag={x:e.clientX,m:0,t:performance.now()};if(S.mode==='split')cut(e);});
const cut=e=>{const b=st.getBoundingClientRect();S.cut=Math.min(.96,Math.max(.04,(e.clientX-b.left)/b.width));line.style.left=S.cut*100+'%';line.setAttribute('aria-valuenow',Math.round(S.cut*100));};
st.addEventListener('pointermove',e=>{if(!drag)return;if(S.mode==='split')return cut(e);const d=e.clientX-drag.x,q=performance.now();if(S.act!=='spin')return;a+=d*.011;sp=sp*.5+d*.011/Math.max((q-drag.t)/1e3,.004)*.5;drag.m+=Math.abs(d);drag.x=e.clientX;drag.t=q;});
const up=()=>{if(!drag)return;const d=drag;drag=null;if(S.mode==='split'||S.act!=='spin')return;if(d.m<5){sp=0;goal=near0(a)+BACK;return;}sp=Math.max(-22,Math.min(22,sp));goal=near0(a+sp*.35);};
st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
line.addEventListener('keydown',e=>{const d={ArrowLeft:-.05,ArrowRight:.05}[e.key];if(!d)return;e.preventDefault();S.cut=Math.min(.96,Math.max(.04,S.cut+d));show();line.setAttribute('aria-valuenow',Math.round(S.cut*100));});

// 量速度：連畫 60 格，讀回一個點確定顯示卡真的畫完，算平均一格要多久（不受螢幕 60 格上限影響）
const px=new Uint8Array(4),gl=r.getContext(),sync=()=>{r.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);};
const rest=ms=>new Promise(f=>setTimeout(f,ms));
async function cost(mode,x){const old=S.act;S.act=x;for(let i=0;i<6;i++){pose(i/10);paint(mode);}sync();let sum=0;for(let j=0;j<6;j++){await rest(30);const q=performance.now();for(let i=0;i<10;i++){pose((j*10+i)/12);paint(mode);}sync();sum+=performance.now()-q;}S.act=old;return sum/60;}
$('#go').addEventListener('click',async()=>{if(busy)return;busy=true;const b=$('#go'),o=$('#out');b.disabled=true;b.textContent='量測中…';
  const v={};try{v.raw=await cost('raw','spin');v.far=await cost('fx','spin');v.raw2=await cost('raw','near');v.near=await cost('fx','near');}catch(_){}
  o.hidden=false;const ok=x=>x<=10?'很順':x<=16?'剛好跟得上':'會卡';
  o.querySelector('tbody').replaceChildren(...[['現在',v.raw],['加光',v.far],['現在・鏡頭走近',v.raw2],['加光和景深・鏡頭走近',v.near]].map(([k,x])=>{const w=document.createElement('tr');for(const y of[k,x===undefined?'—':x.toFixed(1)+' 毫秒',x===undefined?'量不到':ok(x)]){const d=document.createElement('td');d.textContent=y;w.append(d);}return w;}));
  b.disabled=false;b.textContent='再量一次';busy=false;act(S.act);});
new ResizeObserver(size).observe(st);
cv.addEventListener('webglcontextlost',()=>{$('#err').hidden=false;});
put(S.id);size();act('spin');requestAnimationFrame(step);
/** 截圖用 */
window.__shot=(o,k)=>{hold=true;const id=S.id;Object.assign(S,o);if(S.id!==id)put(S.id);if(S.act==='spin')a=o.a??REST;show();pose(k);paint();sync();};
