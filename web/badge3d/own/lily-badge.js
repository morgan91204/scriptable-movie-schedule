// 歷史不忘：台灣百合。模型在 lily.js，這裡是置中、背面的吊牌、拿到時的動畫（圓凹槽裡的光點亮起，順著莖往上走，花慢慢開到盛開，停在盛開）
import {T} from '../model.js';
import {clamp,mix,ease} from './lily-geo.js';
import {make,label} from './lily.js';
const K=1/50,PI=Math.PI,io=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
export function lily(t){
  const g=new T.Group(),q=new T.Group(),h=new T.Group(),b=make();h.add(b.g);q.add(h);g.add(q);
  {const x=new T.Box3().setFromObject(b.g),c=x.getCenter(new T.Vector3()),s=x.getSize(new T.Vector3()),k=2/Math.max(s.x,s.y);h.scale.setScalar(k);h.position.set(-c.x*k,-c.y*k,-.02);}
  let word=null;const write=t=>{if(word){word.material.map.dispose();word.material.dispose();word.geometry.dispose();b.inner.remove(word);}word=b.write(t);b.inner.add(word);};write(t);
  const slot=new T.Group(),n=3,dots=[],v=new T.Vector3(),w=new T.Vector3();
  const sm=new T.MeshPhysicalMaterial({color:'#222c5c',metalness:.5,roughness:.55,transparent:true}),sf=new T.MeshPhysicalMaterial({color:'#121a3c',metalness:.3,roughness:.75,transparent:true});
  {const p=[];for(let i=0;i<=24;i++){const a=i/24*PI;p.push(new T.Vector2((43+2.6*Math.cos(a))*K,4*K*Math.sin(a)));}const f=new T.LatheGeometry(p,120);f.rotateX(PI/2);slot.add(new T.Mesh(f,sm),new T.Mesh(new T.CircleGeometry(41*K,96),sf));}
  const on=new T.MeshPhysicalMaterial({color:'#ffc62e',emissive:'#ffb700',emissiveIntensity:.42,roughness:.2,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.6}),off=new T.MeshPhysicalMaterial({color:'#070c22',roughness:.6});
  const D=[];for(let i=0;i<n;i++){const a=-PI/2+(i-(n-1)/2)*.17;D.push(new T.Vector3(42.1*K*Math.cos(a),42.1*K*Math.sin(a),.07));const d=new T.Mesh(new T.SphereGeometry(1,40,28),on);dots.push(d);}
  g.add(slot,...dots);
  /** 徽章上的一點（模型自己的座標）→ g 的座標 */
  const to=(x,y,z,o,from)=>{q.updateMatrix();h.updateMatrix();o.set(x,y,z);if(from){for(let p=from;p&&p!==h;p=p.parent){p.updateMatrix();o.applyMatrix4(p.matrix);}}return o.applyMatrix4(h.matrix).applyMatrix4(q.matrix);};
  const S0=.054,fly=(i,p,f,up=.5,s=S0)=>{const d=dots[i];d.visible=true;d.position.lerpVectors(D[i],p,f);d.position.z+=Math.sin(PI*clamp(f))*up;d.scale.setScalar(mix(S0,s,f));};
  const full=()=>{slot.visible=false;dots.forEach(d=>d.visible=false);q.visible=true;q.position.set(0,0,0);q.quaternion.identity();q.scale.setScalar(1);R.full();};
  const open=(k,lit)=>{// 開頭：光點亮起，凹槽淡掉
    const o=ease((k-.75)/.6);slot.visible=o<1;slot.scale.setScalar(1+.10*o);slot.position.z=-.3*o;sm.opacity=sf.opacity=1-o;
    dots.forEach((d,i)=>{const t0=.28+i*.22,L=lit?clamp(lit[i]??0):null;d.visible=true;d.position.copy(D[i]);d.material=(lit?L>0:k>=t0)?on:off;d.scale.setScalar(S0*(lit?1+.35*Math.sin(PI*L):1+.35*Math.sin(PI*clamp((k-t0)/.4))));});};
  const R={end:6.4,text:5.6,full(){b.uY.value=9;b.life(()=>1);b.stamen(1,0);},
      pose(k,ms){// 三顆光點一顆接一顆順著莖往上走，走過的地方長出莖、葉和花苞；進到花苞裡，花慢慢開到最滿，光留在花藥上再淡掉。停在盛開，不凋、不彈、不閃
        q.visible=k>1.35;const go=i=>ease((k-1.5-i*.30)/1.35),in_=i=>ease((k-2.75-i*.28)/.75),P0=b.along(go(0)),v0=in_(0),hy=mix(P0.y,1.05,v0);b.uY.value=k<1.5?-1.3:hy+.12+.45*v0;if(k>3.6)b.uY.value=9;
        for(let i=0;i<3;i++){const u=go(i),v=in_(i),P=b.along(u),A=b.at(0,0,.62*v);to(v>0?A[0]:P.x,v>0?A[1]:P.y,(v>0?A[2]:P.z)+.05*(1-v),w);fly(i,w,io((k-.95-i*.30)/.6),.2,.044);dots[i].scale.multiplyScalar(1-ease((v-.45)/.5));dots[i].visible=v<.96;}
        b.life(i=>ease((k-3.35-(i%2?0:.22)-.05*i)/2.0),ms);b.stamen(clamp((k-4.55)/1.35),ease((k-4.7)/.5)*(1-ease((k-5.2)/1.1)));
        const e=ease((k-2.8)/2.2);return{a:-.32*e,tilt:.1*e};}};
  full();
  const y=(b.rows[0][2]+b.rows[3][2])/2;
  return{g,label,full,write,hang:b.hang,turn:.24,END:R.end,TEXT:R.text,pose(k,lit,ms){open(k,lit);return R.pose(k,ms);},focus:{dots:{x:0,y:D[0].y},back:{x:0,y:to(0,y,0,v).y}}};
}
