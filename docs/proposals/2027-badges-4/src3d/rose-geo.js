// 凋零的白玫瑰：花心還挺著，外圈的花瓣塌下來、皺掉、邊緣破了。每一片花瓣都是一張曲面，算陰影和畫面都用這一份
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const D=Math.PI/180,rnd=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v);};
export const NU=46,NV=26,HEAD=[.02,.40,0],TILT=[21*D,.0,-.07];
// 花瓣的方向 phi：0 右、-90 朝前、180 左、90 後面；a0→a1→a2 是從根部到尖端的走勢（90 往上、0 往外、-90 往下）；e 越大越靠近邊緣才彎
// cr 皺、rag 破、dry 枯黃
const P=[];
// 花心：一圈一圈往內捲，還沒散開
for(let i=0;i<15;i++){const u=i/14;P.push({phi:i*137.5+(rnd(i)-.5)*20,L:mix(.70,.86,Math.pow(u,.7))+(rnd(i+3)-.5)*.05,W:mix(.20,.56,u),r:mix(.012,.075,u),z:mix(.03,.0,u),a:[mix(60,4,u),mix(98,97,u),mix(100,74,u)+(rnd(i)-.5)*14],e:2.6,cr:.004,rag:.03,dry:.2*u,tip:.10});}
// 花身：圓圓的一圈，每一層往外一點、走勢一樣，才不會互相穿過去
for(const[phi,L,W,a1,a2,r,e]of[[92,1.0,.62,96,74,.140,3],[22,.93,.60,96,52,.165,3],[168,.92,.60,96,60,.188,3],[-40,.88,.62,96,-95,.218,6],[-122,.80,.64,96,74,.248,2.8]])P.push({phi,L,W,r,z:-.07,a:[-2,a1,a2],e,cr:.004,rag:.05,dry:.4,tip:.13});
P.push(
 {phi:-4,L:.98,W:.34,r:.275,z:-.08,a:[0,94,-140],e:5,cr:.012,rag:.06,dry:.6,tip:.08},     // 右邊：窄窄一瓣貼著花身，上緣折下來
 {phi:-160,L:.92,W:.52,r:.285,z:-.09,a:[0,94,36],e:3.6,cr:.040,rag:.17,dry:.5,tip:.03},    // 左邊：皺皺地貼著花身，邊緣破
 {phi:-162,L:.62,W:.27,r:.20,z:-.12,a:[-34,-24,38],e:1.5,cr:.030,rag:.13,dry:.6,tip:.05},  // 左下：往旁邊伸出去、尖端翹起
 {phi:158,L:.66,W:.32,r:.13,z:-.10,a:[-50,-86,-93],e:1.4,cr:.020,rag:.20,dry:.5,tip:.0},   // 垂在花下面、莖後面的一瓣
 {phi:-52,L:.38,W:.20,r:.36,z:-.10,a:[0,84,40],e:2.0,cr:.007,rag:.12,dry:2.2,tip:.16},     // 右前：立著的小小一瓣，枯了一塊
 {phi:24,L:.52,W:.22,r:.25,z:-.08,a:[-6,12,20],e:1.8,cr:.020,rag:.10,dry:.6,tip:.10});     // 右後方露出一角
export const N=P.length,DRY=P.map(p=>p.dry);
export function petal(i){const q=P[i],phi=q.phi*D,g=rnd(i+9),h=rnd(i+40),[a0,a1,a2]=q.a.map(v=>v*D),n=60,r=[q.r],z=[q.z],A=[];
  for(let k=0;k<n;k++){const t=k/n,a=t<.30?mix(a0,a1,ease(t/.30)):mix(a1,a2,Math.pow(clamp((t-.36)/.64),q.e));A.push(a);r.push(r[k]+Math.cos(a)*q.L/n);z.push(z[k]+Math.sin(a)*q.L/n);}A.push(A[n-1]);
  const at=(p,t)=>{const x=clamp(t)*n,k=Math.min(n-1,Math.floor(x));return mix(p[k],p[k+1],x-k);},out=[],soft=q.cr>.02,lip0=soft?.09:.014;
  for(let a=0;a<=NU;a++)for(let b=0;b<=NV;b++){const s=a/NU*2-1,S=Math.abs(s),t0=b/NV;
    // 破邊：大的起伏加幾個小缺口
    const nick=q.rag*(.5*Math.sin(s*7+g*20)+.35*Math.sin(s*15+h*30)+.55*Math.pow(Math.max(0,Math.sin(s*10.5+g*50)),6));
    const top=1-(q.tip>.2?.50*Math.pow(S,1.05):.30*Math.pow(S,2.8))+q.tip*Math.exp(-Math.pow(s-(g-.5)*.5,2)*(q.tip>.2?7:14))-nick*(.5+.5*(1-S*S)),t=t0*top,w=q.W*(.22+.78*Math.pow(Math.sin(Math.PI*.5*clamp(t0/.66)),.85))*(1-(soft?.10:0)*Math.pow(t0,5));
    const R=at(r,t),Z=at(z,t),an=at(A,t),Rc=soft?Math.max(.09,mix(R*1.05,.32,ease(t0))):q.tip>.2?mix(Math.max(.05,R*1.05),.30,ease(t0)):Math.max(.05,R*1.05+.02*t),al=clamp(w*s/Rc,-2.3,2.3);
    const lip=Math.pow(t0,3.2),fold=q.cr*t0*(Math.sin(s*9+g*17+t0*2)+.7*Math.sin(s*17+h*11-t0*5)+.6*Math.sin(t0*13+s*6+g*7)),o=lip0*Math.pow(S,3)*t0*(.4+.9*h)+lip*.012*Math.sin(s*5+g*9)+fold;
    const nr=Math.sin(an),nz=-Math.cos(an),x=R-Rc+Rc*Math.cos(al)+o*nr*Math.cos(al*.6),y=Rc*Math.sin(al)+o*nr*Math.sin(al*.6)*.6,zz=Z+o*nz*.9-(soft?.10:.03)*Math.pow(S,2)*t0;
    out.push(x*Math.cos(phi)-y*Math.sin(phi),zz,-(x*Math.sin(phi)+y*Math.cos(phi)));}
  return out;}
const SC=1.02;
export function place(p){const[cx,sx]=[Math.cos(TILT[0]),Math.sin(TILT[0])],[cz,sz]=[Math.cos(TILT[2]),Math.sin(TILT[2])],o=new Array(p.length);
  for(let i=0;i<p.length;i+=3){const x=p[i]*SC,y=(p[i+1]-.17)*SC,z=p[i+2]*SC;let y1=y*cx-z*sx,z1=y*sx+z*cx;if(z1<0)z1*=.5;o[i]=x*cz-y1*sz+HEAD[0];o[i+1]=x*sz+y1*cz+HEAD[1];o[i+2]=z1+.06;}return o;}
export const petals=()=>P.map((_,i)=>place(petal(i)));
export const index=(()=>{const x=[];for(let a=0;a<NU;a++)for(let b=0;b<NV;b++){const p=a*(NV+1)+b,q=p+NV+1;x.push(p,q,p+1,q,q+1,p+1);}return x;})();
