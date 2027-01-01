// 暱稱旁邊的小旗子：單獨畫的平面圖，不畫旗桿（使用者定的，2026-12-29；大徽章有旗桿，小圖沒有，改大徽章時不要一起改）。條數、顏色都從 colors 來，兩面旗共用
window.FLAG_COLORS={trans:["#5bcefa","#f59db3","#ffffff","#f59db3","#5bcefa"],rainbow:["#e40303","#ff8c00","#ffdd00","#008026","#1f4fc4","#7a2a98"]};
window.FLAG_MINI=(c=FLAG_COLORS.trans,sw=5)=>{const n=c.length,T=19,H=66,X=[5,99],f=v=>v.toFixed(2);
const top=(y,m)=>`${m}${X[0]} ${f(y+5)}C${X[0]+30} ${f(y-13)} ${X[1]-31} ${f(y+15)} ${X[1]} ${f(y-3)}`,back=y=>`L${X[1]} ${f(y-3)}C${X[1]-31} ${f(y+15)} ${X[0]+30} ${f(y-13)} ${X[0]} ${f(y+5)}Z`;
return `<svg viewBox="0 1 104 104" aria-hidden="true">${c.map((q,i)=>`<path d="${top(T+H*i/n,"M")}${back(T+H*(i+1)/n+(i<n-1?.6:0))}" fill="${q}"/>`).join("")}<path d="${top(T,"M")}${back(T+H)}" fill="none" stroke="#b07f22" stroke-width="${sw}" stroke-linejoin="round"/></svg>`};
