// 八月的最後一天：一朵真的立體的白玫瑰。花瓣的形狀在 rose-geo.js，花瓣之間的陰影在 rose-ao.js（改了形狀要重算）；背面是別針的金色圓牌，字刻在上面
import {T,curve,mix,clamp,ease} from './kit.js';
import {petals,index,NU,NV,N,HEAD,DRY} from './rose-geo.js';
import {AO} from './rose-ao.js';
export const label='徽章：一朵快要謝了的白玫瑰，花心還挺著，左邊的花瓣塌下來、邊緣皺了，有一瓣帶著褐色，莖上剩一片垂著的葉子，花瓣邊緣有很細的金邊';
export function make(t,m){const g=new T.Group(),add=(a,b,p=g)=>{const x=new T.Mesh(a,b);p.add(x);return x;};
  const ao=AO.map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))),V=(NU+1)*(NV+1),rnd=n=>{const v=Math.sin(n*91.7+1.3)*43758.5453;return v-Math.floor(v);};
  // 花瓣：根部奶油黃、外層根部帶一點綠，邊緣白；陰影用算好的，不靠燈光猜
  const skin=new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.46,clearcoat:.0,clearcoatRoughness:.35,envMapIntensity:.46,side:T.DoubleSide,vertexColors:true});
  skin.customProgramCacheKey=()=>'rose';skin.onBeforeCompile=s=>{s.vertexShader='attribute vec2 aO;attribute vec2 aT;varying vec2 vO;varying vec2 vT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=aO;vT=aT;');
    s.fragmentShader='varying vec2 vO;varying vec2 vT;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n{vec3 vd=normalize(vViewPosition);float nd=dot(normal,vd);if(nd<.12)normal=normalize(normal+vd*(.12-nd));}/* 翻折的邊緣不要出現黑點 */').replace('#include <color_fragment>',`#include <color_fragment>
float ao=mix(vO.y,vO.x,smoothstep(-.22,.22,dot(normalize(vNormal),normalize(vViewPosition))));float vein=.5+.5*sin(vT.x*46.+sin(vT.y*7.)*1.2);diffuseColor.rgb*=1.-.045*vein*smoothstep(.1,.6,vT.y);
float k=pow(clamp(ao,0.,1.),.62);diffuseColor.rgb*=mix(vec3(.98,.80,.50),mix(vec3(.96,.92,.86),vec3(.93,.92,.90),smoothstep(.62,1.,k)),smoothstep(.12,.70,k));`).replace('#include <opaque_fragment>','float lit=dot(normal,normalize(vec3(-.42,.62,.55)));outgoingLight=outgoingLight*mix(.80,.86,k)*mix(vec3(.80,.78,.77),vec3(1.),smoothstep(-.75,.55,lit))+diffuseColor.rgb*vec3(.60,.46,.27)*(1.-k);/* 花瓣會透光，深處是暖的不是黑的 */\n#include <opaque_fragment>');};
  const rim=[],head=new T.Group();g.add(head);
  petals().forEach((p,i)=>{const u=i/(N-1),e=new T.BufferGeometry(),col=[],o=[],tt=[],c=new T.Color(),W=new T.Color(i>17?'#f6f1e6':'#fdfaf3'),B=new T.Color(u<.75?'#f6e2a6':'#e3e6b4'),TN=new T.Color('#cfa877'),BR=new T.Color('#8a5a34');
    for(let a=0;a<=NU;a++)for(let b=0;b<=NV;b++){const v=b/NV,s=a/NU*2-1,k=a*(NV+1)+b;c.copy(B).lerp(W,ease(v/mix(.95,.62,u)));// 枯：沿著邊緣一段一段的黃褐色；最枯的那瓣中間還有一塊
      const pt=.5+.5*Math.sin(s*6+i*2.1)*Math.sin(s*13+i),ed=ease((v-.74-.16*(1-pt))/.24),sp=DRY[i]>2?Math.exp(-((s-.1)**2*5+(v-.50)**2*16)):0;c.lerp(TN,clamp(ed*pt*DRY[i]*1.0+sp));if(DRY[i]>2)c.lerp(BR,clamp(sp*1.25-.35));col.push(c.r,c.g,c.b);o.push(ao[0][i*V+k]/255,ao[1][i*V+k]/255);tt.push(s,v);}
    e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.setAttribute('color',new T.Float32BufferAttribute(col,3));e.setAttribute('aO',new T.Float32BufferAttribute(o,2));e.setAttribute('aT',new T.Float32BufferAttribute(tt,2));e.setIndex(index);e.computeVertexNormals();
    const P=new T.Group();add(e,skin,P);
    // 很細的金邊，沿著花瓣的上緣走，到兩側收掉
    const at=(a,b)=>{const k=(a*(NV+1)+b)*3;return new T.Vector3(p[k],p[k+1],p[k+2]);},L=[];for(let b=Math.round(NV*.3);b<NV;b++)L.push(at(0,b));for(let a=0;a<=NU;a++)L.push(at(a,NV));for(let b=NV-1;b>=Math.round(NV*.3);b--)L.push(at(NU,b));
    const q=new T.TubeGeometry(new T.CatmullRomCurve3(L),L.length*3,.0056,6);add(q,m.gold,P);head.add(P);rim.push(P);});
  // 莖：長長的、微微彎，有節
  const green=(c,o={})=>new T.MeshPhysicalMaterial({color:c,roughness:.6,clearcoat:.22,clearcoatRoughness:.4,envMapIntensity:.45,side:T.DoubleSide,...o});
  const S=[[HEAD[0]-.0,.14,-.02],[.03,-.16,-.03],[.035,-.50,-.02],[.075,-.86,.0],[.13,-1.20,.02]].map(q=>new T.Vector3(...q)),path=new T.CatmullRomCurve3(S),stem=green('#5f7f42');add(new T.TubeGeometry(path,70,.034,14),stem);add(new T.SphereGeometry(.034,16,10),stem).position.copy(S[4]);add(new T.SphereGeometry(.075,24,16),stem).position.set(HEAD[0],.13,-.01);
  for(const f of[.40,.74]){const x=add(new T.SphereGeometry(.044,20,14),stem);x.position.copy(path.getPoint(f));x.scale.y=.6;}
  for(const[f,sx]of[[.58,1],[.86,-1]]){const p=path.getPoint(f),x=add(new T.ConeGeometry(.016,.06,10),stem);x.position.set(p.x+sx*.048,p.y+.006,p.z);x.rotation.z=-sx*1.25;}
  // 葉子：中間一道葉脈折下去，邊緣有細鋸齒，尾端垂
  const leaf=(o,dir,len,wid,roll,droop,c)=>{const n=44,w=12,pos=[],col=[],ix=[],C=new T.Color(),A=new T.Color(c),K=new T.Color('#2c3a26'),M=new T.Matrix4().makeRotationZ(dir).multiply(new T.Matrix4().makeRotationX(roll)),v=new T.Vector3(),mid=[],edge=[[],[]];
    for(let i=0;i<=n;i++){const t=i/n,hw=wid*Math.pow(Math.sin(Math.PI*Math.pow(t,.80)),.82)*(1+(i%4)*.007);for(let j=-w;j<=w;j++){const s=j/w;v.set(len*t-.0*t,hw*s,.10*wid*Math.abs(s)*3-.05*wid*Math.cos(s*3)-droop*t*t*len+.03*Math.sin(t*9+s*3)*Math.abs(s)+.012*Math.sin(t*21+s*6)*Math.abs(s)).applyMatrix4(M);pos.push(v.x+o[0],v.y+o[1],v.z+o[2]);
      const vein=Math.pow(Math.abs(Math.sin((t*7-Math.abs(s)*1.1)*Math.PI)),14);C.copy(A).lerp(K,.35+.35*Math.abs(s)-.45*vein-(Math.abs(s)<.05?.3:0));col.push(C.r,C.g,C.b);if(!j)mid.push(new T.Vector3(v.x+o[0],v.y+o[1],v.z+o[2]+.004));if(Math.abs(j)===w)edge[j<0?0:1].push(new T.Vector3(v.x+o[0],v.y+o[1],v.z+o[2]));}}
    for(let i=0;i<n;i++)for(let j=0;j<2*w;j++){const a=i*(2*w+1)+j,b=a+2*w+1;ix.push(a,b,a+1,b,b+1,a+1);}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(pos,3));e.setAttribute('color',new T.Float32BufferAttribute(col,3));e.setIndex(ix);e.computeVertexNormals();add(e,green('#ffffff',{vertexColors:true}));
    add(new T.TubeGeometry(new T.CatmullRomCurve3(mid),60,.0055,6),m.gold);add(new T.TubeGeometry(new T.CatmullRomCurve3([...edge[0],...edge[1].reverse()]),160,.0062,6),m.gold);};
  // 只剩一片葉子，垂著
  const n0=path.getPoint(.40);add(new T.TubeGeometry(new T.CatmullRomCurve3([[n0.x,n0.y,n0.z],[n0.x-.12,n0.y+.05,.01],[n0.x-.24,n0.y+.0,.03],[n0.x-.29,n0.y-.08,.04]].map(q=>new T.Vector3(...q))),24,.013,8),stem);
  leaf([n0.x-.285,n0.y-.07,.04],-1.88,.50,.150,.45,.05,'#6f8a55');
  // 花萼：往下翻、乾了，有一片偏紅
  for(const[a,c]of[[-2.5,'#6d7a45'],[-2.0,'#5f7040'],[-1.1,'#6d7a45'],[-.55,'#7d4a3a']])leaf([HEAD[0],.12,.03],a,.26,.036,0,-.06,c);
  // 背面的圓牌
  const PZ=-.24,PR=.35,pl=new T.Group();PY=.55,PX=-.0;pl.position.set(PX,PY,PZ);g.add(pl);const pts=[];for(let i=0;i<=16;i++){const a=i/16*Math.PI;pts.push(new T.Vector2(PR-.018+.026*Math.sin(a),.026*Math.cos(a)));}const ring=new T.LatheGeometry(pts,140);ring.rotateX(Math.PI/2);add(ring,m.gold,pl);
  const disc=new T.CircleGeometry(PR-.012,96),n=disc.attributes.normal,dp=disc.attributes.position;for(let i=0;i<n.count;i++){const v=new T.Vector3(dp.getX(i)*.3,dp.getY(i)*.3+.1,1).normalize();n.setXYZ(i,v.x,v.y,v.z);}const dm=add(disc,m.satin,pl);dm.rotation.y=Math.PI;dm.position.z=-.012;
  const cy=PY;return{g,petals:rim,zb:PZ-.012,rows:[['name',PX,cy+.172,.095,700,.52],['who',PX,cy+.060,.090,700,.60,.051],['how',PX,cy-.076,.068,700,.62,.055],['date',PX,cy-.204,.063,700,.42]],size:1.9};}
