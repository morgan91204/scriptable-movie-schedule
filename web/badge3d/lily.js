// 「歷史不忘」的圖案（使用者選定的樣子，2026-12）：一朵台灣百合從土地長出來，三顆花蕊＝三部片（寫一部亮一顆），背後八圈線＝二二八事件到 2027 年的八十年。
// 花瓣用算式彎出來（細長的喇叭、尖端往外翻、中肋一道淡紫），壓扁成浮雕。圖是自己畫的，沒有描任何現成的徽章。
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(...a)=>new T.Vector3(...a),white=new T.Color('#f7f8ff'),rib=new T.Color('#7a5fc0'),throat=new T.Color('#cfe3d6');
/** 花瓣從花筒底到尖端的側面線：越往外越往外翻 */
function prof(open){const N=60,o=[];let r=.055,y=0;for(let i=0;i<=N;i++){const t=i/N;o.push([r,y]);const a=.05+.10*t+open*Math.pow(Math.max(0,(t-.42)/.58),1.7);r+=Math.sin(a)/N;y+=Math.cos(a)/N;}
  return t=>{const f=Math.min(N-1e-6,t*N),i=Math.floor(f),k=f-i;return[o[i][0]+(o[i+1][0]-o[i][0])*k,o[i][1]+(o[i+1][1]-o[i][1])*k];};}
function petal(phi,W,open){const P=prof(open),A=48,B=16,pos=[],col=[],idx=[],s=V(-Math.sin(phi),0,Math.cos(phi)),d=V(Math.cos(phi),0,Math.sin(phi));
  for(let i=0;i<=A;i++){const t=i/A,[r,y]=P(t),[r2,y2]=P(Math.min(1,t+.01)),[r1,y1]=P(Math.max(0,t-.01)),w=W*(.2+Math.pow(t,1.25))*Math.pow(Math.max(0,1-Math.pow(t,2.9)),1.02),n=new T.Vector2(-(y2-y1),r2-r1).normalize();
    for(let j=0;j<=B;j++){const u=j/B*2-1,c=w*(.42*u*u+.10*Math.exp(-u*u*60))+.012*Math.sin(t*16)*u*u*t,v=V().addScaledVector(d,r+n.x*c).addScaledVector(s,u*w).add(V(0,y+n.y*c,0));pos.push(v.x,v.y,v.z);
      const q=white.clone().lerp(throat,Math.max(0,.55-t)*1.1).lerp(rib,Math.exp(-u*u*34)*(.6-.4*t));col.push(q.r,q.g,q.b);}}
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;idx.push(a,b,a+1,b,b+1,a+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;}
function leaf(pts,w){const c=new T.CatmullRomCurve3(pts.map(p=>V(...p))),A=40,B=8,pos=[],idx=[];for(let i=0;i<=A;i++){const t=i/A,o=c.getPoint(t),d=c.getTangent(t),n=V(-d.y,d.x,0).normalize(),h=w*Math.pow(Math.sin(Math.PI*Math.pow(t,.8)),.9);for(let j=0;j<=B;j++){const u=j/B*2-1;pos.push(o.x+n.x*h*u,o.y+n.y*h*u,o.z+.35*h*(1-Math.abs(u)));}}
  for(let i=0;i<A;i++)for(let j=0;j<B;j++){const a=i*(B+1)+j,b=a+B+1;idx.push(a,a+1,b,b,a+1,b+1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;}
const tube=(pts,n,r,k)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),n,r,k);g.deleteAttribute('uv');return g;};
const CY=-.84,R=.81,BX=.045,BY=-.36;
/** 花的位置：先照自己的大小斜放，再壓扁、放到花托上 */
const PLACE=new T.Matrix4().makeTranslation(BX,BY,.05).multiply(new T.Matrix4().makeScale(1,1,.36)).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(.66,0,.16,'ZXY'))).multiply(new T.Matrix4().makeScale(1.06,1.06,1.06));
/** 三根花蕊，k = -1、0、1 */
const stamen=k=>[[0,.3,0],[k*.06,.62,.06],[k*.17,k?.95:1,.12]];
/** g = 花、莖葉、八圈線（不含花蕊的珠子）；beads(球) = 三顆珠子 */
export function lily(){
  const g=new T.Group(),P=[],S=[],L=[];
  for(let k=0;k<6;k++)P.push(petal(k*Math.PI/3+.52,.225*(k%2?1.18:.86),k%2?1.9:1.9*1.12).applyMatrix4(PLACE));
  for(const k of[-1,0,1])S.push(tube(stamen(k),20,.011,8).applyMatrix4(PLACE));
  S.push(tube([[0,CY+.02,.02],[.045,(CY+BY)/2,.04],[BX,BY+.02,.055]],30,.021,12),leaf([[0,-.72,.03],[.16,-.6,.06],[.34,-.5,.07],[.5,-.32,.05]],.062),leaf([[0,-.74,.03],[-.15,-.62,.06],[-.3,-.56,.07],[-.45,-.42,.05]],.052));
  for(let k=1;k<=8;k++){const r=.2*k;let run=[];const flush=()=>{if(run.length>4)L.push(tube(run,run.length*2,k===8?.0095:.0048,8));run=[];};
    for(let i=0;i<=240;i++){const a=i/240*Math.PI*2-Math.PI/2,x=r*Math.cos(a),y=CY+r*Math.sin(a);if(Math.hypot(x,y)<R)run.push([x,y,.026]);else flush();}flush();}
  g.add(new T.Mesh(mergeGeometries(L),new T.MeshPhysicalMaterial({color:'#7f92e2',metalness:.9,roughness:.3})),
    new T.Mesh(mergeGeometries(P),new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,metalness:.1,roughness:.3,clearcoat:.9,clearcoatRoughness:.12,envMapIntensity:.8})),
    new T.Mesh(mergeGeometries(S),new T.MeshPhysicalMaterial({color:'#8fc9b8',side:T.DoubleSide,metalness:.6,roughness:.26,clearcoat:.6})));
  return{g,beads:ball=>[-1,0,1].map(k=>{const m=new T.Mesh(ball);m.position.set(...stamen(k)[2]).applyMatrix4(PLACE);m.scale.set(1.2,1.45,.75);m.rotation.z=.16-k*.3;return m;})};}
/** 琺瑯底：土地那一端亮、往上慢慢變深 */
export function lilyFloor(){const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),r=x.createRadialGradient(256,430,20,256,400,430);r.addColorStop(0,'#3f52b5');r.addColorStop(1,'#161d52');x.fillStyle=r;x.fillRect(0,0,512,512);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return new T.MeshPhysicalMaterial({map:t,metalness:.25,roughness:.38,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.7});}
