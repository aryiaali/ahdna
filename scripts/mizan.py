#!/usr/bin/env python3
"""يحوّل «الميزان في تفسير القرآن» (النص العربي) من قاعدة Furqan Apps إلى ملفات JSON صغيرة.

المصدر: https://github.com/app-furqan/quran-app-data  (data/tafsir_almizan_ar.db.tar.xz)
الترخيص: CC BY-ND 4.0 — النص ينقل كما هو بلا تعديل، والتغيير بس بصيغة العرض.

الاستعمال:
  MIZAN_DB=/path/tafsir_almizan_ar.db python3 -I scripts/mizan.py

الناتج:
  public/mizan/index.json      ← لكل سورة: [[من, إلى, رقم المقطع], ...]
  public/mizan/<id>.json       ← {s, from, to, b: [[نوع, نص], ...]}  النوع: h عنوان، q آية (مع رقمها)، p فقرة، hr فاصل، img صورة
  public/mizan/0.json          ← مقدمة الكتاب
"""
import base64, collections, json, os, re, sqlite3

DB = os.environ.get('MIZAN_DB', 'tafsir_almizan_ar.db')
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'mizan')
os.makedirs(OUT, exist_ok=True)

def blocks(md, key):
    out, buf, code, img = [], [], None, 0
    def flush():
        if buf:
            out.append(['p', ' '.join(buf)])
            buf.clear()
    for raw in md.split('\n'):
        s = raw.strip()
        if code is not None:
            if s.startswith('```'):
                t = re.sub(r'\s+', ' ', ' '.join(code)).strip()
                m = re.search(r'\(([٠-٩0-9]+)\)\s*$', t)  # رقم الآية بآخرها
                out.append(['q', t, int(m.group(1).translate(str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789'))) if m else 0])
                code = None
            else:
                code.append(s)
            continue
        if s.startswith('```'):
            flush(); code = []; continue
        if not s:
            flush(); continue
        if s in ('****', '* * *', '***'):
            flush()
            if s != '****': out.append(['hr', ''])
            continue
        m = re.match(r'^!\[([^\]]*)\]\(data:image/(png|jpe?g);base64,([^)]+)\)$', s)
        if m:
            flush(); img += 1
            name = f'img-{key}-{img}.{m.group(2)}'
            open(os.path.join(OUT, name), 'wb').write(base64.b64decode(m.group(3)))
            out.append(['img', name, m.group(1)])
            continue
        m = re.match(r'^#{1,6}\s*(.*)$', s)
        if m:
            flush(); out.append(['h', m.group(1).strip()]); continue
        buf.append(s)
    flush()
    return out

c = sqlite3.connect(DB)
rng = collections.defaultdict(list)
for s, a, i in c.execute('select surah_number, ayah_number, content_id from ayah_mapping order by surah_number, ayah_number'):
    rng[i].append((s, a))

index = collections.defaultdict(list)
total = 0
for i, text in c.execute('select content_id, content from content order by content_id'):
    v = rng[i]
    s, a0, a1 = v[0][0], v[0][1], v[-1][1]
    assert all(x[0] == s for x in v) and [x[1] for x in v] == list(range(a0, a1 + 1)), i
    json.dump({'s': s, 'from': a0, 'to': a1, 'b': blocks(text, i)}, open(f'{OUT}/{i}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    index[s].append([a0, a1, i])
    total += a1 - a0 + 1

(muq,) = c.execute('select content from muqadimah').fetchone()
json.dump({'s': 0, 'from': 0, 'to': 0, 'b': blocks(muq, 0)}, open(f'{OUT}/0.json', 'w'), ensure_ascii=False, separators=(',', ':'))

json.dump({
    'title': 'الميزان في تفسير القرآن',
    'author': 'العلامة السيد محمد حسين الطباطبائي',
    'source': 'Furqan Apps — github.com/app-furqan/quran-app-data',
    'license': 'CC BY-ND 4.0',
    'surahs': [index[n] for n in range(1, 115)],
}, open(f'{OUT}/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('sections', len(rng), 'ayat', total)
