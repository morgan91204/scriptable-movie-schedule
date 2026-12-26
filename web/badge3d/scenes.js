// 徽章的圖案，一枚一個小場景（2026-12-26 重做：先跟獨立的設計審查員討論方向，再做、再送審）。
// 共同的規則：一枚一個主角、占盤面 65～85%、至少一處被外框裁到；主體是有顏色的琺瑯或玻璃，銀色只留給外框；
// 珠子＝要做幾次，一定是畫面裡「亮起來的那個東西」；底色是左上亮、右下暗的漸層，沒有裝飾底紋。
// 座標：盤面中心 (0,0)、半徑 0.81，y 向上，z 朝自己（底 0.03、次要 0.05、主體 0.10～0.13、珠子 0.18）。變形都先算進頂點，出血的部分才裁得準
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const R=.8,V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
/** 超出盤面的裁掉（像琺瑯填到外框為止） */
const trim=m=>{m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vIn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvIn=position.xy;');s.fragmentShader='varying vec2 vIn;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(length(vIn)>'+R+')discard;');};return m;};
const mat=(c,o={})=>trim(new T.MeshPhysicalMaterial({color:c,metalness:.12,roughness:.34,clearcoat:.7,clearcoatRoughness:.18,envMapIntensity:.7,side:T.DoubleSide,...o}));
const tint=(o={})=>mat('#ffffff',{vertexColors:true,...o});
const glass=(c,op,o={})=>mat(c,{transparent:true,opacity:op,depthWrite:false,roughness:.12,clearcoat:1,clearcoatRoughness:.05,...o});
/** 參數曲面：f(u,v) → [x,y,z]，c(u,v) → 顏色 */
function surf(f,A,B,c){const p=[],k=[],x=[];for(let i=0;i<=A;i++)for(let j=0;j<=B;j++){const u=i/A,v=j/B;p.push(...f(u,v));if(c){const q=c(u,v);k.push(q.r,q.g,q.b);}}
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;x.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(c)g.setAttribute('color',new T.Float32BufferAttribute(k,3));g.setIndex(x);g.computeVertexNormals();return g;}
const poly=pts=>{const s=new T.Shape();pts.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x,y));s.closePath();return s;};
/** 擠出的板子：圓角倒角，z = 底面高度、d = 厚度 */
const slab=(s,z,d,b=.018)=>{const g=new T.ExtrudeGeometry(s,{depth:Math.max(.001,d-b),bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:5,curveSegments:48});g.translate(0,0,z);return g;};
const tube=(pts,r,n=90)=>{const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal');return new T.TubeGeometry(c,n,r,18);};
const S=1024,X=x=>(x/2+.5)*S,Y=y=>(.5-y/2)*S;
/** 底：左上亮、右下暗；dark(g) 可以再畫影子或場景的底色 */
export function ground([a,b],dark){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),q=g.createRadialGradient(X(-.4),Y(.5),0,X(-.05),Y(.05),S*.5);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,S,S);if(dark)dark(g);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshPhysicalMaterial({map:t,metalness:.1,roughness:.5,clearcoat:.35,clearcoatRoughness:.3,envMapIntensity:.45});}
const path=(g,pts,dx=0,dy=0)=>{g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](X(x+dx),Y(y+dy)));g.closePath();};
/** 主體落在底上的影子（光從左上來，影子往右下） */
const shade=(g,pts,a=.5,d=.05,blur=26)=>{g.save();g.filter=`blur(${blur}px)`;g.fillStyle=`rgba(2,4,20,${a})`;path(g,pts,d,-d);g.fill();g.restore();};
const mesh=(g,m)=>new T.Mesh(g,m);

/** 農曆七月：鬼門開。門往裡開了一條縫，黑裡有一雙眼睛在看你 */
function ghost(){
  // 門板：左邊是鉸鏈（近、高），右邊往裡退（遠、低一點），用梯形做出透視
  const x0=-.95,x1=.03,top=x=>lerp(1.06,.72,(x-x0)/(x1-x0)),bot=x=>lerp(-.78,-.52,(x-x0)/(x1-x0)),zz=x=>lerp(.15,.02,(x-x0)/(x1-x0));
  const at=(u,v)=>{const x=lerp(x0,x1,u);return[x,lerp(bot(x),top(x),v)];};
  const inset=(u0,u1,v0,v1)=>{const P=[],n=14;for(let i=0;i<=n;i++)P.push(at(lerp(u0,u1,i/n),v0));for(let i=0;i<=n;i++)P.push(at(u1,lerp(v0,v1,i/n)));for(let i=n;i>=0;i--)P.push(at(lerp(u0,u1,i/n),v1));for(let i=n;i>=0;i--)P.push(at(u0,lerp(v0,v1,i/n)));return P;};
  const lean=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+zz(p.getX(i)));g.computeVertexNormals();return g;};
  const holes=[[.3,.86,.07,.4],[.3,.86,.49,.93]],leaf=poly(inset(0,1,0,1));for(const h of holes)leaf.holes.push(new T.Path(inset(...h).map(p=>new T.Vector2(...p))));
  const door=lean(slab(leaf,0,.07,.02)),back=lean(slab(poly(inset(.02,.98,.01,.99)),-.012,.02,.004)),raise=holes.map(([a,b,c,d])=>lean(slab(poly(inset(a+.075,b-.06,c+.045,d-.045)),.004,.045,.022)));
  const jamb=slab(poly([[.44,-.62],[.95,-.62],[.95,1],[.44,1]]),.03,.13,.022);
  const edge=lean(slab(poly([at(.985,.004),at(1.012,.004),at(1.012,.996),at(.985,.996)]),.012,.062,.006)),lip=slab(poly([[.425,-.6],[.452,-.6],[.452,1],[.425,1]]),.05,.1,.006);
  const knob=new T.SphereGeometry(.052,28,20);knob.scale(1,1,.8);{const[x,y]=at(.93,.445);knob.translate(x,y,zz(x)+.1);}
  const g=new T.Group();
  g.add(mesh(door,mat('#4a49a6',{roughness:.42,clearcoat:.45})),mesh(back,mat('#23225c',{roughness:.6,clearcoat:.2})),mesh(mergeGeometries(raise),mat('#403f97',{roughness:.42,clearcoat:.45})),mesh(jamb,mat('#2f2e78',{roughness:.5,clearcoat:.3})),
    mesh(mergeGeometries([edge,lip]),mat('#a9b4ff',{emissive:'#5f70ff',emissiveIntensity:.55,roughness:.3})),mesh(knob,mat('#14133a',{metalness:.7,roughness:.3})));
  return{g,floor:ground(['#0a0a24','#03030c'],c=>{
    // 地板：門縫裡的黑漫出來一點，門外的地有冷光
    const q=c.createLinearGradient(0,Y(-.5),0,Y(-.85));q.addColorStop(0,'#2a2a70');q.addColorStop(1,'#15153f');c.fillStyle=q;path(c,[[-1,-.8],[.03,-.525],[.44,-.62],[1,-.62],[1,-1],[-1,-1]]);c.fill();
    c.save();c.filter='blur(14px)';c.fillStyle='rgba(2,2,12,.85)';path(c,[[.02,-.5],[.45,-.6],[.24,-.86],[-.22,-.84]]);c.fill();c.restore();}),
    beads:[[.165,.115,.085,.047,1,1.18],[.325,.132,.085,.047,1,1.18]]};}

/** 談戀愛：一杯兩根吸管。兩根吸管彎出來的空隙隱約是一顆心，不畫愛心 */
function love(){
  const tilt=.42,cy=Math.cos(tilt),sy=Math.sin(tilt),FL=.36,TOP=-.12;
  /** 杯子的旋轉體：先轉成微微俯視，再壓扁 */
  const spin=(r,y,a)=>{const x=r*Math.cos(a),z=r*Math.sin(a);return[x,TOP+y*cy-z*sy,.13+(z*cy+y*sy)*FL];};
  const H=-1.05,rad=y=>.47+y*.13,TAU=Math.PI*2,wall=(r0,y0,y1,c)=>surf((u,v)=>{const y=lerp(y0,y1,u);return spin(rad(y)-r0,y,v*TAU);},24,72,c);
  const body=wall(0,0,H),rim=surf((u,v)=>{const a=u*TAU,b=v*TAU;return spin(rad(0)-.012+.02*Math.cos(b),.02*Math.sin(b),a);},96,12);
  const LQ=-.17,liquid=wall(.035,LQ,H,u=>C('#7b46d8').lerp(C('#3d1b90'),u)),face=surf((u,v)=>spin((rad(LQ)-.035)*u,LQ,v*TAU),8,72,u=>C('#c79dff').lerp(C('#9a63ee'),u));
  // 吸管：從液面出來，往外彎、到上面再往裡靠
  const straw=(s,z)=>tube([[s*-.10,-.62,.1+z],[s*-.03,-.24,.13+z],[s*.13,.06,.15+z],[s*.36,.3,.16+z],[s*.40,.50,.165+z],[s*.27,.62,.17+z],[s*.135,.555,.17+z]],.041);
  const ringAt=(s,z)=>{const g=new T.TorusGeometry(.041,.011,10,28);g.rotateX(Math.PI/2);g.rotateZ(s*1.05);g.translate(s*.135,.555,.17+z);return g;};
  const g=new T.Group(),add=(q,m,o=0)=>{const x=mesh(q,m);x.renderOrder=o;g.add(x);};
  add(liquid,tint({roughness:.25}),1);add(face,tint({roughness:.18}),1);
  add(straw(-1,0),mat('#eef1ff',{roughness:.22}),2);add(straw(1,.012),mat('#7f8dff',{roughness:.22}),2);add(mergeGeometries([ringAt(-1,0)]),mat('#ffffff'),2);add(ringAt(1,.012),mat('#a5afff'),2);
  add(body,glass('#d9c2ff',.26),3);add(rim,mat('#efe4ff',{roughness:.12,clearcoat:1}),4);
  const cup=[[-.47,-.12],[.47,-.12],[.34,-1],[-.34,-1]];
  return{g,floor:ground(['#9a4be0','#3a126c'],c=>{shade(c,cup,.5,.07,30);c.save();c.filter='blur(12px)';c.strokeStyle='rgba(20,2,50,.45)';c.lineWidth=44;c.lineCap='round';for(const s of[-1,1]){c.beginPath();c.moveTo(X(s*.05+.04),Y(-.12));c.bezierCurveTo(X(s*.3+.04),Y(.12),X(s*.55+.04),Y(.5),X(s*.17+.04),Y(.57));c.stroke();}c.restore();}),
    beads:[[-.118,.525,.18,.05,1,1],[.118,.525,.192,.05,1,1]]};}

/** 高分補課：遺珠。錯過的好片撈回來，貝殼裡兩顆珍珠 */
function top(){
  const wave=(a,k)=>1+k*Math.cos(a*7+.5)*Math.pow(Math.abs(Math.sin(a)),1.2);
  // 上殼：看到的是內面，中間凹進去、邊緣往前翻；略偏右、往右上斜
  const CX=.05,CY=-.2,deep=C('#07264f'),mid=C('#3d8fbe'),pale=C('#e2f2fb');
  const up=(r,a)=>{const w=wave(a,.045),x=r*.74*Math.cos(a)*w,y=r*.88*Math.sin(a)*w;return[CX+x+y*.10,CY+y,.05+.1*r*r+.012*Math.sin(r*30)*r];};
  const inner=surf((u,v)=>up(u,lerp(-.18,Math.PI+.18,v)),36,120,(u,v)=>u<.55?deep.clone().lerp(mid,ss(.1,.55,u)):mid.clone().lerp(pale,ss(.55,.95,u)));
  const lipU=surf((u,v)=>{const a=lerp(-.18,Math.PI+.18,u),b=v*Math.PI*2,p=up(1,a);return[p[0]+.026*Math.cos(b)*Math.cos(a),p[1]+.026*Math.cos(b)*Math.sin(a),p[2]+.026*Math.sin(b)];},120,12);
  // 下殼：外面朝自己，圓鼓鼓的，上緣跟著起伏；左下被外框裁掉
  const lw=x=>-.30+.05*Math.cos(x*9.5+.6)-.10*(1-x*x*1.2),half=.80;
  const low=surf((u,v)=>{const x=lerp(-half,half,u),e=Math.sqrt(Math.max(0,1-(x/half)**2)),y0=lw(x)*(.55+.45*e)-.12*(1-e),y1=-.36-.62*e,y=lerp(y0,y1,v);return[CX+x-.02,y,.06+.13*Math.sin(Math.PI*Math.min(1,v*.55+.22))*Math.pow(e,.6)];},90,40,(u,v)=>C('#3f86d6').lerp(C('#123a78'),ss(0,.9,v+.05*Math.sin(v*26))));
  const lipL=surf((u,v)=>{const x=lerp(-half,half,u),e=Math.sqrt(Math.max(0,1-(x/half)**2)),y0=lw(x)*(.55+.45*e)-.12*(1-e),b=v*Math.PI*2;return[CX+x-.02,y0+.03*Math.cos(b),.06+.13*Math.sin(Math.PI*.22)*Math.pow(e,.6)+.03*Math.sin(b)];},120,12);
  const g=new T.Group();g.add(mesh(inner,tint({roughness:.22,clearcoat:1,clearcoatRoughness:.1})),mesh(low,tint({roughness:.3,clearcoat:.9})),mesh(mergeGeometries([lipU,lipL]),mat('#eaf6ff',{roughness:.2,clearcoat:1})));
  const out=[];for(let i=0;i<=40;i++){const p=up(1,i/40*Math.PI);out.push([p[0],p[1]]);}out.push([-.75,-.4],[-.3,-.95],[.4,-.95],[.85,-.4]);
  return{g,floor:ground(['#1590b4','#04283f'],c=>shade(c,out,.55,.07,34)),beads:[[-.13,-.165,.17,.105,1,1],[.15,-.135,.17,.105,1,1]]};}

// talk = 解鎖時從兩顆珠子各自往外亮（model.js 的 front）
/** 阿嬤講的話：老房子的鐵窗花。一大一小兩個捲花面對面，像兩個人在講話；窗裡兩盞燈還亮著（不用收音機、嘴巴：手語也是家裡的話） */
function ama(){
  const k=.815,spiral=(cx,cy,r0,r1,turn,a0,dir,stem)=>{const P=[];for(let i=0;i<24;i++)P.push(V(stem*k,lerp(-1.05,cy,i/24)*k,.11));
    
    const n=90;for(let i=0;i<=n;i++){const t=i/n,a=a0+dir*t*turn*Math.PI*2,r=lerp(r0,r1,Math.pow(t,1.7));P.push(V((cx+r*Math.cos(a))*k,(cy+r*Math.sin(a))*k,.11));}return P;};
  const big=spiral(-.26,.16,.42,.18,1.15,Math.PI,-1,-.68),small=spiral(.46,-.16,.30,.14,1.1,0,1,.76);
  // 扁鐵條：粗細一致、末端平切（圓頭會像蕨類的嫩芽）；直桿往下緩緩後退，收進外框裡
  const iron=(P,w,cx,cy)=>{w*=k;const Q=new T.CatmullRomCurve3(P,false,'centripetal').getSpacedPoints(260),L=[],R2=[];Q.forEach((p,i)=>{const a=Q[Math.max(0,i-1)],b=Q[Math.min(Q.length-1,i+1)],d=Math.hypot(b.x-a.x,b.y-a.y),nx=-(b.y-a.y)/d*w,ny=(b.x-a.x)/d*w;L.push([p.x+nx,p.y+ny]);R2.unshift([p.x-nx,p.y-ny]);});
    const g=slab(poly([...L,...R2]),.075,.07,.014),p=g.attributes.position,sx=P[0].x;for(let i=0;i<p.count;i++)if(Math.abs(p.getX(i)-sx)<w*1.2)p.setZ(i,p.getZ(i)-lerp(.045,0,Math.min(1,Math.max(0,(p.getY(i)+.86)/(cy*k+.86)))));g.computeVertexNormals();const m=g.attributes.normal;for(let i=0;i<m.count;i++)if(m.getZ(i)>.975)m.setXYZ(i,0,0,1);return g;};
  const bar=y=>slab(poly([[-1,(y-.035)*k],[1,(y-.035)*k],[1,(y+.035)*k],[-1,(y+.035)*k]]),.03,.05,.012);
  const lamp=[[-.185,.085,.42],[.345,-.165,.34]],g=new T.Group();
  g.add(mesh(mergeGeometries([bar(.74),bar(-.56)]),mat('#8ccbb8',{roughness:.42,metalness:.1})),mesh(mergeGeometries([iron(big,.05,-.26,.16),iron(small,.042,.46,-.16)]),mat('#ddf1e6',{roughness:.32,metalness:.1,envMapIntensity:.5})));
  return{g,floor:ground(['#1f9c8c','#063f42'],c=>{
    // 壓花玻璃：四瓣海棠花，很淡
    c.strokeStyle='rgba(255,255,255,.17)';c.lineWidth=.02*S/2;const q=.36*S/2,h=q*.24;
    for(let i=-1;i<S/q+1;i++)for(let j=-1;j<S/q+1;j++){const x=(i+(j%2?.5:0))*q,y=j*q*.86;c.beginPath();for(const[a,b]of[[0,-1],[1,0],[0,1],[-1,0]]){const m=Math.atan2(b,a);c.moveTo(x+a*h*.62+h*.72*Math.cos(m-1.62),y+b*h*.62+h*.72*Math.sin(m-1.62));c.arc(x+a*h*.62,y+b*h*.62,h*.72,m-1.62,m+1.62);}c.stroke();}
    for(const[x,y,r]of lamp){const R1=r*S/2,w=c.createRadialGradient(X(x),Y(y),0,X(x),Y(y),R1);w.addColorStop(0,'rgba(255,246,205,.8)');w.addColorStop(.5,'rgba(248,246,205,.3)');w.addColorStop(1,'rgba(244,246,208,0)');c.fillStyle=w;c.fillRect(0,0,S,S);}
    c.save();c.filter='blur(16px)';c.strokeStyle='rgba(1,20,26,.45)';c.lineCap='round';for(const[P,r]of[[big,.05],[small,.04]]){c.lineWidth=r*2*k*S/2;c.beginPath();P.forEach((p,i)=>c[i?'lineTo':'moveTo'](X(p.x+.045),Y(p.y-.045)));c.stroke();}
    c.lineWidth=.07*k*S/2;for(const y of[.74,-.56]){c.beginPath();c.moveTo(0,Y(y*k-.03));c.lineTo(S,Y(y*k-.03));c.stroke();}c.restore();}),
    talk:1,beads:[[-.185,.085,.06,.06,1,1],[.345,-.165,.06,.05,1,1]]};}

// —— 1 月徽章的三個候選（只放一樣東西；選定後只留一個）——
/** 玉蘭花：半開的一朵，斜斜長在枝上。照實物的樣子：花瓣細長、奶油白，中間收成一支尖尖的，外面幾瓣翹開，下面一段粗的綠花梗有一圈節；兩個小花苞是珠子 */
function magnolia(){
  const g=new T.Group(),white=C('#fff8e2'),shade=C('#bfae86'),root=C('#d6dd9c'),stem=[],node=[];
  const flower=(bx,by,rot,L,z0,m,set)=>{const c=Math.cos(rot),s=Math.sin(rot),put=(x,y,z)=>{x*=m;return[bx+x*c-y*s,by+x*s+y*c,z0+z];};
    // 一瓣：[底部往外的角度, 往外彎多少, 長, 半寬, 高度, 鼓多少, 暗多少]，後面的先畫
    for(const[a0,bend,l,w,z,cup,dk,tw=0,gv=0]of set){
      const P=[[0,0]],N=70;let x=0,y=0;for(let i=1;i<=N;i++){const v=i/N,a=a0+bend*Math.pow(v,1.7);x+=Math.sin(a)*l*L/N;y-=Math.cos(a)*l*L/N;P.push([x,y]);}
      const at=v=>{const k=Math.min(N,v*N),i=Math.min(N-1,Math.floor(k)),f=k-i;return[lerp(P[i][0],P[i+1][0],f),lerp(P[i][1],P[i+1][1],f)];};
      const wd=v=>w*(v<.4?.42+.58*Math.sin(v/.4*Math.PI/2):Math.pow(Math.cos(Math.min(1,(v-.4)/.6)*Math.PI/2),.8));
      g.add(mesh(surf((u,v)=>{const q=u*2-1,p=at(v),a=a0+bend*Math.pow(v,1.7),k=q*wd(v);return put(p[0]+Math.cos(a)*k,p[1]+Math.sin(a)*k,z+cup*Math.sqrt(1-q*q*.98)*(wd(v)/w)+.03*Math.abs(bend)*v*v+tw*q*wd(v)*Math.sin(Math.PI*v)-gv*.028*Math.exp(-q*q*30)*ss(.04,.2,v)*(1-ss(.55,.75,v)));},20,70,(u,v)=>{const q=Math.abs(u*2-1);return root.clone().lerp(white,ss(0,.26,v)).lerp(shade,Math.min(.8,.5*Math.pow(q,5)+dk+gv*.4*Math.exp(-q*q*60)*ss(.04,.2,v)*(1-ss(.5,.75,v))+(tw&&(u*2-1)*tw<0?.28*Math.pow(q,1.5)*Math.sin(Math.PI*v):0)));}),tint({roughness:.5,clearcoat:.3,metalness:0,envMapIntensity:.45})));}
    const r=new T.TorusGeometry(.037,.011,12,40);r.rotateX(Math.PI/2);r.rotateZ(rot);r.translate(...put(0,.06,.06));node.push(r);
    };
  // [底部往外的角度, 往外彎多少, 長, 半寬, 高度, 鼓多少, 暗多少]，後面的先畫
  const heart=[[-.07,.10,.985,.10,.03,.05,.22],[.045,-.05,1,.112,.06,.065,0,0,1]];
    flower(.12,-.22,Math.PI+.42,.98,.03,1,[[.27,.42,.84,.045,0,.025,.24],...heart,[-.42,-.98,.93,.037,.10,.035,0,.5],[.50,.66,.88,.066,.10,.04,0,-.25]]);
    stem.push(tube([[.105,-.19,.09],[.16,-.31,.09],[.22,-.45,.09],[.33,-.62,.08],[.47,-.77,.07]],.042,80),tube([[.2,-.42,.09],[.14,-.455,.1],[.09,-.44,.11],[.065,-.40,.11]],.024,30),tube([[.3,-.57,.09],[.37,-.565,.1],[.42,-.525,.11],[.44,-.48,.11]],.024,30));
  const beads=[[.022,-.315,.12,.105,.42,1.05,.42],[.472,-.38,.12,.105,.42,1.05,-.2]];
  g.add(mesh(mergeGeometries(stem),mat('#5f9a57',{roughness:.45,clearcoat:.4})),mesh(mergeGeometries(node),mat('#8fbd72',{roughness:.5})));
  return{g,bud:1,on:'#ffe9a8',floor:ground(['#1a8b84','#043036'],c=>{c.save();c.filter='blur(24px)';c.strokeStyle='rgba(0,18,24,.45)';c.lineCap='round';c.lineWidth=90;for(const[x,y,p,q]of[[.14,-.25,-.2,.5]]){c.beginPath();c.moveTo(X(x+.05),Y(y));c.lineTo(X(p+.05),Y(q));c.stroke();}c.restore();}),beads};}
/** 老收音機：喇叭、調頻窗、兩個旋鈕（就是珠子）、一支天線。整台微微斜放 */
function radio(){
  const g=new T.Group(),box=new T.Group();
  const rr=(w,h,r,x=0,y=0)=>{const s=new T.Shape(),a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2;s.moveTo(a+r,c);s.lineTo(b-r,c);s.absarc(b-r,c+r,r,-Math.PI/2,0);s.lineTo(b,d-r);s.absarc(b-r,d-r,r,0,Math.PI/2);s.lineTo(a+r,d);s.absarc(a+r,d-r,r,Math.PI/2,Math.PI);s.lineTo(a,c+r);s.absarc(a+r,c+r,r,Math.PI,Math.PI*1.5);return s;};
  const steel=mat('#e6ecfa',{metalness:.95,roughness:.2,envMapIntensity:1}),wood=(()=>{const n=512,c=document.createElement('canvas');c.width=c.height=n;const k=c.getContext('2d');k.fillStyle='#7a4526';k.fillRect(0,0,n,n);for(let i=0;i<70;i++){const y=i*7.6,a=.07+.11*Math.abs(Math.sin(i*2.7));k.strokeStyle=i%3?`rgba(48,20,8,${a})`:`rgba(214,140,84,${a*.8})`;k.lineWidth=1.2+2*Math.abs(Math.sin(i*1.3));k.beginPath();for(let x=0;x<=n;x+=16)k.lineTo(x,y+5*Math.sin(x*.012+i*.35)+3*Math.sin(x*.03+i));k.stroke();}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(.8,.8);t.offset.set(.5,.5);return mat('#ffffff',{map:t,roughness:.38,clearcoat:.9,metalness:0,envMapIntensity:.6});})();
  const cream=mat('#f3e7cc',{roughness:.36,clearcoat:.8,metalness:0,envMapIntensity:.6}),glow=mat('#f0cf86',{roughness:.5,clearcoat:.6}),cloth=mat('#2a1a14',{roughness:.8}),ink=mat('#4a2a18',{roughness:.6}),red=mat('#b8322c',{roughness:.4});
  const cx=-.2,cy=-.262,R=.185,hole=(s,p)=>{const h=new T.Path();h.setFromPoints(p.getPoints(16).reverse());s.holes.push(h);return s;},disc=(x,y,r)=>{const q=new T.Shape();q.absarc(x,y,r,0,Math.PI*2);return q;};
  // 木殼（喇叭挖洞）→ 上半奶油色面板（調頻窗挖洞）→ 窗和喇叭都墊實底
  box.add(mesh(slab(hole(rr(1.14,.84,.11,0,-.11),disc(cx,cy,R)),.05,.16,.03),wood),mesh(slab(hole(rr(1.02,.255,.06,0,.135),rr(.84,.12,.03,0,.135)),.235,.02,.01),cream),mesh(slab(rr(.9,.17,.03,0,.135),.20,.03,.004),glow),mesh(slab(disc(cx,cy,R+.02),.05,.10,.004),cloth));
  const rings=[],tick=[],K=[[.32,-.155],[.32,-.385]];
  for(const r of[.07,.135]){const t=new T.TorusGeometry(r,.0085,10,90);t.translate(cx,cy,.17);rings.push(t);}
  {const t=new T.TorusGeometry(R+.004,.015,14,110);t.translate(cx,cy,.243);rings.push(t);}
  rings.push(tube([[-.5,-.022,.243],[.5,-.022,.243]],.008));
  for(let i=0;i<7;i++){const x=-.33+i*.11;tick.push(tube([[x,.115,.236],[x,i%3?.145:.165,.236]],.0055));}
  // 旋鈕：一圈直紋的邊，面上一道刻線
  for(const[x,y]of K){const p=[];for(let i=0;i<=240;i++){const a=i/240*Math.PI*2,q=.082+.0022*Math.sin(a*40);p.push([x+q*Math.cos(a),y+q*Math.sin(a)]);}rings.push(slab(poly(p),.24,.035,.004));tick.push(tube([[x+.012,y+.018,.334],[x+.03,y+.045,.318]],.0075));}
  box.add(mesh(mergeGeometries(rings.map(q=>q.index?q.toNonIndexed():q)),steel),mesh(mergeGeometries(tick),ink),mesh(tube([[.055,.088,.245],[.055,.182,.245]],.009),red));
  // 天線
  const a=[.40,.30,.13],b=[-.17,.655,.13],m=q=>a.map((v,i)=>lerp(v,b[i],q)),tip=new T.SphereGeometry(.034,20,16);tip.translate(...b);const base=new T.SphereGeometry(.05,20,16);base.translate(...a);
  box.add(mesh(mergeGeometries([tube([a,m(.5)],.021),tube([m(.45),b],.014),tip,base]),steel));
  box.rotation.z=.07;box.updateMatrixWorld(true);g.add(box);
  const c=Math.cos(.07),s=Math.sin(.07);
  return{g,on:'#ffd873',floor:ground(['#1a8b84','#043036'],k=>{k.save();k.filter='blur(26px)';k.fillStyle='rgba(0,18,24,.55)';k.fillRect(X(-.48),Y(.2),X(.62)-X(-.48),Y(-.58)-Y(.2));k.restore();}),beads:K.map(([x,y])=>[x*c-y*s,x*s+y*c,.285,.062,1,1])};}

export const SCENES={ghost,love,top,ama,magnolia,radio};
