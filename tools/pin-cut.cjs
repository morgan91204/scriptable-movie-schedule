// 琺瑯徽章的形狀產生程式（草稿）。需要 clipper-lib、svg-path-properties：在別的資料夾安裝後用 NODE_PATH 指過去再跑；寫出 web/badge3d/pin-data.js
// 形狀 → 切成互不重疊的色塊（後面的蓋住前面的），算出外框
const C=require('clipper-lib'),{svgPathProperties:SP}=require('svg-path-properties'),fs=require('fs'),K=1000;
const o=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
const at=(k,x,y)=>d=>d.replace(/([MCL])([^MCLzZ]*)/g,(_,a,n)=>a+n.trim().split(/[\s,]+/).map((v,i)=>+(v*k+(i%2?y:x)).toFixed(3)).join(' '));
const L=at(3.25,11,6);
const m=d=>d.replace(/([MCLH])([^MCLHzZ]*)/g,(_,a,n)=>a+n.trim().split(/[\s,]+/).map((v,i)=>i%2?v:+(100-v).toFixed(2)).join(' ')); // 左右對稱
// t = 只有花轉的角度（繞著花梗接點）；flat = 印在顏色上、沒有金屬邊的細紋；c:null = 只有金屬
const W='#ffffff',G='#1f8f66';
const DEF={
 radio:{metal:'#efd9a4',rot:-6,w:1.5,edge:'#f3e2b8',bars:[{d:'M77 34L36 11',r:1.15},{d:'M36 11L35.9 10.95',r:3.2}],cells:[
  {d:'M18 34H82Q90 34 90 42V53H10V42Q10 34 18 34z',c:'#f7e6bb',s:'#eba92a'},
  {d:'M10 53H90V81Q90 89 82 89H18Q10 89 10 81z',c:'#6b3a2a',s:'#7a4029'},
  ...[20,30,40,50,75].map((x,i)=>({flat:1,d:`M${x-.9} 53V${[45,48,45,48,45][i]}H${x+.9}V53z`,c:'#6b3a2a'})),
  {d:'M60.5 34H65.500V53H60.5z',c:'#d8322a',s:'#7a4029'},
  {d:o(35,71,13.6),c:'#2c1814',s:0},{d:o(35,71,6),c:'#f7e6bb',s:'#eba92a'},
  {d:o(73,62.500,5.4),c:'#ffc62e',s:0,on:1},{d:o(73,79.500,5.4),c:'#ffc62e',s:0,on:1}]},
 lily:{metal:'#dbe2f7',rot:0,w:1.35,edge:'#3a55c4',bars:[],cells:[
  {d:'M47.300 80H52.700C53.500 88 53 95 52 102H47C48 95 48 88 47.300 80z',c:G,s:'#2fae7f'},
  {d:'M49.500 101C36 95 23 83 12 65C28 74 42 84 49.500 101z',c:G,s:'#2fae7f'},
  {d:'M50.500 97C62 93 75 85 87 71C71 76 57 83 50.500 97z',c:G,s:'#2fae7f'},
  {t:1,d:'M50 54C41 42 41 24 50 8C59 24 59 42 50 54z',c:W,s:W},
  {t:1,d:'M50 56C35 50 27 34 27 15C41 21 50 36 50 56z',c:W,s:W},{t:1,d:m('M50 56C35 50 27 34 27 15C41 21 50 36 50 56z'),c:W,s:W},
  {t:1,d:'M48 62C40 50 26 45 6 53C10 38 27 33 38 41C45 46 49 53 50 60z',c:'#edf1fb',s:W},{t:1,d:m('M48 62C40 50 26 45 6 53C10 38 27 33 38 41C45 46 49 53 50 60z'),c:'#edf1fb',s:W},
  ...[[50,56,41,31],[50,56,50,25],[50,56,59,31]].flatMap(([a,b,x,y])=>{const L=Math.hypot(x-a,y-b),n=[-(y-b)/L*.75,(x-a)/L*.75];return[{t:1,c:null,s:'-',d:`M${a+n[0]} ${b+n[1]}L${x+n[0]} ${y+n[1]}L${x-n[0]} ${y-n[1]}L${a-n[0]} ${b-n[1]}z`}];}),
  ...[[41,29.500,-32],[50,23.500,0],[59,29.500,32]].map(([x,y,r])=>({t:1,on:1,c:'#ffc62e',s:'-',d:(()=>{const a=r*Math.PI/180,p=(u,v)=>`${(x+u*Math.cos(a)-v*Math.sin(a)).toFixed(2)} ${(y+u*Math.sin(a)+v*Math.cos(a)).toFixed(2)}`;return`M${p(0,-5)}C${p(3.6,-4)} ${p(3.6,4)} ${p(0,5)}C${p(-3.6,4)} ${p(-3.6,-4)} ${p(0,-5)}z`;})()})),
  {t:1,d:'M33 47C41 48 47 52 50 59C53 52 59 48 67 47C65 60 57 70 54 84H46C43 70 35 60 33 47z',c:W,s:W},
  {t:1,flat:1,d:'M41 56C44 65 46.500 74 47.700 83H49C48 73 45.500 64 41 56z',c:'#6a3a55'},{t:1,flat:1,d:m('M41 56C44 65 46.500 74 47.700 83L49 83C48 73 45.500 64 41 56z'),c:'#6a3a55'}]}};
// 飄起來的旗子：由上到下幾條顏色，整面一樣高，一根旗桿（旗桿顏色 bar 只用在小圖）
const flag=(cs,edge)=>{const h=56.4/cs.length,y=(k,d)=>13+k*h+d,line=(k,rev)=>rev?`L95 ${y(k,-1.5)}C78 ${y(k,-10)} 58 ${y(k,11)} 17 ${y(k,0)}`:`M17 ${y(k,0)}C58 ${y(k,11)} 78 ${y(k,-10)} 95 ${y(k,-1.5)}`;
 return{metal:'#e3e8f5',rot:-5,w:1.35,mg:1.1,edge,bar:'#5f6a8c',bk:1.35,coat:.45,bars:[{d:'M13 12V91',r:1.9},{d:'M13 8V8.05',r:3.6}],cells:cs.map((c,k)=>({d:line(k)+line(k+1,1)+'z',c,s:c,on:0}))};};
DEF.pride=flag(['#e5352f','#f58a1f','#ffd42e','#1f9d57','#2a5fd6','#7c3aa8'],'#eef1fa');
DEF.trans=flag(['#5bcefa','#f5a9b8','#ffffff','#f5a9b8','#5bcefa'],'#8a97b8');
// 台灣路上的通勤機車（側面，朝右）：腳踏板寬平、雙人長坐墊；頭燈、尾燈是兩個亮點
{const B='#b52f2f',D='#4a5470',C='#f6ecd2',Y='#ffc62e';
DEF.scooter={metal:'#e3e8f5',rot:-2,w:1.4,mg:2.2,edge:'#f4e6e2',bar:'#7d2422',bars:[{d:'M55 23L70 26',r:1.6},{d:'M61 24L58 15',r:1}],cells:[
 {d:o(23,77,11.5),c:D,s:D},{d:o(23,77,4.6),c:C,s:C},{d:o(82,77,11.5),c:D,s:D},{d:o(82,77,4.6),c:C,s:C},
 {d:'M52.500 13C53.300 10.300 60 10 61.500 12C61.500 14.800 59.300 16.500 57 16.500C54.500 16.500 52.500 15.300 52.500 13z',c:C,s:'-'},
 {d:'M3 50C8 44 16 43 24 43H43C41 51 40.500 59 42 66H67C68 54 65 41 61 28C63 23.500 70 23 73 26C77 40 82 49 90 57C87 62 79 59 74 64C71 67 70 71 70 76H37C36 68 31 64 23 64C16 64 12 67 10 71C4 68 2 58 3 50z',c:B,s:B},
 {d:'M38 69H70.500C70 72 70 74 70 77H38C38 74 38 72 38 69z',c:C,s:C},
 {d:'M68.500 71C70 63 76 60 82 60C89 60 95 64.500 96 72C92 67.500 88 66 82 66C76 66 72 67.500 68.500 71z',c:B,s:B},
 {d:'M8 42C6 36 11 33 18 33C24 33 27 35.500 32 36C38 36.500 45 36 49 39C52 42 50 46 46 46H13C10 46 8.500 44.500 8 42z',c:'#2c2a3a',s:'#2c2a3a'},
 {d:'M68 28C75 27 81 33 82.500 41C76 42 69 37 68 28z',c:Y,s:Y,on:1},{d:'M1.500 53C5 48.500 11 48.500 15 50C14 56 8 60 2 59.500C1 57 1 55 1.500 53z',c:Y,s:Y,on:1}]};}
const TILT={lily:20};
const pts=(d,r,raw)=>{const p=new SP(d),n=Math.max(60,Math.ceil(p.getTotalLength()/.7)),L=p.getTotalLength(),out=[],a=r*Math.PI/180,q=(x,y)=>({X:Math.round((50+(x-50)*Math.cos(a)-(y-50)*Math.sin(a))*K),Y:Math.round((50+(x-50)*Math.sin(a)+(y-50)*Math.cos(a))*K)});let acc=[];for(const s of p.getParts()){const m=Math.max(1,Math.ceil(s.length/.8));for(let i=0;i<=m;i++)acc.push(s.getPointAtLength(s.length*i/m));}for(const v of acc)out.push(q(v.x,v.y));return raw?out:C.Clipper.CleanPolygon(out,20);};
const off=(P,d,j=C.JoinType.jtRound,e=C.EndType.etClosedPolygon)=>{const c=new C.ClipperOffset(2,20);c.AddPaths(P,j,e);const r=[];c.Execute(r,d*K);return r;};
const op=(A,B,t)=>{const c=new C.Clipper();c.AddPaths(A,C.PolyType.ptSubject,true);if(B.length)c.AddPaths(B,C.PolyType.ptClip,true);const r=[];c.Execute(t,r,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero);return r;};
const U=(A,B)=>op(A,B,C.ClipType.ctUnion),D=(A,B)=>op(A,B,C.ClipType.ctDifference),S=P=>P.filter(p=>Math.abs(C.Clipper.Area(p))>2*K*K).map(p=>C.Clipper.CleanPolygon(p,30).map(v=>[+(v.X/K).toFixed(2),+(v.Y/K).toFixed(2)]));
const out={};
for(const[id,b]of Object.entries(DEF)){let ps=b.cells.map(c=>{let p=[pts(c.d,b.rot)];if(c.t){const a=TILT[id]*Math.PI/180;p=p.map(q=>q.map(v=>{const x=v.X-50*K,y=v.Y-82*K;return{X:Math.round(50*K+x*Math.cos(a)-y*Math.sin(a)),Y:Math.round(82*K+x*Math.sin(a)+y*Math.cos(a))};}));}return U(p,[]);});
  if(!b.bars.length){const q=ps.flat(2),mm=k=>[Math.min(...q.map(v=>v[k])),Math.max(...q.map(v=>v[k]))],[x0,x1]=mm('X'),[y0,y1]=mm('Y'),z=90*K/Math.max(x1-x0,y1-y0);ps=ps.map(P=>P.map(r=>r.map(v=>({X:Math.round(50*K+(v.X-(x0+x1)/2)*z),Y:Math.round(50*K+(v.Y-(y0+y1)/2)*z)}))));}
  const bars=b.bars.map(x=>off([pts(x.d,b.rot,1)],x.r+b.w*.6,C.JoinType.jtRound,C.EndType.etOpenRound)).reduce(U,[]);
  let all=[];for(const p of ps)all=U(all,p);const edge=U(off(all,b.w*1.25),bars);
  const cut=(g,keep)=>ps.map((p,i)=>{if(!keep(i))return[];if(b.cells[i].flat)return p;let q=p;for(let j=i+1;j<ps.length;j++)if(!b.cells[j].flat&&(keep(j)||b.cells[j].s===0))q=D(q,b.cells[j].c===null?off(ps[j],-.01):ps[j]);return D(off(q,-g/2),bars.length&&0?bars:[]);});
  const full=cut(b.w,()=>1),mini=cut(b.mg||2.6,i=>b.cells[i].s&&b.cells[i].s!=='-'&&!b.cells[i].flat);
  out[id]={metal:b.metal,...(b.coat?{coat:b.coat}:{}),edge:S(edge),line:S(full.reduce((a,p,i)=>b.cells[i].c===null||b.cells[i].flat?a:D(a,p),edge)),cells:b.cells.map((c,i)=>({c:c.c,...(c.on?{on:1}:{}),...(c.flat?{flat:1}:{}),p:c.c===null?[]:S(D(full[i],c.flat?ps.filter((_,j)=>j>i&&!b.cells[j].flat).reduce((a,p)=>U(a,off(p,b.w/2)),[]):[]))})).filter(c=>c.p.length),mini:[{c:b.edge,p:S(U(off(edge,id==='lily'?1.2:1.6),b.bk?b.bars.map(x=>off([pts(x.d,b.rot,1)],x.r*b.bk+2.2,C.JoinType.jtRound,C.EndType.etOpenRound)).reduce(U,[]):[]))},...(b.bars.length?[{c:b.bar||'#7a4029',p:S(b.bars.map(x=>off([pts(x.d,b.rot,1)],x.r*(b.bk||1)+.6,C.JoinType.jtRound,C.EndType.etOpenRound)).reduce(U,[]))}]:[]),...b.cells.map((c,i)=>({c:c.s,p:S(mini[i])})).filter(c=>c.p.length)]};}
// 小圖超出畫布的（外框會被切平）改用剛好放得下的正方形範圍
for(const b of Object.values(out)){const v=b.mini.flatMap(c=>c.p.flat()),x=v.map(q=>q[0]),y=v.map(q=>q[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);
  if(x0<1||y0<1||x1>99||y1>99){const n=Math.max(x1-x0,y1-y0)+1;b.vb=[(x0+x1-n)/2,(y0+y1-n)/2,n,n].map(q=>+q.toFixed(1)).join(' ');}}
fs.writeFileSync(require('path').join(__dirname,'../web/badge3d/pin-data.js'),'// 琺瑯徽章的形狀（由形狀切割產生，不要手改）：edge 金屬外框、cells 色塊、mini 暱稱旁的平面小圖\nexport const PINS='+JSON.stringify(out)+`;\nconst D=p=>p.map(r=>'M'+r.map(v=>v.join(' ')).join('L')+'z').join('');\nexport const pinSvg=(id,s)=>\`<svg viewBox="\${PINS[id].vb||'1 1 98 98'}" width="\${s}" height="\${s}" style="display:block">\${PINS[id].mini.map(c=>\`<path fill="\${c.c}" fill-rule="evenodd" d="\${D(c.p)}"/>\`).join('')}</svg>\`;\n`);
