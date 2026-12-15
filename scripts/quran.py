"""يحوّل القرآن الكريم (نسخة OpenShiaLib/quran-karim، خط عثمان طه) لملفات JSON لكل سورة: public/quran/<n>.json
ويتأكد إن عدد الآيات بكل سورة مطابق للعدّ الكوفي المشهور (٦٢٣٦ آية)."""
import json, os, re, sys, unicodedata
SRC = os.environ.get('QURAN_SRC', 'src-books/quran-karim')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'quran')

# عدد آيات كل سورة (العدّ الكوفي)
COUNTS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
assert len(COUNTS) == 114 and sum(COUNTS) == 6236

NAMES = 'الفاتحة البقرة آل_عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق البروج الطارق الأعلى الغاشية الفجر البلد الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات العاديات'.split()
NAMES = [n.replace('_', ' ') for n in NAMES]
NAMES = NAMES[:100] + 'القارعة التكاثر العصر الهمزة الفيل قريش الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس'.split()
assert len(NAMES) == 114, len(NAMES)

# أخطاء طباعة بالنسخة الأصلية (مراجَعة وحدة وحدة)
FIXES = [
    (r'ال\(1\)ل', 'الل'),  # آل عمران ٤: علامة حاشية داخل كلمة «اللَّهِ»
    (r'\(48 ', '(48) '),  # سبأ ٤٨: القوس ناقص
    (r'1- ص ', ''),  # آل عمران ١٠: بقايا حاشية
]

def norm(s):
    s = s.replace('Your browser does not support the audio tag.', '').replace('ک', 'ك').replace('ی', 'ي').replace('‌', '').replace('\xa0', ' ')
    s = re.sub(r'\s+', ' ', s).strip()
    # واو العطف وفاء العطف لاصقة بالكلمة اللي بعدها (بالنسخة الأصلية بينهم مسافة)
    s = re.sub(r'(?<!\S)([وف]َ) (?=\S)', r'\1', s)
    s = unicodedata.normalize('NFC', s)
    for a, b in FIXES: s = re.sub(a, b, s)
    return s

book = json.load(open(f'{SRC}/content/fa/book.json'))
chs = [c for c in book['chapters'] if re.match(r'^\d+\. سوره', c['title'])]
assert len(chs) == 114, len(chs)
os.makedirs(OUT, exist_ok=True)
idx, bad = [], []
for n, c in enumerate(chs, 1):
    text = ' '.join(norm(b.get('text', '')) for b in c['blocks'] if b['type'] == 'p')
    parts = re.findall(r'(.+?)\s*\((\d+)\)', text)
    ayat = [p[0].strip() for p in parts]
    nums = [int(p[1]) for p in parts]
    basmala = ''
    if ayat: ayat[0] = re.sub(r'^سور[هة] \S+\s+', '', ayat[0])  # عنوان السورة لاصق بأول آية
    if n != 1 and ayat and ayat[0].startswith('بِسْمِ اللَّهِ'):
        # البسملة بأول السور (مو آية مرقّمة إلا بالفاتحة)
        m = re.match(r'^(بِسْمِ اللَّهِ الرَّحْمنِ الرَّحِيمِ)\s*(.*)$', ayat[0])
        if m: basmala, ayat[0] = m.group(1), m.group(2)
    if nums != list(range(1, len(nums) + 1)) or len(ayat) != COUNTS[n - 1] or any(not a for a in ayat):
        bad.append((n, len(ayat), COUNTS[n - 1]))
    json.dump({'n': n, 'name': NAMES[n - 1], 'basmala': basmala, 'ayat': ayat}, open(f'{OUT}/{n}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    idx.append({'n': n, 'name': NAMES[n - 1], 'count': len(ayat)})
json.dump({'title': 'القرآن الكريم', 'source': 'القرآن الكريم بخط عثمان طه (بنياد قرآن و عترت، طهران)، من نسخة OpenShiaLib', 'surahs': idx}, open(f'{OUT}/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('surahs', len(idx), 'ayat', sum(x['count'] for x in idx), 'bad', bad)
