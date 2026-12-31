const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const read=name=>require('./dist/'+name+'.json')
const ctx=vm.createContext({active:{},currentWord:{dataset:{}},esc:String,highlight:t=>t,load:async name=>read(name),norm:w=>w.replace(/[\p{M}ـ۞۩]/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي')})
for(const name of ['study','syntax','text-review','fiqh'])vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),ctx)
async function test(){
 const gaps={};let count=0,total=0,context=0,unparsed=0
 async function check(id,parts){
  if(!parts[0].info)await ctx.annotate(id,parts)
  ctx.active.x={id}
  count++
  for(const p of parts){
   const rows=ctx.syntaxPart(p)
   assert.equal(rows.length,p.info.length,id)
   const tokens=p.a.match(/[\p{Script=Arabic}\p{M}]+/gu).filter(ctx.isWord)
   for(const [index,a] of rows.entries()){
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
 }
 for(const [i,c] of read('arabic').entries())await check('q'+i,c.verses.map(v=>({a:v.text,n:v.id})))
 for(const [i,h] of read('nawawi40').hadiths.entries())await check('h'+i,h.arabic.match(/(?:\S+\s*){1,100}/g).map(a=>({a})))
 for(const [i,x] of read('samples').entries())await check('s'+i,[{a:x[1]}])
 for(const x of [...read('graded'),...read('conversations'),...ctx.buildFiqh(read('fiqh'))])await check(x.id,x.parts)
 assert.equal(count,225)
 assert.equal(unparsed,0)
 console.log({count,total,context,unparsed,gaps})
}
test().catch(e=>{console.error(e);process.exitCode=1})
