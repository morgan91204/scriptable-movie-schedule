// 旗子徽章的分享影片（12 秒、1080×1920）。跟 1、2 月同一套字和節奏，鏡頭改成跟著旗桿往上、再跟著旗子往右展開。彩虹旗換 T 就能用
window.flagFilm=(()=>{
const W=1080,H=1920,P=Math.PI*2,M=72,FRONT=-.32;
const c01=x=>x<0?0:x>1?1:x,io=x=>{x=c01(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},out=x=>1-Math.pow(1-c01(x),4),soft=x=>{x=c01(x);return x*x*(3-2*x);};
const FONT='"BadgeTC","Noto Sans TC","PingFang TC",sans-serif';
const shots=(F,T)=>[
 [0,{...F.dots,w:.62,px:.5,py:.36}],
 [2.5,{...F.dots,w:.56,px:.5,py:.36},soft],
 [3.7,{x:0,y:.12,w:1.7,px:.5,py:.44}],      // 跟著旗桿往上
 [5.3,{x:0,y:.04,w:2.3,px:.5,py:.45},soft],  // 跟著旗子往右展開
 [6.5,{x:0,y:0,w:2.34,px:.5,py:.45},soft],
 [6.75,{x:0,y:0,w:2.32,px:.5,py:.45},soft],
 [7.2,{x:0,y:0,w:2.3,px:.5,py:.45},soft],
 [7.85,{...F.back,w:T.bw||1.24,px:.5,py:.45}],
 [9.1,{...F.back,w:(T.bw||1.24)-.07,px:.5,py:.45},x=>x],
 [10.2,{x:0,y:0,w:2.34,px:.5,py:.345}],
 [12,{x:0,y:0,w:2.28,px:.5,py:.345},soft]];
const camera=(L,t)=>{let i=1;while(i<L.length-1&&t>L[i][0])i++;const[a,p]=L[i-1],[b,q,e=io]=L[i],f=e(c01((t-a)/(b-a))),o={};for(const n in p)o[n]=n==='w'?p.w*Math.pow(q.w/p.w,f):p[n]+(q[n]-p[n])*f;return o;};
const rise=(c,s,x,y,z,b,col,f)=>{if(f<=0)return;c.save();c.beginPath();c.rect(0,y-z*1.02,W,z*1.3);c.clip();c.font=`${b} ${z}px ${FONT}`;c.fillStyle=col;c.fillText(s,x,y+(1-out(f))*z*1.3);c.restore();};
const fit=(c,s,b,z,w)=>{c.font=`${b} 100px ${FONT}`;return Math.min(z,w/c.measureText(s).width*100);};
return(S,c,t,T)=>{
 const C=camera(shots(S.focus,T),t),k=t<2.45?0:.7+(t-2.45)*.86;
 c.fillStyle=T.night;c.fillRect(0,0,W,H);
 // 底色從旗子展開的地方漫開，跟展開是同一個動作
 const f=io((t-3.6)/1.7);if(f>0){c.fillStyle=T.field;if(f>=1)c.fillRect(0,0,W,H);else{c.beginPath();c.arc(C.px*W+(-.1-C.x)/C.w*W,C.py*H-(-.1-C.y)/C.w*W,f*2200,0,P);c.fill();}}
 const f1=io((t-6.75)/1.1),f2=io((t-9.1)/1.1),a=FRONT+(Math.PI+.32)*f1+(Math.PI-.32)*f2;
 c.drawImage(S.frame(k<4.2?k:null,a,[c01((t-.35)/.4)],C,W,H,t<6.4?0:(t-6.4)*.8),0,0);
 c.textBaseline='alphabetic';c.textAlign='left';
 const go=io((t-2.35)/.4);
 if(go<1){c.save();c.globalAlpha=1-go;c.font=`600 ${fit(c,T.who+'看了',600,60,W-2*M)}px ${FONT}`;c.fillStyle='#c9d2f2';c.fillText(T.who+'看了',M,1010);rise(c,T.film,M,1160,fit(c,T.film,700,150,W-2*M),700,'#fff',(t-.35)/.5);c.restore();}
 if(t>9.4){const z=fit(c,T.name,700,234,W-2*M);let x=M;[...T.name].forEach((s,i)=>{c.font=`700 ${z}px ${FONT}`;const w=c.measureText(s).width;rise(c,s,x,1340,z,700,'#fff',(t-9.5-i*.07)/.6);x+=w;});
  const g=(t-10)/.5;rise(c,T.how,M,1420,46,600,'#fff',g);rise(c,'片刻徽章',M,1488,42,700,'#fff',g);c.font=`700 42px ${FONT}`;rise(c,'movietimetw.com',M+c.measureText('片刻徽章').width+18,1488,42,600,'#fff',g);}
};})();
