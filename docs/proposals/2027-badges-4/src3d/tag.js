// 綁在莖上的手寫吊牌：真花的徽章共用，背面的字寫在這裡
import {T} from './kit.js';
import {HAND} from './ball.js';
export function tag(g,add,[CX,CY,CZ],knot){
  const card=new T.Group(),CW=.94,CH=.66;g.add(card);card.visible=false;const sh=new T.Shape(),w=CW/2,hh=CH/2,q=.05;
  sh.moveTo(-w+q,-hh);sh.lineTo(w-q,-hh);sh.quadraticCurveTo(w,-hh,w,-hh+q);sh.lineTo(w,hh-q);sh.quadraticCurveTo(w,hh,w-q,hh);sh.lineTo(-w+q,hh);sh.quadraticCurveTo(-w,hh,-w,hh-q);sh.lineTo(-w,-hh+q);sh.quadraticCurveTo(-w,-hh,-w+q,-hh);const ho=new T.Path();ho.absarc(0,hh-.062,.022,0,Math.PI*2,true);sh.holes.push(ho);
  const paper=new T.MeshPhysicalMaterial({color:'#f3ead6',roughness:.92,envMapIntensity:.55}),cm=add(new T.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:2,curveSegments:24}),paper,card);cm.position.set(CX,CY,CZ);
  const line=new T.MeshPhysicalMaterial({color:'#b3a07a',roughness:.95,envMapIntensity:.4}),cord=p=>add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(...v))),40,.0075,8),line,card),ky=CY+hh-.062,sp=new T.Vector3(...knot);
  cord([[CX,ky,CZ-.006],[CX+.02,ky+.07,CZ-.02],[sp.x+.03,sp.y-.02,sp.z-.045],[sp.x-.03,sp.y+.0,sp.z-.045],[CX-.03,ky+.06,CZ-.018],[CX,ky,CZ-.006]]);for(const d of[0,.016])add(new T.TorusGeometry(.040,.0075,8,28),line,card).position.set(sp.x,sp.y+d,sp.z),card.children[card.children.length-1].rotation.x=Math.PI/2;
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
  return{card,write,rows:[['name',CX,CY+.15],['who',CX,CY],['how',CX,CY-.13],['date',CX,CY-.228]]};}
