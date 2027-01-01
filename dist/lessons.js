let lessonBooks=[]
const lessonTopics=[
 {title:'What is this?',example:'هَٰذَا كِتَابٌ',meaning:'This is a book.'},
 {title:'Near and far',example:'هَٰذَا قَلَمٌ وَذَٰلِكَ كِتَابٌ',meaning:'This is a pen and that is a book.'},
 {title:'Describing things',example:'الْكِتَابُ جَدِيدٌ',meaning:'The book is new.'},
 {title:'Places and actions',example:'الْكِتَابُ عَلَى الْمَكْتَبِ',meaning:'The book is on the desk.'},
 {title:'Matching adjectives',example:'الْبَيْتُ الْكَبِيرُ',meaning:'The big house.'},
 {title:'Possession with iḍāfa',example:'بَابُ الْبَيْتِ',meaning:'The door of the house.'}
]
function lessonArabic(s){return '<b lang="ar" dir="rtl">'+esc(s)+'</b>'}
function lessonGuide(n){
 const a=lessonArabic
 const guides=[
  '<p>Point to something close with '+a('هَٰذَا')+' (this). Ask '+a('مَا هَٰذَا؟')+' about an object or '+a('مَنْ هَٰذَا؟')+' about a person.</p><p>'+a('هَٰذَا كِتَابٌ.')+' means “This is a book.” Arabic leaves “is” understood. Add '+a('أَ')+' to ask '+a('أَهَٰذَا كِتَابٌ؟')+' (Is this a book?). Answer with '+a('نَعَمْ')+' (yes) or '+a('لَا')+' (no).</p>',
  '<p>Use '+a('ذَٰلِكَ')+' (that) for something farther away. Both pointing words here refer to masculine singular nouns.</p><p>'+a('هَٰذَا قَلَمٌ وَذَٰلِكَ كِتَابٌ.')+' means “This is a pen and that is a book.” The connecting word '+a('وَ')+' attaches to what follows it.</p>',
  '<p>Compare '+a('كِتَابٌ')+' (a book) with '+a('الْكِتَابُ')+' (the book). In '+a('الْكِتَابُ جَدِيدٌ.')+' (The book is new), the second word tells us about the book. Both words are nominative, but only the first has the article.</p><p>Listen for the lām in '+a('الْقَمَرُ')+' (the moon). Before a sun letter, as in '+a('الشَّمْسُ')+' (the sun), the next consonant doubles instead.</p>',
  '<p>Ask '+a('أَيْنَ الْكِتَابُ؟')+' (Where is the book?). In '+a('الْكِتَابُ عَلَى الْمَكْتَبِ.')+' (The book is on the desk), the noun after '+a('عَلَى')+' is genitive. Look for the same pattern after '+a('فِي')+' (in), '+a('مِنْ')+' (from) and '+a('إِلَى')+' (to).</p><p>Follow the action in '+a('شَرِبَ يَاسِرٌ مَاءً.')+' (Yasir drank water). Here the verb comes first, then the person who drank, then the direct object. Compare the endings '+a('ـٌ')+' and '+a('ـً')+'.</p>',
  '<p>An adjective describing a noun usually follows it. In '+a('الْبَيْتُ الْكَبِيرُ')+' (the big house), both words are definite. The adjective agrees with the noun in definiteness, gender, number and case. With non-human plurals, adjectives usually take feminine singular agreement.</p><p>Compare '+a('الْبَيْتُ كَبِيرٌ')+' (The house is big). Here the indefinite adjective is the predicate of a sentence.</p>',
  '<p>The iḍāfa is a noun construction that often expresses possession. In '+a('بَابُ الْبَيْتِ')+' (the door of the house), the first noun has no article or tanwīn. The second noun is genitive.</p><p>The first noun’s case depends on its role in the sentence. In this example, the definite second noun makes the whole construction definite.</p>'
 ]
 return '<article class="panel lessonGuide"><h2>Grammar guide</h2>'+guides[n-1]+'</article>'
}
function lessonProgress(n){
 const books=lessonBooks.filter(x=>x.lesson===n)
 const done=books.filter(x=>db.pos[x.id]?.done).length
 const practised=books.filter(x=>db.pos[x.id]?.practised).length
 return '<span class="lessonProgress"><span>'+done+' of '+books.length+' readings completed</span><progress max="'+Math.max(1,books.length)+'" value="'+done+'" aria-label="Lesson '+n+' reading progress"></progress>'+(practised?'<small>'+practised+' practised</small>':'')+'</span>'
}
function lessonShelf(selected){
 const n=/^[1-6]$/.test(selected||'')?Number(selected):0
 if(!n){
  main.innerHTML=title('First lessons')+'<p>Work through six topics in order. Choose a lesson to read its guide and practise with short scenes.</p>'+
   '<div class="lessonTopics">'+lessonTopics.map((topic,i)=>
    '<a class="lessonTopic" href="#lessons/'+(i+1)+'"><span class="lessonNumber">Lesson '+(i+1)+'</span><h2>'+esc(topic.title)+'</h2>'+
    '<span class="lessonExample" lang="ar" dir="rtl">'+esc(topic.example)+'</span><span class="lessonMeaning">'+esc(topic.meaning)+'</span>'+
    lessonProgress(i+1)+'</a>').join('')+'</div>'
  return
 }
 const topic=lessonTopics[n-1]
 const nav='<div class="lessonNav" role="navigation" aria-label="Lesson navigation">'+go('← All lessons','lessons')+
  (n>1?go('← Previous lesson','lessons/'+(n-1)):'')+
  (n<lessonTopics.length?go('Next lesson →','lessons/'+(n+1)):'')+'</div>'
 main.innerHTML=nav+title('Lesson '+n+' · '+topic.title)+lessonProgress(n)+lessonGuide(n)+
  '<h2>Readings</h2><div class="lessonReadings">'+lessonBooks.filter(x=>x.lesson===n).map(x=>{
   const p=db.pos[x.id]
   const status=p?.practised?'Practised ✓':p?.done?'Completed':p?.total?'In progress':''
   return '<a class="item lessonCard" href="#read/'+esc(x.id)+'"><strong>'+esc(x.en)+'</strong><small>'+esc(x.desc)+(status?' · '+status:'')+'</small><p>'+esc(x.setting)+'</p>'+bookStats(x)+'</a>'
  }).join('')+'</div>'
}
function lessonPage(parts){
 const scenes=[]
 for(const p of parts){
  if(!scenes.length||p.scene)scenes.push([])
  scenes.at(-1).push(p)
 }
 return scenes.map(scene=>(scene[0].scene?'<h3 class="sceneTitle"><span>'+String(active.x.parts.slice(0,scene[0].order+1).filter(p=>p.scene).length).padStart(2,'0')+'</span>'+esc(scene[0].scene)+'</h3>':'')+gradedPage(scene)).join('')
}
