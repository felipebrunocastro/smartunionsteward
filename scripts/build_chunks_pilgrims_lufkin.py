"""Split the Pilgrim's Pride Lufkin / UFCW 540 contract text into citable sections.
Usage: python3 -I chunk_pilgrims.py <source.txt> <chunks.json>"""
import re, json, sys
kb = open(sys.argv[1], encoding='utf-8').read()
parts = re.split(r'\[\[PAGE pdf=(\d+) printed=(\w+)\]\]\n', kb)
pages = [(int(parts[i]), None if parts[i+1] == 'none' else int(parts[i+1]), parts[i+2].strip('\n')) for i in range(1, len(parts), 3)]
SKIP = {2}  # table of contents
LISTITEMS = {'1. Organizational Assignment', '2. Job Title', '3. Premium Amount', '4. Job Requirement', '5. Shift/Hours', '6. Previous Job Holder'}
SPLIT = {7, 11, 13, 14, 16, 18, 20, 21, 23}  # long articles: one section per numbered paragraph
chunks = []; cur = None
def start(cid, label, kind):
    global cur
    cur = {'id': cid, 'label': label, 'kind': kind, 'segs': []}; chunks.append(cur)
def add(pdf, pr, ln):
    if cur['segs'] and cur['segs'][-1]['pdf'] == pdf: cur['segs'][-1]['text'] += '\n' + ln
    else: cur['segs'].append({'pdf': pdf, 'printed': pr, 'text': ln})
art = None; atitle = None; nxt = 1; mode = 'pre'; arb = False
start('PRE', 'Cover page', 'front')
for pdf, pr, txt in pages:
    if pdf in SKIP: continue
    lines = txt.split('\n'); i = 0
    while i < len(lines):
        ln = lines[i].rstrip()
        m = re.fullmatch(r'Article (\d+)', ln)
        if m and i + 1 < len(lines):
            art = int(m.group(1)); j = i + 1; tl = []
            while j < len(lines) and lines[j].strip() and not re.match(r'^(\d|\(|[A-Z]\.\s|On |It |There |The |A |This |Suspension|Effective|An )', lines[j].strip()) and len(tl) < 3: tl.append(lines[j].strip()); j += 1
            atitle = ' '.join(tl); mode = 'art'; nxt = 1; arb = False
            if art == 23: atitle = 'Health, Life, Dental, Vision, STD Plan'
            start(f'A{art}', f'Article {art} ({atitle})', 'article')
            for k in range(i, j): add(pdf, pr, lines[k].rstrip())
            i = j; continue
        if ln.strip() == 'Benefit Exhibit': mode = 'x'; start('EXH', 'Benefit Exhibit', 'appendix')
        elif ln.startswith('Pilgrim’s Medical Rate Calculation'): mode = 'x'; start('LOU-1', 'Letter of Understanding: medical rate calculation', 'letter')
        elif ln.startswith('Letter of Understanding – Clinics'): mode = 'x'; start('LOU-2', 'Letter of Understanding: clinics', 'letter')
        elif ln.strip() == 'LETTER OF UNDERSTANDING': mode = 'x'; start('LOU-3', 'Letter of Understanding: red-circled pay rates', 'letter')
        elif mode == 'art' and art in SPLIT:
            base = f'Article {art} ({atitle})'
            if art == 14:
                m = re.match(r'^([A-C])\.\s+Step (1|II|III)$', ln)
                if m: start(f'A14.STEP{ {"1":1,"II":2,"III":3}[m.group(2)] }', f'{base}, Step {m.group(2)}', 'section')
                elif re.fullmatch(r'[D-G]\.', ln): start(f'A14.{ln[0]}', f'{base}, paragraph {ln[0]}', 'section')
                elif ln.strip() == 'Arbitration': arb = True
                elif arb and re.fullmatch(r'Section ([A-D])', ln): start(f'A14.ARB-{ln[-1]}', f'{base}, Arbitration, Section {ln[-1]}', 'section')
            else:
                m = re.match(r'^(\d{1,2})([a-f]?)\.\s*(?=\S|$)', ln)
                if m and int(m.group(1)) == nxt and m.group(2) in ('', 'a') and ln.strip() not in LISTITEMS:
                    n = nxt; nxt += 1
                    if n == 1 and sum(len(s['text']) for s in cur['segs']) < 120:
                        cur['id'] = f'A{art}.S1'; cur['label'] = f'{base}, Section 1'; cur['kind'] = 'section'
                    else: start(f'A{art}.S{n}', f'{base}, Section {n}', 'section')
        add(pdf, pr, ln); i += 1
for c in chunks:
    for s in c['segs']: s['text'] = s['text'].strip('\n')
    c['segs'] = [s for s in c['segs'] if s['text'].strip()]
    c['pages'] = sorted({s['printed'] for s in c['segs'] if s['printed'] is not None})
chunks = [c for c in chunks if c['segs']]
json.dump(chunks, open(sys.argv[2], 'w'), ensure_ascii=False)
for c in []: print(c['id'].ljust(11), str(sum(len(s['text']) for s in c['segs'])).rjust(6), c['pages'][:1], c['pages'][-1:], '|', c['label'][:60], '|', c['segs'][0]['text'].split('\n')[-1][:40] if len(c['segs'][0]['text'])<120 else c['segs'][0]['text'][:50].replace('\n',' / '))
print(len(chunks), 'chunks')
