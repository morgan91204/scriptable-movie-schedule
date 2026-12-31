// 算花瓣之間的陰影（每個點朝外看，被別的花瓣擋住多少），兩面分開存成 rose-ao.js
import {createRequire} from 'module';import fs from 'fs';const rq=createRequire(new URL('../em/x.js',import.meta.url));const T=rq('three'),{MeshBVH}=await import('../em/node_modules/three-mesh-bvh/build/index.module.js').catch(async()=>rq('three-mesh-bvh'));
import {petals,index,N,NU,NV} from './rose-geo.js';
// node rose-ao.mjs 出 rose-ao.js；node rose-ao.mjs 0／1 出花苞、盛開的（格子只存一半密，讀的時候補）
const ST=process.argv[2],P=petals(ST===undefined?2:+ST),pos=[],ix=[];P.forEach((p,i)=>{const b=pos.length/3;pos.push(...p);ix.push(...index.map(k=>k+b));});
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const nor=g.attributes.normal.array.slice(),bvh=new MeshBVH(g),n=pos.length/3,out=[Buffer.alloc(n),Buffer.alloc(n)],ray=new T.Ray(),nn=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),M=48,MAX=.75;
const V=(NU+1)*(NV+1),skip=i=>{if(ST===undefined)return false;const k=i%V;return Math.floor(k/(NV+1))%2||k%(NV+1)%2;};
for(let i=0;i<n;i++)if(!skip(i))for(const sd of[0,1]){nn.set(nor[i*3],nor[i*3+1],nor[i*3+2]).multiplyScalar(sd?-1:1);a.set(Math.abs(nn.x)>.6?0:1,Math.abs(nn.x)>.6?1:0,0).cross(nn).normalize();b.crossVectors(nn,a);let s=0;
  for(let k=0;k<M;k++){const u=(k+.5)/M,f=k*2.39996+i*.7,r=Math.sqrt(u);d.copy(a).multiplyScalar(r*Math.cos(f)).addScaledVector(b,r*Math.sin(f)).addScaledVector(nn,Math.sqrt(1-u)).normalize();ray.origin.set(pos[i*3],pos[i*3+1],pos[i*3+2]).addScaledVector(nn,.006);ray.direction.copy(d);const h=bvh.raycastFirst(ray,2);s+=h&&h.distance<MAX?Math.pow(h.distance/MAX,.8):1;}out[sd][i]=Math.round(s/M*255);}
if(ST!==undefined){const o=out.map(b=>Buffer.from([...b].filter((_,i)=>!skip(i))).toString('base64'));fs.writeFileSync(`rose-ao${ST}.js`,`// 由 rose-ao.mjs 產生：${ST==='0'?'花苞':'盛開'}時的陰影\nexport const AO${ST}=['${o[0]}','${o[1]}'];\n`);process.exit();}
fs.writeFileSync('rose-ao.js',`// 由 rose-ao.mjs 產生：花瓣之間的陰影\nexport const AO=['${out[0].toString('base64')}','${out[1].toString('base64')}'];\n`);const box=new T.Box3().setFromBufferAttribute(g.attributes.position);console.log(n,box.min,box.max);
