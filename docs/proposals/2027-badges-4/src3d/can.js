// 鳳梨到期日：鳳梨罐頭。跟其他枚不同，這一枚是真的圓柱（浮雕的罐頭一側轉，蓋子就會歪）：標籤先攤平畫好再捲到罐身上。主題、暱稱、片名、日期刻在罐底（像真的罐頭打在底部的到期日），紙標包一整圈。
// 銀色罐身、捲邊的蓋子、包在外面的深綠紙標（使用者定的，2026-12-31；自己畫的，不描電影的紀念商品）：兩側各一顆鳳梨，中間米白牌子寫 CANNED PINEAPPLE（到期日印在蓋子上），下緣三片鳳梨，最前面那片＝寫的那一部片
import {T,cell,raised,curve,each,enamel,frame,back,wire,even,round,patch,mix,clamp,grow,outward} from './kit.js';
import {G as GL} from './glyphs.js';
export const label='徽章：一個鳳梨罐頭。銀色罐身和壓紋的平蓋，深綠色的紙標上，左右各一顆鳳梨、下面三片鳳梨，中間寫著 CANNED PINEAPPLE；蓋子上噴印 EXP: 2027.05.01';
export function make(t,m){const g=new T.Group(),PI=Math.PI;let add=(a,b)=>{const x=new T.Mesh(a,b);g.add(x);return x;};
  const R=.625,DY=.175,zero=()=>0,at=(u,v)=>[u,v],zc=zero,nz=zero,up=h=>()=>h,flat=[];
  const add0=add;add=(a,b)=>{const x=add0(a,b);flat.push(x);return x;};
  const metal=new T.MeshPhysicalMaterial({color:'#e8e4dc',metalness:1,roughness:.27,envMapIntensity:1.25,side:T.DoubleSide}),lidM=new T.MeshPhysicalMaterial({color:'#e6e2da',metalness:.92,roughness:.32,envMapIntensity:1.2,side:T.DoubleSide}),side=new T.MeshPhysicalMaterial({color:'#e8e4dc',metalness:.45,roughness:.44,envMapIntensity:1.35,side:T.DoubleSide});
  const baseM=new T.MeshPhysicalMaterial({color:'#dedad2',metalness:.35,roughness:.5,envMapIntensity:1.1,emissive:'#dedad2',emissiveIntensity:.26,side:T.DoubleSide});
  const turn=(p,mat)=>add0(new T.LatheGeometry(p.map(q=>new T.Vector2(Math.max(q[0],1e-4),q[1])),160),mat);
  // 罐身：上下各一道凸線
  const bump=(y,c,w,h)=>{const d=Math.abs(y-c)/w;return d<1?h*.5*(1+Math.cos(PI*d)):0;};
  turn(each(121,i=>{const y=mix(-.628,.628,i/120);return[R+bump(y,-.560,.022,.014)+bump(y,.560,.022,.014),y];}),side);
  // 上下的捲邊：圓的管子
  const roll=(y,r=.030)=>turn(each(33,i=>{const a=i/32*2*PI;return[R+.004+r*Math.cos(a),y+r*1.05*Math.sin(a)];}),metal);roll(.630);roll(-.630);
  // 蓋子：要用開罐器的平蓋，沒有拉環（使用者定的，2026-12-31）。靠邊凹一圈，往內一階一階，中間一圈凸起的亮環，環裡面是霧面，噴印有效期限
  const st=(r,c,w)=>{const x=clamp((c+w/2-r)/w);return x*x*(3-2*x);},lid=r=>.598-.034*bump(r,.572,.040,1)-.012*st(r,.535,.030)+.020*st(r,.500,.026)-.018*st(r,.445,.026);
  const disc=(r0,r1,n,mat)=>turn(each(n+1,i=>{const r=mix(r0,r1,i/n);return[r,lid(r)];}),mat),matte=new T.MeshPhysicalMaterial({color:'#d9d5cc',metalness:.85,roughness:.52,envMapIntensity:1.2,side:T.DoubleSide});
  disc(.612,.430,160,lidM);disc(.430,0,40,matte);
  // 罐底：壓紋只留在靠邊，中間整片平的，留給刻字
  const base=r=>.598-.030*bump(r,.572,.040,1)+bump(r,.522,.020,.010);turn(each(141,i=>{const r=.612*(1-i/140);return[r,-base(r)];}),baseM);
  // 紙標：米白的紙上印顏色，包一整圈，後面留一道窄窄的接縫
  const U=R*3.12,LT=.505-DY,LB=-.505-DY,M=-.405,SH='',strip=(v0,v1,u=U)=>even([[-u,v1],[u,v1],[u,v0],[-u,v0]],.03);
  add(cell([strip(LB-.012,LT+.012,U+.006)],up(.003),{nz,h:.004,r:.02,s:.06}),enamel('#fff3d6','',{roughness:.5,clearcoat:.35,envMapIntensity:.4}));
  const green=enamel('#1b5a30',SH,{envMapIntensity:.6}),cre=enamel('#fff4d8',SH,{envMapIntensity:.72});
  add(cell([strip(LB+.006,LT-.004)],up(.010),{nz,h:.008,r:.03,s:.05}),green);
  const line=(v,h,w)=>add(wire(each(121,i=>[mix(-U,U,i/120),v]),up(h),w,{end:.04}),m.gold);line(LT+.004,.008,.011);line(LB-.004,.008,.011);line(LT-.040,.017,.0055);for(const q of[-1,1])add(wire(each(41,i=>[q*(U+.002),mix(LB-.016,LT+.016,i/40)]),up(.004),.010),m.gold);
  // 印在標上的東西：p 是紙標上的外形，h 疊多高
  const art=(p,mat,h,o={})=>{h-=.006;const q=p.map(r=>even(r,o.e||.02));add(cell(q,up(h),{nz,h:o.h??.016,r:o.r??.045,s:o.s||.035,lo:-.004}),mat);if(o.line!==0)for(const r of q)add(wire(r,up(h+.004),o.line||.0095,{closed:1}),m.gold);return q;};
  const ye=enamel('#ffc42a',`diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.70,.38),smoothstep(-.12,-.50,vP.y)*.75);`+SH),lf=[enamel('#58b368',SH),enamel('#2f9152',SH)];
  // 一顆鳳梨：葉子一片一片疊，後面的先放；d 是葉子整把往外斜多少
  const pine=(cx,cy,bx,by,d)=>{const H0=cy+by-.035,K=bx/.200;
    const leaf=(x,a,l,w,b)=>{const s=each(13,i=>{const f=i/12;return[f,a+b*f*f];}),c=[[x,H0]];for(let i=1;i<=12;i++){const an=s[i][1];c.push([c[i-1][0]+Math.sin(an)*l/12,c[i-1][1]+Math.cos(an)*l/12]);}const L=[],Q=[];c.forEach((p,i)=>{const f=i/12,W=w*(f<.35?mix(.72,1,f/.35):Math.pow(1-(f-.35)/.65,.8)),an=s[i][1];L.push([p[0]-Math.cos(an)*W,p[1]+Math.sin(an)*W]);if(i<12)Q.push([p[0]+Math.cos(an)*W,p[1]-Math.sin(an)*W]);});return[...L,...Q.reverse()];};
    [[-.085,-.62,.265,.034,-.75,1,.020],[.085,.62,.265,.034,.75,1,.020],[-.045,-.30,.320,.038,-.50,1,.024],[.045,.30,.320,.038,.50,1,.024],[0,0,.350,.040,.04,0,.028],[-.060,-.52,.200,.036,-.55,0,.033],[.060,.52,.200,.036,.55,0,.033],[-.012,-.10,.205,.038,-.18,0,.038]].forEach(([x,a,l,w,b,k,h])=>art([leaf(cx+x*K,a+d,l*K*1.06,w*K,b)],lf[k],h,{r:.03,s:.028,line:.0070}));
    const N=2.35,body=each(80,(i,f)=>{const a=f*2*PI,s=Math.sin(a),c=Math.cos(a);return[cx+bx*Math.sign(c)*Math.pow(Math.abs(c),2/N),cy+by*Math.sign(s)*Math.pow(Math.abs(s),2/N)];});
    art([body],ye,.042,{h:.034,r:.11,s:.03,line:.0100});
    const inB=(x,y)=>Math.pow(Math.abs((x-cx)/bx),N)+Math.pow(Math.abs((y-cy)/by),N)<.93;
    for(const s of[1,-1])for(let n=-4;n<=4;n++){const p=[];for(let i=0;i<=40;i++){const f=i/20-1,y=cy+by*f,x=cx+s*K*(f*.172+n*.100);if(inB(x,y))p.push([x,y]);}if(p.length>5){const d=v=>{const u=clamp(1-Math.sqrt(Math.max(0,1-Math.hypot((v[0]-cx)/bx,(v[1]-cy)/by)**2)));return .034*(1-u*u*u)+.038;};const q=even(p,.02,false),z=(X,Y)=>{let b=0,bd=9;q.forEach((v,i)=>{const e=(v[0]-X)**2+(v[1]-Y)**2;if(e<bd){bd=e;b=i;}});return d(q[b])+.001;};add(wire(q,z,.0055),m.gold);}}};
  pine(-.560,-.270,.158,.215,-.10);pine(.560,-.270,.158,.215,.10);
  // 中間的牌子
  const ink=enamel('#8c1f16',SH,{envMapIntensity:.22,clearcoat:.35}),oval=(rx,ry)=>each(110,(i,f)=>{const c=Math.cos(f*2*PI),s=Math.sin(f*2*PI),n=2/2.9;return[rx*Math.sign(c)*Math.pow(Math.abs(c),n),PY+ry*Math.sign(s)*Math.pow(Math.abs(s),n)];}),PY=.010;
  art([oval(.362,.212)],cre,.050,{h:.014,r:.04,s:.035,line:.0120});add(wire(even(oval(.335,.185),.02),up(.0585),.0048,{closed:1}),m.gold);
  const text=(tx,S,y)=>{const gap=S*.06,wd=c=>(c===' '?.26:GL[c].w)*S+gap,W=[...tx].reduce((a,c)=>a+wd(c),-gap);let x=-W/2;for(const c of tx){if(c!==' ')add(raised(GL[c].r.map(r=>r.map(v=>[x+v[0]*S,y-.367*S+v[1]*S])),up(.058),.007,nz,.003),ink);x+=wd(c);}};
  text('CANNED',.124,PY+.062);text('PINEAPPLE',.090,PY-.064);
  // 鳳梨片：中間有洞、外緣一瓣一瓣；兩片在後面，最前面那一片是寫的那部片
  const slice1=(sx,sy,sr,h,t)=>{const k=sr/.186,ring=(r,q0,n=11)=>each(110,(i,f)=>{const a=f*2*PI+t,q=r*(1-q0*Math.pow(Math.abs(Math.cos(a*n/2)),6));return[sx+q*Math.cos(a),sy+q*Math.sin(a)];});
    art([ring(sr,.075),ring(.058*k,0).reverse()],enamel('#ffd23d',SH+`{float d=distance(vP.xy,vec2(${sx.toFixed(4)},${sy.toFixed(4)}));diffuseColor.rgb*=mix(vec3(1.,.80,.50),vec3(1.),smoothstep(.045,.10,d));}`),h,{h:.020,r:.04,s:.025,line:.0105});
    art([ring(.058*k,0)],green,h-.022,{h:0,line:0,s:.02,r:.01});
    for(let i=0;i<11;i++){const a=(i+.5)*2*PI/11;add(wire(each(6,j=>{const q=mix(.090,.150,j/5)*k;return[sx+q*Math.cos(a),sy+q*Math.sin(a)];}),up(h+.0125),.005,{tip:1}),m.gold);}};
  slice1(-.245,-.472,.150,.034,.2);slice1(.245,-.472,.150,.034,.2);
  const sx=0,sy=-.468,s0=g.children.length;slice1(sx,sy,.182,.058,.2);const s1=g.children.length;
  // 捲到罐身上：攤平的 (u, v, 高度) → 圓柱
  for(const x of flat){const p=x.geometry.attributes.position,n=x.geometry.attributes.normal;for(let i=0;i<p.count;i++){const a=p.getX(i)/R,r=R+p.getZ(i),s=Math.sin(a),c=Math.cos(a),nx=n.getX(i),q=n.getZ(i);p.setXYZ(i,r*s,p.getY(i)+DY,r*c);n.setXYZ(i,nx*c+q*s,n.getY(i),q*c-nx*s);}}
  // 那一片鳳梨可以單獨縮放（拿到時的動畫）：以它在罐身上的位置為中心
  const slice=new T.Group(),sa=sx/R,sc=new T.Vector3((R+.04)*Math.sin(sa),sy+DY,(R+.04)*Math.cos(sa));{const L=g.children.slice(s0,s1),q=new T.Group();q.position.copy(sc).negate();L.forEach(x=>q.add(x));slice.add(q);slice.position.copy(sc);g.add(slice);}
  // 蓋子上噴印的有效期限：5×7 點字，像罐頭工廠噴的（使用者選的，2026-12-31）。只印 EXP，不印製造日期（5/1 以後才拿到的人會變成「過期後才製造」）
  {const DOT={E:'1f10101e10101f',X:'11110a040a1111',P:'1e11111e101010',':':'00040400040400','.':'00000000000404','0':'0e11111111110e','1':'040c040404040e','2':'0e11010204081f','5':'1f101e0101110e','7':'1f010204080808'},N=1024,p=.0122,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');x.fillStyle='#161b22';
    ['EXP:','2027.05.01'].forEach((t,l)=>{const w=(t.length*6-1)*p;[...t].forEach((ch,k)=>{for(let r=0;r<7;r++){const v=parseInt(DOT[ch].substr(r*2,2),16);for(let d=0;d<5;d++)if(v>>(4-d)&1){x.beginPath();x.arc((.5-w/2+(k*6+d+.5)*p)*N,(.5+(l*10+r-8)*p+Math.sin(k*2.1+l)*.0012)*N,p*.48*N,0,7);x.fill();}}});});
    const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;q.anisotropy=8;const o=add0(new T.CircleGeometry(.42,64),new T.MeshPhysicalMaterial({map:q,transparent:true,roughness:.6,envMapIntensity:.3,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-900})),u=o.geometry.attributes.uv,v=o.geometry.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,.5+v.getX(i),.5+v.getY(i));o.material.userData.lit=1;o.rotation.x=-PI/2;o.position.y=.590;}
  // 罐底的字：正面往上翻、看到罐底時，字是正的
  const wrap=x=>{x.geometry.dispose();const S=2.1,q=new T.CircleGeometry(.49,96),p=q.attributes.position,u=q.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,.5+p.getX(i)/S,.5+p.getY(i)/S);x.geometry=q;x.rotation.set(PI/2,0,0);x.position.set(0,-.5995,0);};
  // 罐頭往前傾，正面照到的光比較少：釉面和背面自己補一點亮度
  g.traverse(x=>{const q=x.material;if(q&&q!==metal&&q!==m.gold&&q!==lidM&&q!==baseM&&q!==matte&&!q.userData.lit){q.userData.lit=1;q.emissive=q.color.clone();q.emissiveIntensity=q===side?.20:.17;}});
  const G=new T.Group();g.rotation.y=.22;G.add(g); // 正面轉正一點，字才不會繞到側面
  return{g:G,inner:g,slice,wrap,rows:[['name',0,.175,.160,700,.80],['who',0,-.005,.130,700,.88],['how',0,-.170,.088,700,.78],['date',0,-.300,.080,700,.60]],ink:'#1c2530',lo:'#ffffff',size:1.72};}
