// 2 月徽章「台灣百合」：3D 模型、解鎖動畫、背面刻字。舞台（燈光、鏡頭）沿用 draft 的 web/badge3d/model.js
import {maker,T} from '../../../draft/web/badge3d/model.js';
import {LILY} from './lily-data.js';
import {toCreasedNormals} from '../../../draft/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
/** 反光環境：跟共用的同一套，只把下面那盞紫色的燈換成很淡的青白（紫色反光跟藍綠機身不搭） */
function studio(r){const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(20,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.035,.045,.1),vec3(.6,.64,.78),smoothstep(.2,1.,h));gl_FragColor=vec4(c,1.);}'})));
  const box=(x,y,z,w,h,k,c='#ffffff',roll=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);m.rotateZ(roll);s.add(m);};
  box(-6,7,8,3.2,11,9,'#ffffff',.5);box(-1.5,8,9,.9,11,8,'#ffffff',.5);box(9,2,6,2.4,9,5,'#e6ecff');box(-10,0,2,2,10,4,'#9fb6ff');box(0,-9,6,9,1.6,1.5,'#cfe3e0');box(6,7,-8,6,5,6);box(-7,3,-8,4,8,5,'#e6ecff');box(0,14,0,8,8,5);
  const g=new T.PMREMGenerator(r),t=g.fromScene(s,.012).texture;g.dispose();return t;}
const K=1/50,V=r=>r.map(([x,y])=>new T.Vector2((x-50)*K,(50-y)*K)),area=T.ShapeUtils.area;
const box=r=>new T.Box2().setFromPoints(r),size=b=>(b.max.x-b.min.x)*(b.max.y-b.min.y);
const shapes=rings=>{const R=rings.map(V),out=R.filter(r=>area(r)<0).map(r=>({s:new T.Shape(r),b:box(r)})).sort((a,b)=>size(a.b)-size(b.b));for(const h of R.filter(r=>area(r)>0)){const c=box(h),o=out.find(x=>x.b.containsBox(c));if(o)o.s.holes.push(new T.Path(h));}return out.map(x=>x.s);};
const dome=(g,f)=>{const p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3();for(let i=0;i<p.count;i++)if(n.getZ(i)>.97){v.set(p.getX(i)*f,p.getY(i)*f+.12,1).normalize();n.setXYZ(i,v.x,v.y,v.z);}return g;};
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=x=>{x=clamp(x);return x*x*(3-2*x);},io=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},mix=(a,b,t)=>a+(b-a)*t;
const at=(x,y)=>new T.Vector2((x-50)*K,(50-y)*K);
const V2=p=>p.map(V);
const FONT='"BadgeTC","Noto Sans TC","PingFang TC",sans-serif';
/** 背面的字：刻在金屬上：字的顏色 ink，右下一道亮邊 hi 做出刻進去的感覺；主題、暱稱、限定款、日期。cx = 外形裡放得下字的那一塊的中心 */
const ROWS={c:[['name',42,28,5.6,700,25],['who',42.5,39.3,6,700,36,4],['how',43,44.4,3.4,700,40],['date',43.4,47.8,3,700,30]],a:[['片刻',59,28,5,700],['name',58,38,8.6,700],['how',42.2,76.3,4.6,600],['date',42.6,82.7,4.6,600]],b:[['片刻',52,33,4.6,700],['name',52,42,8,700],['how',46,74,3.6,600],['date',46,80,3.6,600]]};
function backText(t,v,x0,y0){const N=2048,q=N/100,rows=ROWS[v],ink=t.ink||'#6a4a12',hi=t.hi===undefined?'#ffe6a6':t.hi,paint=(top,under,bg)=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,N,N);}g.textAlign='center';g.textBaseline='middle';for(const[s,cx,y,z,b,w=60,mv=0]of rows){let x=t[s]||'',k=z;const f=()=>{g.font=`${b} ${k*q}px ${FONT}`;return g.measureText(x).width<=w*q;};while(!f()&&k>2.2)k-=.05;if(!f()){const a=Array.from(x);do{a.pop();x=a.join('')+'…';}while(!f()&&a.length>1);}const m=mv*Math.max(0,g.measureText(x).width/q/w-.6)/.4;if(under){g.fillStyle=under;g.fillText(x,(100-cx-m+.1)*q,(y+.16)*q);}g.fillStyle=top;g.fillText(x,(100-cx-m)*q,y*q);}return c;};
  const tx=(c,s)=>{const m=new T.CanvasTexture(c);if(s)m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m;};
  const m=new T.MeshPhysicalMaterial({map:tx(paint(ink,hi,hi||ink),1),alphaMap:tx(paint('#fff',hi&&'#fff','#000')),transparent:true,metalness:.1,roughness:.4,clearcoat:.6,envMapIntensity:.4,polygonOffset:true,polygonOffsetFactor:-2});
  const x=new T.Mesh(new T.PlaneGeometry(2,2),m);x.rotation.y=Math.PI;x.position.z=-.0915;return x;}
export function lily(t,v='c'){
  const b=LILY[v],g=new T.Group(),body=new T.Group(),slot=new T.Group(),SILVER='#e3b04b';
  const metal=new T.MeshPhysicalMaterial({color:SILVER,metalness:1,roughness:.2,envMapIntensity:1.15}),bm=new T.MeshPhysicalMaterial({color:'#d9ab52',metalness:.55,roughness:.42,envMapIntensity:.8});
  const back=new T.ExtrudeGeometry(shapes(b.edge),{depth:.05,bevelEnabled:true,bevelThickness:.03,bevelSize:.018,bevelOffset:-.018,bevelSegments:6});back.translate(0,0,-.06);const edge=toCreasedNormals(back,.7);{const p=edge.attributes.position,n=edge.attributes.normal;for(let i=0;i<p.count;i+=3){const z=p.getZ(i);if(z===p.getZ(i+1)&&z===p.getZ(i+2))for(let j=0;j<3;j++)n.setXYZ(i+j,0,0,z<0?-1:1);}} // 邊要滑，不能有一格一格的紋
  const top=new T.ExtrudeGeometry(shapes(b.line),{depth:.045,bevelEnabled:true,bevelThickness:.010,bevelSize:.0055,bevelOffset:-.0055,bevelSegments:4});
  body.add(new T.Mesh(edge,[bm,metal]),new T.Mesh(dome(top,.62),metal));
  const vm=new T.Mesh(new T.ExtrudeGeometry(shapes(b.veins),{depth:.012,bevelEnabled:false}),new T.MeshPhysicalMaterial({color:'#d2a03c',metalness:.75,roughness:.35,envMapIntensity:.9}));vm.position.z=.0385;body.add(vm);
  const enamel=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.28,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.5,...o});
  // 深藍底：整片墊在花的下面；還沒填色的花瓣露出來的也是它
  const fg=new T.ExtrudeGeometry(shapes(b.edge),{depth:.004,bevelEnabled:false});fg.translate(0,0,.021);/* 側面不畫：跟金邊貼在同一個面，靠近看會露出藍色碎線 */body.add(new T.Mesh(dome(fg,.3),[enamel('#22357f',{envMapIntensity:.06,clearcoat:0,roughness:.75}),new T.MeshBasicMaterial({visible:false})]));
  const part={},pv=at(...b.throat),ft=at(...b.foot);
  for(const c of b.cells){const P=new T.Group();let best=null,bd=1e9;const goal=/^g/.test(c.k)?ft:/^rib/.test(c.k)?at(b.throat[0]*.35+b.foot[0]*.65,b.throat[1]*.35+b.foot[1]*.65):pv;
    for(const r of V2(c.p))for(const p of r){const d=p.distanceTo(goal);if(d<bd){bd=d;best=p;}}
    if(c.on){const q=new T.Box2();for(const r of V2(c.p))q.union(box(r));best=q.getCenter(new T.Vector2());}
    const U={c:{value:goal.clone()},r:{value:9}},m=enamel(c.c,c.on?{emissive:c.c,emissiveIntensity:.3}:/^(g|rib)/.test(c.k)?{}:{envMapIntensity:.62});
    // 填色：從花心（葉子從莖底）往外漫開，不縮放，所以不會跑出自己那一格
    if(!c.on){best=new T.Vector2();let a=9,z=0;for(const r of V2(c.p))for(const p of r){const d=p.distanceTo(goal);a=Math.min(a,d);z=Math.max(z,d);}P.userData.f=x=>{U.r.value=mix(a-.02,z+.04,x);};
      m.customProgramCacheKey=()=>'lily-'+(/^[pg]/.test(c.k)?c.k[0]:'x');m.onBeforeCompile=q=>{q.uniforms.uC=U.c;q.uniforms.uR=U.r;q.vertexShader='varying vec2 vQ;\n'+q.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=position.xy;');q.fragmentShader='varying vec2 vQ;uniform vec2 uC;uniform float uR;\n'+(/^p/.test(c.k)?q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat dT=distance(vQ,uC);diffuseColor.rgb*=mix(mix(vec3(.30,.46,.03),vec3(1.),smoothstep(.02,.44,dT)),vec3(.80,.80,.93),smoothstep(.42,.8,dT)*.6);'):/^g/.test(c.k)?q.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(1.,.72,smoothstep(.1,.9,distance(vQ,uC)));'):q.fragmentShader).replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(distance(vQ,uC)>uR)discard;');};}
    for(const s of shapes(c.p)){const e=new T.ExtrudeGeometry(s,{depth:c.on?.046:.034,bevelEnabled:true,bevelThickness:.012,bevelSize:.010,bevelOffset:0,bevelSegments:4});if(c.flat)e.translate(0,0,.0045);dome(e,c.on?1.2:.35);e.translate(-best.x,-best.y,0);P.add(new T.Mesh(e,m));}
    P.position.set(best.x,best.y,0);P.userData.at=best;body.add(P);part[c.k]=P;}
  let txt=backText(t,v);body.add(txt);const setText=n=>{body.remove(txt);txt.geometry.dispose();txt.material.map.dispose();txt.material.alphaMap.dispose();txt.material.dispose();txt=backText(n,v);body.add(txt);};
  // 共用的圓凹槽：每個月都一樣，只看得到要寫幾部
  const sm=new T.MeshPhysicalMaterial({color:'#222c5c',metalness:.5,roughness:.55,transparent:true}),sf=new T.MeshPhysicalMaterial({color:'#121a3c',metalness:.3,roughness:.75,transparent:true});
  const pr=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI;pr.push(new T.Vector2((43+2.6*Math.cos(a))*K,4*K*Math.sin(a)));}const fr=new T.LatheGeometry(pr,120);fr.rotateX(Math.PI/2);slot.add(new T.Mesh(fr,sm),new T.Mesh(new T.CircleGeometry(41*K,96),sf));
  const on=enamel('#ffc62e',{emissive:'#ffc62e',emissiveIntensity:.55,roughness:.2}),off=new T.MeshPhysicalMaterial({color:'#070c22',roughness:.6}),sp=new T.SphereGeometry(1,24,16);
  const c0=(()=>{const q=new T.Box2();for(const r of V2(b.edge))q.union(box(r));return q.getCenter(new T.Vector2());})();body.position.set(-c0.x,-c0.y,0);
  const dots=[0,1,2].map(i=>{const a=-Math.PI/2+(i-1)*.17,x=new T.Mesh(sp,on),e=part['s'+i].userData.at;x.userData={p:new T.Vector3(42.1*K*Math.cos(a),42.1*K*Math.sin(a),.07),e:new T.Vector3(e.x-c0.x,e.y-c0.y,.07)};return x;});
  const holder=new T.Group();holder.add(body);g.add(holder,slot,...dots);
  const sc=(k,s)=>{const P=part[k];if(!P)return;P.visible=s>.02;if(P.userData.f){P.userData.f(s);return;}P.scale.set(Math.max(s,.02),Math.max(s,.02),mix(.7,1,s));};
  // 顏色一塊一塊填：莖葉 → 前面那一片 → 兩側 → 上面三片；花蕊最後
  const FILL={green:[1.35,.6],g1:[1.35,.35],g2:[1.45,.55],g3:[1.45,.55],g4:[1.35,.5],t:[1.75,.45],rib2:[2.1,.45],rib:[1.95,.45],p0:[2.05,.5],p1:[2.05,.5],p2:[2.05,.5],p3:[2.3,.55],p4:[2.3,.55],p5:[2.3,.55]},LAND=[2.95,3.2,3.45];
  const full=()=>{holder.position.y=0;slot.visible=false;dots.forEach(d=>d.visible=false);holder.visible=true;holder.scale.setScalar(1);holder.position.z=0;for(const k in part)sc(k,1);};
  /** 解鎖在第 k 秒的樣子 */
  const pose=(k,lit)=>{
    const out=ease((k-.75)/.6),grow=io((k-.7)/.75);
    slot.visible=out<1;slot.scale.setScalar(1+.12*out);slot.position.z=-.3*out;sm.opacity=sf.opacity=1-out;
    holder.visible=k>.7;const fin=io((k-3.25)/.6),hs=(.55+.27*grow)+.18*fin,hy=.15*grow*(1-fin);holder.scale.setScalar(hs);holder.position.y=hy;holder.position.z=-.12*(1-grow);
    for(const n in FILL)sc(n,ease((k-FILL[n][0])/FILL[n][1]));
    const pop=k<.3?1:1+.4*Math.sin(Math.PI*clamp((k-.3)/.4));
    dots.forEach((d,i)=>{const f=io((k-(LAND[i]-.55))/.55),{p,e}=d.userData;d.material=lit?(lit[i]>0?on:off):i===2&&k<.3?off:on;d.visible=k<LAND[i];d.position.lerpVectors(p,new T.Vector3(e.x*hs,e.y*hs+hy,e.z),f);d.position.x+=(i-1||.35)*.22*Math.sin(Math.PI*f);d.position.z=.07+.12*Math.sin(Math.PI*f);const r=mix(.054,.062,f)*(lit?1+.06*Math.sin(Math.PI*clamp(lit[i])):i===2?pop:1);d.scale.set(r,r*mix(1,1.35,f),r);
      const q=clamp((k-LAND[i])/.3);sc('s'+i,k<LAND[i]?0:1+.22*Math.sin(Math.PI*q));});
    return{a:-.32*ease((k-3.35)/.75),tilt:.1*ease((k-3.35)/.75)};};
  full();
  const F=p=>({x:p.x-c0.x,y:p.y-c0.y}),bt=at(ROWS[v][1][1],ROWS[v][1][2]-1);
  // 影片鏡頭要對準的三個地方：珠子、開始上色的那一點、背面的字（翻過去所以左右相反）
  const focus={dots:{x:0,y:-42.1*K+.0},heart:F(pv),back:{x:-F(bt).x,y:F(bt).y}};
  return{g,pose,full,setText,focus,sync(){},END:4.2,TEXT:3.8};
}
const FRONT=-.32;
/** 一個畫布，放到哪個框就畫在哪裡 */
export function stage(t,o={}){
  const cv=document.createElement('canvas');cv.className='bx-cv';const v=maker(cv,{keep:o.keep,z:4.55}),R=lily(t,o.v);v.s.environment=studio(v.r);v.s.add(R.g);
  let host=null,a=FRONT,sp=0,goal=FRONT,tilt=.1,tg=.1,un=null,drag=null,env=0,last=0,raf=0,wide=0,vis=true;
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const paint=()=>{const w=calm()||un||drag?0:Math.sin(env*.9)*.1;v.s.environmentRotation.set(0,calm()?0:Math.sin(env*.55)*(.12+.58*Math.max(0,Math.cos(a))),0);R.g.rotation.set(tilt,a+w,0);R.g.updateMatrixWorld(true);R.sync();v.r.render(v.s,v.cam);};
  const fit=()=>{if(!host)return;const w=host.clientWidth;if(!w||w===wide)return;wide=w;v.r.setSize(w,w,false);paint();};
  const ro=new ResizeObserver(fit),see=new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;});
  const near=x=>FRONT+Math.round((x-FRONT)/Math.PI)*Math.PI,side=()=>Math.abs(Math.round((goal-FRONT)/Math.PI))%2;
  const go=x=>{goal=x;if(calm()){a=x;sp=0;}o.side&&o.side(side());};
  const step=n=>{raf=requestAnimationFrame(step);const dt=clamp((n-last)/1e3,0,.05);last=n;if(document.hidden||!host||!vis)return;fit();
    if(un){un.t+=dt;const p=R.pose(un.t);a=p.a;tilt=p.tilt;if(un.t>R.TEXT&&!un.s){un.s=1;un.text&&un.text();}if(un.t>R.END)end();}
    else{if(!drag){for(let q=dt;q>0;q-=1/120){const h=Math.min(q,1/120);sp+=((goal-a)*34-sp*7.5)*h;a+=sp*h;}tilt+=(tg-tilt)*(1-Math.exp(-dt*8));if(!calm())env+=dt;}}
    paint();};
  const end=()=>{if(!un)return;const w=un;un=null;R.full();a=goal=FRONT;sp=0;tilt=.1;if(!w.s&&w.text)w.text();w.done&&w.done();};
  cv.onpointerdown=e=>{if(un||drag||e.button>0)return;cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,t:performance.now(),m:0,id:e.pointerId};sp=0;};
  cv.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientX-drag.x,n=performance.now();a+=d*.011;sp=sp*.5+d*.011/Math.max((n-drag.t)/1e3,.004)*.5;drag.m+=Math.abs(d);drag.x=e.clientX;drag.t=n;tilt=.1+clamp((e.clientY-drag.y)*.004,-.4,.4);};
  cv.onpointerup=cv.onpointercancel=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.m<5&&e.type==='pointerup'){sp=0;go(near(a)+Math.PI);return;}if(performance.now()-d.t>90)sp=0;sp=clamp(sp,-22,22);go(near(a+sp*.35));};
  cv.onkeydown=e=>{if(un)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();go(near(a)+Math.PI);}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(near(a)+(e.key==='ArrowLeft'?-1:1)*Math.PI);}};
  cv.tabIndex=0;cv.setAttribute('role','img');cv.setAttribute('aria-label','徽章：一朵台灣百合。金色描邊，六片白色花瓣，花心黃綠，外側紫紅，三根黃色花蕊，三片綠葉');
  return{cv,
    mount(h){if(un)end();host=h;wide=0;ro.disconnect();see.disconnect();h.appendChild(cv);ro.observe(h);see.observe(h);vis=true;fit();if(!raf){last=performance.now();raf=requestAnimationFrame(step);}},
    spin(){if(!calm()){a=FRONT-Math.PI*2;sp=0;}go(FRONT);},
    face(k){const n=near(a),p=Math.abs(Math.round((n-FRONT)/Math.PI))%2;go(n+(p===k?0:Math.PI));},side,
    unlock(text,done){R.full();if(calm()){a=goal=FRONT;tilt=.1;paint();text&&text();done&&done();return;}un={t:0,text,done};const p=R.pose(0);a=p.a;goal=FRONT;tilt=p.tilt;paint();},
    skip:end,
    text(n){R.setText(n);paint();},
    /** 做影片：畫第 k 秒（k=null 是平常的樣子，a 是角度），畫布邊長 n */
    shot(k,A,n,e){cancelAnimationFrame(raf);raf=0;un=null;if(k===null){R.full();a=A;tilt=.1;}else{const p=R.pose(k);a=p.a;tilt=p.tilt;}un={};env=e;if(wide!==-n){v.r.setPixelRatio(1);v.r.setSize(n,n,false);wide=-n;}paint();un=null;return cv;},
    focus:R.focus,
    /** 做影片：滿版直式的一格。k＝拿到的動畫第幾秒（null＝完成的樣子，a 是角度）；lit＝每顆珠子亮起的進度；鏡頭對準 (x,y)、橫向看到 w 寬、對準的點放在畫面的 (px,py) */
    frame(k,A,lit,C,W,H,e){cancelAnimationFrame(raf);raf=0;if(k===null){R.full();a=A;tilt=.1;}else{const p=R.pose(k,lit);a=p.a;tilt=p.tilt;}
      if(wide!==-W*H){v.r.setPixelRatio(1);v.r.setSize(W,H,false);wide=-W*H;}
      const m=v.cam,z=m.position.z,z0=4.55;m.aspect=W/H;m.fov=2*Math.atan(C.w*H/W/2/z0)*180/Math.PI;m.position.set(C.x,C.y,z0);m.updateProjectionMatrix();m.projectionMatrix.elements[8]-=2*C.px-1;m.projectionMatrix.elements[9]-=1-2*C.py;m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      v.s.environmentRotation.set(0,Math.sin(e*.55)*(.12+.58*Math.max(0,Math.cos(a))),0);R.g.rotation.set(tilt,a,0);R.g.updateMatrixWorld(true);v.r.render(v.s,m);return cv;},
    /** 影片做完，回到平常的樣子 */
    resume(){R.full();v.cam.aspect=1;v.cam.fov=28;v.cam.position.set(0,0,4.55);v.cam.updateProjectionMatrix();a=goal=FRONT;sp=0;tilt=.1;wide=0;v.r.setPixelRatio(Math.min(devicePixelRatio||1,2));fit();if(!raf){last=performance.now();raf=requestAnimationFrame(step);}},
    /** 拍逐格、拍小圖用 */
    still(k,o2={}){cancelAnimationFrame(raf);raf=0;un=null;if(k===null){R.full();a=o2.a??FRONT;tilt=o2.tilt??.1;}else{const p=k>=R.END?(R.full(),{a:FRONT,tilt:.1}):R.pose(k);a=p.a;tilt=p.tilt;}un={};if(o2.env!==undefined)env=o2.env;paint();un=null;return cv.toDataURL('image/png');}};
}
