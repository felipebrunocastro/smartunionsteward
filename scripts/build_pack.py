"""Merge chunks + analyst catalog + notes + meta into one knowledge pack.
Usage: python3 -I scripts/build_pack.py data/contracts/<slug>"""
import json, sys, os
d = sys.argv[1]
chunks = json.load(open(os.path.join(d, 'chunks.json'), encoding='utf-8'))
cat = {}
for ln in open(os.path.join(d, 'catalog.txt'), encoding='utf-8'):
    ln = ln.strip()
    if not ln or ln.startswith('#'): continue
    parts = [p.strip() for p in ln.split('|')]
    assert len(parts) == 4, ln[:80]
    cat[parts[0]] = {'title': parts[1], 'summary': parts[2], 'kw': parts[3]}
ids = [c['id'] for c in chunks]
missing = [i for i in ids if i not in cat]; extra = [i for i in cat if i not in ids]
assert not missing and not extra, (missing, extra)
notes = json.load(open(os.path.join(d, 'notes.json'), encoding='utf-8'))
for n in notes:
    for i in n['ids']: assert i in cat, (n['id'], i)
out = []
for c in chunks:
    if c['id'].endswith('.intro') and sum(len(s['text']) for s in c['segs']) < 40: continue
    out.append({'id': c['id'], 'label': c['label'], 'kind': c['kind'], 'pages': c['pages'], **cat[c['id']], 'segs': c['segs']})
meta = json.load(open(os.path.join(d, 'meta.json'), encoding='utf-8'))
def opt(name, default):
    f = os.path.join(d, name)
    return json.load(open(f, encoding='utf-8')) if os.path.exists(f) else default
faq = opt('faq.json', [])
for item in faq:
    for c in item['cites']: assert c['id'] in cat, (item['id'], c['id'])
pack = {'format': 'sus-pack/2', 'meta': meta, 'chunks': out, 'notes': notes, 'faq': faq, 'tools': opt('tools.json', {})}
json.dump(pack, open(os.path.join(d, 'pack.json'), 'w'), ensure_ascii=False)
print('pack ok:', len(out), 'sections,', len(notes), 'notes,', len(faq), 'faq,', os.path.getsize(os.path.join(d, 'pack.json')), 'bytes')
print('catalog chars:', sum(len(c['id']) + len(c['title']) + len(c['summary']) for c in out))
