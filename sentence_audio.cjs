const fs=require('node:fs'),vm=require('node:vm')
const read=name=>require('./dist/'+name+'.json')
const ctx=vm.createContext({})
const run=name=>vm.runInContext(fs.readFileSync('dist/'+name+'.js','utf8'),ctx)
run('sentences')
run('narration')
const narration=vm.runInContext('narration',ctx)
const lines=new Set()
function add(text,replace=false){
 const pieces=ctx.sentenceSlices(text)
 if(pieces.join('')!==text)throw Error('Missing characters')
 for(const piece of pieces){
  const line=piece.trim()
  if((replace||!narration[line])&&/[ء-يٱ]/.test(line))lines.add(line)
 }
}
for(const [,text] of read('samples'))add(text)
for(const h of read('nawawi40').hadiths)add(h.arabic)
const f=read('fiqh')
for(const x of [...f.practice,...read('graded'),...read('conversations')])for(const p of x.parts)add(p.a,!!x.level&&!x.task)
for(const p of f.original)add(p.a)
process.stdout.write(JSON.stringify([...lines]))
