"""آية اليوم: آيات مختارة، نصّها من نفس ملف القرآن (scripts/data/quran.json) ← src/lib/ayat.ts"""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
q = json.load(open(os.path.join(HERE, 'data', 'quran.json')))
REFS = [(2,152),(2,153),(2,186),(13,28),(94,5),(94,6),(39,53),(40,60),(2,45),(65,3),(14,7),(3,139),(11,115),(16,97),(20,114),(21,87),
  (25,74),(28,24),(29,69),(33,56),(42,23),(55,13),(64,11),(67,2),(2,155),(2,156),(2,216),(6,162),(7,56),(9,51),(9,105),(10,62),
  (12,86),(12,87),(13,11),(14,34),(15,99),(18,46),(20,25),(20,46),(26,80),(27,62),(30,21),(35,15),(39,10),(40,44),(49,13),(51,56),
  (52,48),(53,39),(93,5),(93,3),(99,7),(112,1),(2,201),(7,23),(3,8),(25,63),(17,80),(28,5),(21,105),(11,86),(3,200),(8,46),(17,24),(65,2)]
out = []
for s, a in REFS:
    sura = q[s - 1]; v = sura['verses'][a - 1]; assert v['id'] == a
    if len(v['text']) > 320: print('long, skipped', s, a); continue
    out.append({'s': s, 'a': a, 'n': sura['name'], 'ar': v['text']})
src = ('/** آية اليوم: آيات مختارة، نصّها بالرسم العثماني من scripts/data/quran.json (يتولّد من scripts/ayat.py) */\n'
  'export const AYAT: { s: number; a: number; n: string; ar: string }[] = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n\n'
  '/** آية اليوم: تتغيّر كل يوم بالترتيب، ونفسها للكل */\n'
  'export function ayaOf(day: string, shift = 0) {\n'
  '  const [y, m, d] = day.split("-").map(Number);\n'
  '  const n = Math.floor(Date.UTC(y, m - 1, d) / 86_400_000) + shift;\n'
  '  return AYAT[((n % AYAT.length) + AYAT.length) % AYAT.length];\n}\n')
open(os.path.join(HERE, '..', 'src', 'lib', 'ayat.ts'), 'w').write(src)
print(len(out), 'ayat')
