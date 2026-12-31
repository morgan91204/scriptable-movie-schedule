// 海灘開放日：一格海邊的小風景。天空最後面，一道浪、沙灘一層一層往前，木框牌子立在最前面，寫 JUNE 01
import clip from 'polygon-clipping';
import {T,soft,cell,raised,curve,each,enamel,frame,back,wire,even,round,mix,grow} from './kit.js';
import {EN} from './glyphs.js';
export const label='徽章：海邊的一面木框牌子，寫著 JUNE 01，後面是淺藍的天空和一道浪，沙灘上有一顆小貝殼';
export function make(t,m){const g=new T.Group(),W=.048,H=.85,add=(a,b)=>{const x=new T.Mesh(a,b);g.add(x);return x;},k=h=>()=>h;
  // 外形：上面兩角是大圓弧
  const O=even(round([[-H,-H],[H,-H],[H,H],[-H,H]],[.13,.13,.42,.42],22),.024),I=grow(O,-.020);
  const wave=x=>-.315+.045*Math.cos(x*4.1+.35),shore=x=>-.500+.042*Math.sin(x*4.1+2.55)+.012*x;
  const zSea=.018,zSand=.036;
  /** 從一條線往下、到另一條線為止的那一塊 */
  const band=(top,bot)=>{const n=90,X=j=>mix(-1,1,j/n),up=each(n+1,j=>[X(j),top(X(j))]),dn=each(n+1,j=>[X(n-j),bot(X(n-j))]),p=[...up,...dn],c=[...I,I[0]];return even(clip.intersection([c],[[...p,p[0]]])[0][0].slice(0,-1),.024);};
  const P={h:.020,r:.055,s:.045,lo:-.004};
  add(cell([band(()=>1,x=>wave(x)-.02)],k(0),{...P,h:.014}),enamel('#c3d6da',`diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.93,.93),smoothstep(.75,-.30,vP.y)*.55);`));
  const uD={value:0},uS={value:1},bind=q=>{const f=q.onBeforeCompile;q.onBeforeCompile=(o,r)=>{f(o,r);o.uniforms.uD=uD;o.uniforms.uS=uS;o.fragmentShader='uniform float uD,uS;\n'+o.fragmentShader;};return q;};
  const layer=(p,z,mat)=>{add(frame(p,k(z),-.03,.024),m.gold);add(cell([grow(p,-.019)],k(z),P),mat);};
  layer(band(wave,x=>shore(x)-.03),zSea,enamel('#7499ab',`float sh=-.500+.042*sin(vP.x*4.1+2.55)+.012*vP.x;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.94,.95),smoothstep(.052,.040,vP.y-sh)*.85);`));
  layer(band(shore,()=>-1),zSand,bind(enamel('#e3c98c',`vec2 gp=vP.xy*32.,gi=floor(gp);float gh=fract(sin(dot(gi,vec2(12.9898,78.233)))*43758.5453),gj=fract(gh*57.3);float gd=length(fract(gp)-vec2(.3+.4*gh,.3+.4*gj));diffuseColor.rgb*=1.-.16*step(.55,gj)*smoothstep(.17,.10,gd);float px=abs(abs(vP.x)-.455);diffuseColor.rgb*=1.-.30*smoothstep(.10,.03,px)*smoothstep(.055,.0,abs(vP.y+.640))*uS;`,{roughness:.5,clearcoat:.5})));
  // 拿到時的動畫：淹上沙灘又退掉的那一道浪，跟後面的海同一個顏色，接得起來
  const CUT=`{float py=vP.y+uD,ax=abs(vP.x);if(py>-.335+.045*cos(vP.x*4.1+.35)||py<-.812||ax>.812||(ax>.71&&py<-.71&&length(vec2(ax-.71,py+.71))>.105))discard;}`; // 只留水面線以下、邊框以內
  const tide=new T.Group();{const n0=g.children.length,p=band(x=>shore(x)+.62,x=>shore(x)-.03);add(frame(p,k(.085),.06,.018),bind(enamel('#f3fafa',CUT,{roughness:.4})));add(cell([grow(p,-.012)],k(.083),{...P,h:.012}),bind(enamel('#7499ab',CUT+`float sh=-.500+.042*sin(vP.x*4.1+2.55)+.012*vP.x;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.99,.99),smoothstep(.085,.065,vP.y-sh)*.95);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.94,.95),.45*smoothstep(.02,.0,abs(vP.y-sh-.17-.012*sin(vP.x*9.))));`)));g.children.slice(n0).forEach(x=>tide.add(x));tide.visible=false;g.add(tide);}
  const w0=g.children.length;
  // 木樁和木框
  const grain=(a,b)=>`float gx=${a}+.010*sin(${b}*9.+${a}*20.);diffuseColor.rgb*=1.-.20*smoothstep(.55,.95,abs(fract(gx*24.)-.5)*2.);`;
  for(const x of[-.455,.455]){const p=even(round([[x-.062,-.640],[x+.062,-.640],[x+.062,-.165],[x-.062,-.165]],[.02,.02,0,0],5),.02);add(frame(p,k(.056),0,.018),m.gold);add(cell([grow(p,-.014)],k(.056),{h:.016,r:.035,s:.04,lo:-.004}),enamel('#8b6d50',grain('vP.x','vP.y')+`diffuseColor.rgb*=mix(1.,.62,smoothstep(-.31,-.22,vP.y));`));}
  const bx=.655,y1=.585,y0=-.215,zb=.080,B=even(round([[-bx,y0],[bx,y0],[bx,y1],[-bx,y1]],.075,10),.022),In=grow(B,-.070);
  add(frame(B,k(zb),.02,.020),m.gold);
  add(cell([grow(B,-.015),In],k(zb),{h:.018,r:.030,s:.03,lo:-.004}),enamel('#8b6d50',grain('vP.y','vP.x')));
  add(cell([grow(In,-.004)],k(zb-.006),{h:.012,r:.05,s:.05,lo:-.002}),enamel('#fff8e4',`float ex=min(.585-abs(vP.x),min(.515-vP.y,vP.y+.145));diffuseColor.rgb*=mix(vec3(.90,.87,.80),vec3(1.),smoothstep(.0,.055,ex));`));
  add(wire(In,k(zb+.004),.0105,{closed:true}),m.gold);
  const ink=enamel('#3f535f'),text=(s,S,y,gap)=>{const w=[...s].reduce((a,c)=>a+EN[c].w*S+gap,-gap);let x=-w/2;for(const c of s){const q=EN[c];add(raised(q.r.map(r=>r.map(v=>[x+v[0]*S,y-.366*S+v[1]*S])),k(zb+.004),.014),ink);x+=q.w*S+gap;}};
  text('JUNE',.205,.374,.014);text('01',.43,.080,.006);
  const w1=g.children.length;
  // 沙上一顆小貝殼：寫的那一部片
  {const cx=.10,cy=-.735,r=.135,rot=-.25,zz=zSand+.018,q=(a,d)=>{const x=d*Math.sin(a),y=d*Math.cos(a);return[cx+x*Math.cos(rot)-y*Math.sin(rot),cy+y*Math.cos(rot)+x*Math.sin(rot)];},n=5,am=1.15;
    const fan=each(61,j=>{const a=mix(-am,am,j/60),f=(a+am)/(2*am)*n;return q(a,r*(1+.08*Math.abs(Math.sin(Math.PI*f))));}),sh=even(round([...fan.reverse(),q(-am,r*.42),q(-2.2,r*.30),q(2.2,r*.30),q(am,r*.42)],.010,3),.010);
    add(frame(sh,k(zz),.02,.016),m.gold);add(cell([grow(sh,-.013)],k(zz),{h:.026,r:.05,s:.018,lo:-.003}),enamel('#eba394'));
    for(let j=1;j<n;j++){const a=mix(-am,am,j/n);add(wire(each(12,i=>q(a*mix(.55,1,i/11),r*mix(.14,.92,i/11))),k(zz+.022),.0048,{tip:1}),m.gold);}}
  const w2=g.children.length,pack=(a,b,c)=>{const o=new T.Group(),q=new T.Group();g.children.slice(a,b).forEach(x=>q.add(x));q.position.set(-c[0],-c[1],-c[2]);o.position.set(...c);o.add(q);return o;};
  const shell=pack(w1,w2,[.10,-.70,.06]),board=pack(w0,w1,[0,-.64,.06]);g.add(board,shell);
  add(frame(O,k(.046),undefined,W),m.gold);g.add(back([O],m));
  return{g,uD,uS,tide,shell,board,rows:[['name',0,.330,.235,700,1.4],['who',0,.065,.165,700,1.42],['how',0,-.215,.108,700,1.3],['date',0,-.375,.098,700,1.3]],size:1.75};}
