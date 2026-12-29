// 凋零的白玫瑰：花心還挺著，外圈的花瓣塌下來、皺掉、邊緣破了。每一片花瓣都是一張曲面，算陰影和畫面都用這一份
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const D=Math.PI/180,rnd=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v);};
export const NU=30,NV=26,HEAD=[.02,.40,0],TILT=[24*D,.0,-.07];
// 花瓣的方向 phi：0 右、-90 朝前、180 左、90 後面；a0→a1→a2 是從根部到尖端的走勢（90 往上、0 往外、-90 往下）；e 越大越靠近邊緣才彎
// cr 皺、rag 破、dry 枯黃
const P=[];
for(let i=0;i<14;i++){const u=i/13;P.push({phi:i*137.5+(rnd(i)-.5)*20,L:mix(.60,.80,Math.pow(u,.6)),W:mix(.20,.56,u),r:mix(.012,.055,u),z:mix(.02,.0,u),a:[mix(60,10,u),mix(98,97,u),mix(96,80,u)+(rnd(i)-.5)*20],e:2.6,cr:.005,rag:.035,dry:.3*u});}
// 花身：圓圓的一圈，下面鼓、上面收；每瓣高低不一樣
for(const[phi,L,W,a1,a2,r]of[[95,.95,.62,96,76,.15],[25,.88,.60,96,50,.165],[165,.90,.60,97,64,.175],[-128,.80,.64,96,60,.20],[-38,.86,.66,95,46,.185]])P.push({phi,L,W,r,z:-.07,a:[-2,a1,a2],e:3.4,cr:.009,rag:.06,dry:.5});
P.push(
 {phi:-6,L:1.00,W:.46,r:.235,z:-.08,a:[0,93,-128],e:4.6,cr:.014,rag:.06,dry:.8},       // 右邊：貼著花身立起來，只有上緣折下來
 {phi:-165,L:.92,W:.54,r:.25,z:-.09,a:[0,82,-34],e:2.4,cr:.034,rag:.15,dry:.8},      // 左邊：離開花身往外翻，皺
 {phi:-176,L:.74,W:.44,r:.18,z:-.10,a:[-20,8,-100],e:1.2,cr:.036,rag:.16,dry:.9},     // 左下：整片塌下去
 {phi:-150,L:.60,W:.27,r:.15,z:-.08,a:[-50,-84,-96],e:1.4,cr:.026,rag:.20,dry:.9},    // 垂在花下面的一瓣
 {phi:-52,L:.52,W:.34,r:.27,z:-.13,a:[-10,72,-20],e:2.2,cr:.022,rag:.13,dry:2.2},     // 右前：小小一瓣，枯了一塊
 {phi:20,L:.60,W:.26,r:.20,z:-.06,a:[-4,52,-20],e:2.0,cr:.022,rag:.12,dry:1});        // 右後方露出一角
export const N=P.length,DRY=P.map(p=>p.dry);
export function petal(i){const q=P[i],phi=q.phi*D,g=rnd(i+9),h=rnd(i+40),[a0,a1,a2]=q.a.map(v=>v*D),n=60,r=[q.r],z=[q.z],A=[];
  for(let k=0;k<n;k++){const t=k/n,a=t<.30?mix(a0,a1,ease(t/.30)):mix(a1,a2,Math.pow(clamp((t-.36)/.64),q.e));A.push(a);r.push(r[k]+Math.cos(a)*q.L/n);z.push(z[k]+Math.sin(a)*q.L/n);}A.push(A[n-1]);
  const at=(p,t)=>{const x=clamp(t)*n,k=Math.min(n-1,Math.floor(x));return mix(p[k],p[k+1],x-k);},out=[],soft=q.cr>.02,lip0=soft?.09:.05;
  for(let a=0;a<=NU;a++)for(let b=0;b<=NV;b++){const s=a/NU*2-1,S=Math.abs(s),t0=b/NV;
    // 破邊：大的起伏加幾個小缺口
    const nick=q.rag*(.5*Math.sin(s*7+g*20)+.35*Math.sin(s*15+h*30)+.55*Math.pow(Math.max(0,Math.sin(s*10.5+g*50)),6));
    const top=1-.30*Math.pow(S,2.8)+.07*Math.exp(-Math.pow(s-(g-.5)*.4,2)*30)-nick*(.5+.5*(1-S*S)),t=t0*top,w=q.W*(.22+.78*Math.pow(Math.sin(Math.PI*.5*clamp(t0/.66)),.85))*(1-(soft?.10:0)*Math.pow(t0,5));
    const R=at(r,t),Z=at(z,t),an=at(A,t),Rc=soft?Math.max(.09,mix(R*1.05,.32,ease(t0))):Math.max(.05,R*1.05+.02*t),al=clamp(w*s/Rc,-2.3,2.3);
    const lip=Math.pow(t0,3.2),fold=q.cr*t0*(Math.sin(s*9+g*17+t0*2)+.7*Math.sin(s*17+h*11-t0*5)+.6*Math.sin(t0*13+s*6+g*7)),o=lip0*Math.pow(S,3)*t0*(.4+.9*h)+lip*.012*Math.sin(s*5+g*9)+fold;
    const nr=Math.sin(an),nz=-Math.cos(an),x=R-Rc+Rc*Math.cos(al)+o*nr*Math.cos(al*.6),y=Rc*Math.sin(al)+o*nr*Math.sin(al*.6)*.6,zz=Z+o*nz*.9-(soft?.10:.03)*Math.pow(S,2)*t0;
    out.push(x*Math.cos(phi)-y*Math.sin(phi),zz,-(x*Math.sin(phi)+y*Math.cos(phi)));}
  return out;}
const SC=1.02;
export function place(p){const[cx,sx]=[Math.cos(TILT[0]),Math.sin(TILT[0])],[cz,sz]=[Math.cos(TILT[2]),Math.sin(TILT[2])],o=new Array(p.length);
  for(let i=0;i<p.length;i+=3){const x=p[i]*SC,y=(p[i+1]-.17)*SC,z=p[i+2]*SC;let y1=y*cx-z*sx,z1=y*sx+z*cx;if(z1<0)z1*=.5;o[i]=x*cz-y1*sz+HEAD[0];o[i+1]=x*sz+y1*cz+HEAD[1];o[i+2]=z1+.06;}return o;}
export const petals=()=>P.map((_,i)=>place(petal(i)));
export const index=(()=>{const x=[];for(let a=0;a<NU;a++)for(let b=0;b<NV;b++){const p=a*(NV+1)+b,q=p+NV+1;x.push(p,q,p+1,q,q+1,p+1);}return x;})();
