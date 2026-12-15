# تنزيل استفتاءات السيد السيستاني من sistani.org/arabic/qa إلى qa.json (ثم نسخه إلى public/qa.json)
# الاستخدام: curl -s https://www.sistani.org/arabic/qa/ -o WORK/qa.html && python3 scripts/qa_scrape.py WORK
import re, html, json, os, time, urllib.request, concurrent.futures as cf
import sys; S=sys.argv[1] if len(sys.argv)>1 else '.'; D=S+'/qa'; os.makedirs(D, exist_ok=True)
idx=open(S+'/qa.html').read()
topics=[]; seen=set()
for h,t in re.findall(r'href="/arabic/qa/(\d+)/"[^>]*>([^<]+)<',idx):
    if h not in seen and len(h)>=4: seen.add(h); topics.append((h,html.unescape(t).strip()))
def get(h):
    p=f'{D}/{h}.html'
    if os.path.exists(p) and os.path.getsize(p)>1000: return open(p).read()
    for i in range(4):
        try:
            r=urllib.request.urlopen(urllib.request.Request(f'https://www.sistani.org/arabic/qa/{h}/',headers={'User-Agent':'Mozilla/5.0'}),timeout=40).read().decode('utf-8','replace')
            open(p,'w').write(r); time.sleep(.3); return r
        except Exception as e: time.sleep(3*(i+1))
    return ''
def clean(x): return re.sub(r'\s+',' ',html.unescape(re.sub(r'<br\s*/?>','\n',x).replace('\n',' ') if False else re.sub(r'<[^>]+>',' ',re.sub(r'<br\s*/?>',' ',x)))).strip()
out=[]
with cf.ThreadPoolExecutor(4) as ex:
    pages=list(ex.map(get,[h for h,_ in topics]))
for (h,t),s in zip(topics,pages):
    qs=[]
    for qid,body in re.findall(r'<span id="q(\d+)">(.*?)<span class=disn>',s,re.S):
        m=re.search(r'السؤال</span>\s*:(.*?)<div class="b">\s*<span class="nvy">الجواب</span>\s*:(.*?)</div>',body,re.S)
        if m: qs.append([int(qid),clean(m.group(1)),clean(m.group(2))])
    subs=[x for x in re.findall(r'href="/arabic/qa/(\d+)/"',s.split('main-qa-content')[-1]) if len(x)<5 or x.startswith('0')]
    out.append({'id':h,'t':t,'qs':qs})
json.dump(out,open(S+'/qa.json','w'),ensure_ascii=False)
print(len(out),sum(len(x['qs']) for x in out),sum(1 for x in out if not x['qs']), [x['t'] for x in out if not x['qs']][:20])
