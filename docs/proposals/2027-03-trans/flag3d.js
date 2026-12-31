// 一週限定的旗子：旗桿跟旗子連成一片的琺瑯旗（使用者選的「一體旗桿」，2026-12-31）。跨性別旗、彩虹旗共用這一份，只換 colors（五條或六條）
// 旗桿是扁的、跟金邊一樣厚，桿頂圓頭裡嵌珠子，跟收音機的天線同一種做法；不放套環和圓球。改了樣子要重跑 shot.mjs 重拍照片
// 舞台（燈光、鏡頭）沿用 draft 的 web/badge3d/model.js；stage() 的介面跟 2 月百合一樣（給收藏盒、拿到動畫、分享影片用）
import {maker,T} from '../../draft/web/badge3d/model.js';
export const TRANS=['#6fdcff','#f8a6bb','#fdfdfe','#f8a6bb','#6fdcff'],RAINBOW=['#e0202c','#f5821f','#f7cf12','#0d8a3c','#1f4fc4','#7a2a98'];
function studio(r){const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(20,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.035,.045,.1),vec3(.6,.64,.78),smoothstep(.2,1.,h));gl_FragColor=vec4(c,1.);}'})));
  const box=(x,y,z,w,h,k,c='#ffffff',roll=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);m.rotateZ(roll);s.add(m);};
  box(-6,7,8,3.2,11,9,'#ffffff',.5);box(-1.5,8,9,.9,11,8,'#ffffff',.5);box(9,2,6,2.4,9,5,'#e6ecff');box(-10,0,2,2,10,4,'#9fb6ff');box(0,-9,6,9,1.6,1.5,'#cfe3e0');box(6,7,-8,6,5,6);box(-7,3,-8,4,8,5,'#e6ecff');box(0,14,0,8,8,5);
  const g=new T.PMREMGenerator(r),t=g.fromScene(s,.012).texture;g.dispose();return t;}
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,ease=x=>{x=clamp(x);return x*x*(3-2*x);},io=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},mix=(a,b,t)=>a+(b-a)*t,K=1/50;
const FONT='"BadgeTC","Noto Sans TC","PingFang TC",sans-serif';

// ── 布的形狀：u 從旗桿到外緣（0～1），v 從上到下（0～1）──
const L=1.60,H=1.12,WY=.074,TH=.054; // 長、高、起伏、厚
const WO=.034,WI=.030,RC=.08,UP=.026,BR=.074; // 金邊往外、往內多寬，四角多圓，金邊多鼓，珠子多大
/** 圓角的地方，布的左右要往內縮多少（u） */
const INS=v=>{const y=Math.min(v,1-v)*H;return y>=RC?.003:(RC-Math.sqrt(Math.max(0,RC*RC-(RC-y)*(RC-y))))/L+.003;};
const ZA=.044,ZM=.098,ZP=-.072;
const W0={amp:1,ph:.62,open:1,z:ZA,flat:1};
/** 布面上一點。w.amp 起伏多大、w.ph 起伏走到哪、w.open 展開到哪（0＝整捲在旗桿上，1＝全開） */
function cloth(u,v,w,o){
  const e=w.open<1?Math.min(u,w.open):u,a=ease((e+.02)*2.1)*w.amp,q=2*Math.PI*(1.12*e-.10*v)-w.ph,h=H*(1-.05*e+.018*a*Math.cos(q));
  o.set(L*e*.985+.018*a*Math.sin(q+1.1)+((.5-v)*.05+.030*Math.sin(2*Math.PI*(v*.95+.12)))*ease(e*1.05)*w.amp,h*(.5-v)+WY*a*Math.sin(q),(w.z??ZA)*a*Math.cos(q+.35));
  if(u>e){/* 還沒展開的那一段：往後捲，正面的顏色在外面 */const r=.040+.042*Math.sqrt(1-e),th=(u-e)*L/r,rr=r*(1-.10*th/6.283),d=Math.sin(th)*rr;o.x+=d;o.y+=d*WY*a*7.037*Math.cos(q)/L;o.z-=r-Math.cos(th)*rr;}
  return o;}
const _a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3(),_n=new T.Vector3();
/** 布面上一點加上沿法線的高度 n */
function lift(u,v,n,w,o){const e=.004;cloth(u,v,w,_a);cloth(u+e,v,w,_b).sub(_a);cloth(u,v+e,w,_c).sub(_a);_n.crossVectors(_c,_b).normalize();return o.copy(_a).addScaledVector(_n,n);}
/** 一塊貼在布上的面：at(i,j) 回 [u,v,n]，i 0～nu、j 0～nv；closeI = 頭尾相接 */
function sheet(nu,nv,at,flip){const N=(nu+1)*(nv+1),uvn=new Float32Array(N*3),g=new T.BufferGeometry(),ix=[];for(let i=0,k=0;i<=nu;i++)for(let j=0;j<=nv;j++){const p=at(i/nu,j/nv);uvn[k++]=p[0];uvn[k++]=p[1];uvn[k++]=p[2];}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;flip?ix.push(a,b,a+1,b,b+1,a+1):ix.push(a,a+1,b,b,a+1,b+1);}
  g.setIndex(ix);g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3),3));const uv=new Float32Array(N*2);for(let i=0;i<N;i++){uv[i*2]=uvn[i*3];uv[i*2+1]=1-uvn[i*3+1];}g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.userData={uvn,seam:null,nu,nv};return g;}
const V=new T.Vector3();
function shape(g,w){const{uvn}=g.userData,p=g.attributes.position;for(let i=0;i<p.count;i++){const v=uvn[i*3+1],u=g.userData.loop?uvn[i*3]:clamp(uvn[i*3],INS(v),1-INS(v));lift(u,v,uvn[i*3+2],w,V);if(g.userData.plate&&w.flat){const m=ease(Math.min(u*L,(1-u)*L,v*H,(1-v)*H)/.13)*w.flat;V.z=mix(V.z,ZP+uvn[i*3+2]+TH,m);}p.setXYZ(i,V.x,V.y,V.z);}p.needsUpdate=true;g.computeVertexNormals();if(g.userData.relief){const n=g.attributes.normal,k=(w.z??ZA)/ZM;for(let i=0;i<n.count;i++){const x=n.getX(i),y=n.getY(i),z=n.getZ(i)*k,l=Math.hypot(x,y,z)||1;n.setXYZ(i,x/l,y/l,z/l);}}
  if(g.userData.loop){/* 頭尾接起來的地方，法線要一樣，不然會有一道痕 */const n=g.attributes.normal,{nu,nv}=g.userData;const fuse=(a,b)=>{const x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l);};for(let j=0;j<=nv;j++)fuse(j,nu*(nv+1)+j);for(let i=0;i<=nu;i++)fuse(i*(nv+1),i*(nv+1)+nv);}
  g.computeBoundingSphere();}
/** 背面的字：跟金屬同色的壓刻（2 月使用者選的那種），右下一道亮邊。列：[欄位, 高度 0～100, 字級, 粗細, 最寬] */
const ROWS=[['name',-15.4,8.0,700],['who',-3.6,7.2,700],['how',8.0,4.7,700],['date',14.8,4.2,700]];
/** 外緣那一圈（圓角長方形，以實際長度計，x：0～L，y：0～H） */
function rimPath(){const R=RC,pts=[],arc=(cx,cy,a0)=>{for(let i=0;i<=14;i++){const a=a0+i/14*Math.PI/2;pts.push([cx+R*Math.cos(a),cy+R*Math.sin(a),Math.cos(a),Math.sin(a)]);}},line=(a,b,n)=>{for(let i=1;i<n;i++)pts.push([mix(a[0],b[0],i/n),mix(a[1],b[1],i/n),a[2],a[3]]);};
  const c=[[L-R,H-R,0],[R,H-R,Math.PI/2],[R,R,Math.PI],[L-R,R,Math.PI*1.5]];
  c.forEach(([x,y,a],i)=>{arc(x,y,a);const s=pts[pts.length-1],d=c[(i+1)%4],a1=d[2],e=[d[0]+R*Math.cos(a1),d[1]+R*Math.sin(a1)];line(s,e,i%2?56:90);});
  pts.push(pts[0]);return pts;}
export function flag(t,o={}){
  const C=o.colors||TRANS,N=C.length,g=new T.Group(),body=new T.Group(),slot=new T.Group(),parts=[],cl=new T.Group();
  const add=(geo,m,to=cl)=>{const x=new T.Mesh(geo,m);x.frustumCulled=false;parts.push(geo);to.add(x);return x;};
  const gold=new T.MeshPhysicalMaterial({color:'#efc364',metalness:1,roughness:.24,envMapIntensity:1.45}),satin=new T.MeshPhysicalMaterial({color:'#e6bb62',metalness:.5,roughness:.46,envMapIntensity:.95});
  const U={value:new T.Vector3(1,W0.ph,1)},UA={value:0};
  // 1 金邊：一整圈，包住整塊的厚度
  const P=rimPath();let rim;
  {const pw=(x,e)=>Math.sign(x)*Math.pow(Math.abs(x),e),M=P.length-1,g1=sheet(M,20,(i,j)=>{const p=P[Math.round(i*M)],a=j*2*Math.PI,c=pw(Math.cos(a),.72),d=c*(c>0?WO:WI);return[(p[0]+p[2]*d)/L,(p[1]+p[3]*d)/H,-TH/2-.004+(TH/2+UP)*pw(Math.sin(a),.72)];});
    g1.userData.loop=1;rim=add(g1,gold);}
  // 2 背面：一整片霧面金屬
  {const b=sheet(110,60,(i,j)=>[i,j,-TH],1);b.userData.plate=1;add(b,satin);}
  // 3 每一條顏色一塊琺瑯
  /* 靠近左右金邊的地方壓低一點：邊緣才整齊，金線也不會戳到金邊上 */const side=u=>ease(Math.min(u,1-u)*L/.085-.35);
  C.forEach((c,k)=>{const v0=k/N,v1=(k+1)/N,geo=sheet(130,16,(i,j)=>{const e=Math.abs(2*j-1);return[i,mix(v0+.001,v1-.001,j),.011+.0100*(1-Math.pow(e,4))*side(i)];});
    geo.userData.relief=1;const m=new T.MeshPhysicalMaterial({color:c,roughness:.42,clearcoat:.35,clearcoatRoughness:.42,envMapIntensity:.42});
    m.customProgramCacheKey=()=>'flag4-'+N;m.onBeforeCompile=s=>{s.uniforms.uW=U;s.uniforms.uA=UA;s.vertexShader='varying vec2 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC=uv;');s.fragmentShader='varying vec2 vC;uniform vec3 uW;uniform float uA;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float fv=1.-vC.y,fq=6.28318*(1.12*vC.x-.10*fv)-uW.y,fa=smoothstep(0.,.42,vC.x+.10)*uW.x*step(vC.x,uW.z+.02),fd=.5-.5*cos(fq+.35);
vec3 deep=diffuseColor.rgb*mix(vec3(.62,.74,.86),vec3(.80,.72,.80),step(.8,diffuseColor.r));if(min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))>.8)deep=vec3(.70,.74,.86);
diffuseColor.rgb=mix(diffuseColor.rgb,deep,clamp(fa*(pow(fd,2.2)*.62+.20*pow(.5+.5*cos(fq*1.+2.35),14.)),0.,1.));`).replace('#include <opaque_fragment>',`float sv=fract(fv*${N}.),ed=smoothstep(.03,.24,sv)*smoothstep(.0,.30,1.-sv);
float ph=fq+1.25+uA*1.9,s1=pow(.5+.5*cos(ph),64.),s2=pow(.5+.5*cos(ph+.02),420.);
float gl=(s1*.28+s2*.26)*ed*smoothstep(.0,.10,vC.x)*smoothstep(0.,.10,1.-vC.x)*step(vC.x,uW.z);
outgoingLight=mix(outgoingLight,vec3(1.),gl);outgoingLight+=vec3(.20)*smoothstep(.055,.015,abs(sv-.135))*(.25+.75*(1.-fd))*smoothstep(.0,.06,vC.x)*smoothstep(0.,.06,1.-vC.x);
#include <opaque_fragment>`);};
    add(geo,m);});
  // 4 顏色之間的金線
  for(let k=1;k<N;k++)add(sheet(130,8,(i,j)=>{const a=j*Math.PI;return[i,k/N-Math.cos(a)*.0115/H,.002+mix(.012,.029,side(i))*Math.sin(a)];}),gold);
  body.add(cl);
  const TILT=(o.tilt??6)*Math.PI/180;body.rotation.z=TILT;
  // 珠子的底座：一圈金屬
  const seat=new T.Group(),ring=new T.Mesh(new T.TorusGeometry(BR+.006,.0145,16,56),gold);seat.add(ring);
  // 6 旗桿：扁的，跟金邊一樣厚；桿頂是圓頭
  const PX=-.050,PT=H/2+.060,PB=-H/2-.200,PW=.064,HR=BR+.042,pole=new T.Group();let shaft,head;
  {const bv={bevelEnabled:true,bevelThickness:.016,bevelSize:.016,bevelOffset:-.016,bevelSegments:6,curveSegments:40},D=TH+.022,ex=(s,d)=>{const e=new T.ExtrudeGeometry(s,{depth:d-.032,...bv});e.translate(0,0,-TH-.008+.016);return e;};
    const lit=(g,w)=>{const p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3();for(let i=0;i<p.count;i++)if(Math.abs(n.getZ(i))>.97){v.set(p.getX(i)/w*.42-.12,.16,Math.sign(n.getZ(i))).normalize();n.setXYZ(i,v.x,v.y,v.z);}return g;};/* 平的面給一點弧度（只改法線），反光才會流動，跟收音機同一個做法 */const cap=new T.Shape();cap.absarc(0,0,HR,0,Math.PI*2);head=new T.Mesh(lit(ex(cap,D+.020),HR),gold);head.geometry.translate(0,0,-.008);
    // 桿身：下端收圓，長的時候只拉長中間
    const s=new T.Shape();s.moveTo(-PW,0);s.absarc(0,PW,PW,Math.PI,Math.PI*2);s.lineTo(PW,1);s.lineTo(-PW,1);shaft=new T.Mesh(lit(ex(s,D),PW),gold);shaft.userData.y=Float32Array.from(shaft.geometry.attributes.position.array);
    pole.add(shaft,head);body.add(pole);}
  const stretch=h=>{const p=shaft.geometry.attributes.position,b=shaft.userData.y;for(let i=0;i<p.count;i++){const y=b[i*3+1];p.setY(i,PB+(y>.5?h+y-1:Math.min(y,h)));}p.needsUpdate=true;};stretch(PT-PB);
  body.add(seat);
  const bead=new T.Vector3(),tmp=new T.Vector3();
  const sit=y=>{bead.set(PX,y,.020);seat.position.copy(bead);};
  let last='',txt=null;
  const wear=w=>{if(txt)txt.visible=w.open===1&&(w.flat??0)===1;const k=[w.amp,w.ph,w.open,w.z,w.flat].map(x=>(x??0).toFixed(4)).join();if(k===last)return;last=k;U.value.set(w.amp,w.ph,w.open);for(const x of parts)shape(x,w);};wear(W0);sit(PT);
  head.position.set(PX,PT,0);shaft.position.x=PX;body.updateMatrixWorld(true);const bb=new T.Box3(),v0=new T.Vector3();for(const m of[rim,shaft,head]){const p=m.geometry.attributes.position;for(let i=0;i<p.count;i++)bb.expandByPoint(v0.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld));}
  const c0=bb.getCenter(new T.Vector3()),sz=bb.getSize(new T.Vector3());
  const cen=(()=>{const p=new T.Vector3();cloth(.5,.5,W0,p);return p.applyAxisAngle(new T.Vector3(0,0,1),TILT);})();
  /* 正面是轉一點角度看的，近的那一側比較大；往左、往下挪一點，看起來才在正中間 */body.position.set(-c0.x-.028,-c0.y-.018,.02);const FIT=(o.fit||2.04)/Math.max(sz.x,sz.y);
  // 背面的字：平平地投影在布上，字不會跟著彎
  const TX={x:cen.x,y:cen.y},TWD=62;
  const textMap=x=>{const n=2048,S=1.6,q=n/100/(S*50/100);const paint=(top,under,bg)=>{const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,n,n);}g.textAlign='center';g.textBaseline='middle';
      for(const[s,y,z,b]of ROWS){let str=x[s]||'',k=z;const f=()=>{g.font=`${b} ${k*q}px ${FONT}`;return g.measureText(str).width<=TWD*q;};while(!f()&&k>2.4)k-=.05;const Y=n/2+y*q;if(under){g.fillStyle=under;g.fillText(str,n/2+.16*q,Y+.2*q);}g.fillStyle=top;g.fillText(str,n/2,Y);}return c;};
    const tx=(c,s)=>{const m=new T.CanvasTexture(c);if(s)m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m;};return{map:tx(paint('#6a4a12','#ffe6a6','#ffe6a6'),1),alphaMap:tx(paint('#fff','#fff','#000'))};};
  {const geo=sheet(110,60,(i,j)=>[mix(.02,.98,i),mix(.02,.98,j),-TH-.0014],1),m=new T.MeshPhysicalMaterial({...textMap(t),transparent:true,metalness:0,roughness:.75,envMapIntensity:.35,polygonOffset:true,polygonOffsetFactor:-2});
    geo.userData.plate=1;shape(geo,W0);const p=geo.attributes.position,uv=geo.attributes.uv,cs=Math.cos(TILT),sn=Math.sin(TILT),S=1.6;for(let i=0;i<p.count;i++){const X=p.getX(i)*cs-p.getY(i)*sn-TX.x,Y=p.getX(i)*sn+p.getY(i)*cs-TX.y;uv.setXY(i,.5-X/S,.5+Y/S);}
    txt=add(geo,m);}
  const setText=x=>{txt.material.map.dispose();txt.material.alphaMap.dispose();Object.assign(txt.material,textMap(x));txt.material.needsUpdate=true;};
  // 共用的圓凹槽：看得到要寫一部（一顆光點），看不到是哪一面旗
  const sm=new T.MeshPhysicalMaterial({color:'#222c5c',metalness:.5,roughness:.55,transparent:true}),sf=new T.MeshPhysicalMaterial({color:'#121a3c',metalness:.3,roughness:.75,transparent:true});
  {const p=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI;p.push(new T.Vector2((43+2.6*Math.cos(a))*K,4*K*Math.sin(a)));}const f=new T.LatheGeometry(p,120);f.rotateX(Math.PI/2);slot.add(new T.Mesh(f,sm),new T.Mesh(new T.CircleGeometry(41*K,96),sf));}
  const on=new T.MeshPhysicalMaterial({color:'#ffcf2e',emissive:'#ffb700',emissiveIntensity:.42,roughness:.2,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.6}),off=new T.MeshPhysicalMaterial({color:'#070c22',roughness:.6});
  const dot=new T.Mesh(new T.SphereGeometry(1,40,28),on),holder=new T.Group(),D0=new T.Vector3(0,-42.1*K,.07);holder.add(body);g.add(holder,slot,dot);
  const ZX=new T.Vector3(0,0,1),BS=new T.Vector3(),inG=(v,hs,o)=>o.copy(v).applyAxisAngle(ZX,TILT).add(body.position).multiplyScalar(hs),FLAT=.62;
  const put=(r,z=1)=>dot.scale.set(r,r,r*mix(1,FLAT,z));
  const full=()=>{slot.visible=false;holder.visible=true;holder.scale.setScalar(FIT);holder.position.set(0,0,0);cl.visible=true;cl.scale.setScalar(1);seat.visible=true;seat.scale.setScalar(1);stretch(PT-PB);head.position.y=PT;head.scale.setScalar(1);wear(W0);sit(PT);dot.visible=true;dot.material=on;inG(bead,FIT,dot.position);put(BR*FIT);};
  const lamp=(k,lit)=>{const l=lit?lit[0]:1;dot.material=lit?(l>0?on:off):k<.3?off:on;return lit?1+.06*Math.sin(Math.PI*clamp(l)):k<.3?1:1+.4*Math.sin(Math.PI*clamp((k-.3)/.4));};
  const turn=k=>({a:-.32*ease((k-3.35)/.75),tilt:.1*ease((k-3.35)/.75)});
  /** 解鎖在第 k 秒的樣子：旗桿從亮點長出來，把珠子頂上去；捲著的旗往右展開 */
  const pose=(k,lit)=>{
    const out=ease((k-.7)/.6),fin=io((k-3.25)/.6),hs=FIT*(.84+.16*fin),gr=io((k-.72)/.88),mv=io((k-1.75)/1.0);
    slot.visible=out<1;slot.scale.setScalar(1+.12*out);slot.position.z=-.3*out;sm.opacity=sf.opacity=1-out;
    const h=mix(.02,PT-PB,gr);stretch(h);head.position.y=PB+h;const hd=ease(gr/.12);head.scale.setScalar(Math.max(hd,.02));seat.visible=hd>.02;seat.scale.setScalar(Math.max(hd,.02));
    tmp.set(PX,PB,.02);inG(tmp,hs,BS);holder.visible=gr>.004;holder.scale.setScalar(hs);holder.position.set((D0.x-BS.x)*(1-mv),(D0.y-BS.y)*(1-mv),0);
    const op=clamp((k-1.6)/1.25),o2=op<.5?2*op*op:1-Math.pow(-2*op+2,2)/2,O=mix(.012,1,o2),set=ease((k-2.9)/.8);cl.visible=k>1.42;
    const pop=ease((k-1.42)/.22);wear({amp:k<1.6?0:mix(1.0+.9*Math.sin(Math.PI*clamp((k-1.6)/1.8)),1,set)*ease((k-1.6)/.5),ph:W0.ph+6.283*(1-io(clamp((k-1.6)/2.1)))*-1,open:O>=.999?1:O,z:mix(ZM,ZA,set),flat:set});cl.scale.set(mix(.2,1,pop),1,mix(.2,1,pop));
    sit(PB+h);inG(bead,hs,dot.position).add(holder.position);const p=lamp(k,lit),f=ease(gr/.2);if(gr<=.004)dot.position.copy(D0);else dot.position.z=mix(D0.z,dot.position.z,f);dot.visible=true;put(mix(.054,BR*hs,f)*p,f);
    return turn(k);};
  full();const h0=inG(bead,FIT,new T.Vector3());
  const focus={dots:{x:0,y:D0.y},heart:{x:h0.x,y:h0.y},back:{x:-(TX.x+body.position.x)*FIT,y:(TX.y+body.position.y)*FIT}};
  return{g,pose,full,setText,focus,look(x){UA.value=x;},sync(){},END:4.2,TEXT:3.8};
}
const FRONT=-.32;
/** 一個畫布，放到哪個框就畫在哪裡 */
export function stage(t,o={}){
  const cv=document.createElement('canvas');cv.className='bx-cv';const v=maker(cv,{keep:o.keep,z:4.55}),R=flag(t,o);v.s.environment=studio(v.r);v.s.add(R.g);
  let host=null,a=FRONT,sp=0,goal=FRONT,tilt=.1,tg=.1,un=null,drag=null,env=0,last=0,raf=0,wide=0,vis=true;
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const paint=()=>{const w=calm()||un||drag?0:Math.sin(env*.9)*(Math.cos(a)<0?.05:.1);v.s.environmentRotation.set(0,calm()?0:Math.sin(env*.55)*(.12+.58*Math.max(0,Math.cos(a))),0);R.g.rotation.set(tilt,a+w,0);R.look(Math.sin(a+w-FRONT));R.g.updateMatrixWorld(true);R.sync();v.r.render(v.s,v.cam);};
  const fit=()=>{if(!host)return;const w=host.clientWidth;if(!w||w===wide)return;wide=w;v.r.setSize(w,w,false);paint();};
  const ro=new ResizeObserver(fit),see=new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;});
  const idx=x=>Math.round((x-FRONT)/Math.PI),rest=n=>FRONT+n*Math.PI+(Math.abs(n)%2?.24:0),near=x=>rest(idx(x)),side=()=>Math.abs(Math.round((goal-FRONT)/Math.PI))%2;
  const go=x=>{goal=x;if(calm()){a=x;sp=0;}o.side&&o.side(side());};
  const step=n=>{raf=requestAnimationFrame(step);const dt=clamp((n-last)/1e3,0,.05);last=n;if(document.hidden||!host||!vis)return;fit();
    if(un){un.t+=dt;const p=R.pose(un.t);a=p.a;tilt=p.tilt;if(un.t>R.TEXT&&!un.s){un.s=1;un.text&&un.text();}if(un.t>R.END)end();}
    else{if(!drag){for(let q=dt;q>0;q-=1/120){const h=Math.min(q,1/120);sp+=((goal-a)*34-sp*7.5)*h;a+=sp*h;}tilt+=(tg-tilt)*(1-Math.exp(-dt*8));if(!calm())env+=dt;}}
    paint();};
  const end=()=>{if(!un)return;const w=un;un=null;R.full();a=goal=FRONT;sp=0;tilt=.1;if(!w.s&&w.text)w.text();w.done&&w.done();};
  cv.onpointerdown=e=>{if(un||drag||e.button>0)return;cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,t:performance.now(),m:0,id:e.pointerId};sp=0;};
  cv.onpointermove=e=>{if(!drag||e.pointerId!==drag.id)return;const d=e.clientX-drag.x,n=performance.now();a+=d*.011;sp=sp*.5+d*.011/Math.max((n-drag.t)/1e3,.004)*.5;drag.m+=Math.abs(d);drag.x=e.clientX;drag.t=n;tilt=.1+clamp((e.clientY-drag.y)*.004,-.4,.4);};
  cv.onpointerup=cv.onpointercancel=e=>{if(!drag||e.pointerId!==drag.id)return;const d=drag;drag=null;if(d.m<5&&e.type==='pointerup'){sp=0;go(rest(idx(a)+1));return;}if(performance.now()-d.t>90)sp=0;sp=clamp(sp,-22,22);go(near(a+sp*.35));};
  cv.onkeydown=e=>{if(un)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();go(rest(idx(a)+1));}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(rest(idx(a)+(e.key==='ArrowLeft'?-1:1)));}};
  cv.tabIndex=0;cv.setAttribute('role','img');cv.setAttribute('aria-label',o.label||'徽章');
  return{cv,
    mount(h){if(un)end();host=h;wide=0;ro.disconnect();see.disconnect();h.appendChild(cv);ro.observe(h);see.observe(h);vis=true;fit();if(!raf){last=performance.now();raf=requestAnimationFrame(step);}},
    spin(){if(!calm()){a=FRONT-Math.PI*2;sp=0;}go(FRONT);},
    face(k){const n=idx(a),p=Math.abs(n)%2;go(rest(n+(p===k?0:1)));},side,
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
      v.s.environmentRotation.set(0,Math.sin(e*.55)*(.12+.58*Math.max(0,Math.cos(a))),0);R.look(Math.sin(a-FRONT));R.g.rotation.set(tilt,a,0);R.g.updateMatrixWorld(true);v.r.render(v.s,m);return cv;},
    /** 影片做完，回到平常的樣子 */
    resume(){R.full();v.cam.aspect=1;v.cam.fov=28;v.cam.position.set(0,0,4.55);v.cam.updateProjectionMatrix();a=goal=FRONT;sp=0;tilt=.1;wide=0;v.r.setPixelRatio(Math.min(devicePixelRatio||1,2));fit();if(!raf){last=performance.now();raf=requestAnimationFrame(step);}},
    /** 拍逐格、拍小圖用 */
    still(k,o2={}){cancelAnimationFrame(raf);raf=0;un=null;if(k===null){R.full();a=o2.a??FRONT;tilt=o2.tilt??.1;}else{const p=k>=R.END?(R.full(),{a:FRONT,tilt:.1}):R.pose(k);a=p.a;tilt=p.tilt;}un={};if(o2.env!==undefined)env=o2.env;paint();un=null;return cv.toDataURL('image/png');}};
}
