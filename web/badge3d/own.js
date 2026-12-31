// 有自己外形的每月徽章（收音機、百合…）：舞台跟其他徽章共用同一個畫布，只換燈光、鏡頭和模型。由 index.js 的 open、warm 叫。
// 模型在 own/，一枚一支：回傳 {g 整枚, label 念出來的樣子, pose(k, lit, ms) 解鎖第 k 秒的樣子（回左右、前後的角度）, full 成品的樣子, write 換背面的字,
//   focus 影片的鏡頭, END 動畫長度, TEXT 文字該出現的時候；選填：sync 畫之前、hang 掛著會晃的東西, turn 背面停在多偏的角度}
import {T} from './model.js';
import {radio} from './own/radio.js';
import {lily} from './own/lily-badge.js';
import {ownText} from './look.js';
const ALL={ama:{make:radio,hand:false},hist:{make:lily,hand:true}},FRONT=-.32,TILT=.1,Z=4.55;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
export const isOwn=id=>{const x=/^m\d{4}-\d\d:([a-z]+)$/.exec(id||'');return !!x&&Object.hasOwn(ALL,x[1])?x[1]:'';};
/** 反光環境：跟共用的同一套，只把下面那盞紫色的燈換成很淡的青白（紫色反光跟這幾枚的顏色不搭） */
function studio(r){const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(20,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.035,.045,.1),vec3(.6,.64,.78),smoothstep(.2,1.,h));gl_FragColor=vec4(c,1.);}'})));
  const box=(x,y,z,w,h,k,c='#ffffff',roll=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);m.rotateZ(roll);s.add(m);};
  box(-6,7,8,3.2,11,9,'#ffffff',.5);box(-1.5,8,9,.9,11,8,'#ffffff',.5);box(9,2,6,2.4,9,5,'#e6ecff');box(-10,0,2,2,10,4,'#9fb6ff');box(0,-9,6,9,1.6,1.5,'#cfe3e0');box(6,7,-8,6,5,6);box(-7,3,-8,4,8,5,'#e6ecff');box(0,14,0,8,8,5);
  const g=new T.PMREMGenerator(r),t=g.fromScene(s,.012).texture;g.dispose();return t;}
const css={};
/** 字型的樣式表，一種只載一次 */
const sheet=href=>css[href]||(css[href]=new Promise(r=>{const l=document.createElement('link');l.rel='stylesheet';l.href=href;l.onload=l.onerror=r;document.head.appendChild(l);}));
const most=(p,ms)=>Promise.race([p,new Promise(r=>setTimeout(r,ms))]);
/** 背面和影片要用的字先載好；讀不到就用系統字。手寫字放在網站上（App 裡也從網站讀，不用重新上架） */
export async function fonts(id,t,more=''){const o=ALL[id],s=[t.name,t.who,t.how,t.date,more].join(''),L=(f,w)=>document.fonts.load(`${w} 40px ${f}`,s);
  try{await most((async()=>{await Promise.all([sheet('/fonts/nst.css'),o.hand&&sheet((window.__API_BASE||'')+'/fonts/hand.css')]);await Promise.all([L('"Noto Sans TC"',700),L('"Noto Sans TC"',600),...(o.hand?[L('"BadgeSign"',400),L('"Iansui"',400)]:[])]);})(),2500);}catch(_){}}
/** 模型做一次就留著（花瓣要算很久），下次只換背面的字 */
export function model(v,id,t){const m=(v.own||={}),k=JSON.stringify(t);let q=m[id];if(!q){q=m[id]={R:ALL[id].make(t),k};}else if(q.k!==k){q.R.write(t);q.k=k;}return q.R;}
function light(v){v.env||={e:v.s.environment,z:v.cam.position.z};v.own0||=studio(v.r);v.s.environment=v.own0;v.cam.position.set(0,0,Z);v.cam.aspect=1;v.cam.updateProjectionMatrix();}
function back(v){v.s.environment=v.env.e;v.s.environmentRotation.set(0,0,0);v.cam.position.set(0,0,v.env.z);v.cam.updateProjectionMatrix();}
/** 先在背景做好、編譯好 */
export async function warmOwn(v,o,date,who,drain){const id=isOwn(o);if(v.own&&v.own[id])return;const t=ownText(o,date,who);await fonts(id,t);if(v.host)return;const R=model(v,id,t);light(v);v.s.add(R.g);R.pose(.5);v.r.render(v.s,v.cam);R.full();v.r.render(v.s,v.cam);v.s.remove(R.g);back(v);await drain(v.r);}
export async function openOwn(stage,host,o,drain){
  const id=isOwn(o.id),t=ownText(o.id,o.date,o.who);await fonts(id,t);
  if(!host.isConnected)throw new Error('closed');
  const v=stage(),{r,s,cam,cv}=v;v.host=host;light(v);
  const R=model(v,id,t),BACK=R.turn||0;s.add(R.g);R.full();
  let a=FRONT,sp=0,goal=FRONT,tilt=TILT,drag=null,un=null,env=0,last=0,raf=0,wide=0,shut=false,film=false;
  const rest=n=>FRONT+n*Math.PI+(Math.abs(n)%2?BACK:0),idx=x=>Math.round((x-FRONT)/Math.PI);let face=0;
  const draw=(x,y,dt)=>{R.g.rotation.set(y,x,0);R.hang&&R.hang(y,x,dt);R.g.updateMatrixWorld(true);R.sync&&R.sync();r.render(s,cam);};
  const paint=(dt=0)=>{const w=calm()||drag||un?0:Math.sin(env*.9)*(Math.cos(a)<0?.05:.1);s.environmentRotation.set(0,calm()?0:Math.sin(env*.55)*(.12+.58*Math.max(0,Math.cos(a))),0);draw(a+w,tilt,calm()?0:dt);
    const k=idx(a);if(k!==face){face=k;if(drag||(!un&&Math.abs(sp)>1))window.__tick&&window.__tick();}};
  const size=()=>{const w=host.clientWidth||300;if(w===wide||film)return;const was=wide;wide=w;r.setSize(w,w,false);if(was)paint();};
  const step=n=>{if(shut)return;raf=requestAnimationFrame(step);const dt=clamp((n-last)/1e3,0,.05);last=n;if(document.hidden||film)return;
    if(un){un.t+=dt;const p=R.pose(un.t,undefined,7);a=p.a;tilt=p.tilt;if(un.t>.4&&!un.k){un.k=1;window.__tick&&window.__tick();}if(un.t>R.TEXT&&!un.s){un.s=1;window.__tick&&window.__tick();un.text();}if(un.t>R.END)end();}
    else if(!drag){for(let q=dt;q>0;q-=1/120){const h=Math.min(q,1/120);sp+=((goal-a)*34-sp*7.5)*h;a+=sp*h;}tilt+=(TILT-tilt)*(1-Math.exp(-dt*8));if(!calm())env+=dt;}
    paint(dt);};
  const end=()=>{if(!un)return;const w=un;un=null;R.full();a=goal=FRONT;sp=0;tilt=TILT;env=0;if(!w.s)w.text();w.done();};
  const go=x=>{goal=x;if(calm()){a=x;sp=0;}},flip=()=>go(rest(idx(goal)+1));
  cv.onpointerdown=e=>{if(un||drag||film||e.button>0)return;cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,t:performance.now(),m:0,id:e.pointerId};sp=0;};
  cv.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientX-drag.x,n=performance.now();a+=d*.011;sp=sp*.5+d*.011/Math.max((n-drag.t)/1e3,.004)*.5;drag.m+=Math.abs(d);drag.x=e.clientX;drag.t=n;tilt=TILT+clamp((e.clientY-drag.y)*.004,-.4,.4);};
  cv.onpointerup=cv.onpointercancel=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.m<5&&e.type==='pointerup'){sp=0;go(rest(idx(a)+1));return;}if(performance.now()-d.t>90)sp=0;sp=clamp(sp,-22,22);go(rest(idx(a+sp*.35)));};
  cv.onkeydown=e=>{if(un||film)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();flip();}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(rest(idx(goal)+(e.key==='ArrowLeft'?-1:1)));}};
  cv.tabIndex=0;cv.setAttribute('role','img');cv.setAttribute('aria-label',R.label);
  const ro=new ResizeObserver(size);ro.observe(host);
  const close=()=>{if(shut)return;shut=true;cancelAnimationFrame(raf);ro.disconnect();s.remove(R.g);if(film)resume(true);back(v);if(v.host===host){cv.remove();v.host=v.gone=null;}};
  v.gone=()=>{close();o.gone&&o.gone();};
  const ratio=r.getPixelRatio();
  const resume=force=>{if(shut&&!force)return;film=false;cam.aspect=1;cam.fov=28;cam.position.set(0,0,Z);cam.updateProjectionMatrix();r.setPixelRatio(ratio);R.full();a=goal=FRONT;sp=0;tilt=TILT;env=0;wide=0;cv.style.visibility='';if(!shut){size();paint();}};
  // 準備好才露臉
  size();cv.style.opacity='0';host.appendChild(cv);R.pose(.5);paint();R.full();paint();
  await drain(r);if(shut||!host.isConnected||v.host!==host){close();throw new Error('closed');}
  const start=()=>{cv.style.opacity='';last=performance.now();raf=requestAnimationFrame(step);};
  return{
    show(){a=calm()?FRONT:FRONT-Math.PI*2;face=idx(a);paint();start();},
    unlock(text,done){R.full();un={t:0,text,done};const p=R.pose(0);a=p.a;goal=FRONT;tilt=p.tilt;paint();start();},
    skip:end,face(){go(rest(2*Math.round((goal-FRONT)/Math.PI/2)));},close,
    /** 做分享影片（film.js）用：滿版直式的一格。k = 動畫第幾秒（null 是成品）、A 左右的角度、lit 每顆光點亮多少、C 鏡頭、e 反光的時間 */
    film:{id,text:t,focus:R.focus,END:R.END,resume,
      frame(k,A,lit,C,W,H,e){if(shut)throw new Error('closed');if(!film){film=true;end();drag=null;cv.style.visibility='hidden';r.setPixelRatio(1);r.setSize(W,H,false);}
        let y=TILT,x=A;if(k===null||k>=R.END)R.full();else{const p=R.pose(k,lit);x=p.a;y=p.tilt;}
        cam.aspect=W/H;cam.fov=2*Math.atan(C.w*H/W/2/Z)*180/Math.PI;cam.position.set(C.x,C.y,Z);cam.updateProjectionMatrix();cam.projectionMatrix.elements[8]-=2*C.px-1;cam.projectionMatrix.elements[9]-=1-2*C.py;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        s.environmentRotation.set(0,Math.sin(e*.55)*(.12+.58*Math.max(0,Math.cos(x))),0);draw(x,y,0);return cv;}},
  };
}
