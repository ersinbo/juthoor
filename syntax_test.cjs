const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>require('./dist/'+name+'.json')
const ctx=vm.createContext({active:{},currentWord:{dataset:{}},esc:String,highlight:t=>t,load:async name=>read(name),norm:w=>w.replace(/[\p{M}ـ۞۩]/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي')})
for(const name of ['study','syntax','text-review','fiqh','sentences','narration'])vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),ctx)
ctx.db={cards:{}}
const profiles={},forms=[],ids=new Map()
const sounds=vm.runInContext(fs.readFileSync('dist/word-index.js','utf8')+';wordOffsets',ctx)
async function test(){
 const gaps={};let count=0,total=0,context=0,unparsed=0
 async function check(id,parts){
  if(!parts[0].info)await ctx.annotate(id,parts)
  ctx.active.x={id}
  count++
  const freq=new Map()
  for(const p of parts){
   if(!id.startsWith('q')){
    const parts=ctx.sentenceSlices(p.a)
    assert.equal(parts.join(''),p.a)
    for(const text of parts){
     const key=text.trim().normalize('NFC').replaceAll('ـ','')
     assert(sounds[key]||vm.runInContext('narration',ctx)[text.trim()],id+' missing clip '+text)
    }
   }
   const rows=ctx.syntaxPart(p)
   assert.equal(rows.length,p.info.length,id)
   const tokens=p.a.match(/[\p{Script=Arabic}\p{M}]+/gu).filter(ctx.isWord)
   for(const [index,a] of rows.entries()){
    const word=tokens[index],base=ctx.norm(word),idKey=ctx.cardId(word,a)
    const form=[base,idKey],key=JSON.stringify(form)
    if(!ids.has(key))ids.set(key,forms.push(form)-1)
    const idx=ids.get(key)
    freq.set(idx,(freq.get(idx)||0)+1)
    if(id.startsWith('q'))assert(a.recording?.[0]?.length,id+' '+word)
    else assert(sounds[word.normalize('NFC').replaceAll('ـ','')],id+' '+word)
    ctx.currentWord.dataset.index=index
    const html=ctx.grammarLesson(tokens[index],{...a,part:p})
    assert(!html.includes('Limited analysis'),id+' '+tokens[index])
    total++
    if(a.syntax||a.grammar)context++
    if(id.startsWith('f')){
     assert(a.reviewed&&a.gloss&&a.grammar&&a.lemma&&a.pos,id+' '+tokens[index])
     assert(html.includes(a.grammar))
    }
    if(!a.pos&&!a.syntax){unparsed++;gaps[id[0]]=(gaps[id[0]]||0)+1}
    assert(!/undefined|\[object Object\]/.test(a.grammar||a.syntax),id)
   }
  }
  profiles[id]=[...freq].flat()
 }
 for(const [i,c] of read('arabic').entries())await check('q'+i,c.verses.map(v=>({a:v.text,n:v.id})))
 for(const [i,h] of read('nawawi40').hadiths.entries())await check('h'+i,ctx.readingPassages(h.arabic).map(a=>({a})))
 for(const [i,x] of read('samples').entries())await check('s'+i,[{a:x[1]}])
 for(const x of [...read('graded'),...read('conversations'),...read('lessons'),...ctx.buildFiqh(read('fiqh'))])await check(x.id,x.parts)
 assert.equal(count,241)
 const out='const vocabularyIndex='+JSON.stringify({forms,profiles})+';\n'
 if(process.argv.includes('--index'))fs.writeFileSync('dist/profiles.js',out)
 else assert(fs.readFileSync('dist/profiles.js','utf8')===out,'Run node syntax_test.cjs --index')
 assert.equal(unparsed,0)
 console.log({count,total,context,unparsed,gaps})
}
test().catch(e=>{console.error(e);process.exitCode=1})
