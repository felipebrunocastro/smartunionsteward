"""Split the page-anchored contract text into citable sections (chunks).
Usage: python3 -I scripts/build_chunks.py <kb.txt> <out.json>"""
import re, json, sys
kb = open(sys.argv[1], encoding='utf-8').read()
parts = re.split(r'\[\[PAGE pdf=(\d+) printed=(\w+)\]\]\n', kb)
pages = [(int(parts[i]), None if parts[i+1] == 'none' else int(parts[i+1]), parts[i+2].strip('\n')) for i in range(1, len(parts), 3)]
SKIP = {2}  # table of contents: its page numbers are wrong, never cite it
lines = []  # (pdf, printed, line)
for pdf, pr, txt in pages:
    if pdf in SKIP or pdf > 48: continue
    for ln in txt.split('\n'): lines.append((pdf, pr, ln.rstrip()))

chunks = []; cur = None
state = {'art': None, 'title': None, 'app': None}
def start(cid, label, kind, heading=None):
    global cur
    cur = {'id': cid, 'label': label, 'kind': kind, 'segs': []}
    if heading: cur['heading'] = heading
    chunks.append(cur)
def add(pdf, pr, ln):
    if cur is None: return
    if cur['segs'] and cur['segs'][-1]['pdf'] == pdf: cur['segs'][-1]['text'] += '\n' + ln
    else: cur['segs'].append({'pdf': pdf, 'printed': pr, 'text': ln})

APPC = ['PACKING MACHINE OPERATOR CLEANING','DEPARTMENT SENIORITY','COMPULSORY DOWNGRADES','OVERTIME LISTS','RELATED PRODUCTS - BID LINES','RELATED PRODUCTS - BID LINE ROTATION','LIMITED/PARTIAL PRODUCTION','VOLUNTEER WORK - HOLIDAYS','SHIFT CHANGE/OVERTIME BREAK','STAY HOME TOMORROW LIST','OVERTIME PROCEDURE - PACKER LISTS','PC PACKER SENIORITY','TEMPORARY SUPERVISORS','MAINTENANCE DEPARTMENT','DRAFTING','FRYING DEPARTMENT (RED LINE FRYERS)']
def slug(s): return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
APPE = [(r'^Tardiness/leaving work early:', 'E.2', 'Tardiness, chronic lateness and missed overtime'), (r'^Forgiveness: For each ninety', 'E.3', 'Forgiveness of points'), (r'^Attendance Bonus:', 'E.4', 'Attendance bonus days')]
start('PRE', 'Cover page and preamble', 'front')
for pdf, pr, ln in lines:
    m = re.match(r'^ARTICLE (\d+) [-—] (.+)$', ln)
    if m:
        state.update(art=int(m.group(1)), title=m.group(2).strip().title(), app=None)
        start(f'A{state["art"]}', f'Article {state["art"]} ({state["title"]})', 'article', ln); continue
    m = re.match(r'^APPENDIX “([A-F])”', ln)
    if m:
        state.update(art=None, app=m.group(1))
        a = m.group(1)
        if a == 'A': start(f'APP-A.p{pr}', f'Appendix A (Classifications and Rates), page {pr}', 'appendix', ln)
        elif a == 'C': start('APP-C.intro', 'Appendix C (Miscellaneous)', 'appendix', ln)
        elif a == 'E': start('APP-E.1', 'Appendix E (Attendance Policy) - occurrences and discipline steps', 'appendix', ln)
        else: start(f'APP-{a}', f'Appendix {a}', 'appendix', ln)
        continue
    if ln.strip() == 'Letter of Understanding':
        state.update(art=None, app='LOU'); start('LOU', 'Letter of Understanding (12-hour shifts in Maintenance)', 'letter', ln); continue
    if pdf == 48 and (cur is None or cur['id'] != 'CONTACTS'):
        state.update(art=None, app='CONTACTS'); start('CONTACTS', 'Union and health fund contact page', 'back')
    if pdf in (32, 33) and (cur is None or cur['id'] != 'SIGN'):
        state.update(art=None, app='SIGN'); start('SIGN', 'Signature pages', 'back')
    if state['art'] is not None:
        m = re.match(r'^Section (\d+)[:.]', ln)
        if m:
            n = int(m.group(1)); a = state['art']
            start(f'A{a}.S{n}', f'Article {a} ({state["title"]}), Section {n}', 'section')
    elif state['app'] == 'A':
        if cur['id'] != f'APP-A.p{pr}' and not cur['id'].startswith('APP-A.note'):
            start(f'APP-A.p{pr}', f'Appendix A (Classifications and Rates), page {pr}', 'appendix')
        if ln.startswith('*A progressive rate system'):
            start('APP-A.note', 'Appendix A footnote (progressive rate system and wage adjustments)', 'appendix')
    elif state['app'] == 'C' and ln.strip() in APPC:
        t = ln.strip(); start(f'APP-C.{slug(t)}', f'Appendix C (Miscellaneous) - {t.title()}', 'appendix', ln); continue
    elif state['app'] == 'E':
        for pat, cid, lab in APPE:
            if re.match(pat, ln): start(f'APP-{cid}', f'Appendix E (Attendance Policy) - {lab}', 'appendix')
    add(pdf, pr, ln)

out = []
for c in chunks:
    for s in c['segs']: s['text'] = re.sub(r'\n{3,}', '\n\n', s['text']).strip('\n')
    c['segs'] = [s for s in c['segs'] if s['text'].strip()]
    body = ' '.join(s['text'] for s in c['segs'])
    if c['kind'] == 'article' and len(re.sub(r'\s+', ' ', body)) < 5: continue  # heading only: its sections carry the text
    c['pages'] = sorted({s['printed'] for s in c['segs'] if s['printed']})
    out.append(c)
ids = [c['id'] for c in out]; assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
json.dump(out, open(sys.argv[2], 'w'), ensure_ascii=False, indent=0)
print(len(out), 'chunks;', sum(len(s['text']) for c in out for s in c['segs']), 'chars')
for c in out: print(c['id'], c['pages'], sum(len(s['text']) for s in c['segs']))
