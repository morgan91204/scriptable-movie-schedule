// 在瀏覽器裡執行：找出被切掉（cut）、超出按鈕（out）、超出螢幕（off）、按鈕裡被截成「…」（ell）、疊在一起（overlap）的字。給 textsize-check.mjs、textsize-walk.mjs 用
export const measure=()=>{const o=[];const nm=e=>{const c=typeof e.className==="string"?e.className.trim():"";return c?"."+c.split(/\s+/).slice(0,2).join("."):e.tagName.toLowerCase()+"<"+(e.parentElement&&e.parentElement.className||"");};const seen=new Set();const add=(k,e)=>{const id=k+" "+nm(e);if(!seen.has(id)){seen.add(id);o.push(id+"「"+e.textContent.trim().slice(0,14)+"」");}};
 const w=document.createTreeWalker(document.getElementById("root"),4);let n;const TB=document.querySelector(".tabbar");
 while(n=w.nextNode()){if(!n.data.trim())continue;const e=n.parentElement,cs=getComputedStyle(e);if(cs.visibility==="hidden"||cs.display==="none"||e.closest("svg,.sr,.hwk-c,.pf-stat,.gen,.av,style,script,[aria-hidden=true] .gt"))continue;
  const g=document.createRange();g.selectNodeContents(n);const q=g.getBoundingClientRect();if(!q.width)continue;let scroll=false,clamp=false;
  for(let a=e;a&&a.id!=="root";a=a.parentElement){const c=getComputedStyle(a),k=a.getBoundingClientRect();if(/auto|scroll/.test(c.overflowX)){scroll=true;break;}
   if(c.overflowX==="hidden"||c.overflowX==="clip"){if(c.textOverflow==="ellipsis"||c.webkitLineClamp!=="none"){if(a.closest("button,.tab,.seg")&&!a.closest(".item,.hwk-c,.po-film,.fav-c")&&a.scrollWidth>a.clientWidth+1)add("ell",a);clamp=c.webkitLineClamp!=="none";break;}if(a.matches(".lk-hd .cut")&&q.top>=k.bottom-2)break;if(q.right>k.right+2||q.bottom>k.bottom+4||q.top<k.top-4||q.left<k.left-2){add("cut",e);break;}}}
  // 「幫我挑一部」旁邊的標題（.lk-hd .cut）：放不下的整段換到下一行收掉，是設計好的；橫向切到一半照樣算
  // 限制行數的字（overflow:hidden）放在可以左右滑的那一排裡：露出一半是正常的，不算跑出畫面
  for(let a=e;!scroll&&a&&a.id!=="root";a=a.parentElement)scroll=/auto|scroll/.test(getComputedStyle(a).overflowX);
  if(!scroll&&(q.right>innerWidth+1||q.left<-1))add("off",e);
  if(clamp)continue; // 限定行數、多的收成「…」的字（簡介）：超出的部分本來就看不到
  const x=e.closest("button,.chip,.rate,.fp,.nt-score");if(x&&!e.closest(".hwk-n,.hwk-s")){const k=x.getBoundingClientRect();if(q.right>k.right+1||q.left<k.left-1||q.bottom>k.bottom+2||q.top<k.top-2)add("out",x);}
 }
 // 疊在一起的按鈕
 const B=[...document.querySelectorAll("#root button,#root .chip,#root .rate")].filter(e=>e.offsetWidth&&!e.closest(".tabbar"));const byP=new Map();for(const e of B){const p=e.parentElement;(byP.get(p)||byP.set(p,[]).get(p)).push(e);}for(const l of byP.values())for(let i=1;i<l.length;i++){const a=l[i-1].getBoundingClientRect(),c=l[i].getBoundingClientRect();if(a.right>c.left+1&&c.right>a.left+1&&a.bottom>c.top+1&&c.bottom>a.top+1&&getComputedStyle(l[i]).position!=="absolute"&&getComputedStyle(l[i-1]).position!=="absolute")add("overlap",l[i]);}
 return {o,sw:document.documentElement.scrollWidth-innerWidth};};
