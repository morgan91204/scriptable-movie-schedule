// 琺瑯徽章的形狀產生程式（草稿）。需要 clipper-lib、svg-path-properties：在別的資料夾安裝後用 NODE_PATH 指過去再跑；寫出 web/badge3d/pin-data.js
// 形狀 → 切成互不重疊的色塊（後面的蓋住前面的），算出外框
const C=require('clipper-lib'),{svgPathProperties:SP}=require('svg-path-properties'),fs=require('fs'),K=1000;
const o=(x,y,r)=>`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
const at=(k,x,y)=>d=>d.replace(/([MCL])([^MCLzZ]*)/g,(_,a,n)=>a+n.trim().split(/[\s,]+/).map((v,i)=>+(v*k+(i%2?y:x)).toFixed(3)).join(' '));
const L=at(3.25,11,6);
const DEF={
 radio:{metal:'#efd9a4',rot:-6,w:1.5,bars:[{d:'M77 34L36 11',r:1.4},{d:'M36 11L35.9 10.95',r:3.7}],cells:[
  {d:'M18 34H82Q90 34 90 42V52H10V42Q10 34 18 34z',c:'#f7e6bb',s:'#eba92a'},
  {d:'M10 52H90V81Q90 89 82 89H18Q10 89 10 81z',c:'#a8431c',s:'#b4501f'},
  {d:'M58 37.500H62.500V52H58z',c:'#d8322a',s:'#b4501f'},
  {d:o(35,70.5,14),c:'#3a2019',s:0},{d:o(35,70.5,6),c:'#f7e6bb',s:'#eba92a'},
  {d:o(73,61.5,5.6),c:'#ffc62e',s:0,on:1},{d:o(73,79.5,5.6),c:'#ffc62e',s:0,on:1}]},
 lily:{metal:'#dbe2f7',rot:0,w:1.35,bars:[],cells:[
  {d:'M47.600 72H52.400C53.600 83 51.600 91 48.300 98L43.900 96C47.200 89 48.600 82 47.600 72z',c:'#22a06f',s:'#22a06f'},
  {d:'M49 92C54 78 67 73 81 75C76 88 63 95 49 92z',c:'#22a06f',s:'#22a06f'},
  {d:L('M12.500 14C15.200 9.400 21.800 8.200 23.900 14.600C20.300 12.700 17 13.700 13.700 17z'),c:'#9fb1f5',s:'#7d92ee'},
  {d:L('M11.500 14C8.800 9.400 2.200 8.200 .100 14.600C3.700 12.700 7 13.700 10.300 17z'),c:'#9fb1f5',s:'#7d92ee'},
  {d:L('M12 1.200C14.700 4 14.900 8.500 12 14C9.100 8.500 9.300 4 12 1.200z'),c:'#ffffff',s:'#5a72e4'},
  {d:L('M12 14.500C12.400 8 15.600 3.600 21.300 2.600C21.600 8.300 18 13 12 14.500z'),c:'#ffffff',s:'#5a72e4'},
  {d:L('M12 14.500C11.600 8 8.400 3.600 2.700 2.600C2.400 8.300 6 13 12 14.500z'),c:'#ffffff',s:'#5a72e4'},
  {d:L('M8.700 11.800C10.400 12 11.500 12.900 12 14.300C12.500 12.900 13.600 12 15.300 11.800C15.300 15.400 14.300 18.300 13.100 21L10.900 21C9.700 18.300 8.700 15.400 8.700 11.800z'),c:'#dfe6ff',s:'#5a72e4'},
  {d:o(33,26,3.7),c:'#ffc62e',s:'-',on:1},{d:o(50,21.5,3.7),c:'#ffc62e',s:'-',on:1},{d:o(67,26,3.7),c:'#ffc62e',s:'-',on:1}]}};
const pts=(d,r,raw)=>{const p=new SP(d),n=Math.max(60,Math.ceil(p.getTotalLength()/.7)),L=p.getTotalLength(),out=[],a=r*Math.PI/180,q=(x,y)=>({X:Math.round((50+(x-50)*Math.cos(a)-(y-50)*Math.sin(a))*K),Y:Math.round((50+(x-50)*Math.sin(a)+(y-50)*Math.cos(a))*K)});let acc=[];for(const s of p.getParts()){const m=Math.max(1,Math.ceil(s.length/.8));for(let i=0;i<=m;i++)acc.push(s.getPointAtLength(s.length*i/m));}for(const v of acc)out.push(q(v.x,v.y));return raw?out:C.Clipper.CleanPolygon(out,20);};
const off=(P,d,j=C.JoinType.jtRound,e=C.EndType.etClosedPolygon)=>{const c=new C.ClipperOffset(2,20);c.AddPaths(P,j,e);const r=[];c.Execute(r,d*K);return r;};
const op=(A,B,t)=>{const c=new C.Clipper();c.AddPaths(A,C.PolyType.ptSubject,true);if(B.length)c.AddPaths(B,C.PolyType.ptClip,true);const r=[];c.Execute(t,r,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero);return r;};
const U=(A,B)=>op(A,B,C.ClipType.ctUnion),D=(A,B)=>op(A,B,C.ClipType.ctDifference),S=P=>P.filter(p=>Math.abs(C.Clipper.Area(p))>2*K*K).map(p=>C.Clipper.CleanPolygon(p,30).map(v=>[+(v.X/K).toFixed(2),+(v.Y/K).toFixed(2)]));
const out={};
for(const[id,b]of Object.entries(DEF)){const ps=b.cells.map(c=>{let p=[pts(c.d,b.rot)];return U(p,[]);});
  const bars=b.bars.map(x=>off([pts(x.d,b.rot,1)],x.r+b.w*.6,C.JoinType.jtRound,C.EndType.etOpenRound)).reduce(U,[]);
  let all=[];for(const p of ps)all=U(all,p);const edge=U(off(all,b.w*1.25),bars);
  const cut=(g,keep)=>ps.map((p,i)=>{if(!keep(i))return[];let q=p;for(let j=i+1;j<ps.length;j++)if(keep(j)||b.cells[j].s===0)q=D(q,ps[j]);return D(off(q,-g/2),bars.length&&0?bars:[]);});
  const full=cut(b.w,()=>1),mini=cut(3.4,i=>b.cells[i].s&&b.cells[i].s!=='-');
  out[id]={metal:b.metal,edge:S(edge),line:S(full.reduce((a,p)=>D(a,p),edge)),cells:b.cells.map((c,i)=>({c:c.c,...(c.on?{on:1}:{}),p:S(full[i])})),mini:[...(b.bars.length?[{c:'#b4501f',p:S(b.bars.map(x=>off([pts(x.d,b.rot,1)],x.r+1.3,C.JoinType.jtRound,C.EndType.etOpenRound)).reduce(U,[]))}]:[]),...b.cells.map((c,i)=>({c:c.s,p:S(mini[i])})).filter(c=>c.p.length)]};}
fs.writeFileSync(require('path').join(__dirname,'../web/badge3d/pin-data.js'),'// 琺瑯徽章的形狀（由形狀切割產生，不要手改）：edge 金屬外框、cells 色塊、mini 暱稱旁的平面小圖\nexport const PINS='+JSON.stringify(out)+`;\nconst D=p=>p.map(r=>'M'+r.map(v=>v.join(' ')).join('L')+'z').join('');\nexport const pinSvg=(id,s)=>\`<svg viewBox="4 3 92 97" width="\${s}" height="\${s}" style="display:block">\${PINS[id].mini.map(c=>\`<path fill="\${c.c}" fill-rule="evenodd" d="\${D(c.p)}"/>\`).join('')}</svg>\`;\n`);
