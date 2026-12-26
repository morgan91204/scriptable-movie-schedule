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
// 速克達（側面，朝右）：頭燈、尾燈是兩個亮點
{const B='#2fb3a3',D='#28303f',C='#f6ecd2';
DEF.scooter={metal:'#e3e8f5',rot:-3,w:1.4,mg:2.2,edge:'#dcefe9',bar:'#1f8c80',bars:[{d:'M57 21L71 24',r:1.7},{d:'M57 21L56.950 21',r:2.6},{d:'M64 22L60 11',r:1.1}],cells:[
 {d:o(25,78,12.5),c:D,s:D},{d:o(25,78,5),c:C,s:C},{d:o(81,78,12.5),c:D,s:D},{d:o(81,78,5),c:C,s:C},
 {d:'M55.500 10C55.500 7.500 64 7 65 9.300C65 13 62.500 15 60.200 15C57.500 15 55.500 13 55.500 10z',c:C,s:'-'},
 {d:'M6 60C7 47 18 43 32 43H51C53 53 53 61 56 66H61C64 52 62 38 60 27C62 23 70 22 72 26C74 40 78 50 87 58C84 62 78 60 74 64C71 67 71 73 69 79H41C40 68 34 62 25 62C17 62 13 66 11 71C6 70 5.500 65 6 60z',c:B,s:B},
 {d:'M66 70C67 61 74 57 82 57C90 57 96 62 97 70C92 66 87 64.500 81 64.500C75 64.500 70 66.500 66 70z',c:B,s:B},
 {d:'M41 72H70.500C69.500 75 69.500 77 69 80H42C42 77 42 75 41 72z',c:C,s:C},
 {d:'M16 44C15 36 24 33 34 35C42 36.500 48 35 53 38C56 41 54 46 50 46H20C18 46 16.500 45.500 16 44z',c:'#7a4029',s:'#7a4029'},
 {d:o(72,31,5.4),c:'#ffc62e',s:'#ffc62e',on:1},{d:o(10.500,55,5.4),c:'#ffc62e',s:'#ffc62e',on:1}]};}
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
fs.writeFileSync(require('path').join(__dirname,'../web/badge3d/pin-data.js'),'// 琺瑯徽章的形狀（由形狀切割產生，不要手改）：edge 金屬外框、cells 色塊、mini 暱稱旁的平面小圖\nexport const PINS='+JSON.stringify(out)+`;\nconst D=p=>p.map(r=>'M'+r.map(v=>v.join(' ')).join('L')+'z').join('');\nexport const pinSvg=(id,s)=>\`<svg viewBox="1 1 98 98" width="\${s}" height="\${s}" style="display:block">\${PINS[id].mini.map(c=>\`<path fill="\${c.c}" fill-rule="evenodd" d="\${D(c.p)}"/>\`).join('')}</svg>\`;\n`);
