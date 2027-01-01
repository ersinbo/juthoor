let lessonBooks=[]
function lessonShelf(selected){
 const titles=['What is this?','Near and far','Describing things','Places and actions']
 main.innerHTML=title('First lessons')+'<p>Each lesson builds on the words and grammar from earlier readings. Read a scene, listen to the sentences and try both questions.</p>'+
 '<div class="actions lessonLinks">'+titles.map((_,i)=>go('Lesson '+(i+1),'lessons/'+(i+1))).join('')+'</div>'+
 [1,2,3,4].map(n=>'<h2 class="lessonHeading" id="lesson'+n+'" tabindex="-1">Lesson '+n+' · '+titles[n-1]+'</h2>'+
 '<article class="panel lessonGuide">'+(n===1?
 '<p>Point to something close with <b lang="ar">هَٰذَا</b> (this). Ask <b lang="ar">مَا هَٰذَا؟</b> about an object or <b lang="ar">مَنْ هَٰذَا؟</b> about a person.</p><p><b lang="ar">هَٰذَا كِتَابٌ.</b> means “This is a book.” Arabic leaves “is” understood. Add <b lang="ar">أَ</b> to ask <b lang="ar">أَهَٰذَا كِتَابٌ؟</b> (Is this a book?). Answer with <b lang="ar">نَعَمْ</b> (yes) or <b lang="ar">لَا</b> (no).</p>':
 n===2?'<p>Use <b lang="ar">ذَٰلِكَ</b> (that) for something farther away. Both pointing words here refer to masculine singular nouns.</p><p><b lang="ar">هَٰذَا قَلَمٌ وَذَٰلِكَ كِتَابٌ.</b> means “This is a pen and that is a book.” The connecting word <b lang="ar">وَ</b> attaches to what follows it.</p>':
 n===3?'<p>Compare <b lang="ar">كِتَابٌ</b> (a book) with <b lang="ar">الْكِتَابُ</b> (the book). In <b lang="ar">الْكِتَابُ جَدِيدٌ.</b> (The book is new), the second word tells us about the book. Both words are nominative, but only the first has the article.</p><p>Listen for the lām in <b lang="ar">الْقَمَرُ</b> (the moon). Before a sun letter, as in <b lang="ar">الشَّمْسُ</b> (the sun), the next consonant doubles instead.</p>':
 '<p>Ask <b lang="ar">أَيْنَ الْكِتَابُ؟</b> (Where is the book?). In <b lang="ar">الْكِتَابُ عَلَى الْمَكْتَبِ.</b> (The book is on the desk), the noun after <b lang="ar">عَلَى</b> is genitive. Look for the same pattern after <b lang="ar">فِي</b> (in), <b lang="ar">مِنْ</b> (from) and <b lang="ar">إِلَى</b> (to).</p><p>Follow the action in <b lang="ar">شَرِبَ يَاسِرٌ مَاءً.</b> (Yasir drank water). The verb comes first, then the person who drank, then the direct object. Compare the endings <b lang="ar">ـٌ</b> and <b lang="ar">ـً</b>.</p>')+'</article>'+
 lessonBooks.filter(x=>x.lesson===n).map(x=>'<a class="item lessonCard" href="#read/'+x.id+'"><strong>'+esc(x.en)+'</strong><small>'+esc(x.desc)+(db.pos[x.id]?.practised?' · Practised ✓':db.pos[x.id]?.done?' · Completed':'')+'</small><p>'+esc(x.setting)+'</p>'+bookStats(x)+'</a>').join('')).join('')
 if(/^[1-4]$/.test(selected)){
  const heading=document.getElementById('lesson'+selected)
  heading.focus({preventScroll:true})
  heading.scrollIntoView()
 }
}
function lessonPage(parts){
 const scenes=[]
 for(const p of parts){
  if(!scenes.length||p.scene)scenes.push([])
  scenes.at(-1).push(p)
 }
 return scenes.map(scene=>(scene[0].scene?'<h3 class="sceneTitle"><span>'+String(active.x.parts.slice(0,scene[0].order+1).filter(p=>p.scene).length).padStart(2,'0')+'</span>'+esc(scene[0].scene)+'</h3>':'')+gradedPage(scene)).join('')
}
