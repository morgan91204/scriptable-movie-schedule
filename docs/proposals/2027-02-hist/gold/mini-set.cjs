// 暱稱旁小圖的候選（形狀自己畫）。node mini-set.cjs → ../mini-set.json
const fs=require('fs');const s=fs.readFileSync(__dirname+'/lily-cut2.cjs','utf8');
const {blade}=new Function(s.slice(s.indexOf('const lerp='),s.indexOf('const fine='))+';return{blade};')();
const LN='#8a5a0a',G='#2f8f5f',G2='#247a50',Y='#ffc21f',BR='#a8321c';
const P=l=>'M'+l.map(v=>v.map(n=>n.toFixed(1)).join(' ')).join('L')+'z';
const tf=(x,y,k,r=0)=>{const a=r*Math.PI/180;return([u,v])=>{u-=50;v-=50;return[x+k*(u*Math.cos(a)-v*Math.sin(a)),y+k*(u*Math.sin(a)+v*Math.cos(a))];};};
const bl=(m,W,o,T)=>P(blade(m.map(T),W*T.k,o).d);
const mk=(x,y,k,r)=>{const T=tf(x,y,k,r);T.k=k;return T;};
const PO={pk:.5,base:.3,tip:1.05};
function flower(T,an=Y,id){const O=[50,55],q=[],f=(m,W)=>q.push({d:bl([O,...m],W,PO,T),f:`url(#${id})`});
 f([[46,38],[46,18],[55,3]],13);f([[34,46],[18,26],[2,32]],10.5);f([[66,44],[82,24],[98,32]],10.5);
 f([[34,48],[8,52],[13,88]],11.5);f([[66,48],[94,52],[86,88]],11.5);f([[49,66],[50,82],[60,99]],12.5);
 const A=[[33,31,-35],[50,24,5],[67,31,40]];
 for(const[x,y]of A){const a=T(O),b=T([x,y]),m=T([(x+50)/2,(y+50)/2-2]);q.push({l:`M${a.map(n=>n.toFixed(1))}Q${m.map(n=>n.toFixed(1))} ${b.map(n=>n.toFixed(1))}`,s:'#d9b52a',w:2.6*T.k});}
 for(const[x,y,r]of A){const c=T([x,y]);q.push({e:[...c,6.4*T.k,4*T.k,r],f:an});}
 return{q,c:T(O),r:48*T.k};}
const leaf=(m,W=9,c=G)=>({d:P(blade(m,W,{pk:.45,base:.35,tip:1.1}).d),f:c});
const stem=(d,w=4)=>({l:d,s:G2,w,o:1});
const bud=(m,W,id)=>{const b=blade(m,W,{pk:.55,base:.35,tip:1});const v=b.vein(0,.25,.85);return[{d:P(b.d),f:`url(#${id})`},{l:'M'+v.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L'),s:LN,w:1.3}];};
let n=0;
function svg(items,g,vb='-3 -3 106 106'){const id=n;const all=items.flat();const under=all.map(i=>i.d?`<path d="${i.d}" stroke-width="6"/>`:i.o?`<path d="${i.l}" fill="none" stroke-width="${i.w+5}"/>`:'').join('');
 const top=all.map(i=>i.d?`<path d="${i.d}" fill="${i.f}" stroke="${LN}" stroke-width="2.2"/>`:i.e?`<ellipse cx="${i.e[0].toFixed(1)}" cy="${i.e[1].toFixed(1)}" rx="${i.e[2].toFixed(1)}" ry="${i.e[3].toFixed(1)}" transform="rotate(${i.e[4]} ${i.e[0].toFixed(1)} ${i.e[1].toFixed(1)})" fill="${i.f}" stroke="${LN}" stroke-width="1.7"/>`:`<path d="${i.l}" fill="none" stroke="${i.s}" stroke-width="${i.w.toFixed(1)}"/>`).join('');
 return`<svg viewBox="${vb}" width="100%" height="100%" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><defs>${g}</defs><g stroke="${LN}" fill="${LN}">${under}</g>${top}</svg>`;}
const rg=(id,F)=>`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${F.c[0].toFixed(1)}" cy="${F.c[1].toFixed(1)}" r="${F.r.toFixed(1)}"><stop offset=".1" stop-color="#b4cb3c"/><stop offset=".48" stop-color="#fff"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#dcdff0"/></radialGradient>`;
const lg=id=>`<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#a9c84a"/><stop offset=".6" stop-color="#fdfdf4"/></linearGradient>`;
const out=[];const add=(name,fn)=>{n++;out.push([name,fn('m'+n)]);};
add('1 花',id=>{const F=flower(mk(50,50,.98,0),Y,id);return svg([F.q],rg(id,F));});
add('2 花＋一片葉',id=>{const F=flower(mk(55,47,.88,0),Y,id);return svg([leaf([[52,56],[32,66],[14,78],[0,96]],11),F.q],rg(id,F));});
add('3 花＋兩片葉',id=>{const F=flower(mk(50,43,.86,0),Y,id);return svg([leaf([[50,60],[34,76],[18,90],[2,92]],11),leaf([[50,60],[66,76],[82,90],[98,92]],11),F.q],rg(id,F));});
add('4 花＋花苞',id=>{const F=flower(mk(57,57,.84,0),Y,id);return svg([stem('M40 78Q24 60 19 40'),leaf([[50,62],[34,84],[18,94],[2,90]],9),bud([[20,46],[15,34],[12,18],[18,0]],9.5,id+'b'),F.q],rg(id,F)+lg(id+'b'));});
add('5 三個花苞',id=>svg([stem('M50 100Q50 70 48 46',5),stem('M50 92Q34 76 22 54',4.5),stem('M50 92Q70 78 80 60',4.5),leaf([[50,96],[34,94],[16,90],[4,72]],9.5),leaf([[50,96],[66,96],[88,94],[98,78]],9.5),bud([[23,58],[16,44],[12,32],[14,16]],10,id+'b'),bud([[79,63],[85,50],[90,40],[90,26]],9,id+'b'),bud([[48,50],[44,34],[46,16],[52,0]],12.5,id+'b')],lg(id+'b'),'-5 -4 112 112'));
add('6 花＋一片葉（磚紅花蕊）',id=>{const F=flower(mk(55,47,.88,0),BR,id);return svg([leaf([[52,56],[32,66],[14,78],[0,96]],11),F.q],rg(id,F));});
fs.writeFileSync(__dirname+'/../mini-set.json',JSON.stringify(out));
