// 今天不逞強：綠絲帶。一條布自己繞一圈，前面那一段壓在後面那一段上
import {T,under,cell,curve,enamel,frame,back,wire,even,round,mix,clamp,ease} from './kit.js';
export const label='徽章：綠絲帶，心理健康的標誌。深綠色琺瑯，金色描邊，前面那一段壓在後面那一段上';
export function make(t,m){const g=new T.Group(),W=.034,all=[],fr0=[],add=(a,b)=>{const x=new T.Mesh(a,b);g.add(x);return x;};
  // 中心線和寬度：左下 → 交叉 → 右上 → 頂端（另一邊對稱）
  const C=curve([[-.505,-.99,.49],[-.375,-.62,.48],[-.155,-.25,.475],[.075,.05,.47],[.285,.35,.43],[.385,.62,.345],[.268,.870,.285],[.0,.975,.262],[-.268,.870,.285],[-.385,.62,.345]],14).slice(0,99);
  const side=(p,s)=>p.map((c,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y);return[c[0]-y/l*c[2]/2*s,c[1]+x/l*c[2]/2*s];});
  const fold=82,L=side(C,1),R=side(C,-1),mir=p=>p.map(q=>[-q[0],q[1]]);
  // 前面那一段：尾端斜剪、微微彎
  const tail=[[L[0][0]+.015,L[0][1]+.10],[-.60,-.985],[-.47,-1.045],[R[0][0]+.0,R[0][1]-.135]];
  const strand=(n)=>{const l=L.slice(3,n+1),r=R.slice(1,n+1),cut=curve([[l[0][0],l[0][1]],[mix(l[0][0],r[0][0],.34),mix(l[0][1],r[0][1],.34)-.012],[mix(l[0][0],r[0][0],.70),mix(l[0][1],r[0][1],.70)-.055],[r[0][0]-.006,r[0][1]-.075]],8);return[...l.slice().reverse(),...cut,...r.slice(1)];};
  const clean=(p,r=.02)=>even(round(p.filter((v,i)=>{const a=p[(i-1+p.length)%p.length];return Math.hypot(v[0]-a[0],v[1]-a[1])>.004;}),r,3),.022);
  const A=strand(fold),Bk=mir(strand(fold)),top=[...L.slice(fold-8),...mir(L.slice(fold-8)).reverse().slice(1),...mir(R.slice(fold-8)),...R.slice(fold-8).reverse().slice(1)];
  const X=[-.005,-.06],hump=(x,y)=>Math.exp(-((x-X[0])**2+(y-X[1])**2)/.17);
  const curl=(x,y)=>.055*ease((-.55-y)/.5)*1; // 尾端往前翹一點
  const zA=(x,y)=>.045+.055*hump(x,y)+curl(x,y)-.034*ease((y-.35)/.5),zB=(x,y)=>.012+curl(x,y)*.8,zT=()=>-.026;
  let part='T';const tag=x=>{x.userData.part=part;return x;};
  const body=(p,z,mat,o={})=>{const q=clean(p,o.r);fr0.push([q,z]);all.push(q);const O=q;tag(add(cell([grow2(O,-W+.004)],z,{h:.022,r:.085,s:.032,lo:-.004,nz:o.nz||((x,y)=>2.4*z(x,y))}),mat));return q;};
  const G='#0f7a4e',sh=(code)=>enamel(G,code,{envMapIntensity:.46,roughness:.38});
  // 布的明暗：靠近交叉處、折進去的地方比較深
  const DEEP='vec3 dp=diffuseColor.rgb*vec3(.40,.56,.62);';
  const front=sh(DEEP+`float k=.62*smoothstep(.30,.74,vP.y)+.30*smoothstep(-.62,-1.02,vP.y);diffuseColor.rgb=mix(diffuseColor.rgb,dp,clamp(k,0.,1.));diffuseColor.rgb*=1.+.22*exp(-dot(vP.xy-vec2(.04,.02),vP.xy-vec2(.04,.02))/.10);`);
  const below=sh(DEEP+`vec2 a=normalize(vec2(.62,.80)),v=vP.xy-vec2(-.005,-.06);float d=abs(dot(v,vec2(-a.y,a.x)));float k=.95*(1.-smoothstep(.20,.44,d))+.55*smoothstep(.34,.74,vP.y)+.30*smoothstep(-.62,-1.02,vP.y);diffuseColor.rgb=mix(diffuseColor.rgb,dp,clamp(k,0.,1.));`);
  const inner=sh(DEEP+`diffuseColor.rgb=mix(diffuseColor.rgb,dp,.62+.30*smoothstep(.05,.30,abs(vP.x)));`);
  body(top,zT,inner,{r:.004});part='B';body(Bk,zB,below);part='A';body(A,zA,front);
  // 織帶邊上的細金線
  const inl=(s,mirr,z,n0,n1)=>{const p=side(C.map(c=>[c[0],c[1],c[2]-.150]),s).slice(n0,n1);const q=even(mirr?mir(p):p,.03,false);part=mirr?'B':'A';tag(add(wire(q,(x,y)=>z(x,y)+.020,.0058,{tip:1}),m.gold));};
  const S=[5,fold-7];for(const s of[1,-1]){inl(s,0,zA,...S);}
  {const cross=C.findIndex(c=>c[1]>-.06);/* 後面那一段被蓋住的地方不畫 */for(const s of[1,-1]){inl(s,1,zB,5,cross-(s>0?14:7));inl(s,1,zB,cross+(s>0?6:13),fold-7);}}
  fr0.forEach(([p,z],i)=>{part='TBA'[i];tag(add(frame(p,z,under(all,i),W),m.gold));});const plate=back(all,m);g.add(plate);
  // 整條布的走法：右下的尾端 → 交叉（後面）→ 左邊 → 頂端 → 右邊 → 交叉（前面）→ 左下的尾端
  const way=[...mir(C.slice(0,-1)),...C.slice().reverse()].map(q=>[q[0],q[1]]),half=C.length-1,LEN=[0];for(let i=1;i<way.length;i++)LEN.push(LEN[i-1]+Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]));const TL=LEN[LEN.length-1],near=(x,y,a,b)=>{let bi=a,bd=9;for(let i=a;i<b;i++){const d=(way[i][0]-x)**2+(way[i][1]-y)**2;if(d<bd){bd=d;bi=i;}}const p=way[Math.max(0,bi-1)],q=way[Math.min(way.length-1,bi+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return(LEN[bi]+((x-way[bi][0])*(q[0]-p[0])+(y-way[bi][1])*(q[1]-p[1]))/l)/TL;};
  const uP={value:2},seen=new Map(),R0={A:[half-6,way.length],B:[0,half+6],T:[half-34,half+34]};
  g.traverse(x=>{const pt=x.userData.part;if(!pt)return;const p=x.geometry.attributes.position,v=new Float32Array(p.count);for(let i=0;i<p.count;i++)v[i]=near(p.getX(i),p.getY(i),...R0[pt]);x.geometry.setAttribute('aW',new T.BufferAttribute(v,1));
    let q=seen.get(x.material);if(!q){const o=x.material;q=o.clone();const f=o.onBeforeCompile,key=o.customProgramCacheKey?.()||'';q.customProgramCacheKey=()=>key+'way';q.onBeforeCompile=(s,r)=>{f&&f.call(o,s,r);s.uniforms.uP=uP;s.vertexShader='attribute float aW;varying float vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=aW;');s.fragmentShader='uniform float uP;varying float vW;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vW>uP)discard;');};seen.set(o,q);}x.material=q;});
  const along=f=>{const d=clamp(f)*TL;let i=1;while(i<way.length-1&&LEN[i]<d)i++;const u=(d-LEN[i-1])/(LEN[i]-LEN[i-1]);return[mix(way[i-1][0],way[i][0],u),mix(way[i-1][1],way[i][1],u)];};
  return{g,uP,plate,along,rows:[['name',0,.222,.150,700,.78],['who',0,.066,.122,700,.58,.0625],['how',0,-.118,.091,700,.52],['date',0,-.236,.089,700,.60]],size:1.93};}
import {grow as grow2} from './kit.js';
