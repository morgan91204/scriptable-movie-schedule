// 兩好三壞：一顆真的棒球（圓球，不是浮雕）。縫線照真的棒球那條曲線繞一整圈，背面用簽字筆簽名
import {T,enamel,clamp} from './kit.js';
export const label='徽章：一顆棒球。白色的球，紅色縫線，背面用簽字筆簽上暱稱和日期';
const R=.9,FONT='"BadgeSign","BadgeHand","BadgeTC","Noto Sans TC","PingFang TC",sans-serif',INK='#1b2550';export const HAND={f:FONT,z:1.24,nib:.0105,g:-.03,j:.9}; // 辰宇落雁體，沒有的字用芫荽補；nib 是筆尖，大字小字同一支筆
export function make(t,m){const g=new T.Group(),O=new T.Group();g.add(O);
  const A=.735,B=1-A,C=2*Math.sqrt(A*B),P=s=>new T.Vector3(A*Math.cos(s)+B*Math.cos(3*s),A*Math.sin(s)-B*Math.sin(3*s),C*Math.sin(2*s)).normalize();
  const skin=enamel('#fffdf8',`{float e=clamp(normalize(vNormal).z,0.,1.);diffuseColor.rgb*=mix(vec3(.66,.68,.77),vec3(1.),smoothstep(.0,.62,e));}`,{roughness:.42,clearcoat:.55,clearcoatRoughness:.22,envMapIntensity:.46});
  O.add(new T.Mesh(new T.SphereGeometry(R,96,64),skin));
  const red=new T.MeshPhysicalMaterial({color:'#d3171f',roughness:.34,clearcoat:.7,clearcoatRoughness:.2,envMapIntensity:.55}),groove=new T.MeshPhysicalMaterial({color:'#b9b2a5',roughness:.7,envMapIntensity:.3});
  const loop=Array.from({length:260},(_,i)=>P(i/260*2*Math.PI).multiplyScalar(R*.9985));O.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(loop,true),420,.0065,6,true),groove));
  // 縫線：分成兩段，一部片縫一段。每一針都是同一個形狀，擺在不同的位置
  const LEN=[0];let last=P(0);for(let i=1;i<=6000;i++){const p=P(i/6000*2*Math.PI);LEN.push(LEN[i-1]+p.distanceTo(last));last=p;}
  const N=Math.round(LEN[6000]/.088/2)*2,at=[];{let k=0;for(let n=0;n<N;n++){const d=(n+.5)/N*LEN[6000];while(LEN[k]<d)k++;at.push(k/6000*2*Math.PI);}}
  const L=.080,cap=new T.CapsuleGeometry(.0165,L,6,10),sew=new T.InstancedMesh(cap,red,N*2),up=new T.Vector3(0,1,0),base=[];sew.frustumCulled=false;
  at.forEach((s,n)=>{const p=P(s),tg=P(s+.004).sub(P(s-.004)).normalize(),bn=new T.Vector3().crossVectors(p,tg);for(const sd of[-1,1]){const a=p.clone().addScaledVector(bn,.024*sd).addScaledVector(tg,.024).normalize().multiplyScalar(R+.012),b=p.clone().addScaledVector(bn,.100*sd).addScaledVector(tg,-.022).normalize().multiplyScalar(R+.003),d=b.clone().sub(a).normalize();base.push([a.add(b).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(up,d)]);}});
  const M=new T.Matrix4(),V=new T.Vector3(),one=(i,f)=>{M.compose(base[i][0],base[i][1],V.setScalar(Math.max(f,1e-4)));sew.setMatrixAt(i,M);};
  // 這一段縫到哪裡：f 0～1；看得到的那一面從畫面上方縫到下方，球背面的先縫好
  const mids=[Math.PI/4,Math.PI*1.25],SPAN=1.02,where=(i,f)=>P(mids[i]+DIR[i]*SPAN*(2*f-1));
  const stitch=(f0,f1)=>{at.forEach((s,n)=>{const i=Math.abs(((s-mids[0]+3*Math.PI)%(2*Math.PI))-Math.PI)<Math.PI/2?0:1,f=[f0,f1][i];let d=((s-mids[i]+3*Math.PI)%(2*Math.PI))-Math.PI;d=(d*DIR[i]/SPAN+1)/2;const k=d<0||d>1?(f>.02?1:0):clamp((f*1.06-d)/.05);const v=k<=0?0:1+1.9*Math.pow(k-1,3)+.9*Math.pow(k-1,2);one(2*n,v);one(2*n+1,v);});sew.instanceMatrix.needsUpdate=true;};
  O.add(sew);
  // 正面看到的樣子（兩道縫線在左上、右下）；轉到背面時順勢多滾四分之一圈，讓最寬的空白朝外，簽名才寫得下
  const rot=new T.Matrix4().makeRotationZ(-Math.PI/4-.42).premultiply(new T.Matrix4().makeRotationX(-.10)).premultiply(new T.Matrix4().makeRotationY(.05)),Q0=new T.Quaternion().setFromRotationMatrix(rot);
  const DIR=mids.map(c=>P(c-SPAN).applyQuaternion(Q0).y>P(c+SPAN).applyQuaternion(Q0).y?1:-1);
  const lobe=[[1,1],[1,-1],[-1,1],[-1,-1]].map(v=>new T.Vector3(v[0],v[1],0).normalize()).sort((a,b)=>a.clone().applyQuaternion(Q0).y-b.clone().applyQuaternion(Q0).y)[0];
  const Qb=new T.Quaternion().setFromUnitVectors(lobe.clone().applyQuaternion(Q0),new T.Vector3(0,0,-1)).multiply(Q0);
  let ink=null;/* 正面朝前時，簽名在球的下緣後面，先收起來 */
  const roll=a=>{let s=(1-Math.cos(a))/2;s=s*s*(3-2*s);O.quaternion.slerpQuaternions(Q0,Qb,s);if(ink){ink.opacity=clamp((s-.06)/.34);ink.visible=ink.opacity>0;}};roll(0);stitch(1,1);
  /** 簽字筆的字：貼在球面上，跟著球一起轉 */
  const write=t=>{const N=1536,S=1.7,q=N/S,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';
    // 一個字一個字寫：大小、角度、高低各差一點點（同樣的字每次都一樣），才不像打字
    const rnd=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)-.5;},H=t.hand||HAND;
    const line=(s,y,z,w,k,tilt)=>{const cs=[...s],set=q0=>{x.font=`400 ${q0}px ${H.f}`;},gap=H.g,alt=c=>c>'\u2e80'&&Math.abs(x.measureText(c).width/(z*q)-1)<.004/* 整整一格寬的是代用字，比較大，縮一點 */,wd=()=>{set(z*q);return cs.map(c=>x.measureText(c).width*(alt(c)?.78:1)+gap*z*q);};z*=H.z;let W=wd(),A=W.reduce((a,b)=>a+b,0);if(A>w*q){z*=w*q/A;W=wd();A=W.reduce((a,b)=>a+b,0);}
      x.save();x.translate(N/2,N/2-y*q);x.rotate(tilt);x.fillStyle=x.strokeStyle=INK;x.lineWidth=(H.nib||k*z)*q;let X=-A/2;cs.forEach((c,i)=>{const u=c.codePointAt(0),h=H.j;x.save();x.translate(X+W[i]/2,rnd(u,i)*.10*h*z*q);x.rotate(rnd(i+3,u)*.13*h);const f=(1+rnd(u+7,i)*.12*h)*(alt(c)?.78:1);x.scale(f,f);x.strokeText(c,0,0);x.fillText(c,0,0);x.restore();X+=W[i];});x.restore();return A/q;};
    line(t.name,.335,.165,.86,.030,-.07);const cs=[...t.who],wide=cs.reduce((a,c)=>a+(c.charCodeAt(0)<256?.55:1),0);let w;
    if(wide>8){let k=Math.ceil(cs.length/2);const sp=cs.map((c,i)=>c===' '?i:-1).filter(i=>i>0).sort((a,b)=>Math.abs(a-k)-Math.abs(b-k))[0];if(sp)k=sp;const a=cs.slice(0,k).join('').trim(),b=cs.slice(k).join('').trim();x.font=`400 100px ${H.f}`;const m=Math.min(.17,.98/Math.max(x.measureText(a).width,x.measureText(b).width)*100);line(a,.170,m,1.1,.034,-.07);w=line(b,.005,m,1.1,.034,-.07);}
    else w=line(t.who,.085,.33,1.0,.036,-.07);line(t.how,-.225,.112,1.02,.026,-.05);line(t.date.replaceAll('/','.'),-.385,.112,.80,.026,-.05);
    {/* 名字底下順手一撇 */const h=Math.max(.34,Math.min(w*.60,.50));x.save();x.translate(N/2,N/2+.085*q);x.rotate(-.07);x.strokeStyle=INK;x.lineCap='round';x.lineWidth=.013*q;x.beginPath();x.moveTo(-h*q,.012*q);x.quadraticCurveTo(0,-.035*q,h*1.05*q,-.004*q);x.stroke();x.restore();}
    const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;const mat=new T.MeshPhysicalMaterial({map:tx,transparent:true,roughness:.95,specularIntensity:.15,envMapIntensity:.25,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
    const n=40,pos=[],nr=[],uv=[],ix=[],inv=Qb.clone().invert(),v=new T.Vector3();for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const a=(i/n-.5)*S,b=(j/n-.5)*S,r=Math.hypot(a,b),k=r<1e-6?1:Math.sin(r/R)/(r/R);v.set(-a/R*k,b/R*k,-Math.cos(r/R)).applyQuaternion(inv);nr.push(v.x,v.y,v.z);pos.push(v.x*(R+.0012),v.y*(R+.0012),v.z*(R+.0012));uv.push(i/n,j/n);}
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;ix.push(a,b,a+1,b,b+1,a+1);}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(pos,3));e.setAttribute('normal',new T.Float32BufferAttribute(nr,3));e.setAttribute('uv',new T.Float32BufferAttribute(uv,2));e.setIndex(ix);ink=mat;return new T.Mesh(e,mat);};
  return{g,box:R,inner:O,roll,stitch,where:(i,f)=>where(i,f).multiplyScalar(R+.02).applyQuaternion(Q0),write,rows:[['name',0,.3],['who',0,0],['how',0,0],['date',0,-.3]]};}
