// 徽章的分享影片：在手機上一格一格畫（不是錄螢幕，慢的手機也不會掉格），直接編成 MP4，不經過伺服器
import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
const W=1080,H=1920,FPS=30,FRONT=-.32,P=Math.PI*2,M=72;
export const SECONDS=12;
const c01=x=>x<0?0:x>1?1:x,io=x=>{x=c01(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},out=x=>1-Math.pow(1-c01(x),4),soft=x=>{x=c01(x);return x*x*(3-2*x);};
const FONT='"BadgeTC","Noto Sans TC","PingFang TC",sans-serif';
/** 珠子亮起的時間：第一顆本來就亮，其他的平均排在 1 秒前 */
const LITS=n=>n===3?[-.5,.5,1]:Array.from({length:n},(_,i)=>i?.3+.7*i/(n-1)-(n===2?.3:0):-.5),k0=2.95;
const SUB=.82;
/** 鏡頭：每段從哪裡到哪裡。對準的點由徽章自己給（S.focus），其他每個月都一樣 */
function shots(F){const h={x:F.heart.x*SUB,y:F.heart.y*SUB+.15};return[
  [0,{...F.dots,w:.66,px:.5,py:.36}],
  [2.85,{...F.dots,w:.6,px:.5,py:.36},soft],
  [3.95,{...h,w:.98,px:.5,py:.44}],
  [5.25,{...h,w:1.12,px:.5,py:.44},soft],
  [6.35,{x:0,y:0,w:2,px:.5,py:.45}],
  [6.65,{x:0,y:0,w:1.96,px:.5,py:.45},soft],
  [7.75,{...F.back,w:.98,px:.5,py:.45}],
  [8.9,{...F.back,w:.92,px:.5,py:.45},x=>x],
  [10,{x:0,y:0,w:2.3,px:.5,py:.345}],
  [12,{x:0,y:0,w:2.26,px:.5,py:.345},soft]];}
function camera(L,t){let i=1;while(i<L.length-1&&t>L[i][0])i++;const[a,p]=L[i-1],[b,q,e=io]=L[i],f=e(c01((t-a)/(b-a))),o={};for(const n in p)o[n]=n==='w'?p.w*Math.pow(q.w/p.w,f):p[n]+(q[n]-p[n])*f;return o;}
/** 字從一條看不見的線下面升上來 */
function rise(c,s,x,y,z,b,col,f){if(f<=0)return;c.save();c.beginPath();c.rect(0,y-z*1.02,W,z*1.3);c.clip();c.font=`${b} ${z}px ${FONT}`;c.fillStyle=col;c.fillText(s,x,y+(1-out(f))*z*1.3);c.restore();}
const fit=(c,s,b,z,w)=>{c.font=`${b} 100px ${FONT}`;return Math.min(z,w/c.measureText(s).width*100);};
/** 第 t 秒：珠子特寫（這幾部片）→ 線條、上色的特寫，底色跟著漫開 → 拉遠 → 翻到背面、靠近看刻字 → 轉回來，主題名 */
export function film(S,c,t,T){
  const C=camera(S.focus.L||(S.focus.L=shots(S.focus)),t),LIT=S.focus.lit||(S.focus.lit=LITS(S.focus.n||3)),bloom=S.focus.bloom||{x:S.focus.heart.x*SUB,y:S.focus.heart.y*SUB+.15,t:4.1},c0=T.tone||{night:'#0a1130',field:['#4a1d47']};
  c.fillStyle=c0.night;c.fillRect(0,0,W,H);
  // 底色：從上色的那一點往外漫，跟花瓣填色是同一個動作
  const x0=C.px*W+(bloom.x-C.x)/C.w*W,y0=C.py*H-(bloom.y-C.y)/C.w*W;
  c0.field.forEach((q,i)=>{const f=io((t-bloom.t-i*.28)/1.5);if(f<=0)return;c.fillStyle=q;if(f>=1)return c.fillRect(0,0,W,H);c.beginPath();c.arc(x0,y0,f*2100,0,P);c.fill();});
  const lit=LIT.map(a=>c01((t-a)/.4)),k=S.focus.time?S.focus.time(t):t<k0?0:.7+(t-k0)*1.05;
  const f1=io((t-6.65)/1.1),f2=io((t-8.9)/1.1),a=FRONT+(Math.PI+.32)*f1+(Math.PI-.32)*f2;
  c.drawImage(S.frame(k<(S.focus.end||4.2)?k:null,a,lit,C,W,H,t<6.3?0:(t-6.3)*.8),0,0);
  c.textBaseline='alphabetic';c.textAlign='left';
  const go=io((t-2.7)/.4);
  if(go<1){c.save();c.globalAlpha=1-go;    if(T.films){c.font=`600 ${fit(c,`${T.who}看了`,600,60,W-2*M)}px ${FONT}`;c.fillStyle='#c9d2f2';c.fillText(`${T.who}看了`,M,1010);
      T.films.forEach((s,i)=>rise(c,s,M,1160+i*142,fit(c,s,700,108,W-2*M),700,'#fff',(t-LIT[i])/.5));}
    else{c.fillStyle='#fff';c.font=`700 ${fit(c,T.who,700,180,W-2*M)}px ${FONT}`;c.fillText(T.who,M,1130);c.fillStyle='#c9d2f2';c.font=`600 ${fit(c,T.how,600,60,W-2*M)}px ${FONT}`;c.fillText(T.how,M,1230);}
    c.restore();}
  if(t>9.2){const z=fit(c,T.name,700,234,W-2*M);c.font=`700 ${z}px ${FONT}`;let x=M;const y=1350;[...T.name].forEach((s,i)=>{const w=c.measureText(s).width;rise(c,s,x,y,z,700,'#fff',(t-9.3-i*.08)/.6);c.font=`700 ${z}px ${FONT}`;x+=w;});
const f=(t-9.8)/.5;c.textAlign='left';rise(c,T.how,M,1428,fit(c,T.how,600,46,W-2*M),600,'#fff',f);rise(c,'片刻徽章',M,1496,42,700,'#fff',f);c.font=`700 42px ${FONT}`;const d=c.measureText('片刻徽章').width;rise(c,'movietimetw.com',M+d+18,1496,42,600,'#fff',f);}
}
/** 做成 MP4；step(0～1) 給進度條，stop() 回 true 就停。這台不能編 H.264 就回 null */
export async function video(S,T,step,stop=()=>false,force){
  if(typeof VideoEncoder==='undefined')return null;
  let cfg=null;for(const codec of force?[force]:['avc1.640028','avc1.4d0028','avc1.420028']){const c={codec,width:W,height:H,bitrate:8e6,framerate:FPS};try{if((await VideoEncoder.isConfigSupported(c)).supported){cfg=c;break;}}catch(_){}}
  if(!cfg)return null;
  const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:cfg.codec.startsWith('avc')?'avc':'vp9',width:W,height:H,frameRate:FPS},fastStart:'in-memory'});
  let bad=null;const enc=new VideoEncoder({output:(k,m)=>mux.addVideoChunk(k,m),error:e=>{bad=e;}});enc.configure(cfg);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{alpha:false}),N=SECONDS*FPS;
  try{for(let i=0;i<N;i++){if(bad)throw bad;if(stop())return null;film(S,x,i/FPS,T);const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:i%60===0});f.close();
      while(enc.encodeQueueSize>6&&!bad)await new Promise(r=>setTimeout(r,4));if(i%3===0){step&&step(i/N);await new Promise(r=>setTimeout(r));}}
    await enc.flush();if(bad)throw bad;mux.finalize();step&&step(1);return new Blob([mux.target.buffer],{type:'video/mp4'});}
  finally{try{enc.close();}catch(_){}S.resume();}
}
