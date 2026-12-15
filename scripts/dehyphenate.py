"""Join words split across lines by a hyphen: 'employ-\nment' -> 'employment\n'.
Keeps the hyphen when the hyphenated form appears elsewhere in the text, or the second part starts with a capital or digit."""
import re,sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
words=set(w.lower() for w in re.findall(r"[A-Za-z]+",s))
hyph=set(m.lower() for m in re.findall(r"[A-Za-z]+-[A-Za-z]+",s))
n=[0,0]
def fix(m):
    a,b=m.group(1),m.group(2)
    keepA={'long','short','full','part','non','self','one','two','three','four','five','six','seven','eight','nine','ten','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety','well','cross','multi','mid','step','half','over','under','follow'}
    keepB={'term','time','scale','half','related','based','call','show','site','going','one','two','three','four','five','six','seven','eight','nine','in-law','law','year','month','week','day','hour','job','free'}
    if a.lower() in keepA or b.lower() in keepB:
        n[1]+=1; return f"{a}-{b}"
    if b[0].isupper() or b[0].isdigit() or (a+'-'+b).lower() in hyph and (a+b).lower() not in words:
        n[1]+=1; return f"{a}-{b}"
    n[0]+=1; return f"{a}{b}"
# a line ending in "word-" followed by a line starting with "word"
s2=re.sub(r"([A-Za-z]+)-[ \t]*\n[ \t]*([A-Za-z]+)",lambda m: fix(m)+"\n",s)
open(p,'w',encoding='utf-8').write(s2)
print(p,'joined',n[0],'kept hyphen',n[1])
