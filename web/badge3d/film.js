// 徽章的分享影片：在手機上一格一格畫（不是錄螢幕，慢的手機也不會掉格），直接編成 MP4，不經過伺服器。
// 1080×1920、沒有聲音。光點亮起、帶出片名 → 拿到的動畫，底色從一點漫開 → 翻到背面看刻字 → 轉回來，主題名
import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
import {fonts} from './own.js';
const W=1080,H=1920,F=30,M=72,FRONT=-.32,TAU=Math.PI*2,c0={px:.5,py:.45};
const c01=x=>x<0?0:x>1?1:x,io=x=>{x=c01(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;},out=x=>1-Math.pow(1-c01(x),4),soft=x=>{x=c01(x);return x*x*(3-2*x);};
/** 每一枚：field 漫開的底色、fx [從哪一點 x, y, 第幾秒]、spread 漫多久、add 比 12 秒多幾秒、turn 翻到背面、翻回來的時間、go 片名淡掉的時間、at 影片第 t 秒是動畫的第幾秒、shots 鏡頭 */
const FILM={
  ama:{field:'#5b1f2b',spread:1.5,add:0,turn:[6.65,8.9],go:2.7,fx:F=>[F.bloom.x,F.bloom.y,F.bloom.t],at:(t,F)=>F.time(t),shots:F=>F.L},
  hist:{field:'#4a1d47',spread:1.6,add:2,turn:[6.75,9.1],go:2.35,fx:()=>[-.35,.42,5.6],at:t=>t<2.45?0:.7+(t-2.45)*1.04,shots:F=>[
    [0,{...F.dots,w:.62,px:.5,py:.36}],[2.5,{...F.dots,w:.56,px:.5,py:.36},soft],
    [3.3,{x:.12,y:-.62,w:1.6,px:.5,py:.44}],[5,{x:-.18,y:.42,w:1.75,...c0},soft],[6.9,{x:-.12,y:.3,w:2,...c0},soft],[8.3,{x:0,y:0,w:2.6,...c0},soft],
    [8.75,{x:0,y:0,w:2.34,...c0},soft],[9.2,{x:0,y:0,w:2.3,...c0},soft],[9.85,{...F.back,w:1.6,...c0}],[11.1,{...F.back,w:1.53,...c0},x=>x],
    [12.2,{x:0,y:0,w:2.7,px:.5,py:.345}],[14,{x:0,y:0,w:2.64,px:.5,py:.345},soft]]},
};
const NIGHT='#0a1130',FONT='"Noto Sans TC","PingFang TC",sans-serif';
const camera=(L,t)=>{let i=1;while(i<L.length-1&&t>L[i][0])i++;const[a,p]=L[i-1],[b,q,e=io]=L[i],f=e(c01((t-a)/(b-a))),o={};for(const n in p)o[n]=n==='w'?p.w*Math.pow(q.w/p.w,f):p[n]+(q[n]-p[n])*f;return o;};
/** 字從一條看不見的線下面升上來 */
const rise=(c,s,x,y,z,b,col,f)=>{if(f<=0)return;c.save();c.beginPath();c.rect(0,y-z*1.02,W,z*1.3);c.clip();c.font=`${b} ${z}px ${FONT}`;c.fillStyle=col;c.fillText(s,x,y+(1-out(f))*z*1.3);c.restore();};
const fit=(c,s,b,z,w)=>{c.font=`${b} 100px ${FONT}`;return Math.min(z,w/c.measureText(s).width*100);};
export const seconds=id=>12+FILM[id].add;
/** 第 t 秒。S = own.js 的 film；films = 片名（沒有就不放） */
export function film(S,c,t,films){
  const V=FILM[S.id],T=S.text,L=S.L||(S.L=V.shots(S.focus)),C=camera(L,t),e=t-V.add,n=S.id==='hist'?3:2,gap=n>2?.6:.95,k=V.at(t,S.focus),fx=V.fx(S.focus);
  c.fillStyle=NIGHT;c.fillRect(0,0,W,H);
  const f=io((t-fx[2])/V.spread);if(f>0){c.fillStyle=V.field;if(f>=1)c.fillRect(0,0,W,H);else{c.beginPath();c.arc(C.px*W+(fx[0]-C.x)/C.w*W,C.py*H-(fx[1]-C.y)/C.w*W,f*2300,0,TAU);c.fill();}}
  const a=FRONT+(Math.PI-FRONT)*io((e-V.turn[0])/1.1)+(Math.PI+FRONT)*io((e-V.turn[1])/1.1),lit=Array.from({length:n},(_,i)=>c01((t-.35-i*gap)/.4));
  c.drawImage(S.frame(k<S.END?k:null,a,lit,C,W,H,Math.max(0,e-6.4)*.8),0,0);
  c.textBaseline='alphabetic';c.textAlign='left';
  const go=io((t-V.go)/.4);
  if(go<1&&(T.who||films)){c.save();c.globalAlpha=1-go;
    if(films){const s=(T.who||'我')+'看了',z=Math.min(...films.map(x=>fit(c,x,700,150,W-2*M)));c.font=`600 ${fit(c,s,600,60,W-2*M)}px ${FONT}`;c.fillStyle='#c9d2f2';c.fillText(s,M,1010);films.forEach((x,i)=>rise(c,x,M,1160+i*z*1.28,z,700,'#fff',(t-.35-i*gap)/.5));}
    else{c.fillStyle='#fff';c.font=`700 ${fit(c,T.who,700,180,W-2*M)}px ${FONT}`;c.fillText(T.who,M,1130);c.fillStyle='#c9d2f2';c.font=`600 ${fit(c,T.how,600,60,W-2*M)}px ${FONT}`;c.fillText(T.how,M,1230);}
    c.restore();}
  if(e>9.4){const z=fit(c,T.name,700,234,W-2*M);let x=M;[...T.name].forEach((s,i)=>{c.font=`700 ${z}px ${FONT}`;const w=c.measureText(s).width;rise(c,s,x,1340,z,700,'#fff',(e-9.5-i*.07)/.6);x+=w;});
    const g=(e-10)/.5;rise(c,T.how,M,1420,46,600,'#fff',g);rise(c,'片刻徽章',M,1488,42,700,'#fff',g);c.font=`700 42px ${FONT}`;rise(c,'movietimetw.com',M+c.measureText('片刻徽章').width+18,1488,42,600,'#fff',g);}
}
let cfg;
/** 這台裝置能不能做（要能編 H.264，IG、Threads、LINE 才收）；force 只有測試用 */
export async function canVideo(force){
  if(cfg!==undefined&&!force)return cfg;let r=null;
  if(typeof VideoEncoder!=='undefined'&&typeof VideoFrame!=='undefined')for(const codec of force?[force]:['avc1.640028','avc1.4d0028','avc1.420028']){const d={codec,width:W,height:H,bitrate:8e6,framerate:F};try{if((await VideoEncoder.isConfigSupported(d)).supported){r=d;break;}}catch(_){}}
  if(!force)cfg=r;return r;
}
/** 做成 MP4；step(0～1) 給進度條，stop() 回 true 就停（回 null） */
export async function video(S,films,step,stop=()=>false,force){
  const d=await canVideo(force);if(!d)return null;
  await fonts(S.id,S.text,(films||[]).join('')+'我看了片刻徽章movietimetw.com');
  const m=new Muxer({target:new ArrayBufferTarget(),video:{codec:d.codec.startsWith('avc')?'avc':'vp9',width:W,height:H,frameRate:F},fastStart:'in-memory'});
  let bad=null;const e=new VideoEncoder({output:(a,b)=>m.addVideoChunk(a,b),error:x=>{bad=x;}});e.configure(d);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{alpha:false}),N=seconds(S.id)*F;
  try{for(let i=0;i<N;i++){if(bad)throw bad;if(stop())return null;film(S,x,i/F,films);const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/F),duration:Math.round(1e6/F)});e.encode(f,{keyFrame:i%60===0});f.close();
      while(e.encodeQueueSize>6&&!bad)await new Promise(r=>setTimeout(r,4));if(i%3===0){step&&step(i/N);await new Promise(r=>setTimeout(r));}}
    await e.flush();if(bad)throw bad;m.finalize();step&&step(1);return new Blob([m.target.buffer],{type:'video/mp4'});}
  finally{try{e.close();}catch(_){}S.resume();}
}
