// 徽章的圖案，一枚一個小場景（2026-12-26 重做：先跟獨立的設計審查員討論方向，再做、再送審）。
// 共同的規則：一枚一個主角、占盤面 65～85%、至少一處被外框裁到；主體是有顏色的琺瑯或玻璃，銀色只留給外框；
// 珠子＝要做幾次，一定是畫面裡「亮起來的那個東西」；底色是左上亮、右下暗的漸層，沒有裝飾底紋。
// 座標：盤面中心 (0,0)、半徑 0.81，y 向上，z 朝自己（底 0.03、次要 0.05、主體 0.10～0.13、珠子 0.18）。變形都先算進頂點，出血的部分才裁得準
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const R=.815,V=(...a)=>new T.Vector3(...a),C=c=>new T.Color(c),lerp=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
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

export const SCENES={ghost,love,top};
