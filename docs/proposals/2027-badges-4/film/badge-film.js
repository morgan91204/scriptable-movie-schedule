// 四枚徽章的分享影片（12 秒、1080×1920）。跟兩面旗同一套字和節奏；鏡頭、底色每枚不同，放在 FILM
window.badgeFilm=(()=>{
const W=1080,H=1920,P=Math.PI*2,M=72,FRONT=-.32;
const FILM={
 // s：動畫從第幾秒開始播（光點已經在開頭亮完）；mid：動作中的鏡頭；fx：底色從哪一點、什麼時候漫開
 ball:{night:'#0a1130',field:'#1f5e3d',mid:[[3.3,{x:.25,y:.15,w:2.9}],[4.5,{x:0,y:.05,w:1.95}],[5.6,{x:0,y:0,w:2.1}]],fx:[.1,.05,2.95],bw:1.86},
 can:{night:'#0a1130',field:'#4c1728',mid:[[3.3,{x:-.1,y:0,w:2.7}],[4.4,{x:0,y:0,w:2.35}],[5.6,{x:.1,y:-.05,w:2.0}]],fx:[0,0,3.9],bw:2.25,ew:2.6},
 sign:{night:'#0a1130',field:'#2f6b80',mid:[[3.0,{x:0,y:-.15,w:2.0}],[4.3,{x:.05,y:-.45,w:1.5}],[5.6,{x:0,y:0,w:2.15}]],fx:[0,-.45,3.5],bw:1.94},
 // d：比 12 秒多幾秒（開花到凋萎要慢慢來）
 rose:{night:'#0a1130',field:'#121315',d:2,mid:[[3.3,{x:.05,y:-.72,w:1.5}],[4.6,{x:0,y:.40,w:1.9}],[6.0,{x:0,y:.28,w:2.15}],[8.2,{x:0,y:0,w:2.55}]],fx:[0,.45,6.0],bw:1.55,ew:2.62},
 lily:{night:'#0a1130',field:'#4a1d47',d:2,mid:[[3.3,{x:.12,y:-.62,w:1.6}],[5.0,{x:-.18,y:.42,w:1.75}],[6.9,{x:-.12,y:.30,w:2.0}],[8.3,{x:0,y:0,w:2.6}]],fx:[-.35,.42,5.6],bw:1.6,ew:2.7},
 ribbon:{night:'#0a1130',field:'#0d3b2e',mid:[[3.3,{x:.2,y:-.55,w:1.7}],[4.6,{x:0,y:.35,w:1.8}],[6.1,{x:0,y:0,w:2.35}]],fx:[0,0,4.2],bw:1.42,ew:2.6}};
const c01=x=>x<0?0:x>1?1:x,io=x=>{x=c01(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},out=x=>1-Math.pow(1-c01(x),4),soft=x=>{x=c01(x);return x*x*(3-2*x);};
const FONT='"BadgeTC","Noto Sans TC","PingFang TC",sans-serif',c0={px:.5,py:.45};
const shots=(F,V)=>[
 [0,{...F.dots,w:.62,px:.5,py:.36}],[2.5,{...F.dots,w:.56,px:.5,py:.36},soft],
 ...V.mid.map(([t,p],i)=>[t,{...p,px:.5,py:i?.45:.44},i?soft:io]),
 [6.75+(V.d||0),{x:0,y:0,w:2.34,...c0},soft],[7.2+(V.d||0),{x:0,y:0,w:2.3,...c0},soft],[7.85+(V.d||0),{...F.back,w:V.bw,...c0}],[9.1+(V.d||0),{...F.back,w:V.bw-.07,...c0},x=>x],
 [10.2+(V.d||0),{x:0,y:0,w:V.ew||2.34,px:.5,py:.345}],[12+(V.d||0),{x:0,y:0,w:(V.ew||2.34)-.06,px:.5,py:.345},soft]];
const camera=(L,t)=>{let i=1;while(i<L.length-1&&t>L[i][0])i++;const[a,p]=L[i-1],[b,q,e=io]=L[i],f=e(c01((t-a)/(b-a))),o={};for(const n in p)o[n]=n==='w'?p.w*Math.pow(q.w/p.w,f):p[n]+(q[n]-p[n])*f;return o;};
const rise=(c,s,x,y,z,b,col,f)=>{if(f<=0)return;c.save();c.beginPath();c.rect(0,y-z*1.02,W,z*1.3);c.clip();c.font=`${b} ${z}px ${FONT}`;c.fillStyle=col;c.fillText(s,x,y+(1-out(f))*z*1.3);c.restore();};
const fit=(c,s,b,z,w)=>{c.font=`${b} 100px ${FONT}`;return Math.min(z,w/c.measureText(s).width*100);};
const film=(S,c,t,T)=>{
 const V=FILM[T.id],z0=t-(V.d||0),n=T.films?T.films.length:3,C=camera(shots(S.focus,V),t),k=t<2.45?0:.7+(t-2.45)*({ribbon:.92,rose:1.13,lily:1.04}[T.id]||.95);
 c.fillStyle=V.night;c.fillRect(0,0,W,H);
 const f=io((t-V.fx[2])/({ribbon:2.2,rose:2.4}[T.id]||1.6));if(f>0){c.fillStyle=V.field;if(f>=1)c.fillRect(0,0,W,H);else{c.beginPath();c.arc(C.px*W+(V.fx[0]-C.x)/C.w*W,C.py*H-(V.fx[1]-C.y)/C.w*W,f*2300,0,P);c.fill();}}
 // 6.75 翻到背面、9.1 翻回正面
 const f1=io((z0-6.75)/1.1),f2=io((z0-9.1)/1.1),B=S.ba+Math.PI,a=FRONT+(B-FRONT)*f1+(2*Math.PI+FRONT-B)*f2;
 const J=S.flips,g1=io((z0-6.75)/1.1),g2=io((z0-9.1)/1.35),pose=J?[J.front[0]+(J.base[0]-J.front[0])*g1+(J.front[0]-2*Math.PI-J.base[0])*g2,J.front[1]+(J.base[1]-J.front[1])*(g1-g2)]:a, // 罐頭：往上翻到罐底，再繼續翻過蓋子回到正面
  lit=Array.from({length:n},(_,i)=>c01((t-.35-i*(n>2?.6:.95))/.4));
 c.drawImage(S.frame(k<S.END?k:null,pose,lit,C,W,H,z0<6.4?0:(z0-6.4)*.8),0,0);
 c.textBaseline='alphabetic';c.textAlign='left';
 const go=io((t-2.35)/.4);
 if(go<1&&!T.films){c.save();c.globalAlpha=1-go;c.fillStyle='#fff';c.font=`700 ${fit(c,T.who,700,180,W-2*M)}px ${FONT}`;c.fillText(T.who,M,1130);c.fillStyle='#c9d2f2';c.font=`600 ${fit(c,T.how,600,60,W-2*M)}px ${FONT}`;c.fillText(T.how,M,1230);c.restore();}else if(go<1){const s=T.who+'看了';c.save();c.globalAlpha=1-go;c.font=`600 ${fit(c,s,600,60,W-2*M)}px ${FONT}`;c.fillStyle='#c9d2f2';c.fillText(s,M,1010);
  const z=Math.min(...T.films.map(x=>fit(c,x,700,150,W-2*M)));T.films.forEach((x,i)=>rise(c,x,M,1160+i*z*1.28,z,700,'#fff',(t-.35-i*(n>2?.6:.95))/.5));c.restore();}
 if(z0>9.4){const z=fit(c,T.name,700,234,W-2*M);let x=M;[...T.name].forEach((s,i)=>{c.font=`700 ${z}px ${FONT}`;const w=c.measureText(s).width;rise(c,s,x,1340,z,700,'#fff',(z0-9.5-i*.07)/.6);x+=w;});
  const g=(z0-10)/.5;rise(c,T.how,M,1420,46,600,'#fff',g);rise(c,'片刻徽章',M,1488,42,700,'#fff',g);c.font=`700 42px ${FONT}`;rise(c,'movietimetw.com',M+c.measureText('片刻徽章').width+18,1488,42,600,'#fff',g);}
};
film.len=id=>12+(FILM[id].d||0);return film;})();
