// 第 5 部片的徽章「第五場」：場記板，由幾塊不同材質的立體零件組成
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const met=(c='#e8edf7',r=.2)=>new T.MeshPhysicalMaterial({color:c,metalness:1,roughness:r,clearcoat:.4,clearcoatRoughness:.1});
const ena=(c,r=.3)=>new T.MeshPhysicalMaterial({color:c,metalness:.05,roughness:r,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:.75});
const poly=pts=>{const s=new T.Shape();pts.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](x,y));s.closePath();return s;};
const rr=(x,y,w,h,c)=>{const s=new T.Shape();s.moveTo(x+c,y);s.lineTo(x+w-c,y);s.absarc(x+w-c,y+c,c,-Math.PI/2,0);s.lineTo(x+w,y+h-c);s.absarc(x+w-c,y+h-c,c,0,Math.PI/2);s.lineTo(x+c,y+h);s.absarc(x+c,y+h-c,c,Math.PI/2,Math.PI);s.lineTo(x,y+c);s.absarc(x+c,y+c,c,Math.PI,Math.PI*1.5);return s;};
const ex=(s,d,b=.014)=>new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:6,curveSegments:40});
const disc=(x,y,r)=>{const s=new T.Shape();s.absarc(x,y,r,0,Math.PI*2);return s;};
const rod=(a,b,r,z)=>{const p=new T.Vector3(a[0],a[1],z),q=new T.Vector3(b[0],b[1],z),d=q.clone().sub(p),g=new T.CapsuleGeometry(r,d.length(),8,16);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()));const m=p.add(q).multiplyScalar(.5);g.translate(m.x,m.y,m.z);return g;};
export function clap(){const g=new T.Group(),add=(q,m,z=0)=>{const x=new T.Mesh(q,m);x.position.z=z;g.add(x);return x;},M=met('#eef2fa',.18),N=ena('#0d1538',.3),W=ena('#f7f9ff',.35);
  add(ex(rr(-.45,-.41,.9,.55,.05),.07),M,.03);add(ex(rr(-.415,-.375,.83,.48,.03),.02,.006),N,.105);
  // 板子上的 5
  const F=[[.12,.03],[-.075,.03],[-.095,-.125]],l=[];for(let i=1;i<F.length;i++)l.push(rod(F[i-1],F[i],.027,.15));
  const A=[];for(let i=0;i<=18;i++){const t=2.35-i/18*4.6;A.push([.005+.125*Math.cos(t),-.2+.118*Math.sin(t)]);}l.push(rod(F[2],A[0],.027,.15));for(let i=1;i<A.length;i++)l.push(rod(A[i-1],A[i],.027,.15));
  add(mergeGeometries(l),met('#ffffff',.12));
  const ln=[];for(const y of[.02,-.1,-.22,-.325]){ln.push(rod([-.365,y],[-.235,y],.009,.137));ln.push(rod([.235,y],[.365,y],.009,.137));}add(mergeGeometries(ln),met('#9fb2ea',.25));
  // 上面的拍板：張開、五道斜紋
  const bar=(y,a)=>{const h=new T.Group();h.position.set(-.45,y,0);h.rotation.z=a;const put=(q,m,z)=>{const x=new T.Mesh(q,m);x.position.z=z;h.add(x);};put(ex(rr(0,0,.9,.12,.025),.08),N,.03);
    for(let i=0;i<5;i++){const x=.045+i*.172,k=a?-.055:.055;put(ex(poly([[x+Math.max(0,-k),.012],[x+.085+Math.max(0,-k),.012],[x+.085+Math.max(0,k),.108],[x+Math.max(0,k),.108]]),.015,.006),W,.115);}g.add(h);};
  bar(.155,0);bar(.285,.27);add(ex(disc(-.405,.265,.045),.04),M,.12);return g;}
