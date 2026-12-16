# تفسير الميزان للعلامة الطباطبائي (رحمه الله): نصّ الكتاب من books.rafed.net (٢٠ جزءًا، ملفات Word)
# يتحوّل لملف لكل سورة: public/mizan/<رقم السورة>.json = [[من آية, إلى آية, [فقرات]], ...]
# الاستخدام: python3 scripts/mizan.py TXT_DIR OUT_DIR QURAN_DIR
#   TXT_DIR: الأجزاء محوّلة لنص (soffice --convert-to txt) بالترتيب، OUT_DIR: public/mizan، QURAN_DIR: public/books/quran
import re, sys, os, json, glob

TXT, OUT, QDIR = sys.argv[1:4]
files = sorted(glob.glob(f"{TXT}/*.txt"), key=lambda f: int(re.search(r"(\d+)\.txt$", f).group(1)))
assert len(files) == 20, files

BAYAN = re.compile(r"^\(?\s*بيان\s*\)?$")
NUM = re.compile(r"ـ\s*(\d{1,3})(?!\d)|\((\d{1,3})\)")
HARAKA = re.compile(r"[ً-ْ]")
# سطور مو من النص: رأس الصفحة «( 16 ـ الميزان ـ 7 )»، فاصل الحواشي، الحواشي «(1) ...»، أرقام الصفحات
def NOISE(l):
    return bool(re.match(r"^\(?\s*\d+\s*ـ\s*الميزان\s*ـ\s*\d+\s*\)?$", l) or re.match(r"^[_\-ـ]{5,}$", l)
                or (re.match(r"^\(\d+\)\s", l) and not quranic(l)) or re.match(r"^\d{1,4}$", l))

def quranic(l):
    letters = len(re.findall(r"[\u0621-\u064A]", l)) or 1
    return len(HARAKA.findall(l)) / letters >= 0.35

def ayah_nums(line):
    """أرقام الآيات في سطر من نصّ القرآن (فيه تشكيل كثير وأرقام آيات)، وإلا None"""
    nums = [int(a or b) for a, b in NUM.findall(line)]
    letters = len(re.findall(r"[ء-ي]", line)) or 1
    if not nums or len(HARAKA.findall(line)) / letters < 0.35:
        return None
    return nums

# عدد آيات كل سورة من مصحف التطبيق، للتحقق
def qcount(c):
    d = json.load(open(f"{QDIR}/{c}.json"))
    t = " ".join(p for s in d["sections"] for p in s["p"])
    ns = [int(x.translate(str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789"))) for x in re.findall(r"﴿([٠-٩]+)﴾", t)]
    return max(ns) if ns else 0
COUNT = [qcount(c) for c in range(114)]

surahs = [[] for _ in range(114)]  # [من, إلى, فقرات]
cur = -1
pending = None  # المقطع الحالي (نضيف له الفقرات لين يبدأ اللي بعده)
for f in files:
    L = [l.strip() for l in open(f, encoding="utf-8-sig") if l.strip()]
    # بداية كل مقطع: سطور الآيات اللي قبل «بيان» مباشرة
    starts = {}
    for i, l in enumerate(L):
        if not BAYAN.match(l):
            continue
        j, nums, first = i - 1, [], None
        while j >= 0:
            if NOISE(L[j]):  # فواصل الصفحات والحواشي داخل كتلة الآيات
                j -= 1
                continue
            n = ayah_nums(L[j])
            if n is None and nums and quranic(L[j]) and not re.match(r"^\(\d+\)\s", L[j]):
                n = []  # أول سطر من الآية ورقمها في السطر اللي بعده
            if n is None:
                break
            nums = n + nums
            first = j
            j -= 1
        if nums:
            starts[first] = (i, nums)
    i = 0
    while i < len(L):
        if i in starts:
            b, nums = starts[i]
            lo, hi = min(nums), max(nums)
            # سورة جديدة: بدأت الآيات من ١، أو رجعت الأرقام لورا، أو زادت على عدد آيات السورة الحالية
            last = surahs[cur][-1] if cur >= 0 and surahs[cur] else None
            if cur < 0 or (last and (lo == 1 and last[1] > 1 or lo < last[0] or hi > COUNT[cur])):
                cur += 1
                # لو مقطع البداية لسورة ما انلقط، نتأكد إن الأرقام تناسب السورة (تفادي الإزاحة)
                while cur < 113 and hi > COUNT[cur]:
                    cur += 1
            pending = [lo, hi, []]
            surahs[cur].append(pending)
            i = b + 1
            continue
        if pending is not None and not NOISE(L[i]):
            pending[2].append(L[i])
        i += 1

print("surahs found:", cur + 1)
bad = []
for c in range(114):
    got = max((p[1] for p in surahs[c]), default=0)
    if got != COUNT[c]:
        bad.append((c + 1, got, COUNT[c]))
print("mismatches (surah, mizan max, real):", bad[:40], len(bad))
for c in range(114):
    if surahs[c] and surahs[c][0][0] != 1: print("starts late:", c + 1, surahs[c][0][:2])
    if not surahs[c]: print("empty:", c + 1)
# سد الفجوات: فجوة صغيرة غالبًا خطأ ترقيم في المصدر فتتبع المقطع اللي بعدها،
# والكبيرة كتلة آيات ما انكشفت فنصّها أصلًا داخل المقطع اللي قبلها
gaps = 0
for c in range(114):
    P = surahs[c]
    for k in range(1, len(P)):
        e = max(x[1] for x in P[:k])
        if P[k][0] > e + 1:
            gaps += 1
            if P[k][0] - e - 1 <= 3:
                P[k][0] = e + 1
            else:
                P[k - 1][1] = P[k][0] - 1
print("gaps filled:", gaps)
os.makedirs(OUT, exist_ok=True)
for c in range(114):
    json.dump([[a, b, ps] for a, b, ps in surahs[c]], open(f"{OUT}/{c + 1}.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("total MB:", sum(os.path.getsize(f"{OUT}/{c + 1}.json") for c in range(114)) / 1e6)
