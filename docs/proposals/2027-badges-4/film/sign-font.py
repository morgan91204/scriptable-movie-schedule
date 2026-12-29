# 辰宇落雁體（OFL 1.1）：提案頁只收用到的字
from fontTools.ttLib import TTFont
from fontTools import subset
T=open('proposal-badges/proto/badges.js').read()+'0123456789./ abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ陳怡君一二三四五六七八九十甲乙丙丁戊己片友'
f=TTFont('hw/node_modules/@fontpkg/chenyuluoyan/ChenYuluoyan-Thin.ttf');o=subset.Options();s=subset.Subsetter(o);s.populate(text=T);s.subset(f);f.flavor='woff2';f.save('proposal-badges/proto/fonts/sign.woff2')
p='proposal-badges/proto/fonts/fonts.css';c=open(p).read()
if 'BadgeSign' not in c: open(p,'a').write('@font-face{font-family:"BadgeSign";font-weight:400;font-display:swap;src:url(sign.woff2) format("woff2")}\n')
