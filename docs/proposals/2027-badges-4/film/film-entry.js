// 手機上做分享影片：一格一格畫好、編成 MP4，不傳到伺服器。這台裝置不能做就回 null
import {Muxer,ArrayBufferTarget} from 'mp4-muxer';
import './badge-film.js';
export async function video(S,T,step,stop=()=>false,force){if(typeof VideoEncoder>'u')return null;const W=1080,H=1920,F=30;let q=null;
  for(const codec of force?[force]:['avc1.640028','avc1.4d0028','avc1.420028']){const d={codec,width:W,height:H,bitrate:8e6,framerate:F};try{if((await VideoEncoder.isConfigSupported(d)).supported){q=d;break;}}catch{}}
  if(!q)return null;const m=new Muxer({target:new ArrayBufferTarget(),video:{codec:q.codec.startsWith('avc')?'avc':'vp9',width:W,height:H,frameRate:F},fastStart:'in-memory'});let bad=null;const e=new VideoEncoder({output:(a,b)=>m.addVideoChunk(a,b),error:x=>{bad=x;}});e.configure(q);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{alpha:false}),N=badgeFilm.len(T.id)*F;
  try{for(let i=0;i<N;i++){if(bad)throw bad;if(stop())return null;badgeFilm(S,x,i/F,T);const f=new VideoFrame(c,{timestamp:Math.round(i*1e6/F),duration:Math.round(1e6/F)});e.encode(f,{keyFrame:i%60===0});f.close();while(e.encodeQueueSize>6&&!bad)await new Promise(r=>setTimeout(r,4));if(i%3===0){step&&step(i/N);await new Promise(r=>setTimeout(r));}}
    await e.flush();if(bad)throw bad;m.finalize();step&&step(1);return new Blob([m.target.buffer],{type:'video/mp4'});}finally{try{e.close();}catch{}S.resume();}}
