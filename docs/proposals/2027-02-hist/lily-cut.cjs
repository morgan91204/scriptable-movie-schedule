// 台灣百合的形狀 → 互不重疊的色塊、金屬線、外框（clipper）。node tools/lily-cut.cjs → tools/lily-data.js
const C=require('clipper-lib'),{svgPathProperties:SP}=require('svg-path-properties'),fs=require('fs'),K=1000;
const m=d=>d.replace(/([MCL])([^MCLzZ]*)/g,(_,a,n)=>a+n.trim().split(/[\s,]+/).map((v,i)=>i%2?v:+(100-v).toFixed(2)).join(' '));
const W='#fbfcff',W2='#e6ebfb',G='#23875f',Y='#ffc62e',P='#96397f';
const anther=([x,y,r],s=1)=>{const a=r*Math.PI/180,p=(u,v)=>`${(x+s*(u*Math.cos(a)-v*Math.sin(a))).toFixed(2)} ${(y+s*(u*Math.sin(a)+v*Math.cos(a))).toFixed(2)}`;return`M${p(0,-5.4)}C${p(3.9,-4.4)} ${p(3.9,4.4)} ${p(0,5.4)}C${p(-3.9,4.4)} ${p(-3.9,-4.4)} ${p(0,-5.4)}z`;};
const rod=([a,b],[x,y],w)=>{const L=Math.hypot(x-a,y-b),n=[-(y-b)/L*w,(x-a)/L*w];return`M${a+n[0]} ${b+n[1]}L${x+n[0]} ${y+n[1]}L${x-n[0]} ${y-n[1]}L${a-n[0]} ${b-n[1]}z`;};
const SIDE='M48 62C40 50 26 45 6 53C10 38 27 33 38 41C45 46 49 53 50 60z',UP='M50 56C35 50 27 34 27 15C41 21 50 36 50 56z';
const ST=[[39.5,30,-30],[50,24,0],[60.5,30,30]];
const OG='#1f8f66',OS=[[41,29.5,-32],[50,23.5,0],[59,29.5,32]],RB='M41 56C44 65 46.500 74 47.700 83L49 83C48 73 45.500 64 41 56z';
const DEF={
 // A 正面開的一朵：六片花被、三根花蕊、外側中肋一道紫紅、細長的葉
 a:{tilt:16,w:1.35,rim:2.6,cells:[
  {k:'green',u:['M47.6 80H52.4C53 92 52.6 104 51.5 116H47C48 104 48.300 92 47.600 80z','M49 113C33 109 17 96 8 77C20 92 35 101.500 50 105z','M50 110C66 104 79 93 86 78C76 89 63 98 50 102z','M50 99C39 95 29 85 24 71C32 82 41 89 50 92z'],c:G},
  {k:'p0',t:1,d:'M50 54C41 42 41 24 50 7C59 24 59 42 50 54z',c:W},
  {k:'p1',t:1,d:UP,c:W},{k:'p2',t:1,d:m(UP),c:W},{k:'p3',t:1,d:SIDE,c:W2},{k:'p4',t:1,d:m(SIDE),c:W2},
  ...ST.map(([x,y])=>({t:1,c:null,d:rod([50,56],[x,y],.8)})),
  ...ST.map((s,i)=>({k:'s'+i,t:1,on:1,c:Y,d:anther(s)})),
  {k:'p5',t:1,d:'M32 46C41 47 47 51.500 50 59C53 51.500 59 47 68 46C66 60 57.500 70 54.500 85H45.500C42.500 70 34 60 32 46z',c:W},
  {k:'rib',t:1,flat:1,d:'M50 63C51.900 70 52 78 51.300 84H48.700C48 78 48.100 70 50 63z',c:P}]},
 // C 使用者選的：舊的那朵（12/26 同意的花瓣、葉子、條紋），沒有外圈藍底
 c:{tilt:20,py:82,w:1.35,rim:0,close:0,fit:90,cells:[
  {k:'g1',d:'M47.300 80H52.700C53.500 88 53 95 52 102H47C48 95 48 88 47.300 80z',c:OG},
  {k:'g2',d:'M49.500 101C36 95 23 83 12 65C28 74 42 84 49.500 101z',c:OG},
  {k:'g3',d:'M50.500 97C62 93 75 85 87 71C71 76 57 83 50.500 97z',c:OG},
  {k:'p0',t:1,d:'M50 54C41 42 41 24 50 8C59 24 59 42 50 54z',c:W},
  {k:'p1',t:1,d:UP,c:W},{k:'p2',t:1,d:m(UP),c:W},{k:'p3',t:1,d:SIDE,c:'#edf1fb'},{k:'p4',t:1,d:m(SIDE),c:'#edf1fb'},
  ...[[41,31],[50,25],[59,31]].map(e=>({t:1,c:null,d:rod([50,56],e,.75)})),
  ...OS.map((q,i)=>({k:'s'+i,t:1,on:1,c:Y,d:anther(q,.924)})),
  {k:'p5',t:1,d:'M33 47C41 48 47 52 50 59C53 52 59 48 67 47C65 60 57 70 54 84H46C43 70 35 60 33 47z',c:W},
  {k:'rib',t:1,flat:1,d:RB,c:'#6a3a55'},{k:'rib2',t:1,flat:1,d:m(RB),c:'#6a3a55'}]},
 // B 側面的長喇叭
 b:{tilt:38,w:1.35,rim:2.6,cells:[
  {k:'green',u:['M47.300 92C48 100 45 108 34 118L38 121C49 112 53 101 52.700 92z','M44 113C32 113 18 107 6 95C20 102 34 105 46 106z','M43 114C56 115 70 111 82 101C68 107 56 108 46 107z'],c:G},
  {k:'p0',t:1,d:'M44 40C38 30 38 18 43 8C51 16 54 28 53 40z',c:W2},{k:'p1',t:1,d:'M56 40C56 28 60 17 69 11C72 23 68 34 60 42z',c:W2},
  ...[[43,16],[53,11],[62,18]].map(q=>({t:1,c:null,d:rod([50,46],q,.8)})),
  ...[[43,15,-14],[53,10,4],[62.5,17,22]].map((s,i)=>({k:'s'+i,t:1,on:1,c:Y,d:anther(s)})),
  {k:'p2',t:1,d:'M45 92C44 74 38 58 32 47C25 38 14 38 5 47C6 32 22 24 35 32C44 38 49 50 50 60V92z',c:W},
  {k:'p3',t:1,d:m('M45 92C44 74 38 58 32 47C25 38 14 38 5 47C6 32 22 24 35 32C44 38 49 50 50 60V92z'.replace('V92','L50 92')),c:W},
  {k:'p4',t:1,d:'M46 92C45.500 74 41 58 38 44C44 40 56 40 62 44C59 58 54.500 74 54 92z',c:W},
  {k:'rib',t:1,flat:1,d:'M50 46C52 60 52 78 51.200 90H48.800C48 78 48 60 50 46z',c:P}]}};
const pts=d=>{const p=new SP(d),out=[];for(const s of p.getParts()){const n=Math.max(1,Math.ceil(s.length/.8));for(let i=0;i<=n;i++){const v=s.getPointAtLength(s.length*i/n);out.push({X:Math.round(v.x*K),Y:Math.round(v.y*K)});}}return C.Clipper.CleanPolygon(out,20);};
const off=(P,d)=>{const c=new C.ClipperOffset(2,20);c.AddPaths(P,C.JoinType.jtRound,C.EndType.etClosedPolygon);const r=[];c.Execute(r,d*K);return r;};
const op=(A,B,t)=>{const c=new C.Clipper();c.AddPaths(A,C.PolyType.ptSubject,true);if(B.length)c.AddPaths(B,C.PolyType.ptClip,true);const r=[];c.Execute(t,r,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero);return r;};
const U=(A,B)=>op(A,B,C.ClipType.ctUnion),D=(A,B)=>op(A,B,C.ClipType.ctDifference);
const S=P=>P.filter(p=>Math.abs(C.Clipper.Area(p))>1.2*K*K).map(p=>C.Clipper.CleanPolygon(p,30).map(v=>[+(v.X/K).toFixed(2),+(v.Y/K).toFixed(2)]));
const orient=p=>{if(C.Clipper.Area(p)<0)p.reverse();return p;};
function build(b){
  const PY=b.py||84,a=b.tilt*Math.PI/180,rot=q=>q.map(v=>{const x=v.X-50*K,y=v.Y-PY*K;return{X:Math.round(50*K+x*Math.cos(a)-y*Math.sin(a)),Y:Math.round(PY*K+x*Math.sin(a)+y*Math.cos(a))};});
  let ps=b.cells.map(c=>{const l=(c.u||[c.d]).map(d=>orient(pts(d)));return U(c.t?l.map(rot):l,[]);});
  const T=(f)=>{ps=ps.map(P=>P.map(r=>r.map(f)));};
  const q=ps.flat(2),mm=k=>[Math.min(...q.map(v=>v[k])),Math.max(...q.map(v=>v[k]))],[x0,x1]=mm('X'),[y0,y1]=mm('Y'),z=(b.fit||84)*K/Math.max(x1-x0,y1-y0),mv=(x,y)=>[50+(x*K-(x0+x1)/2)*z/K,50+(y*K-(y0+y1)/2)*z/K];
  T(v=>({X:Math.round(50*K+(v.X-(x0+x1)/2)*z),Y:Math.round(50*K+(v.Y-(y0+y1)/2)*z)}));
  let all=[];for(const p of ps)all=U(all,p);
  const plate=off(off(all,b.rim+(b.close??2.6)),-(b.close??2.6)).filter(p=>C.Clipper.Area(p)>0); // 外形：往外長一圈、把太細的缺口補起來，不留洞
  const edge=off(plate,b.w*1.1),flower=off(all,b.w*.55);
  const isF=j=>b.cells[j].flat;
  const full=ps.map((p,i)=>{if(isF(i))return p;let r=p;for(let j=i+1;j<ps.length;j++)if(!isF(j))r=D(r,ps[j]);return off(r,-b.w/2);});
  const cells=b.cells.map((c,i)=>({k:c.k,c:c.c,...(c.on?{on:1}:{}),...(c.flat?{flat:1}:{}),p:c.c?S(full[i]):[]})).filter(c=>c.p.length);
  // 金屬線：外框一圈 ＋ 花的線（花的外形扣掉每一塊顏色）
  const rimLine=D(edge,plate),fl=full.reduce((s,p,i)=>b.cells[i].c&&!isF(i)?D(s,p):s,flower);
  const rp=(x,y)=>{const u=x-50,v=y-PY;return mv(50+u*Math.cos(a)-v*Math.sin(a),PY+u*Math.sin(a)+v*Math.cos(a)).map(n=>+n.toFixed(2));};
  return{edge:S(edge),line:S(U(rimLine,fl)),base:S(off(D(plate,flower),-.02)),cells,throat:rp(50,60),foot:mv(49.5,b.py?101:114).map(n=>+n.toFixed(2)),raw:{ps,all,b}};}
const out={};for(const k of['a','b','c']){const r=build(DEF[k]);delete r.raw;out[k]=r;}
// 暱稱旁的小圖：同一朵，葉子留兩片、線加粗、紫紋拿掉
const MB={...DEF.c,w:1.7,rim:1.5,close:0,fit:92,cells:DEF.c.cells.filter(c=>!/^rib/.test(c.k||'')&&c.c).map(c=>c.on?{...c,d:anther(OS[+c.k[1]],1.3)}:c)};
const mr=build(MB);out.mini=[{c:'#3a55c4',p:mr.edge},...mr.cells.map(c=>({c:/^g/.test(c.k)?'#2fae7f':c.on?Y:'#ffffff',p:c.p}))];
fs.writeFileSync(__dirname+'/lily-data.js','// 由 lily-cut.cjs 產生，不要手改\nexport const LILY='+JSON.stringify(out)+';\n');
const dd=p=>p.map(r=>'M'+r.map(v=>v.join(' ')).join('L')+'z').join('');
fs.writeFileSync(__dirname+'/../mini.js','window.LILY_MINI='+JSON.stringify(`<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${out.mini.map(c=>`<path fill="${c.c}" fill-rule="evenodd" d="${dd(c.p)}"/>`).join('')}</svg>`)+';\n');
for(const k of['a','b','c'])console.log(k,'cells',out[k].cells.map(c=>c.k+':'+c.p.length).join(' '),'edge',out[k].edge.length,'base',out[k].base.length,out[k].throat,out[k].foot);
const svg=o=>`<path fill="#c9d3f0" fill-rule="evenodd" d="${dd(o.edge)}"/><path fill="#22357f" fill-rule="evenodd" d="${dd(o.base)}"/>${o.cells.map(c=>`<path fill="${c.c}" fill-rule="evenodd" d="${dd(c.p)}"/>`).join('')}`;
fs.writeFileSync(__dirname+'/f/flat.html',`<body style="margin:0;background:#888;display:flex">${['c'].map(k=>`<svg viewBox="0 0 100 100" width=420>${svg(out[k])}</svg>`).join('')}<div style="background:#fff;padding:20px">${[18,36,150].map(s=>`<div style="width:${s}px;height:${s}px">${JSON.parse(fs.readFileSync(__dirname+'/../mini.js','utf8').slice(17,-2))}</div>`).join('')}</div><div style="background:#1c1c1e;padding:20px">${[18,36,150].map(s=>`<div style="width:${s}px;height:${s}px">${JSON.parse(fs.readFileSync(__dirname+'/../mini.js','utf8').slice(17,-2))}</div>`).join('')}</div>`);
