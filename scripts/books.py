"""يحوّل مفاتيح الجنان والصحيفة السجادية (نسخ OpenShiaLib) لملفات JSON لكل فصل: public/books/<slug>/"""
import json, os, re, sys, unicodedata
SRC = os.environ.get('BOOKS_SRC', 'src-books')  # فيه نسخ OpenShiaLib: mafatih-al-jinan و al-sahifa-al-sajjadiya باسم mafatih و sahifa
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'books')

def norm(s):
    s = s.replace('ک', 'ك').replace('‌', ' ').replace(' ', ' ')
    s = re.sub(r'\s+', ' ', s).strip()
    return unicodedata.normalize('NFC', s)

def paras(blocks):
    """فقرات، والصفحة اللي تقطع الفقرة بالنص تنلصق"""
    out, glue = [], False
    for b in blocks:
        if b['type'] == 'page': glue = True; continue
        if b['type'] != 'p': continue
        t = norm(b.get('text', ''))
        if not t: continue
        if glue and out and not re.search(r'[.:»؟!]\s*$', out[-1]): out[-1] += ' ' + t
        else: out.append(t)
        glue = False
    return out

def sections(blocks, skip):
    """يقسم الفصل على العناوين. العناوين اللي ترجع للفصل نفسه (skip) محتواها يصير «مقدمة»"""
    secs, cur = [], {'t': 'مقدمة', 'p': []}
    buf = []
    def flush():
        cur['p'] += paras(buf); buf.clear()
    for b in blocks:
        if b['type'] == 'h':
            flush()
            t = norm(b['text'])
            if skip(t):
                if cur['t'] != 'مقدمة':
                    secs.append(cur); cur = {'t': 'مقدمة', 'p': []}
                continue
            secs.append(cur); cur = {'t': t, 'p': []}
        else: buf.append(b)
    flush(); secs.append(cur)
    # المقدمات المتكررة تندمج، والعناوين الفاضية تنشال
    res = []
    for s in secs:
        if not s['p']: continue
        if s['t'] == 'مقدمة' and res and res[-1]['t'] == 'مقدمة': res[-1]['p'] += s['p']; continue
        res.append(s)
    return res

def write(slug, meta, chapters):
    d = os.path.join(OUT, slug); os.makedirs(d, exist_ok=True)
    for f in os.listdir(d): os.remove(os.path.join(d, f))
    idx = []
    for i, (group, title, secs) in enumerate(chapters):
        json.dump({'title': title, 'sections': secs}, open(f'{d}/{i}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
        idx.append({'g': group, 't': title, 's': [x['t'] for x in secs]})
    json.dump({**meta, 'chapters': idx}, open(f'{d}/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    total = sum(os.path.getsize(os.path.join(d, f)) for f in os.listdir(d))
    print(slug, len(chapters), 'chapters', sum(len(c['s']) for c in idx), 'sections', total // 1024, 'KB')

# --- مفاتيح الجنان ---
m = {c['id']: c for c in json.load(open(f'{SRC}/mafatih/content/ar/book.json'))['chapters']}
CH = lambda n: m[f'ch-{n:03d}']['blocks']
def mskip(t):
    return bool(re.match(r'^(ال)?(فَ?صْ?لُ?|فصل|بابُ?|الْ?بابُ?|البابُ|اشار[ةه]|الْخَاتِمَةِ)', t.replace('ـ', ''))) or t.startswith('فی ') or t in ('اشارة', 'اشاره')
Q, B1, B2, B3 = 'سور من القرآن', 'الباب الأول: التعقيبات والأدعية', 'الباب الثاني: أعمال الشهور', 'الباب الثالث: الزيارات'
TIT = {3: ('مقدمة الكتاب', 'مقدمة المؤلف'), 12: (B1, 'التعقيبات العامة'), 13: (B1, 'التعقيبات الخاصة'), 14: (B1, 'أدعية أيام الأسبوع'),
  15: (B1, 'ليلة الجمعة ويومها وأعمالهما'), 16: (B1, 'زيارات المعصومين في أيام الأسبوع'), 17: (B1, 'الدعوات المشهورة (كميل، السمات، …)'),
  18: (B1, 'الدعوات النافعة المختصرة'), 19: (B1, 'المناجاة الخمس عشرة'),
  20: (B2, 'رجب وشعبان'), 21: (B2, 'شهر رمضان'), 22: (B2, 'شوال وعيد الفطر'), 23: (B2, 'ذو القعدة'), 24: (B2, 'ذو الحجة'), 25: (B2, 'محرم'),
  26: (B2, 'صفر'), 27: (B2, 'ربيع الأول'), 28: (B2, 'ربيع الثاني والجماديان'), 29: (B2, 'أعمال عامة الشهور والنيروز'),
  30: (B3, 'مقدمة الزيارات'), 31: (B3, 'آداب الزيارة'), 32: (B3, 'الاستئذان لدخول الروضات'), 33: (B3, 'زيارة النبي والزهراء وأئمة البقيع'),
  34: (B3, 'زيارة أمير المؤمنين'), 35: (B3, 'الكوفة ومسجدها وزيارة مسلم'), 36: (B3, 'مسجد السهلة ومسجد زيد وصعصعة'),
  37: (B3, 'زيارة الإمام الحسين'), 38: (B3, 'زيارة الكاظمين'), 39: (B3, 'زيارة الإمام الرضا'), 40: (B3, 'زيارة أئمة سامراء والسرداب'),
  41: (B3, 'الزيارات الجامعة'), 42: (B3, 'زيارة الأنبياء وأبناء الأئمة والمؤمنين، وحديث الكساء')}
chs = [TIT[3] + (sections(CH(3), mskip),)]
chs.append((Q, 'السور القرآنية', sections([b for n in range(4, 12) for b in CH(n)], lambda t: 'السور القرآنیة' in t)))
for n in range(12, 43): chs.append(TIT[n] + (sections(CH(n), mskip),))
write('mafatih', {'title': 'مفاتيح الجنان', 'source': 'مفاتيح الجنان للشيخ عباس القمي (الترجمة العربية، مركز القائمية بأصفهان)، من نسخة OpenShiaLib'}, chs)

# --- الصحيفة السجادية ---
s = json.load(open(f'{SRC}/sahifa/content/ar/book.json'))['chapters']
sch = []
for c in s:
    n = int(c['id'][3:])
    if not (6 <= n <= 89): continue
    g = 'أدعية الصحيفة' if n <= 67 else 'أدعية الأيام' if n <= 74 else 'المناجاة الخمس عشرة'
    t = re.sub(r'\s*(فقال)?\s*:?\s*$', '', norm(c['title']))
    sch.append((g, t, [{'t': t, 'p': paras(c['blocks'])}]))
write('sahifa', {'title': 'الصحيفة السجادية', 'source': 'الصحيفة السجادية الكاملة، من أدعية الإمام زين العابدين عليه السلام، من نسخة OpenShiaLib'}, sch)
