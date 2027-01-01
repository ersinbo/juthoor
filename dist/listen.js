function offlineReading(x){
  return !!x.lesson||!!clips[x.id]||!!x.parts?.every(p=>narration[p.a]||spokenSlices(p).every(t=>packedRef(t.trim())))
}
// The queue belongs to one reading and one play action. Ignore late events after navigation.
let session=null
function listeningParts(){
  return db.continuous?active.pages.flat():active.pages[page]
}
function listenBar(){
  const x=active.x,parts=listeningParts(),isQuran=x.id.startsWith('q')
  const label=isQuran?'Verse':x.task?'Line':x.parts?'Sentence':'Passage'
  const source=isQuran?'Alafasy · online':x.task&&parts.every(p=>narration[p.a])?'SILMA · offline':parts.every(p=>spokenSlices(p).every(t=>packedRef(t.trim())||narration[t.trim()]))?'Offline audio':'Device voice'
  return '<div class="listenBar">'+
    '<button class="primary" id="listenPage" onclick="toggleListening()"><span aria-hidden="true">▶</span> Listen</button>'+
    '<button id="stopPage" onclick="stopRecording()" hidden>Stop</button>'+
    '<select aria-label="Playback speed" id="pageRate" onchange="setReadingSpeed(this.value)">'+
    [0.7,0.85,1,1.15].map(n=>'<option value="'+n+'" '+(n===speed()?'selected':'')+'>'+n+'×</option>').join('')+'</select>'+
    (parts.length>1?'<select id="partChoice" aria-label="Listen to a single '+label.toLowerCase()+'" onchange="speakReading()"><option value="">All</option>'+
      parts.map((p,i)=>'<option value="'+i+'">'+label+' '+(p.n||p.order+1)+'</option>').join('')+'</select>':'')+
    (x.id.startsWith('u')?'':'<button aria-label="Copy link" title="Copy link" onclick="copyReadingLink()" class="copyLink"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l2-2"/></svg><span>Copy link</span></button>')+
    '<small id="listenStatus" aria-live="polite" data-source="'+esc(source)+'">'+source+'</small></div>'
}
function setReadingSpeed(n){
  db.speechRate=Number(n)
  save()
  if(player)player.playbackRate=speed()
  if(session?.device&&!session.paused)startItem(session)
}
function endListening(){
  if(session?.button){
    const button=session.button
    button.removeAttribute('data-stop')
    button.setAttribute('aria-label',button.title)
  }
  session=null
  main.querySelectorAll('.playingLine').forEach(el=>el.classList.remove('playingLine'))
  const status=$('#listenStatus')
  if(status){
    status.textContent=status.dataset.source
    $('#stopPage').hidden=true
    $('#listenPage').innerHTML='<span aria-hidden="true">▶</span> Listen'
  }
}
function toggleListening(){
  const s=session
  if(!s)return speakReading()
  if(!s.paused){
    s.paused=true
    if(s.device){
      // Some mobile engines cannot pause reliably. Resume from the start of this line.
      s.attempt=null
      speechSynthesis.cancel()
    }else s.audio.pause()
    $('#listenPage').textContent='Resume'
    $('#listenStatus').textContent=s.device?'Paused · Resume repeats this line':'Paused'
    return
  }
  s.paused=false
  $('#listenPage').textContent='Pause'
  if(s.device||s.loading)return startItem(s)
  $('#listenStatus').textContent=s.description
  const attempt=s.attempt
  s.audio.play().catch(()=>{
    if(s===session&&attempt===s.attempt&&!s.paused)startItem(s)
  })
}
function speakReading(single=null){
  stopRecording()
  const x=active.x,parts=listeningParts(),choice=$('#partChoice')?.value
  const quran=x.id.startsWith('q')
  if(single&&$('#partChoice'))$('#partChoice').value=''
  const selected=single?[single.p]:choice?[parts[Number(choice)]]:parts
  const queue=selected.flatMap(p=>{
    if(!single&&x.task&&narration[p.a])return [{p,src:narration[p.a],text:p.a}]
    return spokenSlices(p).flatMap((piece,i)=>{
      if(single&&i!==single.i)return []
      const text=piece.trim()
      return [{p,key:p.order+'-'+i,text,src:x.task||!packedRef(text)?narration[text]:null}]
    })
  })
  if(quran){
    const num=n=>String(n).padStart(3,'0')
    const chapter=Number(x.id.slice(1))+1
    const base='https://verses.quran.com/Alafasy/mp3/'
    for(const entry of queue)entry.src=base+num(chapter)+num(entry.p.n)+'.mp3'
    if(chapter!==1&&chapter!==9&&queue[0].p.n===1&&queue[0].p.a.startsWith('بِسْمِ'))
      queue.unshift({src:base+'001001.mp3',p:queue[0].p})
  }
  session={queue,single,index:0,quran,audio:new Audio(),device:false}
  if(single){
    const button=main.querySelector('[data-audio="'+single.p.order+'-'+single.i+'"] .sentencePlay')
    if(button){
      session.button=button
      button.dataset.stop='true'
      button.setAttribute('aria-label','Stop audio')
    }
  }
  $('#stopPage').hidden=false
  $('#listenPage').textContent='Pause'
  startItem(session)
}
async function startItem(s){
  if(s!==session)return
  const item=s.queue[s.index]
  if(!item){stopRecording();return}
  let {p,src,text}=item
  const attempt=Symbol()
  s.attempt=attempt
  const current=()=>session===s&&s.attempt===attempt&&!s.paused
  const next=()=>{if(current()){s.index++;startItem(s)}}
  const status=$('#listenStatus')
  const describe=source=>{
    status.textContent=s.description=source+' · '+(p.n?'Verse '+p.n:active.x.task?'Line '+(p.order+1):active.x.parts?'Sentence '+(p.order+1):'Passage '+(p.order+1))
  }
  main.querySelectorAll('.playingLine').forEach(el=>el.classList.remove('playingLine'))
  const line=(item.key&&main.querySelector('[data-audio="'+item.key+'"]'))||main.querySelector('[data-sentence="'+p.order+'"]')||document.getElementById('verse'+(p.n||'part'+p.order))?.querySelector('p.ar')
  line?.classList.add('playingLine')
  main.querySelector('.naturalLine [data-part="'+p.order+'"]')?.classList.add('playingLine')
  const fail=message=>{
    if(!current())return
    stopRecording()
    status.textContent=message
  }
  function device(){
    if(!current())return
    if(s.quran)return fail('Recitation unavailable. Check your internet connection and try again.')
    if(!window.speechSynthesis)return fail('No speech service available. Try a story with offline audio.')
    s.device=true
    if(player===s.audio)player=null
    window.speechSynthesis.cancel()
    const u=new SpeechSynthesisUtterance(text)
    const voice=selectedVoice()
    if(voice)u.voice=voice
    u.lang=voice?.lang||'ar-SA'
    u.rate=speed()
    u.onend=next
    u.onerror=()=>fail('Arabic speech unavailable. Choose an Arabic voice in Settings or try a story with offline audio.')
    describe('Device voice')
    speechSynthesis.speak(u)
  }
  const packed=!src&&!s.quran&&packedRef(text)
  if(packed){
    s.loading=true
    try{src=await packedSound(text)}catch{}
    if(!current())return
    s.loading=false
  }
  if(!src)return device()
  s.device=false
  const audio=s.audio
  player=audio
  audio.onended=next
  audio.src=src
  audio.playbackRate=speed()
  describe(s.quran?'Alafasy':packed?'Piper':'SILMA')
  audio.play().catch(device)
}
