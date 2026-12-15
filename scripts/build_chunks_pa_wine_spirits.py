"""Split the PLCB / UFCW contract text into citable sections.
Usage: python3 -I chunk_plcb.py <source.txt> <chunks.json>"""
import re, json, sys
kb = open(sys.argv[1], encoding='utf-8').read()
parts = re.split(r'\[\[PAGE pdf=(\d+) printed=(\w+)\]\]\n', kb)
pages = [(int(parts[i]), None if parts[i+1] == 'none' else int(parts[i+1]), parts[i+2].strip('\n')) for i in range(1, len(parts), 3)]
SKIP = {2, 3}  # table of contents
WHOLE = {4, 5, 6, 21, 24, 25, 26, 27, 29, 30, 31}  # short articles kept as one section each
chunks = []; cur = None
def start(cid, label, kind):
    global cur
    cur = {'id': cid, 'label': label, 'kind': kind, 'segs': []}; chunks.append(cur)
def add(pdf, pr, ln):
    if cur['segs'] and cur['segs'][-1]['pdf'] == pdf: cur['segs'][-1]['text'] += '\n' + ln
    else: cur['segs'].append({'pdf': pdf, 'printed': pr, 'text': ln})
def title(s):
    small = {'and', 'of', 'the', 'with', 'without', 'for'}
    w = s.lower().split()
    return ' '.join(x if (x in small and i) else (x.upper() if x in ('(fmla)',) else x.capitalize()) for i, x in enumerate(w)).replace('(fmla)', '(FMLA)').replace('(Fmla)', '(FMLA)')
ADDT = {'A': 'Military Leave (Personnel Rules, Chapter 8)', 'B': 'Side letter of November 8, 1993: appointment above the minimum rate', 'C': 'Side letter of August 25, 1978: breaks', 'D': 'Side letter of August 1, 2002: disciplining probationary employees', 'E': 'Side letter of March 24, 2004: retention', 'F': 'Side letter of March 24, 2004: Intermittent Clerks assigned to other stores', 'G': 'Side letter of March 24, 2004: bargaining unit work and wine accessory vendors', 'H': 'Side letter of March 24, 2004: District Manager secretaries', 'I': 'Side letter of March 24, 2004: vacation on an hourly basis', 'J': 'Liquor Store Pay Schedule effective July 1, 2023', 'K': 'Liquor Store Pay Schedule effective July 1, 2024', 'L': 'Liquor Store Pay Schedule effective July 1, 2025', 'M': 'Liquor Store Pay Schedule effective July 1, 2026'}
art = None; atitle = None; nextletter = None; mode = 'pre'; pending = None
start('PRE', 'Cover page and preamble', 'front')
for pdf, pr, txt in pages:
    if pdf in SKIP: continue
    lines = txt.split('\n'); i = 0
    while i < len(lines):
        ln = lines[i].rstrip()
        m = re.fullmatch(r'ARTICLE (\d+)', ln)
        if m:
            art = int(m.group(1)); j = i + 1; tl = []
            while j < len(lines) and lines[j].strip() and lines[j].strip().isupper(): tl.append(lines[j].strip()); j += 1
            atitle = title(' '.join(tl)); mode = 'art'; nextletter = 'A'
            start(f'A{art}', f'Article {art} ({atitle})', 'article')
            for k in range(i, j): add(pdf, pr, lines[k].rstrip())
            i = j; continue
        m = re.fullmatch(r'ADDENDUM ([A-M])', ln)
        if m:
            a = m.group(1); mode = 'add'; art = None
            if a == 'A': start('ADD-A.1', 'Addendum A (Military Leave), military leave with pay', 'appendix')
            else: start(f'ADD-{a}', f'Addendum {a} ({ADDT[a]})', 'letter' if a < 'J' else 'appendix')
            add(pdf, pr, ln); i += 1; continue
        if mode == 'add' and ln.strip() == 'MILITARY LEAVE WITHOUT PAY':
            start('ADD-A.2', 'Addendum A (Military Leave), military leave without pay', 'appendix'); add(pdf, pr, ln); i += 1; continue
        if mode == 'art' and art == 34 and ln.startswith('COMMONWEALTH OF PENNSYLVANIA  UNITED FOOD'):
            mode = 'sign'; start('SIGN', 'Signature page', 'back')
        if mode == 'art' and art not in WHOLE:
            m = re.match(r'^([A-Z])\.\s{2,}\S', ln)
            if m and m.group(1) == nextletter:
                L = m.group(1); nextletter = chr(ord(L) + 1)
                if L == 'A' and sum(len(s['text']) for s in cur['segs']) < 200:
                    cur['id'] = f'A{art}.SA'; cur['label'] = f'Article {art} ({atitle}), Section A'; cur['kind'] = 'section'
                else: start(f'A{art}.S{L}', f'Article {art} ({atitle}), Section {L}', 'section')
        add(pdf, pr, ln); i += 1
for c in chunks:
    for s in c['segs']: s['text'] = s['text'].strip('\n')
    c['segs'] = [s for s in c['segs'] if s['text'].strip()]
    c['pages'] = sorted({s['printed'] for s in c['segs'] if s['printed'] is not None})
chunks = [c for c in chunks if c['segs']]
json.dump(chunks, open(sys.argv[2], 'w'), ensure_ascii=False)
print(len(chunks), 'chunks')
