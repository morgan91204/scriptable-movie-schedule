// 用法：node docs/proposals/2027-01-tools/build.mjs <輸出資料夾>。lil-gui、stats 用 three 套件附的，不用另外安裝
import esbuild from 'esbuild';import fs from 'node:fs';import path from 'node:path';
const D=import.meta.dirname,R=path.join(D,'../../..'),out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const at={name:'at',setup(b){b.onResolve({filter:/(^|\/)model\.js$/},a=>a.importer.endsWith('model-lab.js')?null:{path:path.join(D,'model-lab.js')});
  b.onResolve({filter:/BufferGeometryUtils\.js$/},()=>({path:path.join(R,'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js')}));}};
await esbuild.build({entryPoints:[path.join(D,'lab.js')],bundle:true,format:'esm',target:'safari16',minify:true,legalComments:'eof',nodePaths:[path.join(R,'node_modules')],plugins:[at],outfile:path.join(out,'lab.js')});
fs.copyFileSync(path.join(D,'index.html'),path.join(out,'index.html'));
