// 代替 web/badge3d/model.js：同一個舞台、同一套模型，只在材質上多兩樣可以開關的東西（細紋、鏡頭外的樹影）。徽章的程式都不用改
import {maker as base,T} from '../../../web/badge3d/model.js';
export * from '../../../web/badge3d/model.js';
export const S={mode:'split',cut:.5,grain:.5,size:1,leaf:.45,leafSize:1,wind:1,useGrain:true,useLeaf:true,time:null,info:null};
const U={lG:{value:0},lS:{value:1},lL:{value:0},lZ:{value:1},lT:{value:0}},done=new WeakSet();
const GLSL=`
uniform float lG,lS,lL,lZ,lT;varying vec3 vLab;
float lh(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float ln(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(lh(i),lh(i+vec3(1,0,0)),f.x),mix(lh(i+vec3(0,1,0)),lh(i+vec3(1,1,0)),f.x),f.y),mix(mix(lh(i+vec3(0,0,1)),lh(i+vec3(1,0,1)),f.x),mix(lh(i+vec3(0,1,1)),lh(i+vec3(1,1,1)),f.x),f.y),f.z);}
// 一層葉子：每格一片，角度、大小、晃動的快慢都不一樣
float leaves(vec2 p,float sd){vec2 c=floor(p);float m=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 i=c+vec2(x,y);float a=lh(vec3(i,sd)),b=lh(vec3(i,sd+3.)),d=lh(vec3(i,sd+7.));
  vec2 q=p-i-vec2(.2+.6*a,.2+.6*b)-.10*vec2(sin(lT*(.7+a)+b*6.28),cos(lT*(.5+b)+d*6.28));float r=d*6.28+.22*sin(lT*(.9+d)+a*6.28);q=mat2(cos(r),-sin(r),sin(r),cos(r))*q;
  float l=.34+.2*b,w=.15*(1.-pow(clamp(abs(q.x)/l,0.,1.),1.6));m=max(m,step(.25,a)*smoothstep(-.06,.06,w-abs(q.y))*step(abs(q.x),l));}return m;}
`;
function patch(m){if(done.has(m)||!(m.isMeshStandardMaterial))return;done.add(m);const was=m.onBeforeCompile,key=m.customProgramCacheKey.call(m);
  m.customProgramCacheKey=()=>key+'|lab';
  m.onBeforeCompile=(s,r)=>{was.call(m,s,r);Object.assign(s.uniforms,U);
    s.vertexShader='varying vec3 vLab;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLab=position;');
    s.fragmentShader=GLSL+s.fragmentShader
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+lG*.34*(ln(vLab*9.*lS)*.6+ln(vLab*vec3(140.,16.,40.)*lS)*.4-.5),.04,1.);')
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(lG>0.){vec3 lq=vLab*150.*lS;float lf=1.-smoothstep(.35,1.1,length(fwidth(lq))),lb=lG*.0022*lf*ln(lq);vec3 lx=dFdx(-vViewPosition),ly=dFdy(-vViewPosition),l1=cross(ly,normal),l2=cross(normal,lx);float ld=dot(lx,l1)*faceDirection;
normal=normalize(abs(ld)*normal-sign(ld)*(dFdx(lb)*l1+dFdy(lb)*l2));}`)
      .replace('#include <opaque_fragment>',`if(lL>0.){vec3 lp=-vViewPosition;vec2 lu=(lp.xy+lp.z*vec2(.5,-.75))*1.9/lZ;float lm=max(leaves(lu,1.),.7*leaves(lu*1.35+4.3,11.));outgoingLight*=mix(vec3(1.),vec3(.50,.55,.66),lL*lm);}
#include <opaque_fragment>`);};
  m.needsUpdate=true;}
export function maker(cv,o={}){
  const v=base(cv,o),r=v.r,draw=r.render.bind(r),size=new T.Vector2();
  const on=k=>{U.lG.value=k&&S.useGrain?S.grain:0;U.lL.value=k&&S.useLeaf?S.leaf:0;};
  r.render=(s,cam)=>{
    if(s!==v.s||r.getRenderTarget())return draw(s,cam); // 拍反光環境時照原本的
    s.traverse(x=>x.isMesh&&patch(x.material));U.lS.value=S.size;U.lZ.value=S.leafSize;U.lT.value=S.time??performance.now()/1e3*S.wind;
    if(S.mode!=='split'){on(S.mode==='fx');draw(s,cam);}
    else{r.getSize(size);const W=size.x,H=size.y,x=Math.round(W*S.cut);r.setScissorTest(true);r.setScissor(0,0,x,H);on(0);draw(s,cam);r.setScissor(x,0,W-x,H);on(1);draw(s,cam);r.setScissorTest(false);}
    S.info={calls:r.info.render.calls,tris:r.info.render.triangles,tex:r.info.memory.textures,geo:r.info.memory.geometries,prog:r.info.programs.length};S.gl=r.getContext();};
  return v;}
