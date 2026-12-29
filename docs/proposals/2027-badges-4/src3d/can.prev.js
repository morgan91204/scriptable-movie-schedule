// 鳳梨到期日：鳳梨罐頭。金屬罐身、捲邊的蓋子、包在外面的紙標，標上有一顆鳳梨和一片鳳梨
import {T,cell,raised,curve,each,enamel,frame,back,wire,even,round,patch,mix,clamp,grow,outward} from './kit.js';
import {G as GL} from './glyphs.js';
export const label='徽章：一個鳳梨罐頭。金色罐身和拉環蓋，珊瑚紅的紙標上有一顆鳳梨和一片鳳梨，下面寫著 EXP MAY 01';
export function make(t,m){const g=new T.Group(),add=(a,b)=>{const x=new T.Mesh(a,b);g.add(x);return x;},PI=Math.PI;
  const R=.625,ry=.175,D=.185,yT=.655,yB=-.655,FL=.034,Rf=R+FL; // 罐身半徑、蓋子壓扁多少、鼓多高
  const zc=(x)=>D*Math.sqrt(Math.max(0,1-(x/(R+.001))**2)),nz=x=>.34*Math.sqrt(Math.max(.02,1-(x/(R+.09))**2));
  const at=(u,v)=>{const a=clamp(u/R,-1.54,1.54);return[R*Math.sin(a),v+ry*(1-Math.cos(a))];}; // 紙標上的位置 → 罐子上的位置（v 是正中間那條線的高度）
  // 外形：上下兩道捲邊比罐身寬一點
  const el=(r,k,y,a0,a1,n)=>each(n+1,i=>{const a=mix(a0,a1,i/n);return[r*Math.cos(a),y+k*Math.sin(a)];});
  const kf=ry*Rf/R,Ro=R+.020,ko=ry*Ro/R,out=even([...el(Ro,ko,yT,0,PI,60),...el(Ro,ko,yB,PI,2*PI,60)],.02);
  add(frame(out,()=>-.012,-.06,.03),m.gold);g.add(back([out],m));
  const metal=new T.MeshPhysicalMaterial({color:'#edc56c',metalness:1,roughness:.27,envMapIntensity:1.25,side:T.DoubleSide}),lidM=new T.MeshPhysicalMaterial({color:'#e9bd60',metalness:.85,roughness:.34,envMapIntensity:1.15,side:T.DoubleSide});
  // 罐身一圈一圈的面：prof(v) 是半徑多出來多少
  const band=(v0,v1,f,mat,n=30)=>add(patch(90,n,(i,j)=>{const a=(i-.5)*PI*.985,v=mix(v1,v0,j),q=f(j),r=R+q;return[r*Math.sin(a),v+ry*(1-Math.cos(a))-q*.25,D*Math.cos(a)*(1+q*2.2)+q*.9*Math.cos(a)-.004];}),mat);
  const c0=yT-ry,cb=yB-ry; // 正中間那條線上，上緣、下緣的高度
  band(cb-.004,c0,()=>0,metal,4);
  const roll=(v0,v1)=>band(v0,v1,j=>FL*Math.pow(Math.sin(PI*clamp(j,.0,1)),.55),metal,18);roll(c0-.070,c0+.004);roll(cb-.004,cb+.070);
  const bead=v=>band(v-.018,v+.018,j=>.014*Math.sin(PI*j),metal,12);const LT=c0-.150,LB=cb+.150;bead(c0-.100);bead(cb+.100);
  // 紙標：先一張米白的紙，再印上顏色；上下露出一點紙邊
  const U=R*1.36,strip=(v0,v1,u=U)=>[...each(41,i=>at(mix(-u,u,i/40),v1)),...each(41,i=>at(mix(u,-u,i/40),v0))];
  const STRIP=(a,b)=>even(strip(a,b),.013);
  const paper=enamel('#fff3d6','',{roughness:.5,clearcoat:.35,envMapIntensity:.4}),SH=`float sx=vP.x/${R.toFixed(3)};diffuseColor.rgb*=1.-.42*smoothstep(.55,1.02,abs(sx+.10))-.10*smoothstep(.2,.9,sx);`;
  const up=h=>x=>zc(x)+h;
  add(cell([STRIP(LB-.012,LT+.012)],up(.004),{nz,h:.004,r:.02,s:.05}),enamel('#fff3d6',SH,{roughness:.5,clearcoat:.35,envMapIntensity:.4}));
  const M=-.405,cor=enamel('#ee6a58',SH,{envMapIntensity:.42}),cre=enamel('#fff1cf',SH,{envMapIntensity:.42});
  add(cell([STRIP(M+.004,LT-.004)],up(.023),{nz,h:.008,r:.03,s:.045}),cor);add(cell([STRIP(LB+.006,M-.004)],up(.023),{nz,h:.008,r:.03,s:.045}),cre);
  add(wire(each(61,i=>at(mix(-U,U,i/60),M)),up(.027),.0125,{end:.04}),m.gold);
  for(const v of[LT+.004,LB-.004])add(wire(each(61,i=>at(mix(-U,U,i/60),v)),up(.014),.011,{end:.04}),m.gold);
  // 印在標上的東西：p 是紙標上的外形，h 疊多高
  const art=(p,mat,h,o={})=>{h+=.007;const q=p.map(r=>even(r,o.e||.02).map(v=>at(v[0],v[1])));add(cell(q,up(h),{nz:(x,y)=>nz(x),h:o.h??.016,r:o.r??.045,s:o.s||.035,lo:-.004}),mat);if(o.line!==0)for(const r of q)add(wire(r,up(h+.004),o.line||.0095,{closed:1}),m.gold);return q;};
  const ye=enamel('#ffc21f',`diffuseColor.rgb*=mix(vec3(1.),vec3(1.,.74,.42),smoothstep(-.02,-.36,vP.y)*.75);`+SH),lf=[enamel('#1f8a53',SH),enamel('#136a43',SH)];
  // 鳳梨：葉子一片一片疊，後面的先放
  const cx=-.155,cy=-.150,bx=.200,by=.232,H0=cy+by-.035;
  const leaf=(x,a,l,w,b)=>{/* 葉子：從底往外彎 */const s=each(13,(i)=>{const f=i/12,an=a+b*f*f;return[f,an];}),c=[[x,H0]];for(let i=1;i<=12;i++){const an=s[i][1];c.push([c[i-1][0]+Math.sin(an)*l/12,c[i-1][1]+Math.cos(an)*l/12]);}const L=[],Q=[];c.forEach((p,i)=>{const f=i/12,W=w*(f<.35?mix(.72,1,f/.35):Math.pow(1-(f-.35)/.65,.8)),an=s[i][1];L.push([p[0]-Math.cos(an)*W,p[1]+Math.sin(an)*W]);if(i<12)Q.push([p[0]+Math.cos(an)*W,p[1]-Math.sin(an)*W]);});return[...L,...Q.reverse()];};
  [[-.085,-.62,.265,.034,-.75,1,.020],[.085,.62,.265,.034,.75,1,.020],[-.045,-.30,.320,.038,-.50,1,.024],[.045,.30,.320,.038,.50,1,.024],[0,0,.335,.040,.04,0,.028],[-.060,-.52,.200,.036,-.55,0,.033],[.060,.52,.200,.036,.55,0,.033],[-.012,-.10,.205,.038,-.18,0,.038]].forEach(([x,a,l,w,b,k,h])=>art([leaf(cx+x,a,l,w,b)],lf[k],h,{r:.03,s:.03,line:.0085}));
  const bodyP=each(80,(i,f)=>{const a=f*2*PI,s=Math.sin(a),c=Math.cos(a),n=2.35;return[cx+bx*Math.sign(c)*Math.pow(Math.abs(c),2/n),cy+by*Math.sign(s)*Math.pow(Math.abs(s),2/n)];});
  art([bodyP],ye,.042,{h:.034,r:.11,s:.03,line:.0115});
  const inB=(x,y,k=.93)=>Math.pow(Math.abs((x-cx)/bx),2.35)+Math.pow(Math.abs((y-cy)/by),2.35)<k;
  for(const s of[1,-1])for(let n=-4;n<=4;n++){const p=[];for(let i=0;i<=40;i++){const f=i/20-1,y=cy+by*f,x=cx+s*(f*.172+n*.100-.03*(1-f*f)*0)+0;if(inB(x,y))p.push([x,y]);}if(p.length>5){const d=v=>{const u=clamp(1-Math.sqrt(Math.max(0,1-Math.hypot((v[0]-cx)/bx,(v[1]-cy)/by)**2)));return .034*(1-u*u*u)+.051;};const q=even(p,.02,false),w=q.map(v=>at(v[0],v[1])),z=(X,Y)=>{let b=0,bd=9;w.forEach((v,i)=>{const e=(v[0]-X)**2+(v[1]-Y)**2;if(e<bd){bd=e;b=i;}});return zc(X)+d(q[b])+.001;};add(wire(w,z,.0062),m.gold);}}
  // 一片鳳梨：中間有洞、外緣一瓣一瓣
  const sx=.235,sy=-.195,sr=.186,ring=(r,k,n=11)=>each(110,(i,f)=>{const a=f*2*PI+.2,q=r*(1-k*Math.pow(Math.abs(Math.cos(a*n/2)),6));return[sx+q*Math.cos(a),sy+q*Math.sin(a)];});
  art([ring(sr,.075),ring(.058,0).reverse()],enamel('#ffd23d',SH+`{float d=distance(vP.xy,vec2(${at(sx,sy).map(v=>v.toFixed(4)).join()}));diffuseColor.rgb*=mix(vec3(1.,.80,.50),vec3(1.),smoothstep(.045,.10,d));}`),.066,{h:.020,r:.04,s:.025,line:.0115});
  art([ring(.058,0)],cor,.040,{h:0,line:0,s:.02,r:.01});
  for(let i=0;i<11;i++){const a=(i+.5)*2*PI/11+.2-PI/11*0,p=each(6,j=>{const q=mix(.090,.150,j/5);return at(sx+q*Math.cos(a),sy+q*Math.sin(a));});add(wire(p,up(.0915),.0055,{tip:1}),m.gold);}
  // 到期日
  {const S=.198,tx='EXP MAY 01',gap=.010,wd=c=>(c===' '?.26:GL[c].w)*S+gap,W=[...tx].reduce((a,c)=>a+wd(c),-gap);let x=-W/2;const ink=enamel('#8c1f16',SH,{envMapIntensity:.22,clearcoat:.35}),mid=(M+LB)/2;for(const c of tx){if(c!==' ')add(raised(GL[c].r.map(r=>r.map(v=>at(x+v[0]*S,mid-.367*S+v[1]*S))),up(.026),.012,nz,.0035),ink);x+=wd(c);}}
  // 蓋子：捲邊、凹下去的面、兩圈壓紋、拉環
  const zl=y=>mix(D+.006,-.01,clamp((y-(yT-kf))/(2*kf))),pol=(r,a,h=0)=>{const x=Rf*r*Math.cos(a),y=yT+kf*r*Math.sin(a);return[x,y+h,zl(y)+h*.28];};
  const pr=r=>{const g=(c,w,h)=>{const d=Math.abs(r-c)/w;return d<1?h*.5*(1+Math.cos(PI*d)):0;};return -.040+.040*clamp((r-.875)/.05)**2+g(.955,.05,.020)+g(.76,.060,.013)+g(.62,.050,.009);};
  add(patch(140,110,(i,j)=>pol(j*1.0,i*2*PI,pr(j*1.0)),1),lidM);
  {/* 捲邊：一圈圓的管子 */const n=140,mm=12,p=(i,j)=>{const a=i*2*PI,b=j*2*PI,r=1-.018+.030*Math.cos(b);return pol(r,a,.006+.020*Math.sin(b));};add(patch(n,mm,p),metal);}
  const tab=(p,h,mat,line)=>{};
  {/* 拉環 */const q=(x,y)=>[x,yT+(y)*kf/Rf-.030],ov=(x0,rx,r2,n=60)=>each(n,(i,f)=>[x0+rx*Math.cos(f*2*PI),r2*Math.sin(f*2*PI)]);const rr=[-.0,.0],rO=.0;
    const T0=.02,o=even(round([[-.36+T0,-.09,.09],[-.10+T0,-.10,.05],[.12+T0,-.065,.05],[.12+T0,.065,.05],[-.10+T0,.10,.05],[-.36+T0,.09,.09]].map(v=>[v[0],v[1]*1.55,v[2]]),.09,8),.018).map(v=>q(...v)),hO=even(ov(-.205+T0,.085,.088,60),.012).map(v=>q(...v)).reverse(),z=(x,y)=>zl(y)+.022;
    const shade=new T.MeshPhysicalMaterial({color:'#6f4c12',metalness:.6,roughness:.6,envMapIntensity:.4});add(cell([even(o,.02).map(v=>[v[0]+.008,v[1]-.017]),hO.map(v=>[v[0]+.008,v[1]-.012])],(x,y)=>zl(y)+.006,{h:0,r:.01,s:.03}),shade);
    add(cell([o,hO],z,{h:.026,r:.026,s:.022,lo:-.006}),metal);
    const rv=each(30,(i,f)=>q(.075+T0+.034*Math.cos(f*2*PI),.050*Math.sin(f*2*PI)));add(cell([rv],(x,y)=>z(x,y)+.018,{h:.020,r:.03,s:.012}),metal);}
  return{g,rows:[['name',0,.235,.185,700,1.05],['who',0,.010,.150,700,1.10],['how',0,-.200,.090,700,1.0],['date',0,-.330,.082,700,1.0]],size:1.72};}
