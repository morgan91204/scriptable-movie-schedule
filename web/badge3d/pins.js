// 琺瑯徽章（草稿，2026-12-26 使用者要的方向：不一定是圓的，外形就是那樣東西）。
// 一片金屬照外形切出來，挖掉每一塊顏色的位置，剩下的就是金屬線；顏色填在裡面、比線低一點點。形狀在 pin-data.js
import * as T from 'three';
import {PINS} from './pin-data.js';
const K=1/50,V=r=>r.map(([x,y])=>new T.Vector2((x-50)*K,(50-y)*K)),area=T.ShapeUtils.area;
const box=r=>new T.Box2().setFromPoints(r),size=b=>(b.max.x-b.min.x)*(b.max.y-b.min.y);
// 一圈一圈的線 → 形狀和洞：洞歸給包住它的最小那一塊
const shapes=rings=>{const R=rings.map(V),out=R.filter(r=>area(r)<0).map(r=>({s:new T.Shape(r),b:box(r)})).sort((a,b)=>size(a.b)-size(b.b));for(const h of R.filter(r=>area(r)>0)){const c=box(h),o=out.find(x=>x.b.containsBox(c));if(o)o.s.holes.push(new T.Path(h));}return out.map(x=>x.s);};
// 平的面給一點弧度（只改法線），金屬線才會有亮有暗地反光
const dome=(g,f)=>{const p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3();for(let i=0;i<p.count;i++)if(n.getZ(i)>.97){v.set(p.getX(i)*f,p.getY(i)*f+.12,1).normalize();n.setXYZ(i,v.x,v.y,v.z);}return g;};
export function pin(id){
  const b=PINS[id],g=new T.Group(),metal=new T.MeshPhysicalMaterial({color:b.metal,metalness:1,roughness:.16,envMapIntensity:1.1});
  const back=new T.ExtrudeGeometry(shapes(b.edge),{depth:.05,bevelEnabled:true,bevelThickness:.03,bevelSize:.018,bevelOffset:-.018,bevelSegments:6});back.translate(0,0,-.06);
  const top=new T.ExtrudeGeometry(shapes(b.line),{depth:.045,bevelEnabled:true,bevelThickness:.014,bevelSize:.010,bevelOffset:-.010,bevelSegments:5});top.translate(0,0,0);
  g.add(new T.Mesh(back,metal),new T.Mesh(dome(top,.62),metal));
  for(const c of b.cells)for(const s of shapes(c.p)){const e=new T.ExtrudeGeometry(s,{depth:.034,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelOffset:0,bevelSegments:4});if(c.flat)e.translate(0,0,.0025);g.add(new T.Mesh(dome(e,.35),new T.MeshPhysicalMaterial({color:c.c,roughness:.28,clearcoat:b.coat||1,clearcoatRoughness:.04,envMapIntensity:.5,...(c.on?{emissive:c.c,emissiveIntensity:.3}:{})})));}
  return g;}
