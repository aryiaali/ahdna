"""يحوّل «الباب الثاني: أعمال أشهر السنة» من مفاتيح الجنان (نسخة رافد، تحقيق مجمع إحياء الثقافة الإسلامية)
لكتاب في public/books/amaal، ويطلّع src/lib/amaal-days.ts: كل ليلة ويوم لها أعمال ← مكانها في الكتاب.
الاستعمال: python3 scripts/amaal.py <ملف النص المحوّل من الـ doc>"""
import json, os, re, sys, unicodedata
SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'public', 'books', 'amaal')

lines = open(SRC, encoding='utf-8').read().split('\n')
a = next(i for i, l in enumerate(lines) if l.strip() == 'الباب الثاني')
b = next(i for i, l in enumerate(lines) if i > a and l.strip() == 'الباب الثالث')
L = lines[a + 4:b]

def tidy(s):
    s = s.replace('ک', 'ك').replace('‌', ' ').replace(' ', ' ')
    s = re.sub(r'\s*\(\d+\)', '', s)  # أرقام الحواشي
    s = re.sub(r'\s+', ' ', s).strip()
    return unicodedata.normalize('NFC', s)

# نشيل الحواشي (_____ وبعدها «1 ـ ...») ونلصق الفقرة اللي قطعتها الصفحة
text, skip, glue = [], False, False
for l in L:
    t = l.strip()
    if t.startswith('_____'):
        skip = True; continue
    if skip and re.match(r'^\d+\s*ـ', t): continue
    if skip:
        skip = False
        glue = bool(text) and not re.search(r'[.:»؟!)]\s*$', text[-1])
    if not t: continue
    t = tidy(t)
    if not t: continue
    if glue: text[-1] += ' ' + t; glue = False
    else: text.append(t)

plain = lambda s: re.sub(r'[ً-ْٰـ]', '', s).replace('أ', 'ا').replace('إ', 'ا').replace('آ', 'ا').replace('ى', 'ي').replace('ة', 'ه')
ORD = {'الواحده': 1, 'الاول': 1, 'الاولي': 1, 'الثاني': 2, 'الثانيه': 2, 'الثالث': 3, 'الثالثه': 3, 'الرابع': 4, 'الرابعه': 4, 'الخامس': 5, 'الخامسه': 5,
       'السادس': 6, 'السادسه': 6, 'السابع': 7, 'السابعه': 7, 'الثامن': 8, 'الثامنه': 8, 'التاسع': 9, 'التاسعه': 9, 'العاشر': 10, 'العاشره': 10}
def day_of(h):
    """«اليوم الخامس والعشرون» ← 25، «ليلة النصف» ← 15، «اليوم الأخير» ← 'last'"""
    p = plain(h)
    m = re.match(r'^(?:اعمال )?(اليوم|الليله|ليله|يوم)\s+(.*)$', p)
    if not m: return None
    w = m.group(2)
    if w.startswith('النصف'): return 15
    if w.startswith('الاخير'): return 'last'
    if w.startswith('الثلاثون'): return 30
    if w.startswith('العشرون'): return 20
    if w.startswith('الحادي عشر') or w.startswith('الحاديه عشر'): return 11
    ws = w.split()
    if not ws or ws[0] not in ORD: return None
    n = ORD[ws[0]]
    if len(ws) > 1 and ws[1].startswith('عشر'): n += 10
    elif len(ws) > 1 and ws[1].startswith('والعشر'): n += 20
    return n

CH_MONTH = [7, 8, 9, 10, 11, 12, 1, 2, 3, None, None]
CH_TITLE = ['شهر رجب', 'شهر شعبان', 'شهر رمضان', 'شهر شوال', 'شهر ذي القعدة', 'شهر ذي الحجة', 'شهر محرم', 'شهر صفر', 'شهر ربيع الأول',
            'ربيع الثاني وجمادى الأولى والآخرة', 'أعمال عامة الشهور']

# عناوين ما بعدها «:» في النص
FIXED = [('اليوم الثالث من الشهر سنة إحدى عشرة توفيت فاطمة', 'اليوم الثالث من جمادى الآخرة'),
         ('اليوم التاسع يوم عرفة', 'اليوم التاسع: يوم عرفة')]
NOT_HEAD = ['لَيْلَةَ بَدْرٍ']
chapters, cur, nosplit = [], None, False
def new_sec(t): cur['s'].append({'t': t, 'p': []})
i = 0
while i < len(text):
    t = text[i]
    if plain(t).startswith('الفصل'):
        cur = {'t': CH_TITLE[len(chapters)], 's': [{'t': 'فضله وأعماله العامة' if len(chapters) < 9 else 'مقدمة', 'p': []}]}
        chapters.append(cur)
        i += 1
        while i < len(text) and plain(text[i]).startswith('في ') and len(text[i]) < 120 and not cur['s'][0]['p']:
            i += 1  # سطر «في ...» تحت الفصل
        if len(chapters) == 3 and i < len(text) and 'خطبه' in plain(text[i - 1]):
            pass
        continue
    if cur and plain(t).startswith(plain('في صلوات الليالي ودعوات')):
        new_sec('صلوات الليالي ودعوات الأيام'); nosplit = True; i += 1; continue
    if nosplit and not plain(t).startswith('الفصل'):
        cur['s'][-1]['p'].append(t); i += 1; continue
    nosplit = False
    for pre, nt in FIXED:
        if plain(t).startswith(plain(pre)) and cur:
            new_sec(nt); cur['s'][-1]['p'].append(t); break
    else: pre = None
    if pre: i += 1; continue
    p = plain(t)
    head = re.match(r'^((?:اعمال )?(?:اليوم|الليله|ليله|يوم)\s[^:]{2,60}?)\s*:\s*(.*)$', p)
    whole = not any(t.startswith(x) for x in NOT_HEAD) and len(t) < 60 and re.match(r'^(?:اعمال )?(?:اليوم|الليله|ليله|يوم)\s', p)
    is_dua = (head and plain(head.group(2)).startswith('اللهم')) or any(t.startswith(x) for x in NOT_HEAD)
    if cur and (whole or (head and not is_dua)):
        title = t.split(':')[0].strip() if ':' in t and len(t.split(':', 1)[1].strip()) > 1 else t.rstrip(' :')
        if whole and cur['s'][-1]['t'] == title: i += 1; continue
        # «ليلة المبعث» بسطر وبعده «الليلة السابعة والعشرون : هي ليلة المبعث» = نفس القسم
        prev = cur['s'][-1]
        if head and not prev['p'] and day_of(prev['t']) is None and len(prev['t']) < 40 and prev['t'] not in ('فضله وأعماله العامة', 'مقدمة'):
            prev['t'] = f"{title} ({prev['t']})"; prev['p'].append(t); i += 1; continue
        new_sec(title)
        if not whole: cur['s'][-1]['p'].append(t)
        i += 1; continue
    if cur and (plain(t).startswith('القسم') or plain(t).startswith('المطلب')) and len(t) < 120:
        title = t.split(':', 1)[1].strip() if ':' in t and len(t.split(':', 1)[1].strip()) > 3 else ''
        if not title and i + 1 < len(text) and plain(text[i + 1]).startswith('في ') and len(text[i + 1]) < 120:
            title = text[i + 1]; i += 1
        title = re.sub(r'^في ', '', title).strip() or t
        new_sec(title); i += 1; continue
    if cur and t.startswith('واعلم أنّ أول ليلة من ليالي الجمعة من رجب تسمى ليلة الرغائب'):
        new_sec('ليلة الرغائب'); cur['s'][-1]['p'].append(t); new_sec('من أعمال الشهر'); i += 1; continue
    if cur: cur['s'][-1]['p'].append(t)
    i += 1

for c in chapters:
    c['s'] = [s for s in c['s'] if s['p']]
    for s in c['s']:
        # «القسم الأول :» وتحته «ما يعمّ الليالي والأيام» = عنوان واحد
        if plain(s['t']).startswith('القسم') and len(s['p'][0]) < 90 and len(s['p']) > 1:
            s['t'] = s['t'].rstrip(' :') + ': ' + s['p'].pop(0).rstrip(' :')
        if s['t'].startswith('الأعمال العامة التي تؤدى'): s['t'] = 'الأعمال العامة لكل أيام الشهر'
        s['t'] = re.sub(r'\s*وفيه?ا? اعمال$', '', s['t']).replace('وفيهِ اعمال', '').strip()

def cut(x, n=110):
    x = re.sub(r'\s*\[[^\]]*\]', '', x).strip()
    for sep in ('. ', ' ، ', '، ', ' : '):
        k = x.find(sep, 25)
        if 0 < k <= n:
            r = x[:k].strip(' ،:.')
            # «أن يغتسل ، فعن ... قال» ← «أن يغتسل»
            if re.search(r'(قال|قالوا|أنه|أنّه)$', r) and ' ، ' in r: r = r[:r.find(' ، ')]
            return r
    return x if len(x) <= n else x[:x.rfind(' ', 0, n)] + '…'
ORDP = re.compile(r'^(?:ال(?:اول|ثاني|ثالث|رابع|خامس|سادس|سابع|ثامن|تاسع|عاشر|حادي عشر|ثاني عشر)|اولها)\s*:\s*')
def brief(sec):
    if sec['t'] == 'ليلة الرغائب':  # صفة الصلاة خطوة خطوة، من نص الكتاب
        x = sec['p'][0].split('وصفة هذه الصلاة :', 1)[1]
        return [y.strip(' ،.') for y in re.split(r'\s*،?\s*ثم\s+', x) if y.strip()][:6]
    """سطر لكل عمل من الأعمال المرقّمة (الأول : ...، الثاني : ...)، وإلا أول فقرة"""
    out = []
    for x in sec['p']:
        m = ORDP.match(plain(x))
        if m:
            k = x.find(':')
            out.append(cut(x[k + 1:].strip()))
    if not out:
        x = sec['p'][0]
        if ':' in x[:60] and day_of(x.split(':')[0].strip()) is not None: x = x.split(':', 1)[1].strip()
        out.append(cut(x, 160))
    return out[:6]

# كل ليلة ويوم ← مكانه
days = []
for ci, c in enumerate(chapters):
    for si, s in enumerate(c['s']):
        t = s['t']
        if t == 'ليلة الرغائب':
            days.append({'m': 7, 'd': 'raghaib', 'n': True, 'c': ci, 's': si, 't': t, 'b': brief(s)}); continue
        d = day_of(t)
        if d is None: continue
        m = CH_MONTH[ci]
        if ci == 9: m = 6  # وفاة الزهراء ومولدها في جمادى الآخرة
        if m is None: continue
        night = bool(re.match(r'^(?:اعمال )?(الليله|ليله)', plain(t)))
        days.append({'m': m, 'd': d, 'n': night, 'c': ci, 's': si, 't': t, 'b': brief(s)})

os.makedirs(OUT, exist_ok=True)
for f in os.listdir(OUT): os.remove(os.path.join(OUT, f))
idx = {'title': 'أعمال الشهور', 'source': 'مفاتيح الجنان للشيخ عباس القمي، الباب الثاني: أعمال أشهر السنة (تحقيق مجمع إحياء الثقافة الإسلامية، مكتبة رافد)',
       'chapters': [{'g': 'أعمال أشهر السنة', 't': c['t'], 's': [s['t'] for s in c['s']]} for c in chapters]}
json.dump(idx, open(os.path.join(OUT, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False)
for ci, c in enumerate(chapters):
    json.dump({'title': c['t'], 'sections': c['s']}, open(os.path.join(OUT, f'{ci}.json'), 'w', encoding='utf-8'), ensure_ascii=False)

ts = ['// يتولّد من scripts/amaal.py: كل ليلة ويوم لها أعمال خاصة في مفاتيح الجنان، ومكانها في كتاب «أعمال الشهور»',
      '// d: رقم اليوم الهجري، أو "last" لآخر الشهر، أو "raghaib" لليلة الرغائب. n: ليلة (تبدأ مغرب اليوم اللي قبل)',
      'export type AmaalDay = { m: number; d: number | "last" | "raghaib"; n: boolean; c: number; s: number; t: string; b: string[] };',
      'export const AMAAL_DAYS: AmaalDay[] = ' + json.dumps(days, ensure_ascii=False) + ';',
      '// الأعمال العامة لكل شهر: [فصل، قسم]',
      'export const AMAAL_GENERAL: Record<number, { c: number; s: number; b: string[] }> = ' + json.dumps({str(m): (lambda si: {'c': ci, 's': si, 'b': brief(chapters[ci]['s'][si])})(next(si for k in ('يعمّ', 'لكل أيام', 'العامة') for si, x in enumerate(chapters[ci]['s']) if k in x['t'])) for ci, m in enumerate(CH_MONTH) if m in (7, 8, 9)}, ensure_ascii=False) + ';',
      'export const AMAAL_CHAPTER: Record<number, number> = ' + json.dumps({str(m): ci for ci, m in enumerate(CH_MONTH) if m}) + ';', '']
open(os.path.join(ROOT, 'src', 'lib', 'amaal-days.ts'), 'w', encoding='utf-8').write('\n'.join(ts))
for ci, c in enumerate(chapters):
    print(ci, c['t'], len(c['s']), [s['t'][:40] for s in c['s']])
print(len(days), 'days')
