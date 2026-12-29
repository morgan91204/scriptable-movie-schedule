// 歷史不忘：一朵真的立體的台灣百合。花瓣的形狀在 lily-geo.js，花瓣之間的陰影在 lily-ao*.js（改了形狀要重算）
import {T,mix,clamp,ease} from './kit.js';
import {petal,index,NU,NV,N,at,BASE,AXIS} from './lily-geo.js';
import {AO0} from './lily-ao0.js';
import {AO1} from './lily-ao1.js';
import {tag} from './tag.js';
export const label='徽章：一朵盛開的台灣百合。白色的長喇叭花，外側有紫紅色的條紋，花心黃綠，六根花蕊，旁邊一個花苞，細長的綠葉';
export function make(t,m){const g=new T.Group(),add=(a,b,p=g)=>{const x=new T.Mesh(a,b);p.add(x);return x;},V3=v=>new T.Vector3(...v),V=(NU+1)*(NV+1),rnd=n=>{const v=Math.sin(n*91.7+1.3)*43758.5453;return v-Math.floor(v);};
  const NOISE=`
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*vn(p)+.28*vn(p*2.1+7.)+.17*vn(p*4.3+3.);}
float ridge(float x,float w){float d=abs(fract(x)-.5)*2.,a=fwidth(x)*2.;return (1.-smoothstep(0.,w+a,d))*w/(w+a);}
vec3 bump(vec3 p,vec3 n,float h,float fd){vec3 sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1)*fd;return normalize(abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));}
`;
  const uY={value:9},SHOW='float rv=1.-smoothstep(uY-.42,uY,vRy);if(rv<.004)discard;diffuseColor.a*=rv;';
  // 花瓣：蠟蠟的白，中肋一道淺溝、平行細脈；喉部黃綠；外側中肋是台灣百合的紫紅
  const skin=new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.72,specularIntensity:.34,sheen:.35,sheenRoughness:.6,sheenColor:new T.Color('#fffdf6'),envMapIntensity:.50,side:T.DoubleSide,transparent:true,forceSinglePass:true});
  skin.customProgramCacheKey=()=>'lily1';skin.onBeforeCompile=s=>{s.uniforms.uY=uY;s.vertexShader='varying float vRy;attribute vec2 aO;attribute vec3 aT;varying vec2 vO;varying vec3 vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=aO;vT=aT;vRy=position.y;');
    s.fragmentShader='uniform float uY;varying float vRy;varying vec2 vO;varying vec3 vT;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
${SHOW}
float fd=dot(normalize(vNormal),normalize(vViewPosition));float ao=mix(max(vO.x,vO.y),fd>0.?vO.x:vO.y,smoothstep(.0,.35,abs(fd))),ab=fd>0.?vO.y:vO.x;
float S=abs(vT.x),tt=vT.y,outer=mod(floor(vT.z+.5),2.),inn=OUTSIDE;vec2 q=vec2(vT.x+vT.z*3.7,tt);
float wv=(fbm(q*vec2(3.,5.))-.5)*.35;float vein=(ridge(vT.x*7.+wv,.12)*.6+ridge(vT.x*17.+wv*2.,.18)*.35)*smoothstep(.10,.35,tt)*(1.-.5*smoothstep(.85,1.,tt));float rib=exp(-S*S*70.);
float cell=vn(q*vec2(150.,170.))*.6+vn(q*vec2(320.,340.))*.4;
vec3 cin=mix(vec3(.60,.68,.20),vec3(.975,.975,.945),smoothstep(.34,.80,tt+.14*S+.05*wv));cin=mix(cin,vec3(.80,.86,.50),rib*.65*(1.-smoothstep(.55,.98,tt)));
vec3 cout=mix(vec3(.60,.68,.34),vec3(.975,.975,.95),smoothstep(.02,.34,tt));
float str=mix(.30,.62,outer)*exp(-pow(S/mix(.30,.62,outer),2.4))*smoothstep(.03,.20,tt)*(1.-smoothstep(.70,.99,tt))*(.72+.5*fbm(q*vec2(9.,2.5)));
cout=mix(cout,vec3(.50,.17,.30),clamp(str*1.45,0.,.88));
diffuseColor.rgb*=mix(cin,cout,inn);diffuseColor.rgb*=1.-vec3(.085,.078,.110)*vein;diffuseColor.rgb*=.988+.024*cell;
float k=pow(clamp(ao,0.,1.),.60),kb=pow(clamp(ab,0.,1.),.7);`.replace('OUTSIDE','(fd>0.?1.:0.)'))
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
normal=bump(-vViewPosition,normal,-.0011*vein-.0050*rib*(1.-.6*tt)+.00012*cell+.0025*vn(q*vec2(5.,4.)),faceDirection);
{vec3 vd=normalize(vViewPosition);float nd=dot(normal,vd);if(nd<.12)normal=normalize(normal+vd*(.12-nd));}`)
    .replace('#include <opaque_fragment>',`float lit=dot(normal,normalize(vec3(-.42,.62,.55)));
outgoingLight=outgoingLight*mix(.62,.78,k)*mix(vec3(.80,.81,.83),vec3(1.),smoothstep(-.55,.75,lit));
/* 透光 */outgoingLight+=diffuseColor.rgb*vec3(.20,.20,.165)*(.10+.90*kb)*mix(.40,1.,k)*(1.-.25*vein);
outgoingLight*=mix(.25,1.,rv);\n#include <opaque_fragment>`);};
  const dec=A=>A.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))),s0=dec(AO0),s1=dec(AO1),rim=[],now=[];
  for(let i=0;i<N;i++){const e=new T.BufferGeometry(),tt=[];for(let a=0;a<=NU;a++)for(let b=0;b<=NV;b++)tt.push(a/NU*2-1,b/NV,i);
    e.setAttribute('position',new T.Float32BufferAttribute(petal(i,1),3));e.setAttribute('aO',new T.Float32BufferAttribute(new Float32Array(V*2),2));e.setAttribute('aT',new T.Float32BufferAttribute(tt,3));e.setIndex(index);e.computeVertexNormals();rim.push(add(e,skin));now.push(1);}
  const shade=(i,v)=>{const a=rim[i].geometry.attributes.aO,o=a.array;for(let k=0;k<V;k++)for(const d of[0,1])o[k*2+d]=mix(s0[d][i*V+k],s1[d][i*V+k],v)/255;a.needsUpdate=true;};for(let i=0;i<N;i++)shade(i,1);
  const green=(c,{at=null,...o}={})=>{const m=new T.MeshPhysicalMaterial({color:c,roughness:.86,specularIntensity:.4,sheen:.25,sheenRoughness:.6,sheenColor:new T.Color('#cfe0b8'),envMapIntensity:.5,side:T.DoubleSide,transparent:true,forceSinglePass:true,...o});m.customProgramCacheKey=()=>'green3';
    m.onBeforeCompile=s=>{s.uniforms.uY=uY;s.uniforms.uAt={value:at===null?-99:at};s.vertexShader='uniform float uAt;varying float vRy;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vRy=uAt<-9.?position.y:uAt+.45*(uAt-position.y);');s.fragmentShader='uniform float uY;varying float vRy;varying vec3 vP;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
${SHOW}
float g1=fbm(vP.xy*vec2(26.,9.)+vP.z*14.),g2=vn(vP.xy*170.+vP.z*90.);diffuseColor.rgb*=.78+.40*g1;diffuseColor.rgb*=.93+.14*g2;`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bump(-vViewPosition,normal,.0003*g2+.0016*g1,faceDirection);');};return m;};
  // 雄蕊六根、柱頭三裂：從喉嚨深處伸出來，花藥橫著掛在絲的頂端
  const fil=new T.MeshPhysicalMaterial({color:'#dfe6b4',roughness:.6,envMapIntensity:.5}),pol=new T.MeshPhysicalMaterial({color:'#c8791a',roughness:1,sheen:.6,sheenRoughness:.9,sheenColor:new T.Color('#ffcf6a'),envMapIntensity:.35,emissive:'#ff9d14',emissiveIntensity:0}),pis=new T.MeshPhysicalMaterial({color:'#b9cc78',roughness:.5,envMapIntensity:.6}),core=new T.Group();g.add(core);
  const tube=(p,r,mt,n=30)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(V3)),n,r,10),mt,core),tips=[];
  for(let i=0;i<6;i++){const a=(62+i*60+(rnd(i)-.5)*16)*Math.PI/180,R=.105+.045*rnd(i+4),z=.80+.05*(i%2)+.09*rnd(i+9),c=Math.cos(a),s=Math.sin(a),e=[c*R,s*R-.025,z];tube([at(c*.02,s*.02,.10),at(c*.035,s*.035-.01,.45),at(c*R*.62,s*R*.62-.022,.72),at(...e)],.0078,fil);
    const G=new T.SphereGeometry(1,20,28),pa=G.attributes.position;for(let k=0;k<pa.count;k++){const y=pa.getY(k)*.058,x=pa.getX(k)*.0155,z=pa.getZ(k)*.0135,l=1+.10*Math.sin(y*260+i)*Math.sin(Math.atan2(z,x)*3);/* 彎彎的，中間一道縫 */pa.setXYZ(k,x*l+y*y*4.2,y,z*l*(1-.35*Math.exp(-((x/.005)**2))));}G.computeVertexNormals();
    const x=add(G,pol,core);x.position.set(...at(e[0],e[1],z+.012));const dir=V3(at(-s,c,.35*(rnd(i+20)-.3))).sub(V3(at(0,0,0))).normalize();x.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);tips.push(x);}
  tube([at(0,0,.08),at(0,-.012,.5),at(.012,-.02,.82),at(.03,.0,1.02)],.0105,pis);
  for(let i=0;i<3;i++){const a=i*2.094+.5,x=add(new T.SphereGeometry(.021,20,14),pis,core);x.position.set(...at(.03+.014*Math.cos(a),.014*Math.sin(a),1.025));}
  // 莖：花抬著頭，花梗從喇叭的尾端彎下來接到直直的莖
  const B=k=>BASE.map((v,i)=>v-AXIS[i]*k),path=new T.CatmullRomCurve3([B(-.02),B(.12),[.44,.02,-.44],[.42,-.30,-.40],[.36,-.66,-.33],[.31,-1.14,-.27]].map(V3)),stem=green('#6f8f4a'),taper=(p,n,r,mt,m=14)=>{const G=new T.TubeGeometry(p,n,1,m),a=G.attributes.position;for(let i=0;i<=n;i++){const c=p.getPointAt(i/n),k=r(i/n);for(let j=0;j<=m;j++){const q=i*(m+1)+j;a.setXYZ(q,c.x+(a.getX(q)-c.x)*k,c.y+(a.getY(q)-c.y)*k,c.z+(a.getZ(q)-c.z)*k);}}G.computeVertexNormals();return add(G,mt);};
  taper(path,80,u=>u<.10?mix(.064,.022,ease(u/.10)):mix(.022,.030,u),stem);add(new T.SphereGeometry(.030,16,10),stem).position.copy(V3([.31,-1.14,-.27]));
  // 葉子：細長、往上長再彎下來，中間一道折
  const leaf=(o,az,len,wid,up,droop,c)=>{const n=40,w=6,pos=[],col=[],ix=[],A=new T.Color(c),K=new T.Color('#3f5a30'),C=new T.Color(),ca=Math.cos(az),sa=Math.sin(az);let r=0,y=0;
    for(let i=0;i<=n;i++){const u=i/n,an=up-droop*u*u,hw=wid*Math.pow(Math.sin(Math.PI*Math.pow(clamp(u*.97+.03),.62)),.75)*(1-Math.pow(u,7));if(i){r+=Math.cos(an)*len/n;y+=Math.sin(an)*len/n;}
      for(let j=-w;j<=w;j++){const s=j/w,f=.45*hw*Math.abs(s)+.010*Math.sin(u*9+s*2)*(1-u*u*u);pos.push(o[0]+ca*(r-Math.sin(an)*f)-sa*hw*s,o[1]+y+Math.cos(an)*f,o[2]+sa*(r-Math.sin(an)*f)+ca*hw*s);C.copy(A).lerp(K,.30+.28*Math.pow(Math.abs(Math.sin(s*9)),6)+.25*(1-u)-(j===0?.25:0));col.push(C.r,C.g,C.b);}}
    for(let i=0;i<n;i++)for(let j=0;j<2*w;j++){const a=i*(2*w+1)+j,b=a+2*w+1;ix.push(a,b,a+1,b,b+1,a+1);}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(pos,3));e.setAttribute('color',new T.Float32BufferAttribute(col,3));e.setIndex(ix);e.computeVertexNormals();add(e,green('#ffffff',{vertexColors:true}));};
  for(const[u,az,len,wd,up,dr,c]of[[.47,3.25,.40,.024,1.25,.8,'#8aad60'],[.53,.4,.52,.028,1.15,1.1,'#7fa257'],[.60,2.7,.74,.034,1.10,1.0,'#76994f'],[.67,-.12,.86,.036,1.08,1.35,'#6f924a'],[.72,1.5,.62,.034,.95,1.2,'#6d9049'],[.77,3.28,.98,.040,.98,1.45,'#6b8f48'],[.84,.25,.78,.040,.92,.9,'#688b45'],[.89,2.9,.60,.036,.80,1.5,'#64873f'],[.93,-.1,.52,.034,.75,.9,'#628440']]){const p=path.getPointAt(u);leaf([p.x,p.y,p.z],az,len,wd,up,dr,c);}
  // 一個還沒開的花苞：外面也有紫紅色
  {const p0=path.getPointAt(.34),bp=new T.CatmullRomCurve3([[p0.x,p0.y,p0.z],[p0.x+.10,p0.y+.07,p0.z+.02],[p0.x+.21,p0.y+.22,p0.z+.05],[p0.x+.28,p0.y+.46,p0.z+.08],[p0.x+.31,p0.y+.80,p0.z+.10]].map(V3));const bm=green('#ffffff',{vertexColors:true}),x=taper(bp,70,u=>u<.30?.013:.013*(1-Math.pow(u,14))+.050*Math.pow(Math.sin(Math.PI*Math.pow((u-.30)/.70,1.2)),.9),bm,24),a=x.geometry.attributes.position,col=[],C=new T.Color();
    for(let i=0;i<=70;i++)for(let j=0;j<=24;j++){const u=i/70,s=Math.pow(Math.abs(Math.cos(j/24*Math.PI*3)),5);C.set('#9db26a').lerp(new T.Color('#dfe3c0'),clamp((u-.45)*1.5)).lerp(new T.Color('#7d3a52'),u>.30?s*.72*(1-clamp((u-.86)*6)):0);col.push(C.r,C.g,C.b);}x.geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));}
  const kn=path.getPointAt(.52),T1=tag(g,add,[.10,-.62,-.60],[kn.x,kn.y,kn.z]);
  for(const x of g.children)if(x.isMesh){x.updateMatrix();x.geometry.applyMatrix4(x.matrix);x.position.set(0,0,0);x.rotation.set(0,0,0);x.scale.setScalar(1);}
  /** 開的程度：f 是「第幾片 → 0 花苞～1 盛開」 */
  let nx=0;const life=(f,ms=1e9)=>{const t0=performance.now();for(let j=0;j<N;j++){if(performance.now()-t0>ms)return;const i=nx,v=clamp(f(i));nx=(nx+1)%N;if(v===now[i])continue;now[i]=v;const e=rim[i].geometry,a=e.attributes.position;a.array.set(petal(i,v));a.needsUpdate=true;e.computeVertexNormals();shade(i,v);}};
  const S1=[...Array(41)].map((_,i)=>path.getPoint(1-i/40)),along=u=>{const x=clamp(u)*40,i=Math.min(39,Math.floor(x));return S1[i].clone().lerp(S1[i+1],x-i);};
  /** 花蕊跟著花開伸出來；glow：花藥亮起的程度 */
  const stamen=(f,glow=0)=>{core.visible=f>.12;const s=mix(.40,1,ease((f-.12)/.88));core.scale.setScalar(s);core.position.set(...BASE.map(v=>v*(1-s)));pol.emissiveIntensity=.55*glow;};
  return{g,at,stamen,inner:T1.card,write:T1.write,uY,life,along,core,pol,tips,roll:a=>{T1.card.visible=Math.cos(a)<0;},rows:T1.rows};}
