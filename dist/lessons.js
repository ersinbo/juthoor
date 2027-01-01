let lessonBooks=[]
function lessonShelf(){
 main.innerHTML=title('First lessons')+'<p>Read a question, say your answer, then listen to the reply. Each scene uses only the words and patterns introduced so far.</p>'+
 [1,2].map(n=>'<h2>Lesson '+n+' · '+(n===1?'What is this?':'Near and far')+'</h2>'+
 '<article class="panel">'+(n===1?
 '<p>Point to something close with <b lang="ar">هَٰذَا</b> (this). Ask <b lang="ar">مَا هَٰذَا؟</b> about an object or <b lang="ar">مَنْ هَٰذَا؟</b> about a person.</p><p><b lang="ar">هَٰذَا كِتَابٌ.</b> means “This is a book.” Arabic leaves “is” understood. Add <b lang="ar">أَ</b> to ask <b lang="ar">أَهَٰذَا كِتَابٌ؟</b> (Is this a book?). Answer with <b lang="ar">نَعَمْ</b> (yes) or <b lang="ar">لَا</b> (no).</p>':
 '<p>Use <b lang="ar">ذَٰلِكَ</b> (that) for something farther away. Both pointing words here refer to masculine singular nouns.</p><p><b lang="ar">هَٰذَا قَلَمٌ وَذَٰلِكَ كِتَابٌ.</b> means “This is a pen and that is a book.” The connecting word <b lang="ar">وَ</b> attaches to what follows it.</p>')+'</article>'+
 lessonBooks.filter(x=>x.lesson===n).map(x=>'<a class="item" href="#read/'+x.id+'"><strong>'+esc(x.en)+'</strong><small>'+esc(x.desc)+(db.pos[x.id]?.practised?' · Practised ✓':db.pos[x.id]?.done?' · Completed':'')+'</small><p>'+esc(x.setting)+'</p>'+bookStats(x)+'</a>').join('')).join('')
}
function lessonPage(parts){
 const scenes=[]
 for(const p of parts){
  if(!scenes.length||p.scene)scenes.push([])
  scenes.at(-1).push(p)
 }
 return scenes.map(scene=>(scene[0].scene?'<h3 class="sceneTitle"><span>'+String(active.x.parts.slice(0,scene[0].order+1).filter(p=>p.scene).length).padStart(2,'0')+'</span>'+esc(scene[0].scene)+'</h3>':'')+gradedPage(scene)).join('')
}
