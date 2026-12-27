// The same lexical IDs drive the reader, coverage and adaptive page breaks.
let fiqhBooks=[]
const units=['One Lord','Prayer and the divine names','Revelation and faith','Deeds and resurrection','Responsibility and belief','The language of the matn']
const parallels=[[1,4,26],[2,6,9],[3,23,28],[7,8,27],[11,12,14,24],[13,16,19],[17,18,21,22],[29,31]]
function buildFiqh({practice,original}){
  const books=[]
  function add(en,ar,parts,level){
    const body=parts.map(p=>p.a).join(' ')
    books.push({id:'f'+(books.length+1),en,ar,parts,body,level,desc:level+' · '+tokensOf(body).length+' words'})
  }
  practice.forEach(({en,ar,parts},i)=>{
    parts.forEach(p=>p.hint=fiqhHints[i])
    add(en,ar,parts,'Practice '+(books.length+1))
    if(i%4===3)add(units[i>>2]+' · Review','مُرَاجَعَةٌ',practice.slice(i-3,i+1).flatMap(x=>x.parts),'Review '+(1+(i>>2)))
  })
  add('Al-Fiqh al-Akbar','الْفِقْهُ الْأَكْبَرُ',original,'Original Arabic')
  return books
}
function pathStats(x){
  const map=occurrences(x.parts)
  let known=0,total=0
  for(const [id,n] of map){
    total+=n
    if(db.cards[id]?.rating>=4)known+=n
  }
  return Math.round(100*known/total)
}
function pathDone(){return fiqhBooks.filter(x=>db.pos[x.id]?.done).length}
function pathPlan(){
  let next=fiqhBooks.find(x=>!db.pos[x.id]?.done)
  if(!next)return fiqhBooks.at(-1)
  const resume=fiqhBooks.find(x=>x.id===db.last&&db.pos[x.id]&&!db.pos[x.id].done)
  if(resume)return resume
  if(db.pos[next.id])return next
  const i=fiqhBooks.indexOf(next)
  if(i>=30||i%5===4)return next
  // Prefer a manageable first encounter within this unit, then fill any gaps.
  const choices=fiqhBooks.slice(i,i+4-i%5).filter(x=>!db.pos[x.id]?.done)
  const score=x=>Math.abs(7-[...occurrences(x.parts).keys()].filter(k=>!db.cards[k]?.rating).length)
  return choices.sort((a,b)=>score(a)-score(b))[0]
}
function fiqhShelf(){
  const target=fiqhBooks.at(-1),next=pathPlan(),done=pathDone()
  main.innerHTML=go('← Library','')+title('Towards al-Fiqh al-Akbar')+
    '<article class="panel">'+row('<strong>'+done+' / 31 complete</strong>','<strong>'+pathStats(target)+'% matn vocabulary coverage</strong>')+
    '<div class="bar"><div style="width:'+done/31*100+'%"></div></div><p>'+ (done===31?'Revisit the original':db.pos[next.id]?'Continue':'Suggested next')+'</p>'+
    go(esc(next.en)+' →','read/'+next.id,'primary')+
    '<p>Each unit mixes everyday Islamic readings with simplified explanations. Every fifth reading revisits the preceding four without adding vocabulary.</p>'+
    '<details><summary>How the path adapts</summary><p>Your ratings on this device guide the next suggestion within each unit. Pages aim for 5–10 unfamiliar words, keeping sentences intact. Rate words as you read. Reopening a text recalculates the breaks. Continuous mode shows everything.</p><p>Coverage counts word occurrences rated Easy or Very easy, using the reading’s vocabulary entries. It estimates vocabulary readiness, not comprehension. Practice readings are teaching material, not quotations.</p></details></article>'+
    fiqhBooks.map((x,i)=>(i%5===0?'<h2>'+(i===30?'The original text':(1+i/5)+' · '+units[i/5])+'</h2>':'')+
      '<a class="item" href="#read/'+x.id+'">'+row('<strong>'+(i+1)+'. '+esc(x.en)+'</strong>',ar(x.ar))+
      '<small>'+x.desc+' · '+pathStats(x)+'% known'+(db.pos[x.id]?.done?' · Completed ✓':db.pos[x.id]?' · In progress':'')+'</small></a>').join('')
}
function pathLinks(x){
  const n=+x.id.slice(1)
  const related=parallels.find(g=>g.includes(n))||[]
  return (n===31?'<p>Arabic with the source’s partial vowels · <a href="https://alsunna.org/maktaba/alfiqh.htm" target="_blank" rel="noopener">Source edition ↗</a> · Contextual grammar and meanings reviewed. Notes flag unusual endings in the source.</p>':'')+
    (related.length?'<details><summary>Same theme at other levels</summary>'+related.filter(j=>j!==n).map(j=>go(j+'. '+esc(fiqhBooks[j-1].en),'read/f'+j)).join(' ')+'</details>':'')
}
function adaptivePages(parts){
  const pages=[]
  let seen=new Set(),size=0
  for(const [i,p] of parts.entries()){
    const ids=[...occurrences([p]).keys()].filter(k=>(db.cards[k]?.rating||0)<3)
    const n=tokensOf(p.a).length
    if(!pages.length||size+n>(db.limit||120)||(seen.size>=5&&new Set([...seen,...ids]).size>10)){
      pages.push([]);seen.clear();size=0
    }
    ids.forEach(k=>seen.add(k));size+=n
    p.order=i;p.page=pages.length-1;pages.at(-1).push(p)
  }
  return pages
}
