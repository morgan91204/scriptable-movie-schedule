// 琺瑯徽章的共用零件：金邊、金線、琺瑯色塊、背面。每一塊都是「平面上的外形＋高度」，所以整枚是一塊薄薄的浮雕
import * as T from 'three';
import Delaunator from 'delaunator';
import clip from 'polygon-clipping';
export {T};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2;};
export const ccw=p=>area(p)<0?p.slice().reverse():p;
export const each=(n,f)=>Array.from({length:n},(_,i)=>f(i,i/n));
/** 尖角變圓角：r 可以每個角不同 */
export function round(p,r,n=9){const o=[];p.forEach((b,i)=>{const a=p[(i-1+p.length)%p.length],c=p[(i+1)%p.length],R=Array.isArray(r)?r[i]:b[2]??r,u=[a[0]-b[0],a[1]-b[1]],v=[c[0]-b[0],c[1]-b[1]],lu=Math.hypot(...u),lv=Math.hypot(...v);u[0]/=lu;u[1]/=lu;v[0]/=lv;v[1]/=lv;const h=Math.acos(clamp(u[0]*v[0]+u[1]*v[1],-1,1))/2;if(!R||h>1.55){o.push([b[0],b[1]]);return;}
    const d=Math.min(R/Math.tan(h),lu*.49,lv*.49),k=d*Math.tan(h),m=[u[0]+v[0],u[1]+v[1]],l=Math.hypot(...m),q=Math.hypot(d,k),C=[b[0]+m[0]/l*q,b[1]+m[1]/l*q],A=[b[0]+u[0]*d-C[0],b[1]+u[1]*d-C[1]],B=[b[0]+v[0]*d-C[0],b[1]+v[1]*d-C[1]];let a0=Math.atan2(A[1],A[0]),da=Math.atan2(B[1],B[0])-a0;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
    for(let j=0;j<=n;j++){const t=a0+da*j/n;o.push([C[0]+k*Math.cos(t),C[1]+k*Math.sin(t)]);}});return o;}
/** 照固定間距重新取點 */
export function even(p,s=.02,closed=true){const q=closed?[...p,p[0]]:p,L=[0];for(let i=1;i<q.length;i++)L.push(L[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));const T0=L[L.length-1],n=Math.max(closed?8:2,Math.round(T0/s)),o=[];let k=0;for(let i=0;i<(closed?n:n+1);i++){const t=T0*i/n;while(k<L.length-2&&L[k+1]<t)k++;const f=(t-L[k])/((L[k+1]-L[k])||1);o.push([mix(q[k][0],q[k+1][0],f),mix(q[k][1],q[k+1][1],f)]);}return o;}
/** 平滑曲線（Catmull-Rom）：點可以多帶幾個值一起內插 */
export function curve(p,n=16,closed=false){const o=[],N=p.length,g=i=>closed?p[(i+N)%N]:p[clamp(i,0,N-1)];for(let i=0;i<(closed?N:N-1);i++)for(let j=0;j<n;j++){const t=j/n,[a,b,c,d]=[g(i-1),g(i),g(i+1),g(i+2)];o.push(b.map((_,k)=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t)));}if(!closed)o.push(p[N-1].slice());return o;}
/** 把一圈線磨滑 */
export function soft(p,n=6){for(let k=0;k<n;k++)p=p.map((b,i)=>{const a=p[(i-1+p.length)%p.length],c=p[(i+1)%p.length];return[(a[0]+2*b[0]+c[0])/4,(a[1]+2*b[1]+c[1])/4];});return p;}
/** 每一點往外的方向 */
export function outward(p){p=ccw(p);return p.map((b,i)=>{const a=p[(i-1+p.length)%p.length],c=p[(i+1)%p.length],x=c[1]-a[1],y=a[0]-c[0],l=Math.hypot(x,y)||1;return[b[0],b[1],x/l,y/l];});}
export const grow=(p,d)=>outward(p).map(q=>[q[0]+q[2]*d,q[1]+q[3]*d]);
const geo=(pos,ix,nor)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));g.setIndex(ix);if(nor)g.setAttribute('normal',new T.BufferAttribute(new Float32Array(nor),3));else g.computeVertexNormals();return g;};
/** 沿著外形掃一圈的邊：prof(x,y) 回一串 [離外緣多遠（往外是正）, 高度] */
export function sweep(path,prof){const P=outward(path),pos=[],ix=[];let m=0;P.forEach(q=>{const r=prof(q[0],q[1]);m=r.length;for(const[d,z]of r)pos.push(q[0]+q[2]*d,q[1]+q[3]*d,z);});const n=P.length;for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=((i+1)%n)*m+j;ix.push(a,b,a+1,b,b+1,a+1);}return geo(pos,ix);}
/** 外框：側面、圓潤的正面金邊；z 是正面的高度，zb 背面，w 金邊寬 */
export const frame=(path,z,ZB=-.06,w=.036)=>sweep(path,(x,y)=>{const t=z(x,y),zb=typeof ZB==='function'?Math.min(ZB(x,y),t-.026):ZB,o=[[-.03,zb],[-.014,zb+.002],[-.005,zb+.008],[0,zb+.022]],r=w/2;o.push([0,(zb+t)/2],[0,t-.004]);for(let i=0;i<=12;i++){const a=i/12*Math.PI;o.push([-r+r*Math.cos(a),t+.95*r*Math.sin(a)]);}o.push([-w,Math.max(t-.06,zb+.003)]);return o;});
/** 幾塊疊在一起時，蓋在別塊底下的側面不要做到背板那麼深（不然背面會透出細線） */
export const under=(all,i)=>{const o=all.filter((_,j)=>j!==i).map(p=>grow(p,-.03));return(x,y)=>o.some(p=>inside(x,y,[p]))?-.012:-.06;};
/** 金線：半圓的截面；tip 兩端收細 */
export function wire(p,z,r=.0105,o={}){const n=p.length,m=9,pos=[],ix=[],c=!!o.closed;for(let i=0;i<n;i++){const a=p[c?(i-1+n)%n:Math.max(0,i-1)],b=p[c?(i+1)%n:Math.min(n-1,i+1)],x=b[0]-a[0],y=b[1]-a[1],l=Math.hypot(x,y)||1,t=i/(n-1),R=r*(o.tip?Math.max(.06,Math.pow(Math.sin(Math.PI*clamp(t,.004,.996)),.55)):1),h=o.h??1;for(let j=0;j<m;j++){const g=j/(m-1)*Math.PI,d=-Math.cos(g)*R,X=p[i][0]-y/l*d,Y=p[i][1]+x/l*d;pos.push(X,Y,z(X,Y)-.008+(Math.sin(g)*R*h)+.008*Math.min(1,Math.sin(g)*3));}}
  for(let i=0;i<(c?n:n-1);i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=((i+1)%n)*m+j;ix.push(a,a+1,b,b,a+1,b+1);}const g=geo(pos,ix);const N=g.attributes.normal;if(N.getZ(4)<0){for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}g.setIndex(ix);g.computeVertexNormals();}return g;}
const segD=(x,y,R)=>{let m=1e9;for(const p of R)for(let i=0,j=p.length-1;i<p.length;j=i++){const ax=p[j][0],ay=p[j][1],bx=p[i][0]-ax,by=p[i][1]-ay,t=clamp(((x-ax)*bx+(y-ay)*by)/(bx*bx+by*by||1)),dx=x-ax-bx*t,dy=y-ay-by*t,d=dx*dx+dy*dy;if(d<m)m=d;}return Math.sqrt(m);};
export const inside=(x,y,R)=>{let c=false;for(const p of R)for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c;};
/** 一塊琺瑯：rings 外形（可以有洞），z 底的高度，h 鼓起多少、r 從邊緣多遠開始平，lo 邊緣的起點 */
export function cell(rings,z,o={}){const{h=.018,r=.06,lo=0,s=.045,nz=z,e=.004}=o,pts=[],X=rings.flat().map(p=>p[0]),Y=rings.flat().map(p=>p[1]),nb=rings.flat().length;for(const p of rings.flat())pts.push([p[0],p[1],0]);
  let k=0;const y0=Math.min(...Y),y1=Math.max(...Y),x0=Math.min(...X),x1=Math.max(...X),q=s*.866;
  for(const d of(o.steps||[r*.12,r*.32,r*.62]))for(const p of rings){const O=outward(p),sg=rings.some(q=>q!==p&&inside(p[0][0],p[0][1],[q]))?1:-1;O.forEach((v,i)=>{if(i%(o.skip||1))return;const x=v[0]+v[2]*d*sg,y=v[1]+v[3]*d*sg;if(inside(x,y,rings)){const D=segD(x,y,rings);if(D>d*.82)pts.push([x,y,D]);}});}
  for(let y=y0;y<=y1;y+=q,k++)for(let x=x0+(k%2)*s/2;x<=x1;x+=s){if(!inside(x,y,rings))continue;const d=segD(x,y,rings);if(d>Math.max(r*.72,.004))pts.push([x+(k%3)*1e-5,y+(k%5)*1e-5,d]);}
  const D=Delaunator.from(pts),t=D.triangles,ix=[];for(let i=0;i<t.length;i+=3){const[a,b,c]=[pts[t[i]],pts[t[i+1]],pts[t[i+2]]],cx=(a[0]+b[0]+c[0])/3,cy=(a[1]+b[1]+c[1])/3;if(t[i]<nb&&t[i+1]<nb&&t[i+2]<nb&&!inside(cx,cy,rings))continue;if(!inside(cx,cy,rings))continue;const ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(ar)<1e-13)continue;ar>0?ix.push(t[i],t[i+1],t[i+2]):ix.push(t[i],t[i+2],t[i+1]);}
  const pil=d=>{const u=1-clamp(d/r);return lo+h*Math.sqrt(Math.max(0,1-u*u*u));},sd=(x,y)=>inside(x,y,rings)?segD(x,y,rings):0,pos=[],nor=[];
  for(const p of pts){const[x,y]=p,ph=pil(p[2]);pos.push(x,y,z(x,y)+ph);let ox=x,oy=y;const f=(a,b)=>nz(a,b)+pil(sd(a,b));const gx=(f(ox+e,oy)-f(ox-e,oy))/(2*e),gy=(f(ox,oy+e)-f(ox,oy-e))/(2*e);let nx=-gx,ny=-gy,l=Math.hypot(nx,ny,1);nor.push(nx/l,ny/l,1/l);}
  const g=geo(pos,ix,nor);const uv=new Float32Array(pts.length*2);pts.forEach((p,i)=>{uv[i*2]=p[0];uv[i*2+1]=p[1];});g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;}
/** 凸起來的字：字的外框直接擠出，邊緣一點點圓角；z 是底的高度（可以是彎的面） */
export function raised(rings,z,h=.016,nz=z,bev=.0045){const V=r=>r.map(p=>new T.Vector2(p[0],p[1])),hole=r=>rings.reduce((n,q)=>n+(q!==r&&inside(r[0][0],r[0][1],[q])?1:0),0)%2,out=rings.filter(r=>!hole(r)).map(r=>({r,s:new T.Shape(V(r))}));for(const r of rings.filter(hole)){const o=out.filter(x=>inside(r[0][0],r[0][1],[x.r])).sort((a,b)=>Math.abs(area(a.r))-Math.abs(area(b.r)))[0];if(o)o.s.holes.push(new T.Path(V(r)));}
  const g=new T.ExtrudeGeometry(out.map(o=>o.s),{depth:h,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelOffset:-bev,bevelSegments:3}),p=g.attributes.position,n=g.attributes.normal,e=.004;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,p.getZ(i)+z(x,y));if(n.getZ(i)>.97){const a=-(nz(x+e,y)-nz(x-e,y))/(2*e)+(x*.25),b=-(nz(x,y+e)-nz(x,y-e))/(2*e)+(y*.2),l=Math.hypot(a,b,1);n.setXYZ(i,a/l,b/l,1/l);}}return g;}
/** 一格一格算出來的面：f(i,j) 回 [x,y,z]，i、j 都是 0～1 */
export function patch(nu,nv,f,flip){const pos=[],ix=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++)pos.push(...f(i/nu,j/nv));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+nv+1;flip?ix.push(a,b,a+1,b,b+1,a+1):ix.push(a,a+1,b,b,a+1,b+1);}return geo(pos,ix);}
/** 背面：全部的外形併成一整片，外圈一道圓潤的邊，中間是霧面金屬 */
export function back(paths,m,zb=-.06){const g=new T.Group(),u=clip.union(...paths.map(p=>[[...p,p[0]]]));
  for(const poly of u){const R=poly.map(r=>r.slice(0,-1)).filter(r=>Math.abs(area(r))>.002).map(r=>soft(even(r,.016),2)),f=cell(R,()=>zb-.007,{h:0,r:.02,s:.09}),p=f.attributes.position,n=f.attributes.normal,ix=[...f.index.array];for(let i=0;i<p.count;i++){const x=p.getX(i)*.22,y=p.getY(i)*.22+.10,l=Math.hypot(x,y,1);n.setXYZ(i,x/l,y/l,-1/l);}for(let i=0;i<ix.length;i+=3){const t=ix[i];ix[i]=ix[i+1];ix[i+1]=t;}f.setIndex(ix);const M=m.satin.clone();M.polygonOffset=true;M.polygonOffsetFactor=0;M.polygonOffsetUnits=-500;/* 不讓底下的側面從背板透出細線 */g.add(new T.Mesh(f,M));
    R.forEach((r,i)=>{const hole=i>0,w=.034,q=sweep(r,()=>Array.from({length:13},(_,j)=>{const a=j/12*Math.PI,d=(w/2)*(1-Math.cos(a));return[hole?d:-d,zb+.004-.027*Math.sin(a)];}));const mt=m.gold.clone();mt.side=T.DoubleSide;g.add(new T.Mesh(q,mt));});}
  return g;}
export const mats=()=>({gold:new T.MeshPhysicalMaterial({color:'#efc364',metalness:1,roughness:.24,envMapIntensity:1.45}),satin:new T.MeshPhysicalMaterial({color:'#e6bb62',metalness:.5,roughness:.46,envMapIntensity:.95,side:T.DoubleSide})});
/** 琺瑯：跟兩面旗同一種釉。code 可以改顏色（vP 是徽章上的位置） */
export function enamel(c,code='',o={}){const m=new T.MeshPhysicalMaterial({color:c,roughness:.36,clearcoat:.75,clearcoatRoughness:.16,envMapIntensity:.5,side:T.DoubleSide,...o});if(code){m.customProgramCacheKey=()=>code;m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');s.fragmentShader='varying vec3 vP;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+code);};}return m;}
const FONT='"BadgeTC","Noto Sans TC","PingFang TC",sans-serif';
/** 背面的字：跟金屬同色的壓刻。列：[欄位, 中心 x, 中心 y, 字高, 粗細, 最寬, 拆成兩排的門檻] */
export function engrave(t,rows,zb=-.06,ink='#6a4a12',lo='#ffe6a6'){const N=2048,S=2.1,q=N/S;const paint=(top,under,bg)=>{const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,N,N);}g.textAlign='center';g.textBaseline='middle';
    for(const[s,x,y,z,b,w,two]of rows.flatMap(r=>{/* 太窄的外形：暱稱長到會小於 two 那麼小，就拆成兩排 */const[s,x,y,z,b,w,two]=r,str=t[s]||'';if(!two)return[r];g.font=`${b} ${two*q}px ${FONT}`;if(g.measureText(str).width<=w*q)return[r];const c=Array.from(str),p=c.findIndex((v,i)=>i>2&&i<c.length-3&&/[，、：\s]/.test(v)),h=p>0?p+1:Math.ceil(c.length/2);/* 有標點就斷在標點後面 */return[[c.slice(0,h).join('').trim(),x,y+two*.58,two*1.12,b,w+.06,-1],[c.slice(h).join('').trim(),x,y-two*.58,two*1.12,b,w,-1]];})){const str=two===-1?s:t[s]||'';let k=z;const f=()=>{g.font=`${b} ${k*q}px ${FONT}`;return g.measureText(str).width<=w*q;};while(!f()&&k>.03)k-=.001;g.save();g.translate(N/2-x*q,N/2-y*q);if(under){g.fillStyle=under;g.fillText(str,.0028*q,.0038*q);}g.fillStyle=top;g.fillText(str,0,0);g.restore();}return c;};
  const tx=(c,s)=>{const m=new T.CanvasTexture(c);if(s)m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;return m;};
  const m=new T.MeshPhysicalMaterial({map:tx(paint(ink,lo,lo),1),alphaMap:tx(paint('#fff','#fff','#000')),transparent:true,metalness:0,roughness:.75,envMapIntensity:.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-900});
  const x=new T.Mesh(new T.PlaneGeometry(S,S),m);x.rotation.y=Math.PI;x.position.z=zb-.0086;return x;}
