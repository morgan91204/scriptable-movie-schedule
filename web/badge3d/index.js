// 立體徽章的舞台：看徽章、解鎖動畫都用它（src/ui.ts 的 window.__badge 打開時才下載這一支）。
// 整個 App 只留一個 3D 畫布，關掉就停、下次打開接著用（iPhone 能開的 3D 畫布數量有限）
import {badge,maker,T} from './model.js';
import {look} from './look.js';
const BACK=Math.PI,REST=-.32,calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
let V=null;
function stage(){
  if(V)return V;
  const cv=document.createElement('canvas');cv.className='bx-cv';
  const v=maker(cv);v.cv=cv;
  cv.addEventListener('webglcontextlost',()=>{if(V===v){V=null;v.lost=1;v.gone&&v.gone();}});
  return V=v;
}
const n=new T.Vector3(-.32,1,0).normalize(),neg=n.clone().negate();
/** 背面刻字用思源黑體；最多等 1.5 秒，讀不到就用系統字 */
async function font(b){try{
  if(!document.getElementById('f-nst')){const l=document.createElement('link');l.id='f-nst';l.rel='stylesheet';l.href='/fonts/nst.css';const p=new Promise(r=>{l.onload=l.onerror=r;});document.head.appendChild(l);await Promise.race([p,new Promise(r=>setTimeout(r,1500))]);}
  const s='片刻'+b.name+b.how+(b.label||'')+(b.date||'');await Promise.race([Promise.all([document.fonts.load('700 40px "Noto Sans TC"',s),document.fonts.load('600 40px "Noto Sans TC"',s)]),new Promise(r=>setTimeout(r,1500))]);
}catch(_){}}
/** host = 放畫布的框；o：id、date、lit 亮幾顆珠子、dark 還沒拿到的樣子、gone 3D 中斷時。回傳控制用的函式；這台裝置不支援 3D 就丟錯（呼叫的人改用照片） */
export async function open(host,o){
  const b=look(o.id,o.date);if(!b)throw new Error('no badge');
  await font(b);
  const v=stage(),{r,s,cam,cv}=v;
  const PL=[n,neg,n,neg].map(x=>new T.Plane(x.clone(),0)),g=badge(b),u=g.userData;s.add(g);
  let a=0,sp=0,goal=REST,tilt=.1,tg=.1,sc=1,drag=null,un=null,env=0,last=0,raf=0,side=0,shut=false;
  const lay=dark=>{for(const q of PL)q.constant=9;u.real.visible=!dark;u.dark.visible=!!dark;u.flash.visible=false;u.lit(dark?o.lit||0:b.need);};
  const size=()=>{const w=host.clientWidth||300;r.setSize(w,w,false);cam.aspect=1;cam.updateProjectionMatrix();};
  size();
  // 先把正面、剪影、光帶都畫過一次：播放解鎖動畫時不用再等顯示卡準備
  u.clip(PL);u.real.visible=u.dark.visible=u.flash.visible=true;for(const q of PL)q.constant=9;for(const k of[0,9]){u.lit(k);r.render(s,cam);}
  lay(o.dark);
  const paint=()=>{const w=calm()||un||drag?0:Math.sin(env*.9)*.09;s.environmentRotation.set(0,calm()?0:Math.sin(env*.55)*.7,calm()?0:Math.sin(env*.4)*.25);g.rotation.set(tilt,a+w,0);g.scale.setScalar(sc);r.render(s,cam);
    const k=Math.floor((a+BACK/2)/BACK);if(k!==side){side=k;if(drag||(!un&&Math.abs(sp)>1))window.__tick&&window.__tick();}};
  function step(t){if(shut)return;raf=requestAnimationFrame(step);const dt=Math.min((t-last)/1e3,.05);last=t;if(document.hidden)return;
    if(un){un.t+=dt;const k=un.t,rise=ease(k/.8),y=1.35-2.7*ease((k-1)/.75),q=ease((k-1.55)/1.3);
      g.position.y=(1-rise)*-.9;sc=.4+.6*rise+.1*Math.sin(Math.PI*Math.min(1,Math.max(0,(k-1.4)/1.2)));a=-BACK*2*(1-q)+REST*q;tilt=.1*q;
      // 最後一顆珠子先亮，才開始解鎖；光帶掃過的地方是徽章，下面還是剪影
      u.lit(k<.55?b.need-1:b.need,k<.55?1:1+.9*Math.sin(Math.PI*Math.min(1,(k-.55)/.4)));
      if(k>=.55&&!un.a){un.a=1;window.__tick&&window.__tick();}
      PL[0].constant=-(y+.05);PL[1].constant=y+.05;PL[2].constant=-(y-.05);PL[3].constant=y+.05;
      if(k>1.75&&!un.b){un.b=1;window.__tick&&window.__tick();}
      if(k>2&&!un.c){un.c=1;un.text();}
      if(k>3)end();}
    else{if(!drag){for(let q=dt;q>0;q-=1/120){const h=Math.min(q,1/120);sp+=((goal-a)*34-sp*7.5)*h;a+=sp*h;}tilt+=(tg-tilt)*(1-Math.exp(-dt*8));if(!calm())env+=dt;}}
    paint();}
  const end=()=>{if(!un)return;const w=un;un=null;goal=a=REST;sp=0;sc=1;tilt=.1;g.position.y=0;lay(false);if(!w.c)w.text();w.done();};
  const near=x=>REST+Math.round((x-REST)/BACK)*BACK;
  const down=e=>{if(un||drag||e.button>0)return;cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,t:performance.now(),m:0,id:e.pointerId};sp=0;};
  const move=e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientX-drag.x,t=performance.now();a+=d*.011;sp=sp*.5+d*.011/Math.max((t-drag.t)/1e3,.004)*.5;drag.m+=Math.abs(d);drag.x=e.clientX;drag.t=t;tilt=.1+Math.max(-.4,Math.min(.4,(e.clientY-drag.y)*.004));};
  const flip=()=>{goal=near(a)+BACK;if(calm()){a=goal;sp=0;}};
  const up=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.m<5&&e.type==='pointerup'){sp=0;flip();return;}if(performance.now()-d.t>90)sp=0;sp=Math.max(-22,Math.min(22,sp));goal=near(a+sp*.35);if(calm()){a=goal;sp=0;}};
  const key=e=>{if(un)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();flip();}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();goal=near(a)+(e.key==='ArrowLeft'?-1:1)*BACK;if(calm())a=goal;}};
  cv.onpointerdown=down;cv.onpointermove=move;cv.onpointerup=cv.onpointercancel=up;cv.onkeydown=key;
  cv.tabIndex=0;cv.setAttribute('role','img');cv.setAttribute('aria-label',(o.dark?'還沒拿到的徽章：':'徽章：')+b.name);
  const ro=new ResizeObserver(size);ro.observe(host);
  host.appendChild(cv);
  v.gone=()=>{close();o.gone&&o.gone();};
  a=o.dark||calm()?REST:REST-BACK*2;if(calm())a=REST;
  function close(){if(shut)return;shut=true;cancelAnimationFrame(raf);ro.disconnect();cv.remove();v.gone=null;s.remove(g);u.dispose();}
  const go=()=>{last=performance.now();raf=requestAnimationFrame(step);};
  return{
    /** 開始畫（看徽章：轉一圈停在正面） */
    show(){paint();go();},
    /** 解鎖：剪影升起 → 最後一顆珠子亮 → 光帶由上往下掃 → 轉正。text = 該出現文字了、done = 播完 */
    unlock(text,done){un={t:0,text,done};a=0;g.position.y=-.9;sc=.4;tilt=0;u.dark.visible=u.flash.visible=u.real.visible=true;u.lit(b.need-1);PL[0].constant=-1.4;PL[1].constant=1.4;PL[2].constant=-1.3;PL[3].constant=1.4;paint();go();},
    skip:end,
    /** 飛回收藏盒之前：轉回正面 */
    face(){goal=near(a);if(Math.abs(Math.round((goal-REST)/BACK))%2)goal+=BACK;},
    close,
  };
}
