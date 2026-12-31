// 用法：node docs/proposals/2027-01-fx/build.mjs <postprocessing 套件的資料夾> <輸出資料夾>；套件沒有加進 package.json（還沒決定要用）
import esbuild from 'esbuild';import fs from 'node:fs';import path from 'node:path';
const D=import.meta.dirname,R=path.join(D,'../../..'),[pp,out]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
// 徽章原稿裡的舞台換成 model-fx.js；百合的形狀資料原稿沒存進來，用 lily-cut2.cjs 重新產生的這一份
const at={name:'at',setup(b){
  b.onResolve({filter:/badge3d\/model\.js$/},a=>a.importer.endsWith('model-fx.js')?null:{path:path.join(D,'model-fx.js')});
  b.onResolve({filter:/lily-data\.js$/},()=>({path:path.join(D,'lily-data.js')}));
  b.onResolve({filter:/BufferGeometryUtils\.js$/},()=>({path:path.join(R,'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js')}));}};
await esbuild.build({entryPoints:[path.join(D,'fx.js')],bundle:true,format:'esm',target:'safari16',minify:true,legalComments:'eof',loader:{'.svg':'text'},alias:{postprocessing:path.join(pp,'build/index.js')},nodePaths:[path.join(R,'node_modules')],plugins:[at],outfile:path.join(out,'fx.js')});
fs.copyFileSync(path.join(D,'index.html'),path.join(out,'index.html'));
