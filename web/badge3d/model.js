// 片刻徽章的 3D 模型（使用者選定的樣子，2026-12）：外殼、凹槽、琺瑯、凸起的圖案、刻字的背面，全部用程式做，沒有外部模型檔。
// 圓章的邊是硬幣直紋（正面光滑、側面一圈細直紋），每月限定是一圈光滑的圓邊、沒有刻紋（使用者定的，2026-12：不要方的、不要硬幣紋）。改了樣子要用 tools/badge-pics.mjs 重拍小圖
import * as T from 'three';
import {SVGLoader} from 'three/addons/loaders/SVGLoader.js';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {clap} from './clap.js';
import {lily,lilyFloor} from './lily.js';
const U=1/50, FONT='"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
const px=v=>(v-50)*U, py=v=>(50-v)*U;
const disc=r=>{const p=new T.Shape();p.absarc(0,0,r*U,0,Math.PI*2);return p;};
const cache={};
// 平的面給一點弧度（只改法線）：反光才會沿著表面流動，不會整片同一個顏色
const dome=(g,f)=>{const p=g.attributes.position,n=g.attributes.normal,v=new T.Vector3();for(let i=0;i<p.count;i++)if(Math.abs(n.getZ(i))>.97){const [x,y]=f(p.getX(i),p.getY(i));v.set(x,y,Math.sign(n.getZ(i))).normalize();n.setXYZ(i,v.x,v.y,v.z);}return g;};
const flat=R=>{const g=new T.ShapeGeometry(disc(R),96),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/2+.5,p.getY(i)/2+.5);return g;};
/** 每月限定的外殼：圓潤的截面轉一圈 */
function soft(){const pr=[[45.5,-1]];for(let i=0;i<=32;i++){const a=i/32*Math.PI;pr.push([42.9+2.6*Math.cos(a),4.4*Math.pow(Math.sin(a),.85)]);}
  // 旋轉體的軸是 Y，轉成朝 Z
  const frame=new T.LatheGeometry(pr.map(([r,z])=>new T.Vector2(r*U,z*U)),180);frame.rotateX(Math.PI/2);
  return{frame,floor:flat(40.8),back:dome(flat(45.3),(x,y)=>[x*.35,y*.35])};}
function shell(b){const k=b.month?1:0;if(cache[k])return cache[k];if(k)return cache[k]=soft();
  const R=38;
  const f=disc(45.5);f.holes.push(disc(R));
  let frame=new T.ExtrudeGeometry(f,{depth:.045,bevelEnabled:true,bevelThickness:.032,bevelSize:.03,bevelOffset:-.03,bevelSegments:8,curveSegments:96});frame=toCreasedNormals(frame,.75);frame.translate(0,0,.018);
  dome(frame,(x,y)=>[x*.35,y*.35]);
  // 凹槽邊緣一圈亮線、外框上一圈細線
  const ring=(r,t,z)=>{const pts=disc(r).getSpacedPoints(160).map(p=>new T.Vector3(p.x,p.y,z));return new T.TubeGeometry(new T.CatmullRomCurve3(pts.slice(0,-1),true),200,t,10,true);};
  const extra=[ring(R-.9,.016,.052),ring(R+1.9,.0085,.095)];
  // 硬幣邊：正面是光滑的，側面一圈細直紋
  {const M=132*8,at=disc(45.5).getSpacedPoints(M),w=new T.Shape();
    for(let i=0;i<M;i++){const p=at[i],q=at[(i+1)%M],o=at[(i+M-1)%M];let nx=q.y-o.y,ny=o.x-q.x;const l=Math.hypot(nx,ny)||1,e=(.62*Math.pow(Math.abs(Math.sin(i/8*Math.PI)),.7)-.05)*U;w[i?'lineTo':'moveTo'](p.x+nx/l*e,p.y+ny/l*e);}
    w.closePath();w.holes.push(disc(44));const m=new T.ExtrudeGeometry(w,{depth:.049,bevelEnabled:false,curveSegments:96});m.translate(0,0,.016);extra.push(toCreasedNormals(m,.9));}
  const trim=mergeGeometries(extra.map(g=>g.index?g.toNonIndexed():g));
  return cache[k]={frame,trim,floor:flat(R+.6),back:dome(flat(R+3.5),(x,y)=>[x*.35,y*.35])};}
// 置中：量圖案實際的外框，把外框的中心放到徽章正中央（不是照 24 格的畫布）
const mid=g=>{g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3());g.translate(-c.x,-c.y,0);return g;};
// 圖案：線條做成圓潤的金屬條（一段一段的圓柱，接點放圓球），封閉的面做成鼓起來的
function emblem(b){const paths=new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${b.p}"/></svg>`).paths,k=(b.month?2.4:2.25)*U*(b.solid?1.12:1),cx=12,cy=12,out=[];
  if(b.solid){for(const p of paths)for(const s of SVGLoader.createShapes(p)){const g=new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelThickness:.9,bevelSize:.62,bevelOffset:-.5,bevelSegments:8,curveSegments:40});g.translate(-cx,-cy,.35);g.scale(k,-k,k*.95);const ix=g.index?g.toNonIndexed():g;const a=ix.attributes.position.array,n=ix.attributes.uv.array;for(let i=0;i<a.length;i+=9)for(let j=0;j<3;j++){const t=a[i+3+j];a[i+3+j]=a[i+6+j];a[i+6+j]=t;}ix.translate(0,0,.03);out.push(ix);}}
  else{const r=.95*k,up=new T.Vector3(0,1,0),q=new T.Quaternion(),m=new T.Matrix4(),one=new T.Vector3(1,1,1);
    for(const p of paths)for(const s of p.subPaths){let pts=s.getPoints(16).map(v=>new T.Vector3((v.x-cx)*k,-(v.y-cy)*k,0));pts=pts.filter((v,i)=>!i||v.distanceTo(pts[i-1])>1e-4);
      if(pts.length===1)pts.push(pts[0].clone().add(new T.Vector3(1e-3,0,0)));
      pts.forEach((v,i)=>{const e=i===0||i===pts.length-1,g=new T.SphereGeometry(r,e?20:16,e?14:12);g.translate(v.x,v.y,0);out.push(g.toNonIndexed());if(i){const w=pts[i-1],d=v.clone().sub(w),c=new T.CylinderGeometry(r,r,d.length(),20,1,true);q.setFromUnitVectors(up,d.clone().normalize());m.compose(v.clone().add(w).multiplyScalar(.5),q,one);c.applyMatrix4(m);out.push(c.toNonIndexed());}});}
    const g=mid(mergeGeometries(out));g.scale(1,1,.8);g.translate(0,0,.045);return g;}
  return dome(mid(mergeGeometries(out)),(x,y)=>[x*1.1,y*1.1]);}
const canvas=(n,f)=>{const c=document.createElement('canvas');c.width=c.height=n;f(c.getContext('2d'),n);return c;};
const tex=(c,srgb)=>{const t=new T.CanvasTexture(c);if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;};
const mix=(a,b,t)=>'#'+new T.Color(a).lerp(new T.Color(b),t).getHexString();
// 琺瑯底下的刻花：放射、同心、波紋、星點
function carve(g,n,kind,seed){const c=n/2;
  if(kind==='rays')for(let i=0;i<72;i++){g.beginPath();g.moveTo(c,c);g.arc(c,c,n,i/36*Math.PI,(i+.5)/36*Math.PI);g.fill();}
  else if(kind==='rings'){g.lineWidth=n*.005;for(let r=n*.02;r<n*.6;r+=n*.0125){g.beginPath();g.arc(c,c,r,0,7);g.stroke();}}
  else if(kind==='waves'){g.lineWidth=n*.0055;for(let y=0;y<n;y+=n*.0165){g.beginPath();for(let x=0;x<=n;x+=6)g.lineTo(x,y+Math.sin(x/n*Math.PI*9)*n*.011);g.stroke();}}
  else if(kind==='rose'){g.lineWidth=n*.0032;for(let i=0;i<48;i++){g.beginPath();g.arc(c+Math.cos(i/24*Math.PI)*n*.19,c+Math.sin(i/24*Math.PI)*n*.19,n*.21,0,7);g.stroke();}}
  else if(kind==='night'){g.lineCap='round';for(let i=1;i<12;i++){const a=i*Math.PI/6-Math.PI/2,q=i%3===0;g.lineWidth=n*(q?.011:.007);g.beginPath();g.moveTo(c+Math.cos(a)*n*(q?.268:.283),c+Math.sin(a)*n*(q?.268:.283));g.lineTo(c+Math.cos(a)*n*.308,c+Math.sin(a)*n*.308);g.stroke();}}
  else if(kind==='grid'){g.lineWidth=n*.004;for(let y=0;y<n;y+=n*.045){g.beginPath();g.moveTo(0,y);g.lineTo(n,y);g.moveTo(y,0);g.lineTo(y,n);g.stroke();}}}
function floorMat(b){const n=1024,a=tex(canvas(n,g=>{const r=g.createRadialGradient(n*.42,n*.34,0,n/2,n/2,n*.46);r.addColorStop(0,mix(b.c,'#ffffff',.2));r.addColorStop(.55,b.c);r.addColorStop(1,mix(b.c,'#02040f',.5));g.fillStyle=r;g.fillRect(0,0,n,n);g.fillStyle=g.strokeStyle=b.cut==='night'?'rgba(205,220,255,.8)':'rgba(255,255,255,.13)';carve(g,n,b.cut);
    // 午夜藍：底是鐘面，十二點的位置是一顆星
    if(b.cut==='night'){g.fillStyle='#fff';g.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4-Math.PI/2,d=(k%2?.013:.044)*n;g.lineTo(n/2+d*Math.cos(a),n*.217+d*Math.sin(a));}g.fill();}
  }),1);
  const h=tex(canvas(n,g=>{g.fillStyle='#777';g.fillRect(0,0,n,n);g.fillStyle=g.strokeStyle='#ccc';carve(g,n,b.cut);}));
  return new T.MeshPhysicalMaterial({map:a,bumpMap:h,bumpScale:1.6,metalness:.4,roughness:.42,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.8});}
function backMat(b,metal){const n=1024,draw=(g,text,line,bg)=>{g.fillStyle=bg;g.fillRect(0,0,n,n);g.strokeStyle=line;g.save();carve(g,n,'rings',1);g.restore();
    g.fillStyle=bg;const W=n*.56,H=n*.36;const q=g.createRadialGradient(n/2,n/2,n*.12,n/2,n/2,n*.33);q.addColorStop(0,bg);q.addColorStop(.75,bg);q.addColorStop(1,bg+'00');g.fillStyle=q;g.fillRect(0,0,n,n);
    g.fillStyle=text;g.textAlign='center';g.textBaseline='middle';g.font=`700 ${n*.045}px ${FONT}`;g.fillText('片刻',n/2,n*.365);let s=n*.092;do{g.font=`700 ${s}px ${FONT}`;s*=.96;}while(g.measureText(b.name).width>W);g.fillText(b.name,n/2,n*.475);g.fillRect(n*.46,n*.555,n*.08,n*.004);g.font=`600 ${n*.042}px ${FONT}`;g.fillText(b.how,n/2,n*.615);if(b.date)g.fillText(b.date,n/2,n*.675);};
  const m=mix(metal,'#ffffff',.1);
  return new T.MeshPhysicalMaterial({map:tex(canvas(n,g=>draw(g,'#101a40',mix(metal,'#5a6a9c',.35),m)),1),bumpMap:tex(canvas(n,g=>draw(g,'#000000','#8a8a8a','#ffffff'))),bumpScale:3,metalness:.85,roughness:.36});}
export function badge(b){const g=new T.Group(),S=shell(b),metal=b.metal,M=new T.MeshPhysicalMaterial({color:metal,metalness:1,roughness:.24,clearcoat:.3,clearcoatRoughness:.15}),
    bright=new T.MeshPhysicalMaterial({color:mix(metal,'#ffffff',.55),metalness:1,roughness:.13}),em=new T.MeshPhysicalMaterial({color:mix(metal,'#ffffff',.6),metalness:.92,roughness:.2,clearcoat:.5,clearcoatRoughness:.1});
  const real=new T.Group(),add=(geo,m,z=0)=>{const x=new T.Mesh(geo,m);x.position.z=z;real.add(x);return x;};
  add(S.frame,M);if(S.trim)add(S.trim,bright);add(S.floor,b.lily?lilyFloor(b):floorMat(b),.022);const fl3=b.lily?lily():null;if(fl3)real.add(fl3.g);else if(b.clap){const m=clap();m.scale.setScalar(b.zoom||1);{const c=new T.Box3().setFromObject(m).getCenter(new T.Vector3());m.position.set(-c.x,-c.y,0);}real.add(m);}else add(emblem(b),em);
  const bk=add(S.back,backMat(b,metal),-.0152);bk.rotation.y=Math.PI;
  // 鎖著的樣子：同一個外殼，霧面深色，沒有圖案；dark、flash 只在解鎖時用
  const dm=new T.MeshPhysicalMaterial({color:'#1a2348',metalness:.55,roughness:.62,side:T.DoubleSide}),dp=b.lily?new T.MeshPhysicalMaterial({color:'#4a5a9c',metalness:.3,roughness:.6,side:T.DoubleSide}):null,dark=new T.Group();if(fl3)fl3.g.traverse(x=>{if(x.isMesh){const q=new T.Mesh(x.geometry,dp);x.updateWorldMatrix(true,false);q.applyMatrix4(x.matrixWorld);dark.add(q);}});for(const x of[S.frame,S.trim,S.back]){if(!x)continue;const q=new T.Mesh(x,dm);if(x===S.back){q.rotation.y=Math.PI;q.position.z=-.0152;}dark.add(q);}const fl=new T.Mesh(S.floor,dm);fl.position.z=.022;dark.add(fl);
  const wm=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),flash=new T.Group();for(const x of[S.frame])flash.add(new T.Mesh(x,wm));const f2=new T.Mesh(flat(45.5),wm);f2.position.z=.12;flash.add(f2);
  // 外框下緣的珠子：任務要寫幾部就有幾顆，寫一部亮一顆，全亮就解鎖
  const on=new T.MeshPhysicalMaterial({color:'#ffffff',emissive:'#8fb4ff',emissiveIntensity:.75,roughness:.12,clearcoat:1}),off=new T.MeshPhysicalMaterial({color:'#0b1130',roughness:.5,metalness:.3,clearcoat:1,clearcoatRoughness:.4}),beads=new T.Group(),bg=new T.SphereGeometry(.036,24,16);
  if(fl3){on.color.set('#fff6cf');on.emissive.set('#ffe08a');fl3.beads(bg).forEach(x=>{x.material=on;beads.add(x);});}
  else for(let i=0;i<b.need;i++){const x=new T.Mesh(bg,on),r=b.month?36.6:42.1,a=-Math.PI/2+(i-(b.need-1)/2)*(b.month?.2:.17);x.position.set(r*U*Math.cos(a),r*U*Math.sin(a),b.month?.055:.09);beads.add(x);}
  beads.children.forEach(x=>{x.userData.s=x.scale.clone();});
  dark.visible=flash.visible=false;for(const x of[real,dark,flash,beads])x.position.z=-.04;g.add(real,dark,flash,beads);
  const mats=[];real.traverse(x=>x.isMesh&&mats.push(x.material));
  // 「歷史不忘」解鎖用：從花根（八圈線的圓心）往外，圈內是原本的顏色、圈外是還沒拿到的暗藍，交界是柔的。平常圈放到最大，沒有作用
  const front={value:9};if(b.lily)for(const m of new Set(mats))m.onBeforeCompile=s=>{s.uniforms.uFront=front;
    s.vertexShader='varying vec2 vRoot;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvRoot=(modelMatrix*vec4(transformed,1.)).xy-vec2(0.,-.84);');
    s.fragmentShader='varying vec2 vRoot;uniform float uFront;\n'+s.fragmentShader.replace('#include <opaque_fragment>','#include <opaque_fragment>\nfloat kq=1.-smoothstep(uFront-.4,uFront,length(vRoot));gl_FragColor.rgb=mix(dot(gl_FragColor.rgb,vec3(.3,.59,.11))*vec3(.13,.18,.44),gl_FragColor.rgb,kq);');};
  g.userData={grow(r){front.value=r;},real,dark,flash,beads,lit(k,pop=1){beads.children.forEach((x,i)=>{x.material=i<k?on:off;x.scale.copy(x.userData.s).multiplyScalar(i===k-1?pop:1);});},clip(p){for(const m of mats)m.clippingPlanes=p?[p[0]]:null;dm.clippingPlanes=p?[p[1]]:null;if(dp)dp.clippingPlanes=dm.clippingPlanes;wm.clippingPlanes=p?[p[2],p[3]]:null;},/** keep：材質留著不丟，顯示卡編譯好的程式就留得住，下一枚不用再編譯一次（圖照樣丟） */dispose(keep){real.traverse(x=>{if(x.isMesh&&x.geometry!==S.frame&&x.geometry!==S.trim&&x.geometry!==S.floor&&x.geometry!==S.back)x.geometry.dispose();});bg.dispose();if(!keep){on.dispose();off.dispose();}mats.concat(dm,wm,dp||[]).forEach(m=>{m.map?.dispose();m.bumpMap?.dispose();if(!keep)m.dispose();});}};
  return g;}
// 攝影棚：深藍的房間、幾條長燈箱。燈箱邊緣是硬的，所以轉動時金屬上會有俐落的光帶跑過去
export function studio(r){const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(20,48,24),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=p.y*.5+.5;vec3 c=mix(vec3(.035,.045,.1),vec3(.6,.64,.78),smoothstep(.2,1.,h));gl_FragColor=vec4(c,1.);}'})));
  const box=(x,y,z,w,h,k,c='#ffffff',roll=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);m.rotateZ(roll);s.add(m);};
  box(-6,7,8,3.2,11,9,'#ffffff',.5);box(-1.5,8,9,.9,11,8,'#ffffff',.5);box(9,2,6,2.4,9,5,'#e6ecff');box(-10,0,2,2,10,4,'#9fb6ff');box(0,-9,6,9,1.6,2.2,'#8f7dff');box(6,7,-8,6,5,6);box(-7,3,-8,4,8,5,'#e6ecff');box(0,14,0,8,8,5);
  const g=new T.PMREMGenerator(r),t=g.fromScene(s,.012).texture;g.dispose();return t;}
export function maker(cv,o={}){const r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'low-power',preserveDrawingBuffer:!!o.keep});r.setPixelRatio(o.dpr||Math.min(devicePixelRatio,2));r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1;r.localClippingEnabled=true;
  const s=new T.Scene();s.environment=studio(r);const k=new T.DirectionalLight('#ffffff',1.5);k.position.set(-1.2,1.8,2.4);s.add(k);const cam=new T.PerspectiveCamera(28,1,.1,20);cam.position.z=o.z||4.75;return{r,s,cam};}
export {T};
