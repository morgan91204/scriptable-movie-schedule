// 四枚新徽章的舞台：燈光、鏡頭、轉動跟前面四枚同一套（flag3d.js 的 stage），一個畫布可以換著放不同的徽章
import {maker} from '../lab/web/badge3d/model.js';
import {T,mats,engrave,clamp} from './kit.js';
import {poser} from './pose.js';
import * as ball from './ball.js';import * as can from './can.js';import * as sign from './sign.js';import * as ribbon from './ribbon.js';import * as rose from './rose.js';import * as lily from './lily.js';
const ALL={ball,can,sign,ribbon,rose,lily},FRONT=-.32,FITS={ball:1.72,can:1.86,sign:1.78,ribbon:1.98,rose:2.16,lily:2.0};
function studio(r){const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(20,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.035,.045,.1),vec3(.6,.64,.78),smoothstep(.2,1.,h));gl_FragColor=vec4(c,1.);}'})));
  const box=(x,y,z,w,h,k,c='#ffffff',roll=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);m.rotateZ(roll);s.add(m);};
  box(-6,7,8,3.2,11,9,'#ffffff',.5);box(-1.5,8,9,.9,11,8,'#ffffff',.5);box(9,2,6,2.4,9,5,'#e6ecff');box(-10,0,2,2,10,4,'#9fb6ff');box(0,-9,6,9,1.6,1.5,'#cfe3e0');box(6,7,-8,6,5,6);box(-7,3,-8,4,8,5,'#e6ecff');box(0,14,0,8,8,5);
  const g=new T.PMREMGenerator(r),t=g.fromScene(s,.012).texture;g.dispose();return t;}
export function badge(id,t){const m=mats(),b=ALL[id].make(t,m),g=new T.Group(),q=new T.Group(),h=new T.Group();h.add(b.g);q.add(h);g.add(q);
  const bb=b.box?new T.Box3(new T.Vector3(-b.box,-b.box,-b.box),new T.Vector3(b.box,b.box,b.box)):new T.Box3().setFromObject(b.g),c=bb.getCenter(new T.Vector3()),s=bb.getSize(new T.Vector3()),k=FITS[id]/Math.max(s.x,s.y);h.scale.setScalar(k);h.position.set(-c.x*k,-c.y*k,-.02);
  let x=null;const setText=t=>{if(x){x.material.map.dispose();x.material.alphaMap&&x.material.alphaMap.dispose();x.material.dispose();x.geometry.dispose();(b.inner||b.g).remove(x);}x=b.write?b.write(t):engrave(t,b.rows,b.zb,b.ink,b.lo);b.wrap&&b.wrap(x);(b.inner||b.g).add(x);};setText(t);const P=poser(id,b,g,q,h);return{g,setText,label:ALL[id].label,...P,roll:b.roll,hang:b.hang,ba:id==='can'?-.22:0};}
const TILT={can:.40}; // 罐頭是真的圓柱，從上面多看一點，蓋子才看得到
export function stage(id,t,o={}){let tb=TILT[id]||.1;
  const cv=document.createElement('canvas');cv.className='bx-cv';const v=maker(cv,{keep:o.keep,z:4.55});v.s.environment=studio(v.r);
  const C0={a:v.cam.aspect,f:v.cam.fov,p:v.cam.position.clone(),r:v.r.getPixelRatio()};const made={};let R=null,host=null,a=FRONT,sp=0,goal=FRONT,tilt=tb,tg=tb,drag=null,un=null,env=0,last=0,raf=0,wide=0,vis=true;
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const show=(k,x)=>{if(R)v.s.remove(R.g);if(!made[k])made[k]=badge(k,x||t);else if(x)made[k].setText(x);R=made[k];v.s.add(R.g);tb=tg=TILT[k]||.1;if(!host)tilt=tb;cv.setAttribute('aria-label',R.label);};
  const paint=(dt=0)=>{const w=calm()||drag||un?0:Math.sin(env*.9)*(Math.cos(a)<0?.05:.1);v.s.environmentRotation.set(0,calm()?0:Math.sin(env*.55)*(.12+.58*Math.max(0,Math.cos(a))),0);R.g.rotation.set(tilt,a+w,0);R.hang&&R.hang(tilt,a+w,calm()?0:dt);R.roll&&R.roll(a+w-FRONT*clamp(-a/.32));v.r.render(v.s,v.cam);};
  const fit=()=>{if(!host)return;const w=host.clientWidth;if(!w||w===wide)return;wide=w;v.r.setSize(w,w,false);paint();};
  const ro=new ResizeObserver(fit),see=new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;});
  const idx=x=>Math.round((x-FRONT)/Math.PI),rest=n=>FRONT+n*Math.PI+(Math.abs(n)%2?.24:0),near=x=>rest(idx(x)),side=()=>Math.abs(Math.round((goal-FRONT)/Math.PI))%2;
  const go=x=>{goal=x;if(calm()){a=x;sp=0;}o.side&&o.side(side());};
  const step=n=>{raf=requestAnimationFrame(step);const dt=clamp((n-last)/1e3,0,.05);last=n;if(document.hidden||!host||!vis)return;fit();
    if(un){un.t+=dt;const p=R.pose(un.t,undefined,7);a=p.a;tilt=p.tilt;if(un.t>R.TEXT&&!un.s){un.s=1;un.text&&un.text();}if(un.t>R.END)end();}
    else if(!drag){for(let q=dt;q>0;q-=1/120){const h=Math.min(q,1/120);sp+=((goal-a)*34-sp*7.5)*h;a+=sp*h;}tilt+=(tg-tilt)*(1-Math.exp(-dt*8));if(!calm())env+=dt;}paint(dt);};
  const end=()=>{if(!un)return;const w=un;un=null;R.full();a=goal=FRONT;sp=0;tilt=tb;env=0;if(!w.s&&w.text)w.text();w.done&&w.done();};
  cv.onpointerdown=e=>{if(un||drag||e.button>0)return;cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,t:performance.now(),m:0,id:e.pointerId};sp=0;};
  cv.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientX-drag.x,n=performance.now();a+=d*.011;sp=sp*.5+d*.011/Math.max((n-drag.t)/1e3,.004)*.5;drag.m+=Math.abs(d);drag.x=e.clientX;drag.t=n;tilt=tb+clamp((e.clientY-drag.y)*.004,-.4,.4);};
  cv.onpointerup=cv.onpointercancel=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.m<5&&e.type==='pointerup'){sp=0;go(rest(idx(a)+1));return;}if(performance.now()-d.t>90)sp=0;sp=clamp(sp,-22,22);go(near(a+sp*.35));};
  cv.onkeydown=e=>{if(un)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();go(rest(idx(a)+1));}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(rest(idx(a)+(e.key==='ArrowLeft'?-1:1)));}};
  cv.tabIndex=0;cv.setAttribute('role','img');show(id);
  return{cv,skip:end,
    /** 播拿到時的動畫；text 是字該出現的時候 */
    unlock(text,done){R.full();if(calm()){a=goal=FRONT;tilt=tb;paint();text&&text();done&&done();return;}un={t:0,text,done};const p=R.pose(0);a=p.a;goal=FRONT;tilt=p.tilt;env=0;paint();},
    spin(){if(un)end();if(!calm()){a=FRONT-Math.PI*2;sp=0;}go(FRONT);},
    show(k,x,spin=true){if(un)end();show(k,x);if(spin&&!calm()){a=FRONT-Math.PI*2;sp=0;}go(FRONT);if(host)paint();},
    mount(h){if(un)end();host=h;wide=0;ro.disconnect();see.disconnect();h.appendChild(cv);ro.observe(h);see.observe(h);vis=true;fit();if(!raf){last=performance.now();raf=requestAnimationFrame(step);}},
    unmount(){cancelAnimationFrame(raf);raf=0;ro.disconnect();see.disconnect();cv.remove();host=null;},
    face(k){const n=idx(goal),p=Math.abs(n)%2;go(rest(n+(p===k?0:1)));},side,
    get focus(){return R.focus;},get END(){return R.END;},get ba(){return R.ba;},
    /** 做影片：滿版直式的一格。跟兩面旗同一套參數 */
    frame(k,A,lit,C,W,H,e){cancelAnimationFrame(raf);raf=0;un=null;if(k===null||k>=R.END){R.full();a=A;tilt=tb;}else{const p=R.pose(k,lit);a=p.a;tilt=p.tilt;}
      if(wide!==-W*H){v.r.setPixelRatio(1);v.r.setSize(W,H,false);wide=-W*H;}
      const m=v.cam,z0=4.55;m.aspect=W/H;m.fov=2*Math.atan(C.w*H/W/2/z0)*180/Math.PI;m.position.set(C.x,C.y,z0);m.updateProjectionMatrix();m.projectionMatrix.elements[8]-=2*C.px-1;m.projectionMatrix.elements[9]-=1-2*C.py;m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      v.s.environmentRotation.set(0,Math.sin(e*.55)*(.12+.58*Math.max(0,Math.cos(a))),0);R.g.rotation.set(tilt,a,0);R.hang&&R.hang(tilt,a);R.roll&&R.roll(a-FRONT*clamp(-a/.32));v.r.render(v.s,m);return cv;},
    /** 做完影片，回到頁面上原本的樣子 */
    resume(){const m=v.cam;m.aspect=C0.a;m.fov=C0.f;m.position.copy(C0.p);m.updateProjectionMatrix();v.r.setPixelRatio(C0.r);R.full();a=goal=FRONT;sp=0;tilt=tb;env=0;wide=0;fit();if(host&&!raf){last=performance.now();raf=requestAnimationFrame(step);}},
    /** 拍逐格用：動畫第 k 秒 */
    at(k,n){cancelAnimationFrame(raf);raf=0;const p=k>=R.END?(R.full(),{a:FRONT,tilt:tb}):R.pose(k);a=p.a;tilt=p.tilt;un={};env=0;v.r.setPixelRatio(1);v.r.setSize(n,n,false);paint();un=null;return cv.toDataURL('image/png');},
    still(n,A=FRONT,ti=tb){cancelAnimationFrame(raf);raf=0;a=A;tilt=ti;env=0;v.r.setPixelRatio(1);v.r.setSize(n,n,false);paint();return cv.toDataURL('image/png');}};}
