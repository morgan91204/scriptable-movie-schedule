// 立體徽章的舞台：看徽章、解鎖動畫都用它（src/ui.ts 的 window.__badge 打開時才下載這一支）。
// 整個 App 只留一個 3D 畫布，關掉就停、下次打開接著用（iPhone 能開的 3D 畫布數量有限）
import {badge,maker,T} from './model.js';
import {look} from './look.js';
const BACK=Math.PI,REST=-.32,calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches,ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
let V=null;
function stage(){
  if(V)return V;
  const cv=document.createElement('canvas');cv.className='bx-cv';
  const v=maker(cv);v.cv=cv;v.kept={};
  cv.addEventListener('webglcontextlost',()=>{if(V===v){V=null;v.lost=1;v.gone&&v.gone();}});
  return V=v;
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
/** 下一格畫面；分頁在背景時不會有下一格，最多等 0.2 秒 */
const frame=()=>Promise.race([new Promise(r=>requestAnimationFrame(r)),wait(200)]);
/** 等顯示卡把交代的都做完（編譯、上傳貼圖都在背景做，畫圖的指令回來了不代表好了）；最多 2 秒 */
async function drain(r){const gl=r.getContext(),f=gl.fenceSync&&gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!f)return;gl.flush();
  for(const t=performance.now();performance.now()-t<2000;){await frame();const k=gl.clientWaitSync(f,0,0);if(k!==gl.TIMEOUT_EXPIRED)break;}gl.deleteSync(f);}
/** 正面、剪影、光帶、珠子亮和不亮都畫過一次：該編譯的一次編譯完 */
function prime(v,u,PL){u.clip(PL);u.real.visible=u.dark.visible=u.flash.visible=true;for(const q of PL)q.constant=9;for(const k of[0,9]){u.lit(k);v.r.render(v.s,v.cam);}}
/** 收掉一枚；每一種材質組合的第一枚留著材質，編譯好的程式才不會跟著丟 */
const kind=b=>b.clap?'clap':b.lily?'lily':'line';
function drop(v,b,g){v.s.remove(g);const k=kind(b),keep=!v.kept[k];v.kept[k]=1;g.userData.dispose(keep);}
const n=new T.Vector3(-.32,1,0).normalize(),neg=n.clone().negate();
/** 背面刻字用思源黑體；最多等 1.5 秒，讀不到就用系統字 */
async function font(b){try{
  if(!document.getElementById('f-nst')){const l=document.createElement('link');l.id='f-nst';l.rel='stylesheet';l.href='/fonts/nst.css';const p=new Promise(r=>{l.onload=l.onerror=r;});document.head.appendChild(l);await Promise.race([p,new Promise(r=>setTimeout(r,1500))]);}
  const s='片刻'+b.name+b.how+(b.date||'');await Promise.race([Promise.all([document.fonts.load('700 40px "Noto Sans TC"',s),document.fonts.load('600 40px "Noto Sans TC"',s)]),new Promise(r=>setTimeout(r,1500))]);
}catch(_){}}
/** 收藏盒打開時先準備好（字型、舞台、編譯），點徽章就不用等。list = [[代號, 日期]…]；分幾段做，中間讓畫面有空反應。已經有徽章開著就不做 */
export async function warm(list){
  const bs=list.map(x=>look(x[0],x[1])).filter(Boolean);
  for(const b of bs)await font(b);
  await wait(50);const v=stage();if(!bs.length)bs.push(look('first'));
  for(const b of bs){const k=kind(b);if(v.kept[k])continue;await drain(v.r);await wait(50);if(v.host||V!==v)return;
    const g=badge(b);v.s.add(g);prime(v,g.userData,[n,neg,n,neg].map(x=>new T.Plane(x.clone(),0)));drop(v,b,g);}
}
/** host = 放畫布的框；o：id、date、lit 亮幾顆珠子、dark 還沒拿到的樣子、gone 3D 中斷時。回傳控制用的函式；這台裝置不支援 3D 就丟錯（呼叫的人改用照片） */
export async function open(host,o){
  const b=look(o.id,o.date);if(!b)throw new Error('no badge');
  await font(b);
  if(!host.isConnected)throw new Error("closed");
  const v=stage(),{r,s,cam,cv}=v;v.host=host;
  const PL=[n,neg,n,neg].map(x=>new T.Plane(x.clone(),0)),g=badge(b),u=g.userData;s.add(g);
  let a=0,sp=0,goal=REST,tilt=.1,tg=.1,sc=1,drag=null,un=null,env=0,last=0,raf=0,side=0,shut=false,wide=0;
  const lay=dark=>{for(const q of PL)q.constant=9;u.real.visible=!dark;u.dark.visible=!!dark;u.flash.visible=false;u.lit(dark?o.lit||0:b.need);};
  const size=()=>{const w=host.clientWidth||300;if(w===wide)return;/* 重設大小會把畫布清空：沒變就不動，變了馬上補畫 */const was=wide;wide=w;r.setSize(w,w,false);cam.aspect=1;cam.updateProjectionMatrix();if(was)paint();};
  size();
  prime(v,u,PL);
  lay(o.dark);
  const paint=()=>{const w=calm()||un||drag?0:Math.sin(env*.9)*.09;s.environmentRotation.set(0,calm()?0:Math.sin(env*.55)*.7,calm()?0:Math.sin(env*.4)*.25);g.rotation.set(tilt,a+w,0);g.scale.setScalar(sc);r.render(s,cam);
    const k=Math.floor((a+BACK/2)/BACK);if(k!==side){side=k;if(drag||(!un&&Math.abs(sp)>1))window.__tick&&window.__tick();}};
  function step(t){if(shut)return;raf=requestAnimationFrame(step);const dt=Math.max(0,Math.min((t-last)/1e3,.05));last=t;if(document.hidden)return;
    if(un&&u.bloom){const talk=u.bloom==='talk',t0=talk?.75:.9;un.t+=dt;const k=un.t,q=ease((k-t0)/(talk?1.9:2.3));
      // 「歷史不忘」：不閃光、不旋轉。最後一顆花蕊亮起來，再從花根沿著八圈線一圈一圈往外亮（使用者定的）。
      // 「阿嬤講的話」：第二盞燈回了話，光從兩盞燈各自暈開，碰在一起整扇窗就亮了
      g.position.y=0;sc=.96+.04*q;a=REST*q;tilt=.1*q;u.flash.visible=false;u.lit(k<.6?b.need-1:b.need);
      u.grow(k<t0?0:talk?.1+1.75*q:.1+2.15*q);if(talk)a=REST-.21*(1-q);
      if(k>(talk?2.1:2.6)&&!un.c){un.c=1;un.text();}
      if(k>(talk?2.8:3.4))end();}
    else if(un){un.t+=dt;const k=un.t,rise=ease(k/.8),y=1.35-2.7*ease((k-1)/.75),q=ease((k-1.55)/1.3);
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
  const end=()=>{if(!un)return;const w=un;un=null;goal=a=REST;sp=0;sc=1;tilt=.1;g.position.y=0;u.grow(9);lay(false);if(!w.c)w.text();w.done();};
  const near=x=>REST+Math.round((x-REST)/BACK)*BACK;
  const down=e=>{if(un||drag||e.button>0)return;cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,t:performance.now(),m:0,id:e.pointerId};sp=0;};
  const move=e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientX-drag.x,t=performance.now();a+=d*.011;sp=sp*.5+d*.011/Math.max((t-drag.t)/1e3,.004)*.5;drag.m+=Math.abs(d);drag.x=e.clientX;drag.t=t;tilt=.1+Math.max(-.4,Math.min(.4,(e.clientY-drag.y)*.004));};
  const flip=()=>{goal=near(a)+BACK;if(calm()){a=goal;sp=0;}};
  const up=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.m<5&&e.type==='pointerup'){sp=0;flip();return;}if(performance.now()-d.t>90)sp=0;sp=Math.max(-22,Math.min(22,sp));goal=near(a+sp*.35);if(calm()){a=goal;sp=0;}};
  const key=e=>{if(un)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();flip();}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();goal=near(a)+(e.key==='ArrowLeft'?-1:1)*BACK;if(calm())a=goal;}};
  cv.onpointerdown=down;cv.onpointermove=move;cv.onpointerup=cv.onpointercancel=up;cv.onkeydown=key;
  cv.tabIndex=0;cv.setAttribute('role','img');cv.setAttribute('aria-label',(o.dark?'還沒拿到的徽章：':'徽章：')+b.name);
  const ro=new ResizeObserver(size);ro.observe(host);
  cv.style.opacity='0';host.appendChild(cv);
  v.gone=()=>{close();o.gone&&o.gone();};
  a=o.dark||calm()?REST:REST-BACK*2;if(calm())a=REST;
  function close(){if(shut)return;shut=true;cancelAnimationFrame(raf);ro.disconnect();if(v.host===host){cv.remove();v.host=v.gone=null;}drop(v,b,g);}
  // 準備好才露臉：等顯示卡做完，再照開場的樣子偷偷畫幾格，連續三格都跟得上（或等滿 0.8 秒）才開始轉
  await drain(r);
  for(let t0=performance.now(),t=t0,ok=0;ok<3&&t-t0<800;){if(shut||!host.isConnected||v.host!==host){close();throw new Error('closed');}paint();await frame();const q=performance.now();ok=q-t<40?ok+1:0;t=q;}
  if(shut||!host.isConnected||v.host!==host){close();throw new Error('closed');}
  const go=()=>{cv.style.opacity='';last=performance.now();raf=requestAnimationFrame(step);};
  return{
    /** 開始畫（看徽章：轉一圈停在正面） */
    show(){paint();go();},
    /** 解鎖：剪影升起 → 最後一顆珠子亮 → 光帶由上往下掃 → 轉正。text = 該出現文字了、done = 播完 */
    unlock(text,done){un={t:0,text,done};a=0;g.position.y=-.9;sc=.4;tilt=0;u.dark.visible=u.flash.visible=u.real.visible=true;u.lit(b.need-1);PL[0].constant=-1.4;PL[1].constant=1.4;PL[2].constant=-1.3;PL[3].constant=1.4;if(u.bloom){for(const q of PL)q.constant=9;u.dark.visible=u.flash.visible=false;u.grow(0);g.position.y=0;sc=.96;}paint();go();},
    skip:end,
    /** 飛回收藏盒之前：轉回正面 */
    face(){goal=near(a);if(Math.abs(Math.round((goal-REST)/BACK))%2)goal+=BACK;},
    close,
  };
}
