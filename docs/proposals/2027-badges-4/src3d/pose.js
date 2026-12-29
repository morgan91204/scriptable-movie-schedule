// 拿到時的動畫：四枚都從同一個圓凹槽開始，亮起的光點＝寫的那部片，最後變成徽章的一部分
import {T,clamp,mix} from './kit.js';
const K=1/50,PI=Math.PI,ease=x=>{x=clamp(x);return x*x*(3-2*x);},io=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},outc=x=>1-Math.pow(1-clamp(x),3),pop=x=>{x=clamp(x);return x<=0?0:1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2);};
export const NEED={ball:2,can:1,sign:1,ribbon:1,rose:1,lily:3};
/** g 是整枚轉動的那一層，q 是徽章自己的一層（動畫只動 q），h 是縮放、置中的一層 */
const AX=new T.Vector3(1,.35,.45).normalize();
export function poser(id,b,g,q,h,look){
  const slot=new T.Group(),n=NEED[id],dots=[],v=new T.Vector3(),w=new T.Vector3();
  const sm=new T.MeshPhysicalMaterial({color:'#222c5c',metalness:.5,roughness:.55,transparent:true}),sf=new T.MeshPhysicalMaterial({color:'#121a3c',metalness:.3,roughness:.75,transparent:true});
  {const p=[];for(let i=0;i<=24;i++){const a=i/24*PI;p.push(new T.Vector2((43+2.6*Math.cos(a))*K,4*K*Math.sin(a)));}const f=new T.LatheGeometry(p,120);f.rotateX(PI/2);slot.add(new T.Mesh(f,sm),new T.Mesh(new T.CircleGeometry(41*K,96),sf));}
  const on=new T.MeshPhysicalMaterial({color:'#ffc62e',emissive:'#ffb700',emissiveIntensity:.42,roughness:.2,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:.6}),off=new T.MeshPhysicalMaterial({color:'#070c22',roughness:.6});
  const D=[];for(let i=0;i<n;i++){const a=-PI/2+(i-(n-1)/2)*.17;D.push(new T.Vector3(42.1*K*Math.cos(a),42.1*K*Math.sin(a),.07));const d=new T.Mesh(new T.SphereGeometry(1,40,28),on);dots.push(d);}
  g.add(slot,...dots);
  /** 徽章上的一點（模型自己的座標）→ g 的座標 */
  const to=(x,y,z,o,from)=>{q.updateMatrix();h.updateMatrix();o.set(x,y,z);if(from){for(let p=from;p&&p!==h;p=p.parent){p.updateMatrix();o.applyMatrix4(p.matrix);}}return o.applyMatrix4(h.matrix).applyMatrix4(q.matrix);};
  const S0=.054,fly=(i,p,f,up=.5,s=S0)=>{const d=dots[i];d.visible=true;d.position.lerpVectors(D[i],p,f);d.position.z+=Math.sin(PI*clamp(f))*up;d.scale.setScalar(mix(S0,s,f));};
  const full=()=>{slot.visible=false;dots.forEach(d=>d.visible=false);q.visible=true;q.position.set(0,0,0);q.quaternion.identity();q.scale.setScalar(1);R.full&&R.full();};
  const open=(k,lit)=>{// 開頭：光點亮起，凹槽淡掉
    const o=ease((k-.75)/.6);slot.visible=o<1;slot.scale.setScalar(1+.10*o);slot.position.z=-.3*o;sm.opacity=sf.opacity=1-o;
    dots.forEach((d,i)=>{const t0=.28+i*.22,L=lit?clamp(lit[i]??0):null;d.visible=true;d.position.copy(D[i]);d.material=(lit?L>0:k>=t0)?on:off;d.scale.setScalar(S0*(lit?1+.35*Math.sin(PI*L):1+.35*Math.sin(PI*clamp((k-t0)/.4))));});};
  const R={
    ball:{end:4.3,text:3.8,full(){b.stitch(1,1);},
      pose(k){const f=outc((k-1.0)/.95);q.visible=k>1.0;// 一邊轉一邊飛進來，越近越慢
        q.position.set(mix(1.5,0,f),mix(1.15,0,f)-.25*Math.sin(PI*f),mix(-9,0,f));q.quaternion.setFromAxisAngle(AX,-9*(1-f));q.scale.setScalar(ease((k-1)/.15)*(1+.035*Math.sin(PI*clamp((k-1.9)/.3))));
        const U=[0,1].map(i=>ease((k-2.15-i*.12)/1.15));b.stitch(...U);// 兩顆光點沿著球跑，跑過的地方縫出紅線
        U.forEach((u,i)=>{const p=b.where(i,u);to(p.x,p.y,p.z,w);fly(i,w,io((k-1.55-i*.08)/.6),.9,.050);const t=clamp((k-2.15-i*.12)/1.15);dots[i].scale.multiplyScalar(1-ease((t-.93)/.07));dots[i].visible=t<1;});
        const e=ease((k-3.3)/.8);return{a:-.32*e,tilt:.1*e};}},
    can:{end:4.4,text:3.9,full(){b.slice.scale.setScalar(1);},
      pose(k){const f=clamp((k-.95)/1.15),r=1-Math.pow(1-f,2.2),d=1-r;q.visible=k>.95;// 從左後方滾過來，蓋子朝前；停住再立起來，轉到正面
        const RR=.93,x=-1.25*d,over=.07*Math.sin(PI*clamp((k-2.0)/.35)),up=io((k-2.2)/.65),spin=io((k-2.35)/.95);
        q.position.set(x+over*(1-up),.05*Math.sin(PI*clamp((k-2.8)/.22)),-7.5*d);
        const Z=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),(-(x+over*(1-up))/RR-7.5*d*.7)*(1-up)),X=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2*(1-up)),Y=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-PI*1.6*(1-spin));q.quaternion.copy(Z).multiply(X).multiply(Y);
        q.scale.setScalar(ease((k-.95)/.25)*(1-.09*Math.sin(PI*up))*(1+.03*Math.sin(PI*clamp((k-2.84)/.25))));
        const F=io((k-2.95)/.55),s=clamp((k-3.42)/.45);b.slice.scale.setScalar(s<=0?1e-4:pop(s));to(0,0,0,w,b.slice);fly(0,w,F,.45,.075);dots[0].scale.multiplyScalar(1-ease((k-3.45)/.16));dots[0].visible=k<3.6;
        const e=ease((k-2.3)/.9);return{a:-.32*e,tilt:.40*e};}},
    sign:{end:4.6,text:4.0,full(){b.tide.visible=false;b.uD.value=0;b.uS.value=1;b.shell.scale.setScalar(1);b.board.visible=true;b.board.rotation.set(0,0,0);b.board.scale.setScalar(1);},
      pose(k){const f=ease((k-.9)/.6);q.visible=k>.9;q.scale.setScalar(mix(.80,1,outc((k-.9)/.7)));q.position.z=mix(-.9,0,f);// 沙灘出現，浪淹過光點，退掉以後留下貝殼
        const dy=-.34*(io((k-1.7)/.65)-io((k-2.4)/.8));b.tide.visible=k>1.7&&k<3.19;b.tide.position.y=b.uD.value=dy;
        to(.10,-.70,.03,w);fly(0,w,io((k-1.12)/.55),.35,.058);dots[0].visible=k<2.34;b.shell.scale.setScalar(k<2.34?1e-4:1);
        const c=clamp((k-2.95)/.62),z=c<1?1-io(c):0,j=Math.max(0,k-3.53);b.board.visible=k>2.95;b.board.rotation.set(1.30*z+.10*Math.sin(j*17)*Math.exp(-j*7),0,0);b.board.scale.setScalar(mix(.12,1,ease(c*1.7)));b.uS.value=ease((c-.6)/.4);// 牌子從沙灘上立起來
        const e=ease((k-3.45)/.8);return{a:-.32*e,tilt:.1*e};}},
    lily:{end:6.4,text:5.6,full(){b.uY.value=9;b.life(()=>1);b.stamen(1,0);},
      pose(k,ms){// 三顆光點一顆接一顆順著莖往上走，走過的地方長出莖、葉和花苞；進到花苞裡，花慢慢開到最滿，光留在花藥上再淡掉。停在盛開，不凋、不彈、不閃
        q.visible=k>1.35;const go=i=>ease((k-1.5-i*.30)/1.35),in_=i=>ease((k-2.75-i*.28)/.75),P0=b.along(go(0)),v0=in_(0),hy=mix(P0.y,1.05,v0);b.uY.value=k<1.5?-1.3:hy+.12+.45*v0;if(k>3.6)b.uY.value=9;
        for(let i=0;i<3;i++){const u=go(i),v=in_(i),P=b.along(u),A=b.at(0,0,.62*v);to(v>0?A[0]:P.x,v>0?A[1]:P.y,(v>0?A[2]:P.z)+.05*(1-v),w);fly(i,w,io((k-.95-i*.30)/.6),.2,.044);dots[i].scale.multiplyScalar(1-ease((v-.45)/.5));dots[i].visible=v<.96;}
        b.life(i=>ease((k-3.35-(i%2?0:.22)-.05*i)/2.0),ms);b.stamen(clamp((k-4.55)/1.35),ease((k-4.7)/.5)*(1-ease((k-5.2)/1.1)));
        const e=ease((k-2.8)/2.2);return{a:-.32*e,tilt:.1*e};}},
    rose:{end:7.0,text:6.3,full(){b.uY.value=9;b.uW.value=1;b.life(()=>2);},
      pose(k,ms){// 光點順著莖往上走，走過的地方長出莖和花苞；走進花心熄掉，花開到最滿，停一下，再從外圈開始慢慢凋萎。不彈、不閃
        q.visible=k>1.35;const u=ease((k-1.5)/1.0),v=ease((k-2.4)/.8),P=b.along(u),y=mix(P.y,1.0,v);b.uY.value=k<1.5?-1.3:y+.10+.55*v;if(k>3.35)b.uY.value=9;
        to(mix(P.x,.02,v),y,mix(P.z+.06,.10,v),w);fly(0,w,io((k-.95)/.6),.2,.050);dots[0].scale.multiplyScalar(1-ease((k-2.75)/.45));dots[0].visible=k<3.2;
        b.life(i=>{const o=(25-i)/25;return ease((k-2.75-.35*(i<15?1-i/14:0))/1.45)+ease((k-4.75-.5*o-.12*(i%3))/1.55);},ms);
        b.uW.value=ease((k-5.1)/1.5);
        const e=ease((k-2.9)/1.6);return{a:-.32*e,tilt:.1*e};}},
    ribbon:{end:4.8,text:4.0,full(){b.uP.value=2;b.plate.visible=true;},
      pose(k){const f=ease((k-1.5)/2.1),t=clamp((k-1.5)/2.1),u=mix(f,t,.35),P=b.along(u);q.visible=k>1.5;b.uP.value=u>=1?2:u;b.plate.visible=u>=1;// 光點慢慢走一圈，走過的地方變成絲帶；停住就好，不彈、不閃
        to(P[0],P[1],.13,w);const F=io((k-.95)/.6);fly(0,w,F,.25,.058);dots[0].scale.multiplyScalar(1-ease((k-3.45)/.4));dots[0].visible=k<3.85;
        const e=ease((k-3.55)/1.1);return{a:-.32*e,tilt:.1*e};}}}[id]||{end:0,text:0,pose(){return{a:-.32,tilt:.1};}};
  full();
  const back=()=>{const y=(b.rows[0][2]+b.rows[3][2])/2;return to(0,y,0,v).y;};
  return{full,END:R.end,TEXT:R.text,pose(k,lit,ms){open(k,lit);return R.pose(k,ms);},focus:{dots:{x:0,y:D[0].y},back:{x:0,y:id==='can'?0:back()}},D};
}
