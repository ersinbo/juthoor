let dialogues=[]
function dialogueShelf(){
  const done=dialogues.filter(x=>db.pos[x.id]?.practised).length
  main.innerHTML=title('Everyday conversations')+
    '<p>Practise a short exchange in Modern Standard Arabic. Choose a role, say your lines aloud, then reveal the Arabic to compare. All 12 conversations include offline narration.</p>'+
    '<p class="muted">'+done+' of '+dialogues.length+' conversations practised · Each includes a reading question and a grammar question.</p>'
  searchable(dialogues.map(x=>({...x,search:[x.en,x.ar,x.task,x.level,x.english,x.body,practiceBank[x.id].topic].join(' ')})),
    x=>'<a class="item dialogueCard" href="#read/'+x.id+'">'+row('<strong>'+esc(x.en)+'</strong>',ar(x.ar))+
      '<small>'+esc(x.desc)+(db.pos[x.id]?.practised?' · Practised ✓':db.pos[x.id]?.done?' · Completed':'')+'</small>'+
      '<p>'+esc(x.task)+'</p>'+bookStats(x)+'</a>')
}

function roleOptions(x){
  const roles=[...new Set(x.parts.map(p=>p.speaker))]
  return '<div class="roleOptions"><p>'+esc(x.task)+'</p>'+
    '<label>Practise as <select id="roleSelect" onchange="setRole(this.value)">'+
    '<option value="">Read both parts</option>'+roles.map(r=>'<option value="'+esc(r)+'" '+(active.role===r?'selected':'')+'>'+esc(r)+'</option>').join('')+
    '</select></label><small id="roleHint"></small></div>'
}
function setRole(role){
  clearPreview()
  stopRecording()
  active.role=role
  $('#roleHint').textContent=role?'Try saying each hidden line in Arabic before revealing it.':''
  for(const turn of main.querySelectorAll('.turn')){
    const conceal=turn.dataset.speaker===role
    turn.querySelector('.spoken').hidden=conceal
    turn.querySelector('.cue').hidden=!conceal
  }
}
function revealLine(button){
  const turn=button.closest('.turn')
  turn.querySelector('.spoken').hidden=false
  turn.querySelector('.cue').hidden=true
  turn.querySelector('.word')?.focus({preventScroll:true})
}
function dialoguePage(parts){
  return '<section class="conversation" data-page="'+parts[0].page+'">'+parts.map(p=>
    '<div class="turn" data-speaker="'+esc(p.speaker)+'">'+row('<strong>'+esc(p.speaker)+'</strong>',
      btn('Play line','playLine('+p.order+')'))+
      '<div class="cue" hidden><p>'+esc(p.b)+'</p>'+btn('Reveal Arabic','revealLine(this)')+'</div>'+
      '<div class="spoken"><p class="ar" lang="ar" dir="rtl"><span data-sentence="'+p.order+'">'+renderArabic(p)+'</span></p>'+
      (db.hide?'':'<div class="naturalLine"><p lang="en" dir="ltr"><span data-part="'+p.order+'">'+esc(p.b)+'</span></p></div>'+
        (p.literal===p.b?'':'<details class="literalLine"><summary>Literal English</summary><p lang="en" dir="ltr"><span data-part="'+p.order+'">'+esc(p.literal)+'</span></p></details>'))+
      '</div></div>').join('')+'</section>'
}
function playLine(order){
  const select=$('#partChoice')
  if(select)select.value=String(listeningParts().findIndex(p=>p.order===order))
  speakReading()
}
function nextLesson(x){
  const group=x.lesson?lessonBooks:(x.task?dialogues:samples).filter(t=>t.level===x.level)
  const next=group[group.indexOf(x)+1]
  return next?'<a class="nextLesson" href="#read/'+next.id+'">Next · '+esc(next.level)+' · '+esc(next.en)+'</a>':''
}
