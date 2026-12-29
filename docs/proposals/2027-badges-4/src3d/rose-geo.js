// 白玫瑰的形狀：每一片花瓣都是一張曲面（照著螺旋一片一片長出來），算陰影和畫面都用這一份
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const D=Math.PI/180,rnd=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v);};
export const NU=18,NV=20,N=26,HEAD=[.02,.40,0],TILT=[46*D,.0,-.10];
/** 第 i 片花瓣（0 是最裡面）：回 (NU+1)*(NV+1) 個點 */
export function petal(i){const u=i/(N-1),g=rnd(i),h=rnd(i+40),q=rnd(i+80),guard=ease((u-.72)/.28);
  const phi=i*137.5*D+(g-.5)*.35,L=mix(.38,.84,Math.pow(u,.70))*(1+(h-.5)*.10),W=mix(.20,.50,Math.pow(u,.7))*(1+(q-.5)*.12);
  // 側面的走勢：先往外、再往上、最後外翻；越外層越開
  const a0=mix(62,-4,Math.pow(u,.55))*D,a1=mix(99,63,Math.pow(u,1.7))*D-guard*(16+16*h)*D,a2=mix(94,-62,Math.pow(u,1.0))*D-guard*(20+30*g)*D+(g-.5)*26*D;
  const n=60,r=[mix(.012,.05,u)],z=[mix(.0,-.10,u)],A=[];for(let k=0;k<n;k++){const t=k/n,a=t<.30?mix(a0,a1,ease(t/.30)):mix(a1,a2,Math.pow(clamp((t-.42)/.58),1.9));A.push(a);r.push(r[k]+Math.cos(a)*L/n);z.push(z[k]+Math.sin(a)*L/n);}A.push(A[n-1]);
  const at=(p,t)=>{const x=clamp(t)*n,k=Math.min(n-1,Math.floor(x));return mix(p[k],p[k+1],x-k);},out=[],flat=mix(1.0,1.55,u);
  for(let a=0;a<=NU;a++)for(let b=0;b<=NV;b++){const s=a/NU*2-1,t0=b/NV,S=Math.abs(s);
    // 外形：基部窄、上面寬，頂端圓中帶一點尖
    const top=1-.30*Math.pow(S,3.2)+.045*Math.exp(-s*s*40)*(.4+g),t=t0*top,w=W*(.22+.78*Math.pow(Math.sin(Math.PI*.5*clamp(t0/.68)),.85));
    let R=at(r,t),Z=at(z,t);const an=at(A,t),Rc=Math.max(.035,R*flat+.02*t),al=clamp(w*s/Rc,-2.3,2.3);
    // 兩側和上緣往外翻、邊緣起伏
    const lip=Math.pow(t0,4),roll=mix(.01,.11,u)*Math.pow(S,3)*t0*(.6+.8*h),wav=mix(.004,.038,u)*lip*(Math.sin(s*4.2+g*9)+.6*Math.sin(s*8.5+q*9)),o=roll+wav;
    const nr=Math.sin(an),nz=-Math.cos(an);let x=R-Rc+Rc*Math.cos(al)+o*nr*Math.cos(al*.6),y=Rc*Math.sin(al)+o*nr*Math.sin(al*.6)*.6;const zz=Z+o*nz*.8-roll*.5*S;
    out.push(x*Math.cos(phi)-y*Math.sin(phi),zz,-(x*Math.sin(phi)+y*Math.cos(phi)));}
  return out;}
/** 整朵花轉到徽章上的方向：花面朝前上方；背面壓扁一點，像別針 */
export function place(p){const[cx,sx]=[Math.cos(TILT[0]),Math.sin(TILT[0])],[cz,sz]=[Math.cos(TILT[2]),Math.sin(TILT[2])],o=new Array(p.length);
  for(let i=0;i<p.length;i+=3){let x=p[i]*1.02,y=p[i+1]-.16,z=p[i+2];let y1=y*cx-z*sx,z1=y*sx+z*cx;const x2=x*cz-y1*sz,y2=x*sz+y1*cz;if(z1<0)z1*=.5;o[i]=x2+HEAD[0];o[i+1]=y2+HEAD[1];o[i+2]=z1+.10;}return o;}
export const petals=()=>Array.from({length:N},(_,i)=>place(petal(i)));
export const index=(()=>{const x=[];for(let a=0;a<NU;a++)for(let b=0;b<NV;b++){const p=a*(NV+1)+b,q=p+NV+1;x.push(p,q,p+1,q,q+1,p+1);}return x;})();
