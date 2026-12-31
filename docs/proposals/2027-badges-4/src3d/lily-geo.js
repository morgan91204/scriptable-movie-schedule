// 台灣百合：六片花瓣（內三片寬、外三片窄）合成一支長喇叭，瓣尖往外翻。f：0 花苞、1 盛開
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const D=Math.PI/180,rnd=n=>{const v=Math.sin(n*127.1+3.7)*43758.5453;return v-Math.floor(v);};
export const NU=28,NV=60,N=6,BASE=[.30,.26,-.40],AXIS=(()=>{const v=[-.40,.17,.90],l=Math.hypot(...v);return v.map(x=>x/l);})();
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
export const EX=nrm(cross([0,1,0],AXIS)),EY=cross(AXIS,EX);
/** 花的座標（x 右、y 上、z 沿著花的方向）→ 徽章的座標 */
export const at=(x,y,z)=>[0,1,2].map(k=>BASE[k]+EX[k]*x+EY[k]*y+AXIS[k]*z);
// 每片的角度、長、寬、開的角度 [筒, 中段, 瓣尖]
const P=[0,1,2,3,4,5].map(i=>{const inn=i%2===0,g=rnd(i+2);return{th:(90+i*60+(g-.5)*7)*D,inn,L:(inn?1.42:1.44)*(1+(rnd(i+8)-.5)*.05),W:inn?.262:.178,a:[5.5,(inn?50:56)+(rnd(i+5)-.5)*10,(inn?112:146)+(rnd(i+11)-.5)*34],r:inn?.050:.056};});
export function petal(i,f=1){const q=P[i],n=80,r=[mix(q.inn?.050:.054,q.r,f)],z=[0],A=[],L=mix(1.32,q.L,f);
  for(let k=0;k<n;k++){const t=k/n,open=(t<.42?q.a[0]:t<.78?mix(q.a[0],q.a[1],ease((t-.42)/.40)*1.0):mix(mix(q.a[0],q.a[1],ease(.36/.40)),q.a[2],Math.pow((t-.78)/.22,1.35))),bud=t<.62?mix(4.2,5.2,t/.62):mix(5.2,-27,ease((t-.60)/.34)),a=mix(bud,open,f)*D;A.push(a);r.push(Math.max(.004,r[k]+Math.sin(a)*L/n));z.push(z[k]+Math.cos(a)*L/n);}A.push(A[n-1]);
  const g=(p,t)=>{const x=clamp(t)*n,k=Math.min(n-1,Math.floor(x));return mix(p[k],p[k+1],x-k);},out=[],ct=Math.cos(q.th),st=Math.sin(q.th);
  for(let a=0;a<=NU;a++)for(let b=0;b<=NV;b++){const s=a/NU*2-1,t=b/NV,R=g(r,t),Z=g(z,t),an=g(A,t);
    // 寬度：筒的地方剛好圍成一圈（互相疊一點），中段最寬，尖端收圓
    const tube=R*(q.inn?.98:.82),blade=q.W*Math.pow(clamp(Math.sin(Math.PI*Math.pow(clamp((t+.02)/1.02),1.42))),.84),k=ease((t-.40)/.30),tip=Math.sqrt(clamp((1-t)/.045)),w=Math.min(mix(tube,blade,k*f),mix(9,R*1.05+.01,1-f))*(t>.955?tip:1);
    const Rc=mix(Math.max(R,.02),mix(.30,.62,ease((t-.6)/.4)),k*f),al=clamp(w*s/Math.max(Rc,.01),-1.5,1.5),wave=f*k*(.012*Math.sin(t*15+s*2+i*2.4)*Math.abs(s)**2+.010*Math.sin(t*27+i*5)*Math.abs(s)**3),mid=-f*k*.013*Math.exp(-s*s*60)*(1-t*.6);
    const lift=Rc*(1-Math.cos(al))+wave+mid+(q.inn?f*.036*s*s*Math.sin(Math.PI*clamp((t-.12)/.76)):-.004-f*(.002+.010*k)-f*.046*(1-s*s)*Math.sin(Math.PI*clamp((t-.34)/.58))+f*.009*s*s*(1-k)),nr=-Math.cos(an),nz=Math.sin(an),x=R+lift*nr,y=Rc*Math.sin(al)+(f*k*.02*Math.sin(t*3+i*2)*t),zz=Z+lift*nz;
    out.push(...at(x*ct-y*st,x*st+y*ct,zz));}
  return out;}
export const petals=(f=1)=>P.map((_,i)=>petal(i,f));
export const index=(()=>{const x=[];for(let a=0;a<NU;a++)for(let b=0;b<NV;b++){const p=a*(NV+1)+b,q=p+NV+1;x.push(p,q,p+1,q,q+1,p+1);}return x;})();
