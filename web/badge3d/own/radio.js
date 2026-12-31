// 阿嬤講的話：收音機。解鎖動畫、背面刻字、分享影片的鏡頭都在這裡；改了外形要重拍 web/public/badge-ama.webp（tools/badge-own.mjs）
import {T} from '../model.js';
import {PINS} from './pin-data.js';
const K=1/50,V=r=>r.map(([x,y])=>new T.Vector2((x-50)*K,(50-y)*K)),area=T.ShapeUtils.area,TILT=6*Math.PI/180;
const box=r=>new T.Box2().setFromPoints(r),size=b=>(b.max.x-b.min.x)*(b.max.y-b.min.y);
const shapes=rings=>{const R=rings.map(V),out=R.filter(r=>area(r)<0).map(r=>({s:new T.Shape(r),b:box(r)})).sort((a,b)=>size(a.b)-size(b.b));for(const h of R.filter(r=>area(r)>0)){const c=box(h),o=out.find(x=>x.b.containsBox(c));if(o)o.s.holes.push(new T.Path(h));}return out.map(x=>x.s);};
const dome=(g,f)=>{const p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3();for(let i=0;i<p.count;i++)if(n.getZ(i)>.97){v.set(p.getX(i)*f,p.getY(i)*f+.12,1).normalize();n.setXYZ(i,v.x,v.y,v.z);}return g;};
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=x=>{x=clamp(x);return x*x*(3-2*x);},io=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},mix=(a,b,t)=>a+(b-a)*t;
/** 還沒轉斜的座標（跟 pin-cut.cjs 裡畫的一樣）→ 徽章上的位置 */
const at=(x,y)=>{const u=(x-50)*K,v=(50-y)*K;return new T.Vector2(u*Math.cos(TILT)-v*Math.sin(TILT),u*Math.sin(TILT)+v*Math.cos(TILT));};
const rr=(w,h,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.absarc(x+w-r,y+r,r,-Math.PI/2,0);s.lineTo(x+w,y+h-r);s.absarc(x+w-r,y+h-r,r,0,Math.PI/2);s.lineTo(x+r,y+h);s.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI);s.lineTo(x,y+r);s.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5);return s;};
const FONT='"Noto Sans TC","PingFang TC",sans-serif';
/** 背面：主題、暱稱、限定款、日期；別的都不刻 */
function backPlate(t){const W=1500,H=960,w=72*K,h=46*K,paint=(ink,line,bg)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=line;g.lineWidth=7;g.beginPath();g.roundRect(26,26,W-52,H-52,64);g.stroke();
    g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';const txt=(s,y,z,b)=>{g.font=`${b} ${z}px ${FONT}`;g.fillText(s,W/2,y);};const wide=(s,y,z,b)=>{let k=z;do{g.font=`${b} ${k}px ${FONT}`;k-=2;}while(k>40&&g.measureText(s).width>W*.8);g.fillText(s,W/2,y);};txt(t.name,235,150,700);wide(t.who||'',455,190,700);txt(t.how,665,94,600);txt(t.date,800,94,600);return c;};
  const tx=(c,s)=>{const q=new T.CanvasTexture(c);if(s)q.colorSpace=T.SRGBColorSpace;q.anisotropy=8;return q;};
  const geo=new T.ShapeGeometry(rr(w,h,5*K),12),p=geo.attributes.position,uv=geo.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5);
  const m=new T.MeshPhysicalMaterial({map:tx(paint('#3a2a12','#8d7544','#f6e7bf'),1),bumpMap:tx(paint('#000','#555','#fff')),bumpScale:4,metalness:.15,roughness:.5,envMapIntensity:.55});
  return new T.Mesh(geo,m);}
export const label='徽章：阿嬤的收音機。藍綠色機身、米色刻度盤、紅色指針、兩顆黃色旋鈕';
export function radio(t){
  const b=PINS.radio,g=new T.Group(),body=new T.Group(),real=new T.Group(),dark=new T.Group(),slot=new T.Group();
  const metal=new T.MeshPhysicalMaterial({color:b.metal,metalness:1,roughness:.27,envMapIntensity:1.1}),mats=[metal];
  const add=(geo,m)=>{const x=new T.Mesh(geo,m);real.add(x);return x;};
  const back=new T.ExtrudeGeometry(shapes(b.edge),{depth:.05,bevelEnabled:true,bevelThickness:.03,bevelSize:.018,bevelOffset:-.018,bevelSegments:6});back.translate(0,0,-.06);
  const top=new T.ExtrudeGeometry(shapes(b.line),{depth:.045,bevelEnabled:true,bevelThickness:.014,bevelSize:.010,bevelOffset:-.010,bevelSegments:5});
  const bm=new T.MeshPhysicalMaterial({color:b.metal,metalness:.35,roughness:.42,envMapIntensity:.8});mats.push(bm);add(back,[bm,metal]); // 背面那一大片平的不做成鏡面：照到什麼都看得出是同一種淡金
  add(dome(top,.62),metal);
  const enamel=(c,o={})=>{const m=new T.MeshPhysicalMaterial({color:c,roughness:.28,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.5,...o});mats.push(m);return m;},by={};
  const knobs=[];
  // 旋鈕：立起來的圓柱，金屬側邊、收圓角，頂面嵌黃色琺瑯和一道金屬刻痕（兩顆指的方向不一樣）；底下一圈影子才看得出高度。側邊要光滑，加滾花或小珠縮小看會像刺（使用者定的，2026-12-29）
  const KH=.15,KR=5.9*K,km=new T.MeshPhysicalMaterial({color:b.metal,metalness:1,roughness:.3,envMapIntensity:1.1}); // 不跟著指針上色：光點變成旋鈕時整顆一起出現
  const lathe=(p,m)=>new T.Mesh(new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x,y)),72).rotateX(Math.PI/2),m),arc=(r,h,q)=>Array.from({length:9},(_,i)=>{const a=i/8*Math.PI/2;return[r-q+q*Math.cos(a),h-q+q*Math.sin(a)];});
  const shade=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(0,18,18,.75)');q.addColorStop(.6,'rgba(0,18,18,.7)');q.addColorStop(1,'rgba(0,18,18,0)');g.fillStyle=q;g.fillRect(0,0,128,128);const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});mats.push(m);return m;})();
  const knob=i=>{const c=at(73,i?79.5:62.5),x=new T.Group();x.position.set(c.x,c.y,0);
    const sh=new T.Mesh(new T.PlaneGeometry(20.5*K,20.5*K),shade);sh.position.set(c.x+1.5*K,c.y-1.7*K,.0475);real.add(sh);
    x.add(lathe([[KR,.03],...arc(KR,KH,.022),[KR-1.3*K,KH],[KR-1.3*K,KH-.03]],km));
    x.add(lathe([[KR-1.15*K,KH-.02],...arc(KR-1.15*K,KH+.006,.01),[(KR-1.1*K)*.5,KH+.011],[0,KH+.013]],new T.MeshPhysicalMaterial({color:'#ffc62e',roughness:.28,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.5,emissive:'#ffc62e',emissiveIntensity:.15})));
    const e=new T.ExtrudeGeometry(rr(1.25*K,3.4*K,.6*K),{depth:.014,bevelEnabled:true,bevelThickness:.008,bevelSize:.005,bevelSegments:3});e.translate(0,2.1*K,KH+.008);const n=new T.Mesh(e,km);n.rotation.z=TILT+(i?-.85:.6);x.add(n);
    body.add(x);knobs.push({x});};
  for(const c of b.cells)for(const s of shapes(c.p)){const e=new T.ExtrudeGeometry(s,{depth:.034,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelOffset:0,bevelSegments:4});if(c.flat)e.translate(0,0,.0025);dome(e,.35);
    if(c.on){e.dispose();knob(knobs.length);}
    else add(e,by[c.c+(c.flat||'')]||=enamel(c.c));}
  // 指針：一條細的紅色，不加金屬邊（加了像拉桿），是唯一會動的零件
  const needle=new T.Group(),N=(w,h,z,d,m)=>{const e=new T.ExtrudeGeometry(rr(w*K,h*K,.6*K),{depth:d,bevelEnabled:true,bevelThickness:.008,bevelSize:.006,bevelSegments:3});e.translate(0,0,z);needle.add(new T.Mesh(e,m));};
  const nr=new T.MeshPhysicalMaterial({color:'#d8322a',roughness:.28,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.5});
  N(2,15.6,.045,.012,nr);needle.rotation.z=TILT;body.add(needle);
  const plate=backPlate(t),pc=at(50,61.5),bk=new T.Group();plate.rotation.y=Math.PI;bk.add(plate);bk.rotation.z=TILT;bk.position.set(pc.x,pc.y,-.0915);real.add(bk);mats.push(plate.material);
  /** 換背面的字（看別人的徽章刻別人的暱稱） */
  const write=t=>{const n=backPlate(t),m=plate.material,x=n.material;m.map.dispose();m.bumpMap.dispose();m.map=x.map;m.bumpMap=x.bumpMap;x.dispose();n.geometry.dispose();};
  // 還沒掃到的那一半：同一個外形、霧面深色
  const dm=new T.MeshPhysicalMaterial({color:'#1d2750',metalness:.5,roughness:.6}),dg=back.clone();dg.scale(1,1,1);dark.add(new T.Mesh(dg,dm),new T.Mesh(top,dm));
  body.add(real,dark);
  // 共用的圓凹槽：每個月都一樣，只看得到要寫幾部
  const sm=new T.MeshPhysicalMaterial({color:'#222c5c',metalness:.5,roughness:.55,transparent:true}),sf=new T.MeshPhysicalMaterial({color:'#121a3c',metalness:.3,roughness:.75,transparent:true});
  const pr=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI;pr.push(new T.Vector2((43+2.6*Math.cos(a))*K,4*K*Math.sin(a)));}const fr=new T.LatheGeometry(pr,120);fr.rotateX(Math.PI/2);slot.add(new T.Mesh(fr,sm));const fl=new T.Mesh(new T.CircleGeometry(41*K,96),sf);slot.add(fl);
  const on=new T.MeshPhysicalMaterial({color:'#ffc62e',emissive:'#ffc62e',emissiveIntensity:.55,roughness:.2,clearcoat:1}),off=new T.MeshPhysicalMaterial({color:'#070c22',roughness:.6,transparent:true}),sp=new T.SphereGeometry(1,24,16);
  const dots=[0,1].map(i=>{const a=-Math.PI/2+(i-.5)*.17,x=new T.Mesh(sp,i?off:on);x.userData.p=new T.Vector3(42.1*K*Math.cos(a),42.1*K*Math.sin(a),.07);return x;});
  const c0=(()=>{const q=new T.Box2();for(const r of b.edge)q.union(box(V(r)));return q.getCenter(new T.Vector2());})();body.position.set(-c0.x,-c0.y,0);
  const holder=new T.Group();holder.add(body);g.add(holder,slot,...dots);
  const kp=[at(73,62.5),at(73,79.5)].map(p=>new T.Vector3(p.x-c0.x,p.y-c0.y,KH));
  const u=new T.Vector3(Math.cos(TILT),Math.sin(TILT),0),A=new T.Plane(),B=new T.Plane();
  const put=x=>{const p=at(x,43.5);needle.position.set(p.x,p.y,0);};
  const REST=66;
  let wiped=1e9;
  const clip=x=>{wiped=x;const full=x>200;for(const m of mats)m.clippingPlanes=full?null:[A];dark.visible=!full;dm.clippingPlanes=[B];};
  const sync=()=>{if(wiped>200)return;const s=(wiped-50)*K;A.normal.copy(u).negate();A.constant=s;B.normal.copy(u);B.constant=-s;body.updateWorldMatrix(true,false);A.applyMatrix4(body.matrixWorld);B.applyMatrix4(body.matrixWorld);};
  const full=()=>{slot.visible=false;dots.forEach(d=>d.visible=false);holder.visible=true;holder.scale.setScalar(1);holder.position.z=0;knobs.forEach(k=>{k.x.visible=true;k.x.scale.setScalar(1);});needle.visible=true;put(REST);clip(1e9);};
  /** 解鎖在第 k 秒的樣子。凹槽 → 第二顆亮 → 兩顆光點變成旋鈕 → 指針滑到哪裡，顏色就到哪裡 */
  const pose=(k,lit)=>{
    const out=ease((k-.85)/.6),grow=io((k-.8)/.75),fly=io((k-.8)/.75);
    slot.visible=out<1;slot.scale.setScalar(1+.12*out);slot.position.z=-.3*out;sm.opacity=sf.opacity=off.opacity=1-out;
    holder.visible=k>.8;holder.scale.setScalar(.6+.4*grow);holder.position.z=-.12*(1-grow);
    const pop=k<.4?1:1+.4*Math.sin(Math.PI*clamp((k-.4)/.4));dots[1].material=(lit?lit[1]<=0:k<.4)?off:on;
    dots.forEach((d,i)=>{const r=mix(.054,.1,fly)*(lit?1+.06*Math.sin(Math.PI*clamp(lit[i])):i?pop:1);d.visible=k<1.55;d.position.lerpVectors(d.userData.p,kp[i],fly);d.position.y+=.16*Math.sin(Math.PI*fly)*(i?-1:1)*.4;d.scale.set(r,r,mix(r,.03,fly));});
    knobs.forEach(q=>{q.x.visible=k>=1.5;});
    const w=mix(2,99,.5-.5*Math.cos(Math.PI*clamp((k-1.55)/1.3)));needle.visible=k>=1.5;put(k<2.85?clamp(w,15.5,84.5):mix(84.5,REST,io((k-2.85)/.5)));clip(k>=2.85?1e9:w);
    return{a:-.32*ease((k-2.75)/.75),tilt:.1*ease((k-2.75)/.75)};};
  full();
  // 影片的鏡頭（film.js）：珠子特寫 → 兩顆飛過去變成旋鈕 → 跟著指針從左掃到右（掃到哪裡上色到哪裡）→ 整台 → 背面 → 主題名
  const F=(x,y)=>{const p=at(x,y);return{x:p.x-c0.x,y:p.y-c0.y};},L0=F(24,48),L1=F(76,48),kn=F(66,68),bc=F(50,61.5),D={x:0,y:-42.1*K};
  const focus={bloom:{...F(15.5,43.5),t:4.35},
    time:t=>t<2.95?0:t<3.8?mix(.7,1.55,(t-2.95)/.85):t<4.25?1.55:t<5.75?mix(1.55,2.85,(t-4.25)/1.5):2.85+(t-5.75)*1.05,
    L:[[0,{...D,w:.66,px:.5,py:.36}],[2.85,{...D,w:.6,px:.5,py:.36},ease],[3.75,{...kn,w:1.3,px:.5,py:.45}],[4.4,{...L0,w:1.12,px:.5,py:.45},ease],[5.7,{...L1,w:1.12,px:.5,py:.45},ease],
      [6.45,{x:0,y:0,w:2.3,px:.5,py:.45}],[6.65,{x:0,y:0,w:2.26,px:.5,py:.45},ease],[7.75,{x:-bc.x,y:bc.y,w:1.98,px:.5,py:.45}],[8.9,{x:-bc.x,y:bc.y,w:1.9,px:.5,py:.45},x=>x],[10,{x:0,y:0,w:2.4,px:.5,py:.345}],[12,{x:0,y:0,w:2.36,px:.5,py:.345},ease]]};
  return{g,pose,full,sync,write,focus,label,END:3.6,TEXT:3.35};
}
