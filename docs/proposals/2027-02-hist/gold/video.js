// 徽章的分享影片：在手機上一格一格畫（不是錄螢幕，慢的手機也不會掉格），直接編成 MP4，不經過伺服器
import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
const W=1080,H=1920,FPS=30,FRONT=-.32,P=Math.PI*2;
export const SECONDS=10;
const c01=x=>x<0?0:x>1?1:x,io=x=>{x=c01(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;};
const FONT='"BadgeTC","Noto Sans TC","PingFang TC",sans-serif';
/** 第 t 秒的畫面：0–4.2 拿到的動畫 → 正面 → 5.2 翻到背面 → 停一下 → 8.2 轉回正面 */
export function film(S,ctx,t,T){
  const g=ctx.createRadialGradient(W/2,700,60,W/2,700,1250);g.addColorStop(0,'#1f3180');g.addColorStop(.55,'#101a4a');g.addColorStop(1,'#080d26');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const env=t<4.2?0:(t-4.2)*.8,cv=t<4.2?S.shot(t,0,1040,env):S.shot(null,FRONT+Math.PI*io((t-5)/1.2)+Math.PI*io((t-8)/1.2)+.32*io((t-5)/1.2)-.32*io((t-8)/1.2),1040,env);
  ctx.drawImage(cv,20,250,1040,1040);
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  ctx.fillStyle='#fff';ctx.font=`700 92px ${FONT}`;ctx.fillText(T.name,W/2,1410);
  ctx.fillStyle='#c9d2f2';ctx.font=`600 42px ${FONT}`;ctx.fillText(T.how,W/2,1484);
  ctx.fillStyle='#fff';ctx.font=`700 40px ${FONT}`;const a=ctx.measureText('片刻').width;ctx.font=`600 32px ${FONT}`;const b=ctx.measureText('movietimetw.com').width,x=(W-a-20-b)/2;
  ctx.textAlign='left';ctx.font=`700 40px ${FONT}`;ctx.fillText('片刻',x,1590);ctx.fillStyle='#c9d2f2';ctx.font=`600 32px ${FONT}`;ctx.fillText('movietimetw.com',x+a+20,1588);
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
