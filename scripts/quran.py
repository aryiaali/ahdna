"""القرآن الكريم (الرسم العثماني، من حزمة quran-json 3.1.2 ومصدرها موسوعة القرآن الكريم quranenc.com) ← public/books/quran/"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'books', 'quran')
q = json.load(open(os.path.join(HERE, 'data', 'quran.json')))
assert len(q) == 114 and sum(len(s['verses']) for s in q) == 6236
AR = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')
BASMALA = q[0]['verses'][0]['text']  # البسملة كما هي في أول الفاتحة من نفس المصدر
os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
idx = []
for i, s in enumerate(q):
    paras, cur = [], ''
    if s['id'] not in (1, 9): paras.append(BASMALA)
    for v in s['verses']:
        cur += f"{v['text']} ﴿{str(v['id']).translate(AR)}﴾ "
        if len(cur) > 700: paras.append(cur.strip()); cur = ''
    if cur: paras.append(cur.strip())
    title = f"سورة {s['name']}"
    kind = 'مكية' if s['type'] == 'meccan' else 'مدنية'
    json.dump({'title': title, 'sections': [{'t': title, 'p': paras}]}, open(f'{OUT}/{i}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    idx.append({'g': 'سور القرآن الكريم', 't': title, 's': [title], 'd': f"{str(s['id']).translate(AR)} · {kind} · آياتها {str(s['total_verses']).translate(AR)}"})
json.dump({'title': 'القرآن الكريم', 'source': 'القرآن الكريم بالرسم العثماني، من موسوعة القرآن الكريم (quranenc.com) عبر حزمة quran-json', 'chapters': idx},
          open(f'{OUT}/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('quran', sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024, 'KB')
