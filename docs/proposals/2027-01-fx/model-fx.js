// 代替 web/badge3d/model.js 給新徽章的 stage() 用：同一個舞台，畫到螢幕時左邊照原樣、右邊加效果。徽章的程式都不用改
import {maker as base,T} from '../../../web/badge3d/model.js';
import {EffectComposer,RenderPass,EffectPass,BloomEffect,ToneMappingEffect,ToneMappingMode,BlendFunction,HueSaturationEffect,BrightnessContrastEffect} from 'postprocessing';
export {T};
export const S={mode:'split',fx:'glow',cut:.5};
export function maker(cv,o={}){
  const v=base(cv,o),r=v.r,draw=r.render.bind(r),grow=r.setSize.bind(r);let on=false,W=0,H=0;const C={};
  // 光：只有比白色還亮的反光會暈開；色彩：飽和、對比各加一點
  const glow=()=>new BloomEffect({blendFunction:BlendFunction.ADD,luminanceThreshold:1.1,luminanceSmoothing:.6,intensity:.4,radius:.5,levels:5}),tone=()=>new ToneMappingEffect({mode:ToneMappingMode.NEUTRAL}),
    color=()=>[new HueSaturationEffect({saturation:.18}),new BrightnessContrastEffect({contrast:.1,brightness:.01})];
  const made=(k,s,cam)=>C[k]||(C[k]=(()=>{const c=new EffectComposer(r,{frameBufferType:T.HalfFloatType,multisampling:4});r.autoClear=true;c.addPass(new RenderPass(s,cam));
    c.addPass(new EffectPass(cam,...(k==='color'?[]:[glow()]),tone(),...(k==='glow'?[]:color())));c.setSize(W,H,false);return c;})());
  r.setSize=(w,h,st)=>{grow(w,h,st);if(on)return;W=w;H=h;on=true;for(const k in C)C[k].setSize(w,h,false);on=false;};
  r.render=(s,cam)=>{
    if(on||r.getRenderTarget()||s!==v.s||!W)return draw(s,cam); // 效果自己的步驟、拍反光環境時照原本的
    on=true;try{
      const fx=()=>{const c=made(S.fx,s,cam);r.autoClear=false;c.render(0);r.autoClear=true;};
      if(S.mode==='raw')draw(s,cam);else if(S.mode==='fx')fx();
      else{const x=Math.round(W*S.cut);r.setScissorTest(true);r.setScissor(0,0,x,H);draw(s,cam);r.setScissor(x,0,W-x,H);fx();r.setScissorTest(false);}
    }finally{on=false;}};
  return v;}
