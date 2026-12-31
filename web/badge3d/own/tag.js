// 綁在莖上的手寫吊牌：真花的徽章共用，背面的字寫在這裡
import {T} from '../model.js';
/** 手寫字：辰宇落雁體（字型裡叫 BadgeSign），沒有的字用芫荽補，都讀不到就用思源黑體。g 字距、j 歪斜的程度 */
const HAND={f:'"BadgeSign","Iansui","Noto Sans TC","PingFang TC",sans-serif',z:1.24,g:-.03,j:.9};
/** p：莖上綁繩子的點，n：那裡莖的半徑，d：往下多遠掛牌子。牌子的重心正在綁的地方下面 */
export function tag(g,add,p,n=.029,d=.12){const card=new T.Group(),loop=new T.Group(),CW=.94,CH=.66,w=CW/2,hh=CH/2,q=.05,HZ=p[2]-n-.018,CX=p[0],KY=p[1]-d,CY=KY-hh+.062,CZ=HZ-.006;g.add(card,loop);card.visible=loop.visible=false;const sh=new T.Shape();
  sh.moveTo(-w+q,-hh);sh.lineTo(w-q,-hh);sh.quadraticCurveTo(w,-hh,w,-hh+q);sh.lineTo(w,hh-q);sh.quadraticCurveTo(w,hh,w-q,hh);sh.lineTo(-w+q,hh);sh.quadraticCurveTo(-w,hh,-w,hh-q);sh.lineTo(-w,-hh+q);sh.quadraticCurveTo(-w,-hh,-w+q,-hh);const ho=new T.Path();ho.absarc(0,hh-.062,.022,0,Math.PI*2,true);sh.holes.push(ho);
  const paper=new T.MeshPhysicalMaterial({color:'#f3ead6',roughness:.92,envMapIntensity:.55}),cm=add(new T.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:2,curveSegments:24}),paper,card);cm.position.set(CX,CY,CZ);
  const line=new T.MeshPhysicalMaterial({color:'#b3a07a',roughness:.95,envMapIntensity:.4}),cord=(v,c=false)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(v.map(v=>new T.Vector3(...v)),c),40,.0065,8,c),line,card);
  // 繩子：在莖上繞兩圈、打一個結，兩股直直垂下來，穿過牌子的洞
  for(const y of[-.006,.008]){const m=add(new T.TorusGeometry(n+.005,.0065,8,32),line,loop);m.position.set(p[0],p[1]+y,p[2]);m.rotation.x=Math.PI/2+.06*Math.sign(y);}const K=add(new T.SphereGeometry(.0135,16,12),line,loop);K.position.set(CX,p[1]-.004,p[2]-n-.009);
  cord([[CX-.003,p[1]-.006,HZ+.004],[CX-.012,p[1]-d*.45,HZ+.004],[CX-.010,KY+.026,CZ+.022],[CX,KY-.006,CZ+.019],[CX,KY-.013,CZ+.006],[CX,KY-.006,CZ-.010],[CX+.010,KY+.026,CZ-.010],[CX+.012,p[1]-d*.45,HZ-.004],[CX+.003,p[1]-.006,HZ+.002]]);
  // 物理：牌子永遠往地面垂；轉動的時候慢半拍、往外甩一點，再晃幾下停住。被莖擋住的方向不會穿過去
  const P0=new T.Vector3(CX,p[1],p[2]-n-.008),dn=new T.Vector3(),iq=new T.Quaternion(),e=new T.Euler(),O=new T.Vector3();let x=0,z=0,vx=0,vz=0,la=null,lw=0;
  const hang=(tilt,a,dt=0)=>{card.visible=loop.visible=Math.cos(a)<0;dn.set(0,-1,0).applyQuaternion(iq.setFromEuler(e.set(tilt,a,0)).invert());const gx=Math.atan2(-dn.z,-dn.y),gz=Math.atan2(dn.x,-dn.y);
    if(dt>0&&la!==null){const w=(a-la)/dt,ac=T.MathUtils.clamp((w-lw)/dt,-70,70),n=Math.max(1,Math.ceil(dt*240)),h=dt/n;for(let i=0;i<n;i++){vx+=((gx-x)*62-vx*3.4+Math.min(w*w,80)*.22)*h;vz+=((gz-z)*62-vz*3.4+ac*.30)*h;x+=vx*h;z+=vz*h;if(x<0){x=0;vx=Math.abs(vx)*.25;}z=T.MathUtils.clamp(z,-.45,.45);}lw=w;}
    else{x=Math.max(0,gx);z=gz;vx=vz=lw=0;}la=a;card.quaternion.setFromEuler(e.set(x,0,z));card.position.copy(P0).sub(O.copy(P0).applyQuaternion(card.quaternion));};
  const WS=.94;
  /** 手寫字：一個字一個字寫，大小、角度、高低各差一點點（同樣的字每次都一樣） */
  const write=t=>{const M=1536,q=M/WS,c=document.createElement('canvas');c.width=c.height=M;const x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.fillStyle=x.strokeStyle='#000';
    const rn=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)-.5;},H=t.hand||HAND;
    const line=(s,y,z,w,k)=>{const cs=[...s],set=()=>{x.font=`400 ${z*q}px ${H.f}`;},alt=c=>c>'\u2e80'&&Math.abs(x.measureText(c).width/(z*q)-1)<.004,wd=()=>{set();return cs.map(c=>x.measureText(c).width*(alt(c)?.78:1)+H.g*z*q);};z*=H.z;let W=wd(),A=W.reduce((a,b)=>a+b,0);if(A>w*q){z*=w*q/A;W=wd();A=W.reduce((a,b)=>a+b,0);}
      x.save();x.translate(M/2,M/2-y*q);x.rotate(-.045);x.lineWidth=Math.max(.0055,k*z)*q;let X=-A/2;cs.forEach((c,i)=>{const u=c.codePointAt(0);x.save();x.translate(X+W[i]/2,rn(u,i)*.10*H.j*z*q);x.rotate(rn(i+3,u)*.13*H.j);const f=(1+rn(u+7,i)*.12*H.j)*(alt(c)?.78:1);x.scale(f,f);x.strokeText(c,0,0);x.fillText(c,0,0);x.restore();X+=W[i];});x.restore();};
    const two=(s,y,z,w,k,d)=>{const p=s.search(/[，、：\s]/),n=p>0?p+1:Math.ceil(s.length/2);line(s.slice(0,n).trim(),y,z,w,k);line(s.slice(n).trim(),y-d,z,w,k);};
    line(t.name,.150,.125,.78,.028);const wide=[...t.who].reduce((a,c)=>a+(c.charCodeAt(0)<256?.55:1),0);if(wide>8)two(t.who,.045,.082,.78,.028,.080);else line(t.who,.008,.150,.70,.030);
    line(t.how,-.130,.078,.84,.026);line(t.date.replaceAll('/',' . '),-.228,.070,.44,.026);
    const tx=new T.CanvasTexture(c);tx.anisotropy=8;const h=new T.Mesh(new T.PlaneGeometry(WS,WS),new T.MeshPhysicalMaterial({map:tx,color:'#fff',transparent:true,roughness:1,specularIntensity:0,envMapIntensity:.2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-40}));h.rotation.y=Math.PI;h.position.set(CX,CY,CZ-.0046);return h;};
  return{card,write,hang,rows:[['name',CX,CY+.15],['who',CX,CY],['how',CX,CY-.13],['date',CX,CY-.228]]};}
