const assert = require('node:assert/strict')
const fs = require('node:fs')
const read = f => JSON.parse(fs.readFileSync('dist/' + f + '.json'))
const recordings = read('recordings')
const arabic = read('arabic'),
  en = read('english-saheeh'),
  grammar = read('grammar').verses,
  passages = read('readings'),
  links = read('align')
assert.equal(arabic.length, 114)
assert.equal(en.length, 114)
assert.equal(read('nawawi40').hadiths.length, 42)
assert.equal(Object.keys(passages).length, 44)
let total = 0,
  matched = 0,
  count = 0,
  aligned = 0
for (const [i, c] of arabic.entries()) {
  assert.equal(c.verses.length, en[i].verses.length)
  assert.equal(c.verses.length, links['q' + i].length)
  for (const [j, v] of c.verses.entries()) {
    assert.equal(v.id, en[i].verses[j].id)
    const words = [...v.text.matchAll(/[\p{Script=Arabic}\p{M}]+/gu)].filter(m => /[ء-يٱ]/.test(m[0].replace(/ـ/g, '')))
    const row = grammar[i][j]
    assert.equal(row.length, words.length)
    assert.equal(recordings[i][j].length, row.length)
    total += row.length;
    matched += row.filter(Boolean).length;
    count++
    for (const [offset, phrase] of Object.entries(links['q' + i][j])) {
      assert.ok(Number(offset) < v.text.length && phrase.length > 0)
      aligned++
    }
  }
}
assert.equal(count, 6236)
assert.ok(matched / total > .95)
assert.ok(aligned > 10000)
for (let i = 0; i < 42; i++) {
  assert.ok(links['h' + i]);
  assert.ok(passages['h' + i].length)
}
const sw = fs.readFileSync('dist/sw.js', 'utf8')
for (const x of sw.split('assets=')[1].split(']')[0].matchAll(/'([^']+)'/g)) assert.ok(fs.existsSync('dist/' + x[1]), x[1])
assert.ok(fs.readFileSync('dist/app.js', 'utf8').includes('Add text'))
console.log({
  count,
  total,
  matched,
  aligned
})

// Exercise the same six review transitions used in the reader.
const vm = require('node:vm')
const ctx = {day:86400000,db:{reviews:[]}}
vm.createContext(ctx)
vm.runInContext(fs.readFileSync('dist/study.js','utf8'),ctx)
for (const [i,expected] of [10/1440,1,1,1,4,7].entries()) {
 const card={id:'test',ease:2.5,repetitions:0,interval:0}
 ctx.schedule(card,i)
 assert.equal(card.interval,expected)
 if(i===3){ctx.schedule(card,i);assert.equal(card.interval,6);ctx.schedule(card,i);assert.equal(card.interval,15)}
}
const clips=JSON.parse(fs.readFileSync('dist/voices.js','utf8').trim().slice('const clips='.length,-1))
for(const key of ['s0','s1',...passages.s0.map(x=>x[0]),...passages.s1.map(x=>x[0])]){
 assert.ok(/^speech\/[a-f0-9]+\.mp3$/.test(clips[key]),key)
 assert.ok(fs.statSync('dist/'+clips[key]).size>2000)
}
console.log(Object.keys(clips).length,'offline speech clips')
assert(fs.readFileSync('dist/vendor/anki-template.bin').subarray(0,15).toString()==='SQLite format 3')
const graded=read('graded')
assert.equal(graded.length,24)
const qRoots=read('root-index').roots
graded.forEach((story,i)=>{
 assert.equal(story.id,'s'+(i+2))
 if(i>=12){
  assert.equal(story.level,(i<17||i===22)?'A1':'A2')
  const words=story.parts.flatMap(p=>p.info)
  assert(words.length>=60&&story.focus.length===3)
  for(const r of story.focus)assert(qRoots[r]?.occurrences.length>=100&&words.some(w=>w.root===r),story.id+' '+r)
 }else assert.equal(story.level,['A1','A2','B1','B2','C1','C2'][Math.floor(i/2)])
 for(const part of story.parts){
  assert(part.b&&part.literal&&part.a)
  assert.equal(part.info.length,part.a.match(/[\p{Script=Arabic}\p{M}]+/gu).filter(w=>/[ء-يٱ]/.test(w)).length)
  assert(part.info.every(a=>a.gloss&&a.lemma&&a.pos))
 }
})

// Phrase anchors and narration keys must follow the actual, vocalised Arabic.
const stories=Object.fromEntries(read('samples').map(([_,body],i)=>['s'+i,body]))
const sentences=new Set()
const conversations=read('conversations')
assert.equal(conversations.length,12)
for(const [i,x] of conversations.entries()){
  assert.equal(x.id,'s'+(26+i))
  assert.equal(new Set(x.parts.map(p=>p.speaker)).size,2)
  for(const p of x.parts){
    assert.equal(p.info.length,p.a.match(/[ء-ٰٟٱ]+/gu).length)
    const en=p.b.match(/[a-zA-Z]+(?:['’][a-zA-Z]+)*/g)
    const covered=new Set()
    for(const word of p.info){
      assert(word.lemma&&word.gloss&&word.grammar&&word.pos&&word.reviewed)
      for(const j of word.englishPositions){
        assert(en[j],p.b)
        covered.add(j)
      }
    }
    assert.equal(covered.size,en.length,p.b)
  }
}
for(const x of [...graded,...conversations]){
  stories[x.id]=x.parts.map(p=>p.a).join(' ')
  for(const p of x.parts)sentences.add(p.a)
}
const bank=read('practice')
assert.deepEqual(Object.keys(bank).sort(),Object.keys(stories).sort())
for(const [id,lesson] of Object.entries(bank)){
  assert(lesson.topic&&lesson.phrase&&stories[id].includes(lesson.phrase),id)
  assert.equal(lesson.questions.length,2)
  for(const q of lesson.questions){
    assert(q.prompt&&q.explain&&q.choices.every(x=>x.trim()))
    assert.equal(q.choices.length,3)
    assert.equal(new Set(q.choices).size,3)
  }
}
const narration=JSON.parse(fs.readFileSync('dist/narration.js','utf8').trim().slice('const narration='.length,-1))
for(const [sentence,file] of Object.entries(narration)){
  assert(sentences.has(sentence),sentence)
  const hash=require('node:crypto').createHash('sha256').update(sentence).digest('hex').slice(0,16)
  assert.equal(file,'speech/'+hash+'.mp3')
  assert(fs.statSync('dist/'+file).size>=5000,file)
}
console.log(Object.keys(bank).length*2,'practice questions,',Object.keys(narration).length,'offline sentences')
const hadithGuide=read('hadith-guide'), reports=read('nawawi40').hadiths
assert.equal(hadithGuide.length,reports.length)
for(const [i,g] of hadithGuide.entries()){
  assert(g.title && g.note && g.phrase && reports[i].arabic.includes(g.phrase))
  if(g.aid)assert(g.aid.length>80)
}

for(const story of conversations){
  for(const p of story.parts)assert(narration[p.a],story.id+' missing offline dialogue audio')
}
