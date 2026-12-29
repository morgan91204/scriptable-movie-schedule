// 算花瓣之間的陰影（每個點朝外看，被別的花瓣擋住多少），兩面分開存成 lily-ao.js
import {createRequire} from 'module';import fs from 'fs';const rq=createRequire(new URL('../em/x.js',import.meta.url));const T=rq('three'),{MeshBVH}=await import('../em/node_modules/three-mesh-bvh/build/index.module.js').catch(async()=>rq('three-mesh-bvh'));
import {petals,index,N,NU,NV} from './lily-geo.js';
// node lily-ao.mjs 出 lily-ao.js；node lily-ao.mjs 0／1 出花苞、盛開的（格子只存一半密，讀的時候補）
const ST=process.argv[2],P=petals(+(ST??1)),pos=[],ix=[];P.forEach((p,i)=>{const b=pos.length/3;pos.push(...p);ix.push(...index.map(k=>k+b));});
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();const nor=g.attributes.normal.array.slice(),bvh=new MeshBVH(g),n=pos.length/3,out=[Buffer.alloc(n),Buffer.alloc(n)],ray=new T.Ray(),nn=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),d=new T.Vector3(),M=48,MAX=.75;

for(let i=0;i<n;i++)for(const sd of[0,1]){nn.set(nor[i*3],nor[i*3+1],nor[i*3+2]).multiplyScalar(sd?-1:1);a.set(Math.abs(nn.x)>.6?0:1,Math.abs(nn.x)>.6?1:0,0).cross(nn).normalize();b.crossVectors(nn,a);let s=0;
  for(let k=0;k<M;k++){const u=(k+.5)/M,f=k*2.39996+i*.7,r=Math.sqrt(u);d.copy(a).multiplyScalar(r*Math.cos(f)).addScaledVector(b,r*Math.sin(f)).addScaledVector(nn,Math.sqrt(1-u)).normalize();ray.origin.set(pos[i*3],pos[i*3+1],pos[i*3+2]).addScaledVector(nn,.006);ray.direction.copy(d);const h=bvh.raycastFirst(ray,2);s+=h&&h.distance<MAX?Math.pow(h.distance/MAX,.8):1;}out[sd][i]=Math.round(s/M*255);}
{const V=(NU+1)*(NV+1);for(const o of out)for(let p=0;p<3;p++){const c=Buffer.from(o);for(let i=0;i<n;i++){const v=i%V,a=Math.floor(v/(NV+1)),b=v%(NV+1);let s=0,w=0;for(const[x,y,g]of[[0,0,2],[1,0,1],[-1,0,1],[0,1,1],[0,-1,1]])if(a+x>=0&&a+x<=NU&&b+y>=0&&b+y<=NV){s+=g*c[i+x*(NV+1)+y];w+=g;}o[i]=Math.round(s/w);}}}/* 磨平格子的鋸齒 */
fs.writeFileSync(`lily-ao${ST}.js`,`// 由 lily-ao.mjs 產生：${ST==="0"?"花苞":"盛開"}時花瓣之間的陰影\nexport const AO${ST}=["${out[0].toString("base64")}","${out[1].toString("base64")}"];\n`);const box=new T.Box3().setFromBufferAttribute(g.attributes.position);console.log(n,box.min,box.max);
