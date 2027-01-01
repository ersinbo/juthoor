"""Render public word forms using local Piper and pack independent MP3s into offline shards."""
from pathlib import Path
import hashlib,json,os,re,subprocess,sys,unicodedata
import numpy as np
from piper import PiperVoice,SynthesisConfig
out=Path(__file__).parent/'dist'
cache=Path(sys.argv[2])
cache.mkdir(exist_ok=True,parents=True)
def read(k):return json.loads((out/(k+'.json')).read_text())
def key(s):return unicodedata.normalize('NFC',s.replace('ـ',''))
def collect():
    words=set()
    def add(a):
        words.update(key(w) for w in re.findall(r'[\u0621-\u065f\u0670\u0671]+',a) if re.search('[ء-يٱ]',w))
    for _,a in read('samples'):add(a)
    for x in read('nawawi40')['hadiths']:add(x['arabic'])
    f=read('fiqh')
    for p in f['original']:add(p['a'])
    for x in f['practice']+read('conversations')+read('graded'):
        for p in x['parts']:add(p['a'])
    if (out/'lessons.json').exists():
        for x in read('lessons'):
            if x['lesson']>2:continue
            for p in x['parts']:
                add(p['a'])
                words.add(key(p['a']))
    return sorted(words)
def spoken(w):
    # eSpeak needs the long vowel in the demonstratives made explicit. Never modify displayed text.
    for a,b in [('هَٰذَا','هَاذَا'),('هَذَا','هَاذَا'),('هَٰذِهِ','هَاذِهِ'),('هَذِهِ','هَاذِهِ'),('ذَٰلِكَ','ذَالِكَ'),('ذَلِكَ','ذَالِكَ')]:
        w=w.replace(a,b)
    # Arabic eSpeak drops the long vowel in vocalised forms of Allah.
    def name(match):
        prefix=match[1]
        onset={'':'أَ','و':'وَ','ف':'فَ','ب':'بِ','ل':'لِ','ت':'تَ'}[prefix]
        return onset+'لْلَاه'+(match[2] or 'ْ')
    w=re.sub(r'(?<![ء-يً-ٰ])لِ?ل[َّٰ]*هِ(?![ء-يً-ٰ])','لِلْلَاهِ',w)
    w=w.replace('فَوَاَللَّهِ','فَوَلْلَاهِ')
    w=re.sub(r'(?<![ء-يً-ٰ])([وفبلت]?)[َِ]?(?:[اٱ]َ?)?لل[َّٰ]*ه([َُِْ]?)(?![ء-يً-ٰ])',name,w)
    return w.replace('ٱ','ا').replace('ءَا','آ')
def render(text,sentence=False):
    f=cache/(hashlib.sha256((('sentence2:' if sentence else '')+text).encode()).hexdigest()+'.mp3')
    if f.exists():return f.read_bytes()
    # Short breath groups keep long quotations intelligible.
    groups=[]
    pending=[]
    for word in text.split():
        pending.append(word)
        if sentence and (len(pending)>=18 or (len(pending)>=6 and word.endswith(('،','؛',':',',')))):
            groups.append(' '.join(pending))
            pending=[]
    if pending:groups.append(' '.join(pending))
    chunks=[c.audio_float_array for group in groups for c in voice.synthesize(group,line_config if sentence else config)]
    if not chunks:raise ValueError(text)
    samples=np.concatenate(chunks)
    voiced=np.flatnonzero(abs(samples)>.012)
    if not voiced.size:raise ValueError(text)
    samples=samples[max(0,voiced[0]-1200):voiced[-1]+2200]
    rms=np.sqrt(np.mean(samples**2))
    samples*=min(.135/rms,.82/np.max(abs(samples)))
    pcm=(np.pad(samples,(1900,3800))*32767).astype('<i2').tobytes()
    data=subprocess.run(['lame','--silent','-r','-s','22.05','-m','m','-b','64','-','-'],input=pcm,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True).stdout
    assert len(data)>2000,text
    f.write_bytes(data)
    return data
voice=PiperVoice.load(sys.argv[1])
import onnxruntime as ort
opt=ort.SessionOptions()
opt.intra_op_num_threads=2
voice.session=ort.InferenceSession(sys.argv[1],sess_options=opt,providers=['CPUExecutionProvider'])
voice.use_tashkeel=False
line_config=SynthesisConfig(length_scale=1.09,noise_scale=.32,noise_w_scale=.21)
config=SynthesisConfig(length_scale=1.19,noise_scale=.35,noise_w_scale=.22)
index={}
bundle=bytearray()
folder=out/'sounds'
folder.mkdir(exist_ok=True)
shards=[]
def flush():
    if not bundle:return
    path='sounds/'+hashlib.sha256(bundle).hexdigest()[:16]+'.bin'
    (out/path).write_bytes(bundle)
    shards.append(path)
    bundle.clear()
items=collect()
lines=json.loads(subprocess.check_output(['node','sentence_audio.cjs']))
boundary=len(items)
items+=sorted(set(map(key,lines))-set(items))
# Append later lessons separately so existing offline files remain reusable.
old_end=len(items)
# Preserve pack boundaries when adding a new pair of lessons.
sentence_keys=set(items[boundary:old_end])
breaks={boundary,old_end}
lessons=read('lessons')
for first in range(3,max(x['lesson'] for x in lessons)+1,2):
    extra_words=set()
    extra_lines=set()
    for lesson in lessons:
        if lesson['lesson'] not in (first,first+1):continue
        for part in lesson['parts']:
            extra_lines.add(key(part['a']))
            extra_words.update(key(w) for w in re.findall(r'[ء-يً-ٰٱ]+',part['a']))
    breaks.add(len(items))
    items+=sorted(extra_words-set(items))
    breaks.add(len(items))
    new_lines=extra_lines-set(items)
    sentence_keys.update(new_lines)
    items+=sorted(new_lines)
print(len(items),'forms',flush=True)
for i,w in enumerate(items):
    if i in breaks:flush()
    data=render(spoken(w),w in sentence_keys)
    if len(bundle)+len(data)>480000:flush()
    index[w]=[len(shards),len(bundle),len(data)]
    bundle.extend(data)
    if i%25==0:print(i,w,flush=True)
flush()
(out/'word-index.js').write_text('const wordPacks='+json.dumps(shards)+',wordOffsets='+json.dumps(index,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(shards),'packs',len(index),'keys',flush=True)
