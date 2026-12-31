# 徽章吊牌的手寫字：辰宇落雁體（OFL 1.1）照芫荽的 Unicode 範圍切成小塊，放進 web/hand/。「辰宇落雁」是保留名稱、不能用，字型裡的名字改成 BadgeSign。
# 不用重跑（結果已經放在程式庫）。要重做：python3 tools/hand-font.py ChenYuluoyan-Thin.ttf node_modules/@fontsource/iansui/400.css <輸出夾>，<輸出夾>.css 就是 web/hand/sign.css
import re,sys,os
from concurrent.futures import ProcessPoolExecutor
from fontTools.ttLib import TTFont
from fontTools import subset
SRC,CSS,OUT=sys.argv[1:4]
def parse(r):
    o=[]
    for x in r.split(','):
        x=x.strip()[2:]; a,_,b=x.partition('-'); o+=range(int(a,16),int(b or a,16)+1)
    return o
B=re.findall(r'src: url\(\./files/([\w-]+)\.woff2\).*?unicode-range: ([^;]+);',open(CSS).read(),re.S)
def one(a):
    n,r=a; f=TTFont(SRC); have=set(f.getBestCmap())&set(parse(r))
    if not have: return None
    o=subset.Options(); o.name_IDs=[0,13,14]; o.notdef_outline=True; o.layout_features=[]; s=subset.Subsetter(o); s.populate(unicodes=have); s.subset(f)
    for i,v in((1,'BadgeSign'),(4,'BadgeSign'),(6,'BadgeSign')): f['name'].setName(v,i,3,1,0x409)
    f.flavor='woff2'; m='sign-'+(re.search(r'iansui-(.+)$',n).group(1).replace('chinese-traditional-400-normal-','t').replace('-400-normal','')); f.save(f'{OUT}/{m}.woff2'); return m,r
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    with ProcessPoolExecutor() as p: L=[x for x in p.map(one,B) if x]
    open(OUT+'.css','w').write(''.join('@font-face{font-family:"BadgeSign";font-weight:400;font-display:swap;src:url(hand/%s.woff2) format("woff2");unicode-range:%s}\n'%x for x in L)); print(len(B),len(L))
