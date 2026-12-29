// 台灣百合（水彩、金線的風格，形狀自己畫）→ 色塊、金屬線、外框。node lily-cut2.cjs → lily-data.js、../mini.js
const C=require('clipper-lib'),fs=require('fs'),K=1000,R=Math.PI/180;
const lerp=(a,b,t)=>a+(b-a)*t,B=(p,t)=>{const q=p.map(v=>[...v]);for(let n=q.length-1;n>0;n--)for(let i=0;i<n;i++)q[i]=[lerp(q[i][0],q[i+1][0],t),lerp(q[i][1],q[i+1][1],t)];return q[0];};
// 沿著一條中脈長出來的瓣（或葉）：prof 是寬度，回傳外形和脈紋
const blade=(mid,W,o={})=>{const N=60,{pk=.55,wave=0,ph=0,base=.12,tip=1}=o,P=[],Q=[],M=[];
  const w=t=>{const s=t<pk?lerp(base,1,Math.sin(t/pk*Math.PI/2)**1.25):Math.cos(((t-pk)/(1-pk))**1.35*Math.PI/2)**(1.15*tip);return W*s;};
  for(let i=0;i<=N;i++){const t=i/N,p=B(mid,t),a=B(mid,Math.max(0,t-.01)),b=B(mid,Math.min(1,t+.01)),l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],v=wave*Math.sin(t*9+ph)*t;M.push([p,n,w(t)]);P.push([p[0]+n[0]*(w(t)+v),p[1]+n[1]*(w(t)+v)]);Q.push([p[0]-n[0]*(w(t)-v*.7),p[1]-n[1]*(w(t)-v*.7)]);}
  const vein=(k,a,b)=>M.filter((_,i)=>i/N>=a&&i/N<=b).map(([p,n,w])=>[p[0]+n[0]*w*k,p[1]+n[1]*w*k]);
  return{d:P.concat(Q.reverse()),vein};};
const fine=(l,w)=>{const n=l.length-1,a=[],b=[];l.forEach((p,i)=>{const q=l[Math.min(n,i+1)],r=l[Math.max(0,i-1)],L=Math.hypot(q[0]-r[0],q[1]-r[1])||1,k=w*(.25+.75*Math.sin(Math.PI*Math.min(1,(i/n)*.8+.2))),x=-(q[1]-r[1])/L*k,y=(q[0]-r[0])/L*k;a.push([p[0]+x,p[1]+y]);b.push([p[0]-x,p[1]-y]);});return a.concat(b.reverse());};
const O=[38,39];
// 花瓣：方向、長度、半寬、彎度、尖端往哪邊捲
const petal=(a,L,W,bend,curl,o)=>{const u=[Math.cos(a*R),Math.sin(a*R)],n=[-u[1],u[0]],f=(x,y)=>[O[0]+u[0]*x+n[0]*y,O[1]+u[1]*x+n[1]*y];return blade([f(1.5,0),f(L*.35,bend),f(L*.8,bend*1.2),f(L,curl)],W,o);};
const PET=[ // 後面三片窄、前面三片寬；花抬頭，所以上面的長、下面的短
 ['p0',petal(-38,38,7.8,-2.5,2,{wave:.5,ph:1,pk:.5})],['p1',petal(96,31,7.2,2.5,-3,{wave:.5,ph:2,pk:.5})],['p2',petal(206,38,7.6,2.5,-2,{wave:.5,pk:.5})],
 ['p3',petal(-97,40,10.6,-2.5,3,{wave:.6,ph:2,pk:.52})],['p4',petal(153,36,10,-2.5,3,{wave:.6,ph:.6,pk:.52})],['p5',petal(14,36,10.2,3,-3,{wave:.6,ph:3,pk:.52})]];
const LEAF=[ // 葉：從莖上往上長，尖端朝上
 ['g2',blade([[63,98],[49,95],[29,92],[18,70]],5.2,{pk:.45,base:.3,tip:1.2})],
 ['g3',blade([[63.5,93],[74,88],[90,80],[92,53]],5.4,{pk:.45,base:.3,tip:1.2})],
 ['g4',blade([[63,103],[74,101],[86,97],[94,83]],3.8,{pk:.45,base:.3,tip:1.2})]];
const tube=blade([[39.5,40],[50,50],[59,58],[62.5,72]],1,{});const TM=[[39.5,40],[50,50],[59,58],[62.5,72]];
const strip=(mid,w,a=0,b=1)=>{const P=[],Q=[];for(let i=0;i<=50;i++){const t=lerp(a,b,i/50),p=B(mid,t),x=B(mid,t-.01),y=B(mid,t+.01),l=Math.hypot(y[0]-x[0],y[1]-x[1]),n=[-(y[1]-x[1])/l,(y[0]-x[0])/l],[u,v]=w(t);P.push([p[0]+n[0]*u,p[1]+n[1]*u]);Q.push([p[0]+n[0]*v,p[1]+n[1]*v]);}return P.concat(Q.reverse());};
const tw=t=>t<.25?lerp(3,8,t*4):lerp(8,2.5,(t-.25)/.75);
const STEM=[[62.300,71],[63.5,80],[63.5,92],[62.5,108]];
const ell=(x,y,a,b,r)=>Array.from({length:40},(_,i)=>{const q=i/40*2*Math.PI,u=a*Math.cos(q),v=b*Math.sin(q),c=Math.cos(r*R),s=Math.sin(r*R);return[x+u*c-v*s,y+u*s+v*c];});
const AN=[[27.5,31.5,-62],[38.5,24.5,4],[49.5,29.5,58]].map(([x,y,r])=>({x,y,r}));
const G='#4fa07c',W='#fdfdff',P='#b0497f',AU='#c08a2c';
const make=(mini)=>{const c=[];
  if(!mini)c.push({k:'g4',poly:LEAF[2][1].d,c:G});
  c.push({k:'g1',poly:strip(STEM,()=>mini?[2.6,-2.6]:[1.75,-1.75]),c:G});
  for(const[k,b]of LEAF.slice(0,2)){c.push({k,poly:b.d,c:G});}
  c.push({k:'t',poly:strip(TM,t=>[tw(t),-tw(t)]),c:W});
  for(const[k,a,b]of[['rib',.62,.2],['rib2',-.25,-.62]])c.push({k,flat:1,poly:strip(TM,t=>[tw(t)*a,tw(t)*b],.3,.985),c:P});
  for(const[k,b]of PET)c.push({k,poly:b.d,c:W});
  if(!mini)AN.forEach(({x,y})=>{const m=[lerp(O[0],x,.55)+(x<38?-.0:0),lerp(O[1],y,.6)-1.5];c.push({poly:fil([O,m,[x,y]],.42),c:null});});
  AN.forEach(({x,y,r},i)=>c.push({k:'s'+i,on:1,c:'#ffc21f',poly:mini?ell(lerp(O[0],x,.95),lerp(O[1],y,.95),3.3,3.3,0):ell(x,y,3.3,1.75,r)}));
  return c;};
const fil=(m,w)=>{const a=[],b=[];for(let i=0;i<=24;i++){const t=i/24,p=B(m,t),x=B(m,Math.max(0,t-.02)),y=B(m,Math.min(1,t+.02)),l=Math.hypot(y[0]-x[0],y[1]-x[1]),n=[-(y[1]-x[1])/l*w,(y[0]-x[0])/l*w];a.push([p[0]+n[0],p[1]+n[1]]);b.push([p[0]-n[0],p[1]-n[1]]);}return a.concat(b.reverse());};
// 脈紋：印在顏色上的細金線
const VEIN=[];for(const[k,b]of PET){VEIN.push([k,b.vein(0,.2,.93),.42]);for(const s of[.45,-.45])VEIN.push([k,b.vein(s,.34,.8),.28]);}
for(const[k,b]of LEAF)for(const s of[0,.5,-.5])VEIN.push([k,b.vein(s,s?.2:.08,s?.82:.93),s?.26:.36]);
const MINI=()=>{const c=[],o=[49,42],pt=(a,L,W,b,t)=>{const u=[Math.cos(a*R),Math.sin(a*R)],n=[-u[1],u[0]],f=(x,y)=>[o[0]+u[0]*x+n[0]*y,o[1]+u[1]*x+n[1]*y];return blade([f(1,0),f(L*.35,b),f(L*.8,b*1.2),f(L,t)],W,{pk:.48,base:.25,tip:1.15}).d;};
  c.push({k:'g1',poly:strip([[48,50],[54,66],[57,88],[56,115]],()=>[3,-3]),c:1},{k:'g2',poly:blade([[56,109],[42,106],[20,106],[9,83]],7,{pk:.45,base:.3,tip:1.1}).d,c:1},{k:'g3',poly:blade([[56,109],[70,106],[92,104],[97,78]],7,{pk:.45,base:.3,tip:1.1}).d,c:1});
  for(const[k,a,L,W]of[['q0',-35,46,9],['q1',92,36,9],['q2',204,45,9],['p3',-93,46,12.5],['p4',147,46,12.5],['p5',27,46,12.5]])c.push({k,poly:pt(a,L,W,-2,3),c:1});
  for(const[i,a]of[[0,-150],[1,-92],[2,-34]])c.push({k:'s'+i,on:1,c:1,poly:ell(o[0]+14*Math.cos(a*R),o[1]+14*Math.sin(a*R),5,5,0)});
  return c;};
const off=(P,d)=>{const c=new C.ClipperOffset(2,20);c.AddPaths(P,C.JoinType.jtRound,C.EndType.etClosedPolygon);const r=[];c.Execute(r,d*K);return r;};
const op=(A,Z,t)=>{const c=new C.Clipper();c.AddPaths(A,C.PolyType.ptSubject,true);if(Z.length)c.AddPaths(Z,C.PolyType.ptClip,true);const r=[];c.Execute(t,r,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero);return r;};
const U=(A,Z)=>op(A,Z,C.ClipType.ctUnion),D=(A,Z)=>op(A,Z,C.ClipType.ctDifference),I=(A,Z)=>op(A,Z,C.ClipType.ctIntersection);
const S=(P,m=.8)=>P.filter(p=>Math.abs(C.Clipper.Area(p))>m*K*K).map(p=>C.Clipper.CleanPolygon(p,20).map(v=>[+(v.X/K).toFixed(2),+(v.Y/K).toFixed(2)]));
const toP=l=>{const p=l.map(([x,y])=>({X:Math.round(x*K),Y:Math.round(y*K)}));if(C.Clipper.Area(p)<0)p.reverse();return U([p],[]);};
function build(cells,{w,fit,rim=0,keep=.8,close=0}){
  let ps=cells.map(c=>toP(c.poly));const q=ps.flat(2),mm=k=>[Math.min(...q.map(v=>v[k])),Math.max(...q.map(v=>v[k]))],[x0,x1]=mm('X'),[y0,y1]=mm('Y'),z=fit*K/Math.max(x1-x0,y1-y0),f=v=>({X:Math.round(50*K+(v.X-(x0+x1)/2)*z),Y:Math.round(50*K+(v.Y-(y0+y1)/2)*z)}),mv=([x,y])=>{const v=f({X:x*K,Y:y*K});return[+(v.X/K).toFixed(2),+(v.Y/K).toFixed(2)];};
  ps=ps.map(P=>P.map(r=>r.map(f)));let all=[];for(const p of ps)all=U(all,p);let edge=off(all,w*1.1+rim);if(close)edge=off(off(edge,close),-close).filter(p=>C.Clipper.Area(p)>-6*K*K);
  const full=ps.map((p,i)=>{let r=p;for(let j=i+1;j<ps.length;j++)if(!cells[j].flat)r=D(r,cells[i].flat?off(ps[j],w/2):ps[j]);return cells[i].flat?I(r,off(ps[cells.findIndex(c=>c.k==='t')],-w/2)):off(r,-w/2);});
  const out=cells.map((c,i)=>({k:c.k,c:c.c,...(c.on?{on:1}:{}),...(c.flat?{flat:1}:{}),p:c.c?S(full[i],keep):[]})).filter(c=>c.p.length);
  const line=full.reduce((s,p,i)=>cells[i].c&&!cells[i].flat?D(s,p):s,edge);
  const veins=S(VEIN.reduce((a,[k,l,w])=>{const i=cells.findIndex(c=>c.k===k);return i<0||l.length<4?a:U(a,I(toP(fine(l,w).map(mv)),off(full[i],-.25)));},[]),.12);
  return{edge:S(edge),line:S(line),cells:out,veins,throat:mv(O),foot:mv([62.5,108])};}
const a=build(make(0),{w:.8,fit:93});
const m=build(MINI(),{w:1.9,fit:93,rim:1.5,keep:5,close:1.2});
fs.writeFileSync(__dirname+'/lily-data.js','// 由 lily-cut2.cjs 產生，不要手改\nexport const LILY='+JSON.stringify({c:a})+';\n');
const dd=p=>p.map(r=>'M'+r.map(v=>v.join(' ')).join('L')+'z').join('');
const mv0=m.cells.filter(c=>c.on).flatMap(c=>c.p.flat()),av=i=>mv0.reduce((s,v)=>s+v[i],0)/mv0.length,m0=[+av(0).toFixed(1),+(av(1)+8).toFixed(1)];
const mini=`<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><defs><radialGradient id="lilyc" gradientUnits="userSpaceOnUse" cx="${m0[0]}" cy="${m0[1]}" r="46"><stop offset=".14" stop-color="#a9c437"/><stop offset=".46" stop-color="#fff"/><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#cfd5f0"/></radialGradient></defs><path fill="#96600c" fill-rule="evenodd" d="${dd(m.edge)}"/>${m.cells.map(c=>`<path fill="${c.on?'#ffc21f':/^g/.test(c.k)?'#3f9d75':'url(#lilyc)'}" fill-rule="evenodd" d="${dd(c.p)}"/>`).join('')}</svg>`;
fs.writeFileSync(__dirname+'/../mini-new.js','window.LILY_MINI='+JSON.stringify(mini)+';\n');
console.log(a.cells.map(c=>c.k+':'+c.p.length).join(' '),a.edge.length,a.throat,a.foot);
fs.writeFileSync(__dirname+'/f/flat.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="900" height="900"><defs><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="${a.throat[0]}" cy="${a.throat[1]}" r="17"><stop offset="0" stop-color="#b9cc55"/><stop offset="1" stop-color="#fff"/></radialGradient></defs><rect width="100" height="100" fill="#0e1a4a"/><path fill="${AU}" fill-rule="evenodd" d="${dd(a.edge)}"/>${a.cells.map(c=>`<path fill="${/^p/.test(c.k)?'url(#g)':c.c}" fill-rule="evenodd" d="${dd(c.p)}"/>`).join('')}<path fill="${AU}" fill-rule="evenodd" d="${dd(a.veins)}"/></svg>`);
