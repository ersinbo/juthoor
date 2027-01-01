"""Check all pronunciation slices, rating buckets, lesson quizzes and offline playback."""
from playwright.sync_api import sync_playwright
import sys,json
url=sys.argv[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome')
 p=b.new_page(viewport={'width':375,'height':845})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.set_default_timeout(12000)
 p.goto(url+'#lessons')
 p.wait_for_selector('.lessonTopic')
 assert p.locator('.lessonTopic').count()==6
 assert not p.locator('.lessonCard').count()
 p.wait_for_function('navigator.serviceWorker.controller != null',timeout=90000)
 p.context.set_offline(True)
 p.reload()
 for n,count in enumerate([4,4,4,4,2,2],1):
  p.click(f'.lessonTopic[href="#lessons/{n}"]')
  p.wait_for_selector('.lessonGuide')
  assert p.locator('.lessonCard').count()==count
  assert p.locator('.bookStats').count()==count
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if n<6:
   p.click(f'.lessonNav a[href="#lessons/{n+1}"]')
   p.wait_for_selector(f'.lessonNav a[href="#lessons/{n}"]')
  p.click('.lessonNav a[href="#lessons"]')
  p.wait_for_selector('.lessonTopic')
 for story in json.load(open('dist/lessons.json')):
  p.goto(url+'#read/'+story['id'])
  p.wait_for_function('id=>active?.x.id===id',arg=story['id'])
  assert p.locator('.word').count()==sum(len(v['info']) for v in story['parts'])
  p.click('.wordProfile summary')
  assert p.locator('.mixKey>span').count()==7
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),story['id']
  for i,q in enumerate(story['practice']['questions']):
   p.locator('#questions fieldset').nth(i).get_by_role('button',name=q['choices'][0],exact=True).click()
  assert 'Both correct' in p.inner_text('#score')
  p.locator('.sentencePlay').first.click()
  p.wait_for_function('player?.currentTime>0 && player.src.startsWith("data:audio")')
  p.click('#stopPage')
  if story['id']=='m1':
   p.locator('.word').nth(1).click()
   p.locator('#quick-levels button').nth(3).click()
   assert p.evaluate('profileFor(active.x).known===18')
   assert '18 of 42' in p.inner_text('.wordProfile summary')
   p.locator('#word-bar .word-actions button').first.click()
   p.wait_for_function('player?.currentTime>0')
   p.reload()
   p.wait_for_selector('.wordProfile')
   assert '18 of 42' in p.inner_text('.wordProfile summary')
   p.click('.wordProfile summary')
   p.locator('.word').first.click()
   p.click('#word-audio button')
   p.wait_for_function('player?.currentTime>0 && player.playbackRate===0.7')
   p.evaluate('stopRecording()')
 print('Twenty offline readings and 40 checks passed',flush=True)
 for shelf,count in [('lessons/1',4),('fiqh',31),('hadith',42),('quran',114),('samples',26),('conversations',12)]:
  p.goto(url+'#'+shelf)
  p.wait_for_function('n=>document.querySelectorAll(".bookStats").length===n',arg=count)
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),shelf
  assert p.locator('.bookStats .mixBar').count()==count
  if shelf=='lessons/1':
   card=p.locator('.bookStats').first
   assert '% known' not in card.inner_text()
   assert 'Good 42.9%' in card.inner_text() and 'Unrated 57.1%' in card.inner_text()
   assert 'Vocabulary estimate' not in card.inner_text()
 for id in ['q1','h2','f5','m8','m11','m15','s13','s26']:
  p.goto(url+'#read/'+id)
  p.wait_for_function('id=>active?.x.id===id',arg=id)
  assert p.evaluate("""()=>{
    active.pages.flat().forEach(p=>tokensOf(p.a).forEach((w,i)=>{
     const id=cardId(w,p.info[i]);db.cards[id]={id,w,rating:i%7===6?null:i%7}
    }))
    const a=profileFor(active.x),b=profileFor(active.x,active.pages.flat())
    return JSON.stringify(a)===JSON.stringify(b)&&a.total===a.ratings.reduce((a,b)=>a+b)
  }"""),id
  if id.startswith('q'):continue
  p.evaluate('()=>{speak(words[0]);speak(words[1]);speak(words[2])}')
  p.wait_for_function('player?.currentTime>0')
  assert p.evaluate('async()=>player.src===new URL(clips[words[2]]||await packedSound(words[2]),location.href).href')
 assert p.evaluate('''()=>{
  const text={id:'u555',body:'سَمَاءٌ سَمَاءٌ قَلَمٌ'}
  db.cards['سماء']={rating:3}
  db.cards['قلم']={rating:0}
  const f=profileFor(text)
  return f.total===3&&f.known===2&&f.unique===2&&f.mastered===1&&f.ratings[0]===1
 }''')
 print('All collections, rating distributions and rapid audio switching passed',flush=True)
 assert p.evaluate("""async()=>{
  const c={w:'هَٰذَا'},rows=[Array(10).fill('')]
  const files=await ankiMedia([c],rows,true,()=>{})
  return files.size===1&&rows[0][9].includes('packed-')
 }""")
 print(p.evaluate("""async()=>{
  const ctx=new AudioContext(),items=Object.keys(wordOffsets)
  let min=100,max=0,peak=0
  for(let i=0;i<items.length;i+=12)await Promise.all(items.slice(i,i+12).map(async w=>{
    const clip=await ctx.decodeAudioData((await packedBytes(w)).slice().buffer)
    const pcm=clip.getChannelData(0)
    let top=0
    for(const v of pcm)top=Math.max(top,Math.abs(v))
    if(!(top>.05&&top<1.01&&clip.duration>.25))throw Error(w+' '+top+' '+clip.duration)
    peak=Math.max(peak,top);min=Math.min(min,clip.duration);max=Math.max(max,clip.duration)
  }))
  return {clips:items.length,min,max,peak}
 }"""),flush=True)
 assert not errors,errors
