// 八月的最後一天：一朵真的立體的白玫瑰。花瓣的形狀在 rose-geo.js，花瓣之間的陰影在 rose-ao.js（改了形狀要重算）；背面是別針的金色圓牌，字刻在上面
import {T,curve,mix,clamp,ease} from './kit.js';
import {petals,petal,place,index,NU,NV,N,HEAD,DRY} from './rose-geo.js';
import {HAND} from './ball.js';
import {AO} from './rose-ao.js';
import {AO0} from './rose-ao0.js';
import {AO1} from './rose-ao1.js';
export const label='徽章：一朵快要謝了的白玫瑰，花心還挺著，左邊的花瓣塌下來、邊緣皺了，有一瓣帶著褐色，莖上剩一片垂著的葉子';
export function make(t,m){const g=new T.Group(),add=(a,b,p=g)=>{const x=new T.Mesh(a,b);p.add(x);return x;};
  const ao=AO.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))),V=(NU+1)*(NV+1),rnd=n=>{const v=Math.sin(n*91.7+1.3)*43758.5453;return v-Math.floor(v);};
  // 花瓣：根部奶油黃、外層根部帶一點綠，邊緣白；陰影用算好的，不靠燈光猜
  const NOISE=`
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .55*vn(p)+.28*vn(p*2.1+7.)+.17*vn(p*4.3+3.);}
float ridge(float x,float w){float d=abs(fract(x)-.5)*2.,a=fwidth(x)*2.;return (1.-smoothstep(0.,w+a,d))*w/(w+a);}
vec3 bump(vec3 p,vec3 n,float h,float fd){vec3 sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1)*fd;return normalize(abs(d)*n-sign(d)*(dFdx(h)*r1+dFdy(h)*r2));}
`;
  const uY={value:9},uW={value:1},SHOW='float rv=1.-smoothstep(uY-.42,uY,vRy);if(rv<.004)discard;diffuseColor.a*=rv;';/* 動畫：光走過的地方才浮現 */
  // 花瓣的材質：霧面、絨絨的，沒有亮面反光；從根部散開的脈紋，薄的地方會透光
  const skin=new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.95,specularIntensity:.22,sheen:.55,sheenRoughness:.75,sheenColor:new T.Color('#fffaf0'),envMapIntensity:.46,side:T.DoubleSide,transparent:true,forceSinglePass:true,vertexColors:true});
  skin.customProgramCacheKey=()=>'rose2';skin.onBeforeCompile=s=>{s.uniforms.uY=uY;s.uniforms.uW=uW;s.vertexShader='varying float vRy;attribute vec3 aF;varying vec3 vF;attribute vec2 aO;attribute vec3 aT;varying vec2 vO;varying vec3 vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=aO;vT=aT;vF=aF;vRy=position.y;');
    s.fragmentShader='uniform float uY;uniform float uW;varying vec3 vF;varying float vRy;varying vec2 vO;varying vec3 vT;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
${SHOW}
diffuseColor.rgb*=mix(vF,vec3(1.),uW);/* 枯掉的顏色慢慢出來 */
float fd=dot(normalize(vNormal),normalize(vViewPosition));float ao=mix(max(vO.x,vO.y),fd>0.?vO.x:vO.y,smoothstep(.0,.35,abs(fd)));float ab=fd>0.?vO.y:vO.x;
vec2 q=vec2(vT.x+vT.z*3.7,vT.y);float wp=(fbm(q*vec2(5.,6.))-.5);
float f1=vT.x*4.5+wp*.4*vT.y,f2=vT.x*11.+wp*1.0*vT.y+vT.y*.8*sign(vT.x),f3=vT.x*27.+wp*2.4+vT.y*2.4*sign(vT.x);
float grow=smoothstep(.02,.22,vT.y)*(1.-.45*smoothstep(.75,1.,vT.y));
float vein=grow*(ridge(f1,.10)*.9+ridge(f2,.13)*.55+ridge(f3,.20)*.34);
float cell=vn(q*vec2(150.,170.))*.6+vn(q*vec2(320.,340.))*.4,blot=fbm(q*vec2(3.2,3.6)+11.);
diffuseColor.rgb*=1.-vec3(.055,.058,.078)*vein;diffuseColor.rgb*=mix(vec3(.945,.94,.915),vec3(1.),smoothstep(.25,.7,blot));diffuseColor.rgb*=.988+.024*cell;
vec2 cl=floor(q*vec2(22.,30.)),cf=fract(q*vec2(22.,30.))-.5-.5*(vec2(h2(cl+3.),h2(cl+9.))-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.36,.20),.5*step(.982,h2(cl))*smoothstep(.22,.05,length(cf)));
float k=pow(clamp(ao,0.,1.),.62),kb=pow(clamp(ab,0.,1.),.7);diffuseColor.rgb*=mix(vec3(.90,.84,.73),mix(vec3(.95,.94,.91),vec3(.965,.96,.94),smoothstep(.62,1.,k)),smoothstep(.12,.70,k));`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
normal=bump(-vViewPosition,normal,-.0007*vein+.00016*cell+.0045*vn(q*vec2(5.,4.)),faceDirection);
{vec3 vd=normalize(vViewPosition);float nd=dot(normal,vd);if(nd<.12)normal=normalize(normal+vd*(.12-nd));}`)
    .replace('#include <opaque_fragment>',`float lit=dot(normal,normalize(vec3(-.42,.62,.55)));float thin=smoothstep(.1,.85,vT.y);
outgoingLight=outgoingLight*mix(.58,.83,k)*mix(vec3(.76,.725,.67),vec3(1.),smoothstep(-.55,.75,lit));
/* 透光：光從背面進來，脈紋的地方比較暗 */outgoingLight+=diffuseColor.rgb*mix(vec3(.30,.27,.17),vec3(.235,.225,.20),thin)*(.10+.90*kb)*mix(.45,1.,k)*(1.-.30*vein);
outgoingLight*=mix(.25,1.,rv);\n#include <opaque_fragment>`);};
  const rim=[],head=new T.Group();g.add(head);
  petals().forEach((p,i)=>{const u=i/(N-1),e=new T.BufferGeometry(),col=[],fr=[],o=[],tt=[],c=new T.Color(),W=new T.Color(i>17?'#eeece6':'#fbfaf6'),B=new T.Color(u<.75?'#f1e6c4':'#e2e5cc'),TN=new T.Color('#c3a67e'),BR=new T.Color('#8a5a34');
    for(let a=0;a<=NU;a++)for(let b=0;b<=NV;b++){const v=b/NV,s=a/NU*2-1,k=a*(NV+1)+b;c.copy(B).lerp(W,ease(v/mix(.95,.62,u)));const r0=c.r,g0=c.g,b0=c.b;// 枯：沿著邊緣一段一段的黃褐色；最枯的那瓣中間還有一塊
      const pt=.5+.5*Math.sin(s*6+i*2.1)*Math.sin(s*13+i),ed=ease((v-.74-.16*(1-pt))/.24),sp=DRY[i]>2?Math.exp(-((s-.15)**2*7+(v-.62)**2*14)):0;c.lerp(TN,clamp(ed*pt*DRY[i]*.7+sp));if(DRY[i]>2)c.lerp(BR,clamp(sp*1.25-.35));col.push(c.r,c.g,c.b);fr.push(r0/c.r,g0/c.g,b0/c.b);o.push(ao[0][i*V+k]/255,ao[1][i*V+k]/255);tt.push(s,v,i);}
    e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.setAttribute('color',new T.Float32BufferAttribute(col,3));e.setAttribute('aF',new T.Float32BufferAttribute(fr,3));e.setAttribute('aO',new T.Float32BufferAttribute(o,2));e.setAttribute('aT',new T.Float32BufferAttribute(tt,3));e.setIndex(index);e.computeVertexNormals();
    const P=new T.Group();add(e,skin,P);
    head.add(P);rim.push(P);});
  // 莖：長長的、微微彎，有節
  const green=(c,{at=null,...o}={})=>{const m=new T.MeshPhysicalMaterial({color:c,roughness:.86,specularIntensity:.4,sheen:.25,sheenRoughness:.6,sheenColor:new T.Color('#cfe0b8'),envMapIntensity:.5,side:T.DoubleSide,transparent:true,forceSinglePass:true,...o});m.customProgramCacheKey=()=>'green2';
    m.onBeforeCompile=s=>{s.uniforms.uY=uY;s.uniforms.uAt={value:at===null?-99:at};s.vertexShader='uniform float uAt;varying float vRy;varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;vRy=uAt<-9.?position.y:uAt+.45*(uAt-position.y);');s.fragmentShader='uniform float uY;varying float vRy;varying vec3 vP;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
${SHOW}
float g1=fbm(vP.xy*vec2(26.,9.)+vP.z*14.),g2=vn(vP.xy*170.+vP.z*90.);diffuseColor.rgb*=.78+.40*g1;diffuseColor.rgb*=.93+.14*g2;`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=bump(-vViewPosition,normal,.0003*g2+.0016*g1,faceDirection);');};return m;};
  const S=[[HEAD[0]-.0,.14,-.02],[.03,-.16,-.03],[.035,-.50,-.02],[.075,-.86,.0],[.13,-1.20,.02]].map(q=>new T.Vector3(...q)),path=new T.CatmullRomCurve3(S),stem=green('#5a7340');add(new T.TubeGeometry(path,70,.029,14),stem);add(new T.SphereGeometry(.029,16,10),stem).position.copy(S[4]);add(new T.SphereGeometry(.066,24,16),stem).position.set(HEAD[0],.13,-.01);
  for(const f of[.40,.74]){const x=add(new T.SphereGeometry(.037,20,14),stem);x.position.copy(path.getPoint(f));x.scale.y=.6;}
  for(const[f,sx]of[[.58,1],[.86,-1]]){const p=path.getPoint(f),x=add(new T.ConeGeometry(.016,.06,10),stem);x.position.set(p.x+sx*.048,p.y+.006,p.z);x.rotation.z=-sx*1.25;}
  // 葉子：中間一道葉脈折下去，邊緣有細鋸齒，尾端垂
  const leaf=(o,dir,len,wid,roll,droop,c,at=null)=>{const n=44,w=12,pos=[],col=[],ix=[],C=new T.Color(),A=new T.Color(c),K=new T.Color('#3a4538'),M=new T.Matrix4().makeRotationZ(dir).multiply(new T.Matrix4().makeRotationX(roll)),v=new T.Vector3(),mid=[],edge=[[],[]];
    for(let i=0;i<=n;i++){const t=i/n,hw=wid*Math.pow(Math.sin(Math.PI*Math.pow(t,.80)),.82)*(1+(i%4)*.007);for(let j=-w;j<=w;j++){const s=j/w;v.set(len*t-.0*t,hw*s,.10*wid*Math.abs(s)*3-.05*wid*Math.cos(s*3)-droop*t*t*len+.03*Math.sin(t*9+s*3)*Math.abs(s)+.012*Math.sin(t*21+s*6)*Math.abs(s)).applyMatrix4(M);pos.push(v.x+o[0],v.y+o[1],v.z+o[2]);
      const vein=Math.pow(Math.abs(Math.sin((t*7-Math.abs(s)*1.1)*Math.PI)),14);C.copy(A).lerp(K,.35+.35*Math.abs(s)-.45*vein-(Math.abs(s)<.05?.3:0));col.push(C.r,C.g,C.b);if(!j)mid.push(new T.Vector3(v.x+o[0],v.y+o[1],v.z+o[2]+.004));if(Math.abs(j)===w)edge[j<0?0:1].push(new T.Vector3(v.x+o[0],v.y+o[1],v.z+o[2]));}}
    for(let i=0;i<n;i++)for(let j=0;j<2*w;j++){const a=i*(2*w+1)+j,b=a+2*w+1;ix.push(a,b,a+1,b,b+1,a+1);}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(pos,3));e.setAttribute('color',new T.Float32BufferAttribute(col,3));e.setIndex(ix);e.computeVertexNormals();add(e,green('#ffffff',{vertexColors:true,at}));
};
  // 只剩一片葉子，垂著
  const n0=path.getPoint(.40);add(new T.TubeGeometry(new T.CatmullRomCurve3([[n0.x,n0.y,n0.z],[n0.x-.12,n0.y+.05,.02],[n0.x-.24,n0.y+.0,.03],[n0.x-.29,n0.y-.08,.04]].map(q=>new T.Vector3(...q))),24,.013,8),green('#5a7340',{at:n0.y+.06}));/* 垂葉從接著莖的地方往外浮現，不會先飄在旁邊 */
  leaf([n0.x-.285,n0.y-.07,.04],-1.88,.50,.135,.45,.05,'#7d8c72',n0.y+.10);
  // 花萼：往下翻、乾了，有一片偏紅
  for(const[a,c]of[[-2.45,'#78875a'],[-1.95,'#6a7a4c'],[-1.15,'#78875a'],[-.5,'#7a3f3c']])leaf([HEAD[0],.12,.05],a,.33,.038,0,-.06,c);
  // 背面的字寫在綁在莖上的小卡片；側面轉過去的那一刻才出現，正面看不到
  const card=new T.Group(),CW=.94,CH=.66,CX=.05,CY=-.66,CZ=-.20;g.add(card);card.visible=false;const sh=new T.Shape(),w=CW/2,hh=CH/2,q=.05;
  sh.moveTo(-w+q,-hh);sh.lineTo(w-q,-hh);sh.quadraticCurveTo(w,-hh,w,-hh+q);sh.lineTo(w,hh-q);sh.quadraticCurveTo(w,hh,w-q,hh);sh.lineTo(-w+q,hh);sh.quadraticCurveTo(-w,hh,-w,hh-q);sh.lineTo(-w,-hh+q);sh.quadraticCurveTo(-w,-hh,-w+q,-hh);const ho=new T.Path();ho.absarc(0,hh-.062,.022,0,Math.PI*2,true);sh.holes.push(ho);
  const paper=new T.MeshPhysicalMaterial({color:'#f3ead6',roughness:.92,envMapIntensity:.55}),cm=add(new T.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:2,curveSegments:24}),paper,card);cm.position.set(CX,CY,CZ);
  const line=new T.MeshPhysicalMaterial({color:'#b3a07a',roughness:.95,envMapIntensity:.4}),cord=p=>add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))),40,.0075,8),line,card),ky=CY+hh-.062,sp=path.getPoint(.24);
  cord([[CX,ky,CZ-.006],[CX+.02,ky+.07,CZ-.02],[sp.x+.03,sp.y-.02,sp.z-.045],[sp.x-.03,sp.y+.0,sp.z-.045],[CX-.03,ky+.06,CZ-.018],[CX,ky,CZ-.006]]);for(const d of[0,.016])add(new T.TorusGeometry(.040,.0075,8,28),line,card).position.set(sp.x,sp.y+d,sp.z),card.children[card.children.length-1].rotation.x=Math.PI/2;
  const WS=.94;
  /** 手寫字：一個字一個字寫，大小、角度、高低各差一點點（同樣的字每次都一樣） */
  const write=t=>{const M=1536,q=M/WS,c=document.createElement('canvas');c.width=c.height=M;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.fillStyle=x.strokeStyle='#000';
    const rn=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)-.5;},H=t.hand||HAND;
    const line=(s,y,z,w,k)=>{const cs=[...s],set=()=>{x.font=`400 ${z*q}px ${H.f}`;},alt=c=>c>'\u2e80'&&Math.abs(x.measureText(c).width/(z*q)-1)<.004,wd=()=>{set();return cs.map(c=>x.measureText(c).width*(alt(c)?.78:1)+H.g*z*q);};z*=H.z;let W=wd(),A=W.reduce((a,b)=>a+b,0);if(A>w*q){z*=w*q/A;W=wd();A=W.reduce((a,b)=>a+b,0);}
      x.save();x.translate(M/2,M/2-y*q);x.rotate(-.045);x.lineWidth=Math.max(.0055,k*z)*q;let X=-A/2;cs.forEach((c,i)=>{const u=c.codePointAt(0);x.save();x.translate(X+W[i]/2,rn(u,i)*.10*H.j*z*q);x.rotate(rn(i+3,u)*.13*H.j);const f=(1+rn(u+7,i)*.12*H.j)*(alt(c)?.78:1);x.scale(f,f);x.strokeText(c,0,0);x.fillText(c,0,0);x.restore();X+=W[i];});x.restore();};
    const two=(s,y,z,w,k,d)=>{const p=s.search(/[，、：\s]/),n=p>0?p+1:Math.ceil(s.length/2);line(s.slice(0,n).trim(),y,z,w,k);line(s.slice(n).trim(),y-d,z,w,k);};
    line(t.name,.150,.125,.78,.028);const wide=[...t.who].reduce((a,c)=>a+(c.charCodeAt(0)<256?.55:1),0);if(wide>8)two(t.who,.045,.082,.78,.028,.080);else line(t.who,.008,.150,.70,.030);
    line(t.how,-.130,.078,.84,.026);line(t.date.replaceAll('/',' . '),-.228,.070,.44,.026);
    const tx=new T.CanvasTexture(c);tx.anisotropy=8;const h=new T.Mesh(new T.PlaneGeometry(WS,WS),new T.MeshPhysicalMaterial({map:tx,color:'#fff',transparent:true,roughness:1,specularIntensity:0,envMapIntensity:.2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-40}));h.rotation.y=Math.PI;h.position.set(CX,CY,CZ-.0046);return h;};
  for(const x of g.children)if(x.isMesh){x.updateMatrix();x.geometry.applyMatrix4(x.matrix);x.position.set(0,0,0);x.rotation.set(0,0,0);x.scale.setScalar(1);}// 位置都算進形狀裡，浮現的高度才一致
  const half=A=>{const d=A.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))),h=NV/2+1,H=(NU/2+1)*h;return(i,k,sd)=>{const a=Math.floor(k/(NV+1)),b=k%(NV+1),g=(x,y)=>d[sd][i*H+x*h+y],a0=a>>1,b0=b>>1,a1=a0+a%2,b1=b0+b%2;return(g(a0,b0)+g(a1,b0)+g(a0,b1)+g(a1,b1))/1020;};},s0=half(AO0),s1=half(AO1),shade=(i,v,o)=>{for(let k=0;k<V;k++)for(const sd of[0,1])o[k*2+sd]=v<1?mix(s0(i,k,sd),s1(i,k,sd),v):mix(s1(i,k,sd),ao[sd][i*V+k]/255,v-1);};
  const now=rim.map(()=>2);/** 花的一生：0 花苞、1 盛開、2 凋萎；f 是「第幾片 → 幾」 */
  let nx=0;const life=(f,ms=1e9)=>{const t0=performance.now();for(let j=0;j<N;j++){if(performance.now()-t0>ms)return;/* 手機：每格限時，下一格接著算剩下的花瓣 */const i=nx,r=rim[i],v=clamp(f(i),0,2);nx=(nx+1)%N;if(v===now[i])continue;now[i]=v;const e=r.children[0].geometry,a=e.attributes.position;a.array.set(place(petal(i,v)));a.needsUpdate=true;e.computeVertexNormals();shade(i,v,e.attributes.aO.array);e.attributes.aO.needsUpdate=true;}};
  const S1=[...Array(41)].map((_,i)=>path.getPoint(1-i/40)),along=u=>{const x=clamp(u)*40,i=Math.min(39,Math.floor(x));return S1[i].clone().lerp(S1[i+1],x-i);};
  return{g,petals:rim,inner:card,write,uY,uW,life,along,roll:a=>{card.visible=Math.cos(a)<0;},rows:[['name',CX,CY+.15],['who',CX,CY],['how',CX,CY-.13],['date',CX,CY-.228]],size:1.9};}
