"""Split a page-marked contract into citable sections (Article / Section / appendix / letter).
Usage: python3 -I chunk_generic.py <source.txt> <chunks.json> <config.json>
config: {"skip":[pdf pages], "whole":[article numbers kept as one section], "starts":[[regex, id, label, kind]], "titles":{"7":"Title"}}"""
import re, json, sys
kb = open(sys.argv[1], encoding='utf-8').read(); cfg = json.load(open(sys.argv[3]))
parts = re.split(r'\[\[PAGE pdf=(\d+) printed=(\w+)\]\]\n', kb)
pages = [(int(parts[i]), None if parts[i+1] == 'none' else int(parts[i+1]), parts[i+2].strip('\n')) for i in range(1, len(parts), 3)]
ROM = {'I':1,'V':5,'X':10,'L':50}
def roman(s):
    t=0
    for i,c in enumerate(s):
        v=ROM[c]; t += -v if i+1<len(s) and ROM[s[i+1]]>v else v
    return t
chunks=[]; cur=None
def start(cid,label,kind):
    global cur
    cur={'id':cid,'label':label,'kind':kind,'segs':[]}; chunks.append(cur)
def add(pdf,pr,ln):
    if cur['segs'] and cur['segs'][-1]['pdf']==pdf: cur['segs'][-1]['text']+='\n'+ln
    else: cur['segs'].append({'pdf':pdf,'printed':pr,'text':ln})
def tc(s):
    small={'and','of','the','to','on','by','in','for','or'}
    w=s.lower().split(); return ' '.join(x if (x in small and i) else x[:1].upper()+x[1:] for i,x in enumerate(w)).replace('Ufcw','UFCW').replace('(k)','(k)').replace('Non-bargaining','Non-Bargaining')
starts=[(re.compile(r),i,l,k) for r,i,l,k in cfg.get('starts',[])]
start('PRE', cfg.get('preLabel','Cover page and parties'), 'front')
art=None; atitle=None; last=None; mode='pre'
for pdf,pr,txt in pages:
    if pdf in cfg.get('skip',[]): continue
    lines=txt.split('\n'); i=0
    while i<len(lines):
        ln=lines[i].rstrip(); s=ln.strip()
        hit=None
        for rx,cid,label,kind in starts:
            if '{n}' in cid and rx.match(s):
                n=1
                while any(c['id']==cid.replace('{n}',str(n)) for c in chunks): n+=1
                hit=(cid.replace('{n}',str(n)),label,kind); break
            if rx.match(s) and not any(c['id']==cid for c in chunks): hit=(cid,label,kind); break
        if hit:
            mode='x'; art=None; start(*hit); add(pdf,pr,ln); i+=1; continue
        m=re.fullmatch(r'ART[I1]CLE\s+(\d+|[IVXL]+)(?:\s*[-–]\s*(.+))?',s)
        if m:
            n=int(m.group(1)) if m.group(1).isdigit() else roman(m.group(1)); j=i+1; tl=[m.group(2)] if m.group(2) else []
            while not tl and j<len(lines) and lines[j].strip() and lines[j].strip().upper()==lines[j].strip() and len(lines[j].strip())<60:
                tl.append(lines[j].strip()); j+=1
                if j<len(lines) and lines[j].strip() and lines[j].strip().upper()==lines[j].strip() and len(lines[j].strip())<40 and not lines[j].strip().startswith('SECTION'): tl.append(lines[j].strip()); j+=1
                break
            art=n; atitle=cfg.get('titles',{}).get(str(n)) or tc(' '.join(tl)); last=None; mode='art'
            start(f'A{n}', f'Article {m.group(1)} ({atitle})', 'article')
            for k in range(i,j): add(pdf,pr,lines[k].rstrip())
            i=j; continue
        if mode=='art' and art not in cfg.get('whole',[]):
            m=re.match(r'^Section\s+([0-9l]+)(?:\.(\d+))?(?:\s*[.:\-–]|\s+(?=[A-Z]))',s)
            if m:
                a=int(m.group(1).replace('l','1')); b=int(m.group(2)) if m.group(2) else None
                num=b if b is not None else a
                if (last is None and num==1) or (last is not None and num==last+1):
                    sid=f'{a}.{b}' if b is not None else str(a)
                    if last is None and sum(len(x['text']) for x in cur['segs'])<160 and cur['id']==f'A{art}':
                        cur['id']=f'A{art}.S{sid}'; cur['label']=f'Article {cur["label"].split(" ",2)[1]} ({atitle}), Section {sid}'; cur['kind']='section'
                    else:
                        start(f'A{art}.S{sid}', f'Article {chunks[[c["id"] for c in chunks].index(f"A{art}") if f"A{art}" in [c["id"] for c in chunks] else -1]["label"].split(" ",2)[1] if False else ""}', 'section')
                        rn=[c for c in chunks if c['id'].startswith(f'A{art}.') or c['id']==f'A{art}'][0]['label'].split(' (')[0]
                        cur['label']=f'{rn} ({atitle}), Section {sid}'
                    last=num
        add(pdf,pr,ln); i+=1
for c in chunks:
    for s in c['segs']: s['text']=s['text'].strip('\n')
    c['segs']=[s for s in c['segs'] if s['text'].strip()]
    c['pages']=sorted({s['printed'] for s in c['segs'] if s['printed'] is not None})
chunks=[c for c in chunks if c['segs']]
for c in chunks:
    if c['id'].startswith('LOA-'):
        m=re.search(r'^RE:\s*(.+)$', '\n'.join(x['text'] for x in c['segs']), re.M)
        if m: c['label']=f'Letter of Agreement: {m.group(1).strip()}'
ids=[c['id'] for c in chunks]; dup={x for x in ids if ids.count(x)>1}
assert not dup, dup
json.dump(chunks,open(sys.argv[2],'w'),ensure_ascii=False)
if '-v' in sys.argv:
    for c in chunks: print(c['id'].ljust(9), str(sum(len(s['text']) for s in c['segs'])).rjust(5), c['pages'][:1], c['pages'][-1:], '|', c['label'][:70], '|', c['segs'][0]['text'].split('\n')[0][:35])
print(len(chunks),'chunks')
