# تنزيل كتاب فتوائي للسيد السيستاني من sistani.org/arabic/book/<رقم> إلى WORK/<اسم>.json (ثم نسخه إلى public/)
# الاستخدام: python3 scripts/ahkam_scrape.py WORK [رقم الكتاب] [اسم الملف]
#   المسائل المنتخبة: 13 ahkam · منهاج الصالحين: 23720 minhaj1 · 15 minhaj2 · 16 minhaj3
import re, html, json, os, sys, time, urllib.request, concurrent.futures as cf
W = sys.argv[1] if len(sys.argv) > 1 else '.'; B = sys.argv[2] if len(sys.argv) > 2 else '13'; NAME = sys.argv[3] if len(sys.argv) > 3 else 'ahkam'
D = f'{W}/b{B}'; os.makedirs(D, exist_ok=True)
U = f'https://www.sistani.org/arabic/book/{B}/'
def get(h=''):
    p = f'{D}/{h or "index"}.html'
    if os.path.exists(p) and os.path.getsize(p) > 1000: return open(p).read()
    for i in range(4):
        try:
            r = urllib.request.urlopen(urllib.request.Request(U + (h + '/' if h else ''), headers={'User-Agent': 'Mozilla/5.0'}), timeout=40).read().decode('utf-8', 'replace')
            open(p, 'w').write(r); time.sleep(.3); return r
        except Exception: time.sleep(3 * (i + 1))
    return ''
idx = get(); secs = []; seen = set()
for h, t in re.findall(rf'href="/arabic/book/{B}/(\d+)/">([^<]+)', idx):
    if h not in seen: seen.add(h); secs.append((h, html.unescape(t).strip()))
clean = lambda x: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', x))).strip()
with cf.ThreadPoolExecutor(4) as ex: pages = list(ex.map(get, [h for h, _ in secs]))
out = []
for (h, t), s in zip(secs, pages):
    m = re.search(r'<div class="baz book-text">(.*?)</div>\s*<div class="baz book-footnote">', s, re.S)
    if not m: print('MISSING', h, t); continue
    units = []
    for line in re.split(r'<br\s*/?>', m.group(1)):
        x = clean(line)
        if not x: continue
        # البنود المرقّمة (١- ٢- أ- …) تلحق بالفقرة اللي قبلها عشان ما تنفصل عن سياقها
        if units and (re.match(r'^(\d+|[أ-ي])\s*[-ـ]', x) or len(x) < 25): units[-1] += '\n' + x
        else: units.append(x)
    out.append({'id': h, 't': t, 'ps': units})
json.dump(out, open(f'{W}/{NAME}.json', 'w'), ensure_ascii=False)
print(len(out), sum(len(x['ps']) for x in out), os.path.getsize(f'{W}/{NAME}.json'))
