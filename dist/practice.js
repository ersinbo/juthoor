// Only public, built-in IDs may be copied. Personal text never goes in the URL.
async function copyReadingLink(){
  const id=active.x.id
  if(!/^[sqhfm]\d+$/.test(id))return
  const url=new URL(location.href)
  url.search=''
  url.hash='read/'+id
  try{
    await navigator.clipboard.writeText(url.href)
    msg('Reading link copied')
  }catch{
    dialog('<label>Copy this reading link<input readonly value="'+esc(url.href)+'"></label>')
    $('dialog input').select()
  }
}

let practiceBank={}
function practiceBlock(x){
  const lesson=practiceBank[x.id]
  if(!lesson)return ''
  return '<aside class="practice" aria-label="Story practice"><div class="row"><h3>Check your understanding</h3>'+
    '<small id="score" aria-live="polite"></small></div><div id="questions"></div>'+nextLesson(x)+'</aside>'
}

function setupPractice(){
  if(!$('#questions'))return
  const id=active.x.id,lesson=practiceBank[id]
  const labels=['Reading','Grammar · '+lesson.topic]
  const completed=active.solved??=new Set()
  function updateScore(){
    $('#score').textContent=completed.size+' of 2 correct'
    if(completed.size===2){
      if(!db.pos[id].practised){db.pos[id].practised=true;save()}
      $('#score').textContent='Both correct ✓'
    }
  }
  updateScore()
  lesson.questions.forEach((question,i)=>{
    const field=document.createElement('fieldset')
    field.innerHTML='<legend>'+esc(labels[i])+'</legend>'+
      (i===1?'<p class="phrase" dir="rtl" lang="ar">'+esc(lesson.phrase)+'</p>':'')+
      '<p>'+esc(question.prompt)+'</p><div class="answerList"></div><div class="explanation" aria-live="polite"></div>'
    const options=field.querySelector('.answerList'),feedback=field.querySelector('.explanation')
    const order=[0,1,2]
    for(let n=2;n>0;n--){
      const k=Math.floor(Math.random()*(n+1))
      ;[order[n],order[k]]=[order[k],order[n]]
    }
    for(const n of order){
      const choice=document.createElement('button')
      choice.textContent=question.choices[n]
      if(/^[\u0600-\u06ff]/.test(choice.textContent)){choice.lang='ar';choice.dir='rtl'}
      choice.onclick=()=>{
        if(completed.has(i))return
        for(const v of options.children)v.removeAttribute('aria-pressed')
        choice.setAttribute('aria-pressed','true')
        if(n){
          feedback.textContent=i?'Try again. Look closely at the highlighted phrase.':'Try again. Check the sequence of events in the story.'
          return
        }
        completed.add(i)
        field.classList.add('solved')
        for(const v of options.children)v.setAttribute('aria-disabled','true')
        feedback.textContent='Correct. '+question.explain
        updateScore()
      }
      if(completed.has(i)){
        field.classList.add('solved')
        choice.setAttribute('aria-disabled','true')
        if(!n)choice.setAttribute('aria-pressed','true')
        feedback.textContent='Correct. '+question.explain
      }
      options.append(choice)
    }
    $('#questions').append(field)
  })
}
