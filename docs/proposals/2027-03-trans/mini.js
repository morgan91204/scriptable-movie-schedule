// 暱稱旁邊的小旗子：單獨畫的平面圖。條數、顏色都從 colors 來，跨性別旗五條、彩虹旗六條共用
window.FLAG_COLORS={trans:["#5bcefa","#f59db3","#ffffff","#f59db3","#5bcefa"],rainbow:["#e40303","#ff8c00","#ffdd00","#008026","#1f4fc4","#7a2a98"]};
window.FLAG_MINI=(c=FLAG_COLORS.trans)=>{const n=c.length,T=11,H=65,X=[17,98.500],f=v=>v.toFixed(2);
  // 上緣一條波浪，往下平移就是每一條的邊；旗子從桿子往右上斜一點
  const top=(y,m)=>`${m}${X[0]} ${f(y+7)}C${X[0]+27} ${f(y-10)} ${X[1]-29} ${f(y+13)} ${X[1]} ${f(y-4)}`,back=y=>`L${X[1]} ${f(y-4)}C${X[1]-29} ${f(y+13)} ${X[0]+27} ${f(y-10)} ${X[0]} ${f(y+7)}Z`;
  const s=c.map((q,i)=>`<path d="${top(T+H*i/n,"M")}${back(T+H*(i+1)/n+(i<n-1?.6:0))}" fill="${q}"/>`).join("");
  return `<svg viewBox="0 0 104 104" aria-hidden="true">${s}<path d="${top(T,"M")}${back(T+H)}" fill="none" stroke="#b07f22" stroke-width="4.6" stroke-linejoin="round"/><path d="M12.500 14 19 99" stroke="#b07f22" stroke-width="7.500" stroke-linecap="round"/><circle cx="11.500" cy="10.500" r="8.300" fill="#ffc62e" stroke="#b07f22" stroke-width="3"/></svg>`;};
