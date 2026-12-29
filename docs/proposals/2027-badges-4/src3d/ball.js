// 兩好三壞：一顆棒球。縫線照真的棒球的曲線算出來，再壓成薄薄的浮雕
import {T,cell,each,enamel,engrave,frame,back,wire} from './kit.js';
export const label='徽章：一顆棒球。白色球面，左右兩道紅色縫線，金色描邊';
export function make(t,m){const g=new T.Group(),R=.865,W=.042,D=.27,add=(a,b)=>{const x=new T.Mesh(a,b);g.add(x);return x;};
  const out=each(180,(i,f)=>[R*Math.cos(f*6.28318),R*Math.sin(f*6.28318)]),flat=()=>.012;
  const R1=R*1.012,dome=d=>(x,y)=>d*(Math.sqrt(Math.max(.012,1-(x*x+y*y)/(R1*R1)))-.17)/.83,z=dome(D),nz=dome(.43);
  add(frame(out,flat,-.06,W),m.gold);g.add(back([out],m));
  const skin=enamel('#fffdf8',`vec2 q=vP.xy/${R.toFixed(3)};float e=length(q),k=length(q-vec2(-.26,.30));
diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.82,.88),smoothstep(.60,1.36,k)*.6);diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.84,.89),smoothstep(.84,1.,e)*.7);`,{roughness:.30,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.46});
  const r=R-W+.003;add(cell([each(150,(i,f)=>[r*Math.cos(f*6.28318),r*Math.sin(f*6.28318)])],z,{nz,h:0,r:.05,s:.035}),skin);
  // 縫線：真的棒球的那條曲線，從兩道弧線靠得最近的那一面看過去
  const A=.735,B=1-A,C=2*Math.sqrt(A*B),rot=new T.Matrix4().makeRotationZ(-Math.PI/4-.42).premultiply(new T.Matrix4().makeRotationX(-.10)).premultiply(new T.Matrix4().makeRotationY(.05));
  const P=s=>new T.Vector3(A*Math.cos(s)+B*Math.cos(3*s),A*Math.sin(s)-B*Math.sin(3*s),C*Math.sin(2*s)).normalize().applyMatrix4(rot);
  const red=new T.MeshPhysicalMaterial({color:'#d3171f',roughness:.30,clearcoat:.8,clearcoatRoughness:.15,envMapIntensity:.55}),groove=new T.MeshPhysicalMaterial({color:'#c9c2b4',roughness:.6,envMapIntensity:.3});
  const K=(R-W*.6),put=(v,up)=>{const x=v.x*K,y=v.y*K,n=new T.Vector3(x/(R1*R1)*D/.83/Math.sqrt(Math.max(.05,1-(x*x+y*y)/(R1*R1))),0,1);n.y=y/(R1*R1)*D/.83/Math.sqrt(Math.max(.05,1-(x*x+y*y)/(R1*R1)));n.normalize();return new T.Vector3(x,y,z(x,y)).addScaledVector(n,up);};
  const legs=[],lim=.985;
  for(const c of[Math.PI/4,Math.PI*1.25]){const S=[];let last=null,acc=0;for(let s=-1.5;s<=1.5;s+=.002){const p=P(c+s);if(last)acc+=p.distanceTo(last);last=p;S.push([acc,s,p]);}
    const mid=S[Math.floor(S.length/2)][0];add(wire(S.filter(q=>q[2].z>0&&Math.hypot(q[2].x,q[2].y)<.978).filter((_,i)=>i%6===0).map(q=>[q[2].x*K,q[2].y*K]),z,.0075,{h:.35}),groove);
    const step=.084;for(let n=-26;n<=26;n++){const q=S.find(v=>v[0]-mid>=n*step);if(!q)continue;const p=q[2];if(p.z<.02||Math.hypot(p.x,p.y)>lim)continue;const tg=P(c+q[1]+.004).sub(P(c+q[1]-.004)).normalize(),bn=new T.Vector3().crossVectors(p,tg);
      for(const sd of[-1,1]){const a=p.clone().addScaledVector(bn,.0215*sd).addScaledVector(tg,.024).normalize(),b=p.clone().addScaledVector(bn,.092*sd).addScaledVector(tg,-.022).normalize();if(b.z<.05||Math.hypot(b.x,b.y)>lim-.012||Math.hypot(a.x,a.y)>lim-.012)continue;legs.push([put(a,.010),put(b,.002),Math.min(1,.62+.55*p.z)]);}}}
  const cap=new T.CapsuleGeometry(1,1,8,14),up=new T.Vector3(0,1,0);for(const[a,b,k]of legs){const d=b.clone().sub(a),l=d.length(),r=.0180*k,x=new T.Mesh(new T.CapsuleGeometry(r,l,7,12),red);x.position.copy(a).addScaledVector(d,.5);x.quaternion.setFromUnitVectors(up,d.normalize());g.add(x);}
  return{g,rows:[['name',0,.27,.215,700,1.2],['who',0,.02,.165,700,1.42],['how',0,-.215,.098,700,1.3],['date',0,-.36,.088,700,1.2]],size:1.60};}
