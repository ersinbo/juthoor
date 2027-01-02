const $ = s => document.querySelector(s),
  main = $('main'),
  dlg = $('dialog'),
  esc = x => String(x ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'),
  norm = x => x.replace(/[\p{M}ـ۞۩]/gu, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي'),
  get = async f => {
    let r = await fetch(f + '.json');
    if (!r.ok) throw Error(f);
    return r.json()
  }, memo = {}, load = f => memo[f] ??= get(f).catch(e => {
    delete memo[f];
    throw e
  }), key = 'juthoor-1', levels = ['Unknown', 'Seen', 'Hard', 'Good', 'Easy', 'Very easy'], links = ['Library',
    'Vocabulary',
    'Roots', 'Review'
  ], day = 86400000
let temporary=false
function temporaryMode(){
  temporary=true
  const note=$('#storageNotice')
  note.hidden=false
  note.textContent='Browser storage is unavailable or unreadable. Progress will only last in this tab. Download a backup in Settings before leaving.'
}
function openLibrary(){
  try{
    const data=JSON.parse(localStorage.getItem(key)||'null')
    if(!data)return null
    if(!Array.isArray(data.texts)||!Array.isArray(data.reviews)||!data.cards||!data.pos||typeof data.last!=='string')throw Error()
    return data
  }catch{temporaryMode();return null}
}
let db = openLibrary() || {
    cards: {},
    texts: [],
    pos: {},
    reviews: [],
    last: 's0'
  },
  samples, chapters, hadith, active, words = [],
  page = 0,
  token = 0,
  timer

function msg(t) {
  clearTimeout(timer);
  $('[role=status]').textContent = t;
  timer = setTimeout(() => $('[role=status]').textContent = '', 4000)
}

function save() {
  if(temporary)return
  try {
    localStorage.setItem(key, JSON.stringify(db))
  } catch (e) {
    temporaryMode()
  }
}
const cards = () => Object.values(db.cards),
  due = () => cards().filter(c => c.due <= Date.now()).sort((a, b) => a.due - b.due),
  btn = (label, action, cl = '') => '<button class="' + cl + '" onclick="' + action + '">' + label + '</button>',
  go = (label, path, cl = '') => '<a class="btn ' + cl + '" href="#' + path + '">' + label + '</a>',
  ar = x => '<bdi lang="ar">' + esc(x) + '</bdi>',
  title = x => '<h1 dir="auto">' + esc(x) + (helpText.has(x)?infoButton(x):'') + '</h1>',
  row = (a, b) => '<div class="row">' + a + b + '</div>',
  actions = (...a) => '<div class="actions">' + a.join('') + '</div>'

function dialog(html) {
  clearPreview()
  dlg.innerHTML = row('<strong>Juthoor</strong>', btn('Close', 'dlg.close()')) + html;
  dlg.showModal();
  dlg.scrollTop = 0
}

function library() {
  return [...db.texts, ...samples, ...lessonBooks, ...dialogues, ...fiqhBooks, ...chapters.map((c, i) => ({
    id: 'q' + i,
    en: c.transliteration,
    ar: c.name,
    desc: c.translation + ' · ' + c.total_verses + ' verses'
  })), ...hadith.map((h, i) => ({
    id: 'h' + i,
    en: 'Hadith ' + (i + 1),
    ar: 'الحديث ' + (i + 1),
    desc: h.guide.title,
    guide:h.guide,
    hadithNumber:i+1
  }))]
}

function tile(x) {
  return '<a class="tile" href="#read/' + x.id + '"><span class="ar">' + esc(x.ar) + '</span><h3 dir="auto">' + esc(x.en) +
    '</h3><small>' + esc(x.desc || 'Personal text') + (db.pos[x.id]?.done ? ' · Completed' : db.pos[x.id] ? ' · Page ' + (db
      .pos[x.id].page + 1) + ' of ' + db.pos[x.id].total : '') + '</small>'+(x.id.startsWith('u')?bookStats(x):'')+'</a>'
}

function home() {
  storyReturnPath='samples'
  const all=library()
  let x=all.find(v=>v.id===db.last)||samples[0]
  if(db.pos[x.id]?.done&&(x.lesson||x.id.startsWith('s'))){
    const sameLevel=(x.lesson?lessonBooks:x.task?dialogues:samples).filter(v=>v.level===x.level&&!db.pos[v.id]?.done)
    x=sameLevel[0]||x
  }
  const p=db.pos[x.id],dueCount=due().length
  const lead=p?(p.done?'Read again':'Continue reading'):(x.level||'')+' · '+(practiceBank[x.id]?.topic||'Start reading')
  main.innerHTML = '<div class="libraryHeader">'+row(title('Your library'),btn('+ Add text','textReview()','primary'))+'</div>'+
    '<div class="hero"><article><div class="label">'+esc(lead)+'</div><h2 dir="auto">'+esc(x.en)+'</h2>'+
    '<div class="ar" lang="ar">'+esc(x.ar)+'</div>'+
    (p?'<div class="bar"><div style="width:'+Math.round((p.done?1:p.page/p.total)*100)+'%"></div></div>Page '+(p.page+1)+' of '+p.total:
      '<p>Read in Arabic with English alongside. Select a word to hear it, explore its root or save it for review.</p>')+
    actions(go(p?'Resume →':'Open reader →','read/'+x.id),go('Browse stories','samples','ghost'))+
    '</article></div>'+ '<section class="studyPaths"><h2>Choose a study path</h2><div class="pathChoices">'+
    '<article><small>Beginner · A1–A2</small><h3>Build your foundations</h3><p>Learn core sentence patterns in First lessons, then practise with short everyday stories.</p>'+
    go('First lessons →','lessons')+' '+go('Beginner stories →','samples/beginner')+'</article>'+
    '<article><small>Intermediate · B1–B2</small><h3>Read longer stories</h3><p>Practise connected passages and broader vocabulary with intermediate readings.</p>'+
    go('Intermediate stories →','samples/intermediate')+'</article></div></section>'+row('<h2>Collections</h2>', dueCount?go(dueCount+' due for review','review'):'<small>'+all.length+' readings</small>')+
    '<div class="grid collections">'+
    [{
      id:'lessons',ar:'الدُّرُوسُ الْأُولَى',en:'First lessons',desc:'Lessons 1–'+Math.max(...lessonBooks.map(x=>x.lesson))+' · '+lessonBooks.length+' guided readings'
    }, {
      id: 'samples',
      ar: 'نصوص قصيرة',
      en: 'Short readings',
      desc: samples.length+' stories · A1–C2 · Guided practice'
    }, {
      id:'conversations',ar:'حِوَارَات يَوْمِيَّة',en:'Everyday conversations',desc:dialogues.length+' dialogues · A1–B1 · Role-play'
    }, {
      id:'fiqh',ar:'الْفِقْهُ الْأَكْبَرُ',en:'Towards al-Fiqh al-Akbar',desc:pathDone()+' / 31 complete · Adaptive reading'
    }, {
      id: 'quran',
      ar: 'القرآن الكريم',
      en: 'Qur’an',
      desc: '114 surahs · English translation'
    }, {
      id: 'hadith',
      ar: 'الأربعون النووية',
      en: 'Nawawi’s Forty',
      desc: '42 hadiths · Arabic & English'
    }].map(x => tile(x).replace('#read/', '#')).join('') + '</div>' + (db.texts.length ?
      '<h2>My texts</h2><div class="grid">' + db.texts.map(tile).join('') + '</div>' : '') + progress() + '<p class="muted privacy">Your library and progress stay in this browser. <a href="#settings">Download a backup</a> before changing devices or clearing site data.</p>'
}

function searchable(list, render) {
  main.innerHTML +=
    '<input type="search" dir="auto" placeholder="Search Arabic or English" aria-label="Search"><div id="results"></div>';
  let input = $('main input');
  let levels,longOnly,offlineOnly
  if(list.some(x=>x.level)){
   input.insertAdjacentHTML('beforebegin','<div id="readingLevels" class="actions" role="group" aria-label="Reading level">'+['All levels',...new Set(list.map(x=>x.level))].map((name,i)=>'<button data-level="'+(i?name:'')+'" aria-pressed="'+(!i)+'">'+name+'</button>').join('')+'</div>')
   levels=$('#readingLevels')
   if(location.hash.startsWith('#samples/')){
    const selected=location.hash.split('/')[1]
    const group=selected==='beginner'?['A1','A2']:selected==='intermediate'?['B1','B2']:null
    if(group)for(const button of levels.children)button.setAttribute('aria-pressed',String(group.includes(button.dataset.level)))
    else if(/^[ABC][12]$/.test(selected))for(const button of levels.children)button.setAttribute('aria-pressed',String(button.dataset.level===selected))
   }
   if(list.some(x=>x.focus)){
   levels.insertAdjacentHTML('afterend','<label class="longFilter"><input type="checkbox" id="longBeginner"> Longer beginner stories · A1 and A2</label>')
   $('#longBeginner').parentElement.insertAdjacentHTML('afterend','<label class="longFilter"><input type="checkbox" id="offlineAudio"> Offline narration</label>')
   offlineOnly=$('#offlineAudio')
   offlineOnly.onchange=filter
   longOnly=$('#longBeginner')
   longOnly.onchange=()=>{
    if(longOnly.checked)levels.firstElementChild.click()
    filter()
   }
   }
   levels.onclick=e=>{
    if(!e.target.matches('button'))return
    if(longOnly&&/^[BC]/.test(e.target.dataset.level))longOnly.checked=false
    for(const button of levels.children)button.setAttribute('aria-pressed',String(button===e.target))
    if(location.hash.startsWith('#samples')){
      storyReturnPath='samples'+(e.target.dataset.level?'/'+e.target.dataset.level:'')
      history.replaceState(null,'','#'+storyReturnPath)
      $('.filterNotice')?.remove()
    }
    filter()
   }
  }

  function filter() {
    let q = norm(input.value.toLowerCase());
    const selected=[...(levels?.querySelectorAll('[aria-pressed=true]')||[])].map(b=>b.dataset.level)
    $('#results').innerHTML = list.filter(x => (!offlineOnly?.checked||offlineReading(x))&&(!longOnly?.checked||x.focus)&&(!selected.length||selected.includes('')||selected.includes(x.level))&&norm(x.search.toLowerCase()).includes(q)).map(render).join('') ||
      '<p>No matching entries.</p>'
  }
  input.oninput = filter;
  filter()
}

function collection(t) {
  main.innerHTML = title({
    samples: 'Short readings',
    quran: 'Qur’an',
    hadith: 'Nawawi’s Forty'
  } [t]) + credit(t[0]);
  if(t==='hadith')main.innerHTML+='<p>Search by number, topic or Arabic wording. Open a reading for a short language note and a link to the full reference.</p>'
  if(t==='samples'){
    const group=location.hash.split('/')[1]
    storyReturnPath=['beginner','intermediate','A1','A2','B1','B2','C1','C2'].includes(group)?'samples/'+group:'samples'
    if(storyReturnPath!=='samples')main.innerHTML+='<p class="filterNotice">'+
      (group==='beginner'?'Beginner · A1–A2':group==='intermediate'?'Intermediate · B1–B2':group)+' · <a href="#samples">Clear level filter</a> · <a href="#">Back to Library</a></p>'
    const done=samples.filter(x=>db.pos[x.id]?.practised).length
    main.innerHTML+='<p>Start with A1 for short, everyday sentences. B1–B2 introduce longer stories, and C1–C2 explore style and inference.</p>'+
      '<p class="muted">Practice completed for '+done+' of '+samples.length+' stories · Levels are approximate.</p>'
  }
  searchable(library().filter(x => !x.task&&x.id[0] === t[0]).sort((a,b)=>t==='samples'?a.level.localeCompare(b.level):0).map((x, i) => ({
    ...x,
    i,
    search: [x.en, x.ar, x.desc, ...(x.guide?[hadith[i].arabic,hadith[i].english.narrator,x.guide.aid,x.guide.incomplete?'':hadith[i].english.text,x.guide.note]:[]), practiceBank[x.id]?.topic, practiceBank[x.id]?.phrase, ...(x.focus||[]), i + 1].join(' ')
  })), x => '<a class="item" href="#read/' + x.id + '">' + row('<strong>' + (x.i + 1) + '. ' + esc(x.en) + '</strong>',
    ar(x.ar)) + '<small>' + (x.guide?'<span class="hadithTopic">'+esc(x.desc)+'</span>':esc(x.desc)) + (practiceBank[x.id]?' · '+esc(practiceBank[x.id].topic)+(offlineReading(x)?' · Offline audio':'')+(db.pos[x.id]?.practised?' · Practised ✓':''):'') + (db.pos[x.id]?.done ? ' · Completed' : db.pos[x.id] ?
    ' · Page ' + (db.pos[x.id].page + 1) + ' of ' + db.pos[x.id].total : '') + '</small>'+bookStats(x)+'</a>')
}

function hadithNote(x){
  if(!x.guide)return ''
  return '<aside class="guide"><details><summary>Language note · '+esc(x.guide.title)+'</summary>'+
    '<p class="ar" dir="rtl" lang="ar">'+esc(x.guide.phrase)+'</p><p>'+esc(x.guide.note)+'</p>'+
    (x.guide.aid&&!x.guide.incomplete&&!db.hide?'<strong>Study summary</strong><p>'+esc(x.guide.aid)+'</p>':'')+'</details>'+
    '<a href="https://sunnah.com/nawawi40:'+x.hadithNumber+'" target="_blank" rel="noopener noreferrer">Read Hadith '+x.hadithNumber+' on Sunnah.com</a></aside>'
}

function credit(k) {
  return k === 'q' ?
    '<p class="muted">Arabic © <a href="https://tanzil.net">Tanzil Project</a> · Saheeh International, Noor International Center · <a href="https://quranenc.com/en/browse/english_saheeh/">QuranEnc 1.1.2</a> · <a href="NOTICE.txt">Notice</a></p>' :
    k === 'h' ?
    '<p class="muted"><a href="https://github.com/AhmedBaset/hadith-json/tree/v1.2.0">Hadith JSON 1.2.0</a></p>' : ''
}

async function reader(id, seq) {
  let x = library().find(v => v.id === id);
  if (!x) {
    main.innerHTML=title('Reading not found')+'<p>This reading is unavailable.</p>'+go('Return to Library','')
    return
  }
  let i = +id.slice(1),
    k = id[0],
    parts = []
  if(x.parts)parts=x.parts.map(p=>({...p}))
  else if (k==='u'&&x.analysis) parts=reviewParts(x.analysis)
  else if (k === 'q') {
    let [a, b] = await Promise.all(['arabic', 'english-saheeh'].map(load));
    parts = a[i].verses.map((v, j) => ({
      a: v.text,
      n: v.id,
      b: b[i].verses[j].translation,
      notes: b[i].verses[j].footnotes
    }))
  } else {
    let h = k === 'h' ? hadith[i] : null,
      txt = h ? h.arabic : x.body,
      en = h ? (h.guide.incomplete?h.guide.aid:[h.english.narrator,h.english.text].join(' ').replace(/\s+/g,' ').replace(/ +([.,?!])/g,'$1').trim()) : x.english;
    parts = readingPassages(txt).map((a, j) => ({
      a,
      b: h?.guide.incomplete?'':en,
      summary:h?.guide.incomplete?en:null
    }))
  }
  if(!x.parts)await annotate(id, parts);
  for(const p of parts){
    // Position hints in align.json target the original translation only.
    if(p.summary)for(const a of p.info)delete a.phrase
    p.info=syntaxPart(p)
  }
  if (seq !== token) return
  const pages = k==='f'?adaptivePages(parts):paginate(parts)
  active = {
    x,
    pages,
    counts: occurrences(parts)
  };
  page = Math.min(db.pos[id]?.page || 0, pages.length - 1);
  if (Number.isInteger(db.pos[id]?.start)) page = Math.max(0, pages.findIndex(ps => ps.some(p => p.order === db.pos[id]
    .start)))
  let verse = +location.hash.split('/')[2];
  if (verse) page = Math.max(0, pages.findIndex(p => p.some(v => v.n === verse)));
  draw()
  if (verse) {
    document.getElementById('verse' + verse)?.scrollIntoView({
      block: 'center'
    })
    history.replaceState(null, '', '#read/' + id)
  }
}

// Render sentences together while retaining their separate word and translation offsets.
function focusRoots(x){
  if(!x.focus)return ''
  return '<details class="focusRoots"><summary>Explore 3 roots from the Qur’an</summary><small>Choose a root to see related words and Qur’an examples.</small>'+x.focus.map(r=>{
    for(const p of x.parts){
      const i=p.info.findIndex(w=>w.root===r)
      if(i<0)continue
      return '<a class="item row" href="#roots/'+encodeURIComponent(r)+'">'+ar(tokensOf(p.a)[i])+'<span>'+esc(p.info[i].gloss)+'</span>'+ar(r.split('').join(' '))+' ↗</a>'
    }
  }).join('')+'</details>'
}
function gradedPage(parts){
  const line=key=>parts.map(p=>'<span data-part="'+p.order+'">'+esc(p[key])+'</span>').join(' ')
  const arabic=parts.map((p,i)=>(i&&active.x.focus&&p.order%5===0?'<br><br>':'')+sentenceArabic(p)).join(' ')
  return '<section data-page="'+parts[0].page+'"><p class="ar" lang="ar" dir="rtl">'+arabic+'</p>'+
    (db.hide||!parts[0].b?'':'<div class="naturalLine"><small>Natural English</small><p lang="en" dir="ltr">'+line('b')+'</p></div>'+
      (parts[0].literal?'<details class="literalLine"><summary>Literal English</summary><p lang="en" dir="ltr">'+line('literal')+'</p></details>':''))+'</section>'
}

function draw(delta = 0) {
  stopRecording()
  clearPreview()
  scrolling?.disconnect();
  page += delta;
  let {
    x,
    pages
  } = active, k = x.id[0], p = db.pos[x.id] = {
    ...db.pos[x.id],
    page,
    start: pages[page][0].order,
    total: pages.length
  };
  p.familiarity = familiarity();
  db.last = x.id;
  save();
  words = [];
  infos = [];
  contexts = []
  main.innerHTML = breadcrumbs('read',x) + btn('Exit focus', 'focusReader()', 'leaveFocus') + row('', actions(btn('A−',
      'resizeText(-2)'), btn('A+', 'resizeText(2)'), btn(db.hide ?
      'English on' : 'English off', 'db.hide=!db.hide;redraw()'))) + '<article class="panel reading'+(x.lesson?' lessonReading':'')+'">' + row(
      '<h2 dir="auto">' + esc(x.en) + (x.guide?' · '+esc(x.guide.title):'') + '</h2>', pages.length===1 ? '' : db.continuous ? '<small>Continuous reading</small>' : '<small>Page ' + (page +
        1) + ' / ' + pages.length + '</small>') + (x.level?'<small>'+esc(x.desc)+'</small>':'') + credit(x.credit||k) + (k==='f'?pathLinks(x):'') +
    listenBar() + '<div class="readerSettings"><div id="readingProfile">'+readerProfile()+'</div>'+readerTools()+'</div>'+
    (x.lesson?'<p class="sceneIntro">'+esc(x.setting)+'</p>':'') + hadithNote(x) + (x.task?roleOptions(x):'') + focusRoots(x) + (x.parts ? (db.continuous?pages:[pages[page]]).map(x.lesson?lessonPage:x.task?dialoguePage:gradedPage).join('') : (db
      .continuous ? pages.flat() : pages[page]).map(v => '<section data-page="' + v.page + '" id="verse' + (v.n || 'part' + v
        .order) + '">' + (v.n ? '<small>' +
        v.n + '</small>' : '') + '<p class="ar" lang="ar">' + sentenceArabic(v) + '</p>' + translationView(v,k,k==='h'&&db.continuous&&v.order>0) +
      '</section>').join('')) + (db.continuous||page===pages.length-1?practiceBlock(x):'') + '<div class="top">' + row(!db.continuous && page ? btn('← Previous', 'draw(-1)') : '', !db
      .continuous && page < pages.length - 1 ?
      btn('Next page →', 'draw(1)', 'primary') : btn(p.done ? 'Completed ✓' : 'Finish reading', 'finish()', 'primary')) +
    '</div></article>';
  if(x.task&&active.role)setRole(active.role)
  setupPractice()
  $('#stats').innerHTML = pageStats();
  scrollTo(0, 0);
  trackScroll()
}

function finish() {
  db.pos[db.last].done = true;
  save();
  location.hash = readingCollection(active.x)?.path || ''
}

function resizeText(n) {
  db.size = Math.min(56, Math.max(20, (db.size || 30) + n));
  document.body.style.setProperty('--size', db.size + 'px');
  $('#readingPreview')?.style.removeProperty('--size')
  save()
}

function speed(){
  return [0.7,0.85,1,1.15].includes(db.speechRate)?db.speechRate:1
}
function deviceVoices(){
  return (window.speechSynthesis?.getVoices()||[]).filter(v=>/^ar([-_]|$)/i.test(v.lang))
}
function selectedVoice(){
  const voices=deviceVoices()
  return voices.find(v=>v.voiceURI===db.voiceURI)||voices.find(v=>/neural|premium|enhanced|natural/i.test(v.name))||
    voices.find(v=>/^ar-SA/i.test(v.lang))||voices[0]
}
function voiceOptions(){
  const select=$('#arabicVoice')
  if(!select)return
  const voices=deviceVoices()
  select.replaceChildren(new Option('Automatic Arabic voice',''))
  for(const v of voices)select.add(new Option(v.name+' · '+v.lang,v.voiceURI))
  select.value=voices.some(v=>v.voiceURI===db.voiceURI)?db.voiceURI:''
  select.onchange=()=>{db.voiceURI=select.value;save()}
}
function audioSettings(){
  const box=document.createElement('section')
  box.className='panel audio-settings'
  box.innerHTML='<h2>Arabic audio</h2><p>Built-in stories, lessons, dialogues, hadiths and fiqh readings use synthetic Arabic narration by SILMA or Piper. The first online visit saves these recordings for offline listening. Choose a sentence to replay it at your own pace. Qur’an words and Alafasy verse recitation stream from Quran.com. Unmatched words and sentences in your own texts use your device’s Arabic voice.</p>'+
    '<label>Playback speed <select id="speechRate">'+[0.7,0.85,1,1.15].map(n=>'<option value="'+n+'">'+n+'×</option>').join('')+'</select></label>'+
    '<label>Device voice <select id="arabicVoice"></select></label>'+
    actions(btn('Try SILMA',"speak(samples[0].body,'s0')"),btn('Try device voice',"speak(samples[0].body,null,true)"),btn('Stop audio','stopRecording()'))+
    '<p class="muted"><a href="speech/NOTICE.txt">Speech credits</a></p>'
  $('.panel').after(box)
  $('#speechRate').value=String(speed())
  $('#speechRate').onchange=e=>{db.speechRate=Number(e.target.value);save()}
  voiceOptions()
}
window.speechSynthesis?.addEventListener('voiceschanged',voiceOptions)
async function speak(w,key=w,deviceOnly=false,rate=speed()){
  stopRecording()
  const request=soundRequest
  let src=key&&Object.hasOwn(clips,key)&&clips[key]
  if(!src&&!deviceOnly&&packedRef(w)){
    try{src=await packedSound(w)}catch{}
    if(request!==soundRequest)return
  }
  if(!deviceOnly&&src){
    const audio=new Audio(src)
    player=audio
    audio.playbackRate=rate
    audio.play().catch(()=>{if(player===audio)speak(w,null,true,rate)})
    return
  }
  if(!window.speechSynthesis)return alert('Speech is unavailable on this device.')
  const voice=selectedVoice()
  const u=new SpeechSynthesisUtterance(w)
  if(voice)u.voice=voice
  u.lang=voice?.lang||'ar-SA'
  u.rate=rate
  u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))alert('Arabic speech unavailable. Check your device’s Arabic voices.')}
  speechSynthesis.speak(u)
}
dlg.addEventListener('close', stopRecording);
function readings(w,a,lex){
  let options=[]
  for (let a of [norm(w), norm(w).replace(/^[وفبكل]?ال/, ''), norm(w).replace(/^[وفبكل]/, ''), norm(w).replace(
      /(?:ون|ين|ات|ها|هم|نا|ه)$/, '')])
    if (Array.isArray(lex[a])) options.push(...lex[a])
  let stem = a?.lemma ? lex[norm(a.lemma)] : undefined,
    match = stem?.find(x => a.root && x[1] === a.root) || stem?.[0]
  if (a?.lemma) options.unshift([a.lemma, a.root || match?.[1] || '', a.gloss || match?.[2] || a.phrase || options[0]?.[
    2] || '', a.pos ||
    ''
  ])
  options = options.filter((x, j) => options.findIndex(y => y.join('|') === x.join('|')) === j)
  return options
}
let lookupRequest = 0
async function lookup(i, existing) {
  const request = ++lookupRequest
  let a = existing ? null : infos[i],
    w = existing?.w || words[i],
    k = existing?.id || cardId(w, a),
    c = db.cards[k]
  dialog('<p class="ar center">' + esc(w) + '</p>Looking up…')
  let lex = await load('lex').catch(() => ({}))
  if (!dlg.open || request !== lookupRequest) return
  const options = readings(w,a,lex)
  let [lemma, r, m] = options[0] || [w, '', ''];
  lemma = c?.lemma || lemma
  dlg.innerHTML = row('<strong>Word details</strong>', btn('Close', 'dlg.close()')) + '<div class="center ar big">' + esc(
      w) + '</div>' + soundControls(a) + grammarPanel(a) + '<div class="actions ratings">' + levels.map((x, j) => btn(x,
      'mark(' + j + ')', 'level' + j)).join('') + '</div>' + '<p class="muted">Possible readings · select to use</p>' +
    actions(...options.slice(0, 6).map(([l, r, m, pos], i) => btn(esc(l + ' · ' + pos + ' · ' + m), 'choose(' + i +
      ')'))) + '<form><label>Meaning<input dir="auto" value="' + esc(c?.m ?? m) +
    '"></label><label>Root<input dir="rtl" value="' + esc(c?.r ?? r) + '"></label><label>Notes<input dir="auto" value="' +
    esc(c?.note) + '"></label>' + actions('<button class="primary">Save word</button>', c ? btn('Remove',
      'event.preventDefault();dropCard()') : '') + '</form>'
  dlg.querySelectorAll('.ratings button').forEach((b, j) => {
    b.setAttribute('aria-pressed', String(j === c?.rating));
    b.title = 'Shortcut ' + j
  })
  const form = $('dialog form')
  form.insertAdjacentHTML('beforebegin', formationPanel(a, c) + (existing ? '' : selectedContext(i)) +
    '<details id="linksBox"><summary>Qur’an examples &amp; root connections</summary><div id="examples">Searching…</div></details>'
    )
  form.querySelector('.actions').insertAdjacentHTML('beforebegin',
    '<details class="passage"><summary>Lemma and part of speech</summary><label>Lemma<input id="lemma" dir="rtl" value="' +
    esc(lemma) + '"></label><label>Part of speech<input id="pos" value="' + esc(c?.pos || a?.pos || options[0]?.[3] ||
      '') + '"></label></details>')
  let f = $('dialog form'),
    [meaning, root, note] = f.elements
  bindExamples(w, root, () => $('#lemma').value, request)
  window.playSelected = () => playWord(a.recording);
  window.say = () => {
    stopRecording();
    speak(w,w,!!a?.recording)
  };
  window.choose = j => {
    [lemma, root.value, meaning.value] = options[j];
    $('#lemma').value = lemma;
    $('#pos').value = options[j][3]
  }
  window.dropCard = () => {
    if (confirm('Remove this card and its review history?')) {
      delete db.cards[k];
      db.reviews = db.reviews.filter(r => r[0] !== k);
      save();
      dlg.close();
      route()
    }
  }
  window.mark = rating => {
    db.cards[k] = {
      id: k,
      w,
      ...(existing ? {} : cardContext(i)),
      due: Date.now(),
      interval: 0,
      ease: 2.5,
      repetitions: 0,
      ...c,
      lemma: $('#lemma').value.trim() || w,
      pos: $('#pos').value.trim(),
      m: meaning.value,
      r: root.value,
      formation: ($('#lemma').value !== lemma || root.value !== (c?.r ?? r)) ? '' : c?.formation || explain(a),
      note: note.value
    };
    if (Number.isInteger(rating)) schedule(db.cards[k], rating);
    save();
    dlg.close();
    if (location.hash.startsWith('#read')) {
      const y = scrollY;
      draw();
      scrollTo(0, y)
    } else route();
    msg('Word saved')
  };
  f.onsubmit = e => {
    e.preventDefault();
    mark()
  }
}

function review(show = false) {
  let a = due(),
    c = a[0],pair=show&&c?cardExamples(c):[];
  main.innerHTML = breadcrumbs('review') + title('Review') + '<div class="panel center"><p>' + a.length + ' due · ' + db.reviews.length +
    ' reviews completed</p>' + (c ? '<p class="ar big">' + esc(c.w) + '</p>' + btn('Listen', 'hear()') + (show ?
      '<h2 class="top">' + esc(c.m || 'No meaning saved') + '</h2>' + ar(c.r) + '<p>' + esc(c.note) + '</p>' + (c.example ?
        '<p class="ar cardExample">' + pair[0] + '</p>' : '') + actions(...levels.map((x, i) => btn(x, 'rate(' + i + ')',
        'level' + i))) : btn('Reveal answer', 'review(true)', 'primary')) : '<h2>All caught up</h2>' + go('Read a text',
      '', 'primary')) + '</div>';
  if (show && c) {
    $('.panel .actions').id = 'answerLevels';
    $('.panel .actions').insertAdjacentHTML('beforebegin', '<p>' + pair[1] + '</p>')
  }
  window.hear = () => c.recording?playWord(c.recording):speak(c.w);
  window.rate = i => {
    schedule(c, i);
    save();
    review()
  }
}
function rootKey(root){
  return (root||'').normalize('NFC').replace(/[\p{M}ـ\s·-]/gu,'')
}
function savedFamilies(){
  const groups=new Map()
  for(const card of cards()){
    const root=rootKey(card.r)
    if(!root)continue
    if(!groups.has(root))groups.set(root,[])
    groups.get(root).push(card)
  }
  return groups
}
function familyEntries(list){
  return list.map(c=>'<div class="family-entry">'+ar(c.w)+'<span dir="auto">'+esc(c.m||'No meaning saved')+'</span><small>'+esc(visibleLevel(c.rating))+'</small></div>').join('')
}
function showFamily(root){
  const key=rootKey(root),box=$('#saved-family')
  const same=box.dataset.root===key
  if(!same)box.open=false
  box.dataset.root=key
  box.hidden=!key
  if(!key)return
  const list=savedFamilies().get(key)||[]
  box.innerHTML='<summary>'+list.length+' saved '+(list.length===1?'word':'words')+' with this root</summary>'+
    (list.length?familyEntries(list):'<p class="muted">Save or rate a word to start this family.</p>')
}
async function roots(id, seq) {
  let data = await load('root-index');
  if (seq !== token) return
  const groups=savedFamilies()
  let names = [...new Set([...groups.keys(), ...Object.keys(data.roots), ...Object.keys(data
    .families)])]
  main.innerHTML = title('Root families') +
    '<p class="muted">Quranic Arabic Corpus v0.4 · <a href="ROOT-NOTICE.txt">Source notice</a></p>'
  if (!id) {
    searchable(names.map(r => ({
      r,
      search: r + ' ' + (data.families[r] || []).map(x => x.lemma + ' ' + x.gloss).join(' ')
    })), ({
      r
    }) => '<a class="item row" href="#roots/' + encodeURIComponent(r) + '">' + ar(r) + '<small>'+ (groups.get(r)?.length||0)+' saved · ' + (data.families[r]
      ?.length || 0) + ' related forms →</small></a>');
    return
  }
  let r = decodeURIComponent(id),
    o = data.roots[r]?.occurrences || []
  main.innerHTML += '<div class="ar center big">' + esc(r) + '</div>' + '<h2>Saved words ('+(groups.get(rootKey(r))?.length||0)+')</h2>'+familyEntries(groups.get(rootKey(r))||[])+'<h2 class="top">Related forms</h2>' + (data.families[r] || [])
    .map(f => '<div class="item">' + row(ar(f.lemma), esc(f.gloss)) + '</div>').join('') + '<h2>' + o.length +
    ' Qur’an occurrences</h2>' + o.map(v => '<a class="item row" href="#read/q' + (v.chapter - 1) + '/' + v.ayah + '">' +
      ar(v.surface) + ' ' + v.chapter + ':' + v.ayah + '</a>').join('')
}

function download(file, t) {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([t], {
    type: 'application/octet-stream'
  }));
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000)
}

function csv(anki = false) {
  let rows = cards().map(c => [c.w, c.m, c.r, c.note, c.example || '', levels[c.rating] || 'New']);
  if (!anki) rows.unshift(['Arabic', 'Meaning', 'Root', 'Notes', 'Example', 'Level']);
  download(anki ? 'juthoor.tsv' : 'juthoor.csv', rows.map(r => r.map(v => {
    v = String(v || '').replace(/[\r\n\t]/g, ' ').replace(/^\s*[=+@-]/, "'$&");
    return anki ? v : '"' + v.replaceAll('"', '""') + '"'
  }).join(anki ? '\t' : ',')).join('\r\n'))
}

// Fit complete exchanges to two lines without shrinking the selected Arabic font.
let previewObserver
function setupReadingPreview(){
  const box=$('#readingPreview')
  const book=lessonBooks.find(x=>x.id==='m7').parts
  // The swatch order is fixed, even when every word has the same saved rating.
  const examples=[[book.slice(0,3),book.slice(3,6)],[[book[0],book[1]],[book[2],book[3]]],[[book[0]],[book[1]]],[[book[3]],[book[5]]]]
  function fit(){
    if(!box.isConnected)return
    const counts=levels.map(()=>0)
    box.style.removeProperty("--size")
    for(const lines of examples){
      counts.fill(0)
      let position=0
      box.innerHTML=lines.map((line,n)=>'<div class="ar" lang="ar" dir="rtl">'+line.map((part,j)=>{
        const example=part.info.map(()=>{
          const rating=position++%levels.length
          counts[rating]++
          return rating
        })
        return '<span data-sentence="'+n+'-'+j+'">'+renderArabic(part,part.a,0,example)+
          replayIcon('Play sample '+(n+1)+' · '+(j+1),'playPreview(this)')+'</span>'
      }).join(' ')+'</div>').join('')
      box.querySelectorAll('.sentencePlay').forEach((button,k)=>button.previewText=lines.flat()[k].a)
      if([...box.children].every(row=>row.scrollWidth<=row.clientWidth))break
    }
    // Keep all six swatches in view even with oversized type on narrow phones.
    const width=Math.max(...Array.from(box.children,row=>row.scrollWidth))
    if(width>box.clientWidth&&box.clientWidth){
      const size=parseFloat(getComputedStyle(box.firstElementChild).fontSize)
      box.style.setProperty('--size',Math.floor(size*(box.clientWidth-40)/(width-40))+'px')
    }
    $('#previewRatings').innerHTML=cardMix('Sample ratings',counts,levels,levels.map((_,i)=>'var(--bg'+i+')'))
  }
  fit()
  previewObserver?.disconnect()
  previewObserver=new ResizeObserver(fit)
  previewObserver.observe(box)
  document.fonts.ready.then(fit)
}
function playPreview(button){
  speak(button.previewText)
}

function settings() {
  main.innerHTML = title('Settings') + '<div class="panel"><h2>Reading</h2>' + actions(btn('Toggle dark mode',
      'toggleTheme()'), btn('A−', 'resizeText(-2)'), btn('A+', 'resizeText(2)')) +
    '<div id="previewRatings" class="bookStats"></div><div id="readingPreview" class="reading lessonReading" aria-label="Reading preview" role="group"></div></div><div class="panel"><h2>Backup and transfer'+infoButton('Backup and transfer')+'</h2><p>Progress stays in this browser. Download a backup before clearing site data or switching devices. Import replaces this browser’s progress after confirmation.</p>' +
    btn('Download backup', 'backup()', 'primary') +
    '<p class="top">Import a web backup or a desktop Juthoor JSON export. Import transfers saved cards and review history. Existing local texts stay on this device. Reviewed web texts with new IDs are added to your library.</p><input aria-label="Import backup" type="file" accept=".json"><p id="offline"></p></div><div class="panel"><h2>Sources</h2>' +
    credit('q') + credit('h') +
    '<p>CAMeL Tools · <a href="dictionary-LICENSE.txt">Aramorph license</a> · <a href="ROOT-NOTICE.txt">Quranic Arabic Corpus</a> · <a href="fonts/LICENSE.txt">Noto Naskh Arabic</a></p></div>'
  $('#previewRatings').insertAdjacentHTML('beforebegin', readerPrefs());
  $('#readingPreview').insertAdjacentHTML('afterend', colorsPanel());
  syncPaletteButtons()
  audioSettings();$('main input[type=file]').onchange = restore;
  setupReadingPreview()
  offlineStatus()
}

function backup() {
  download('juthoor-web.json', JSON.stringify({
    format: 'juthoor-web',
    version: 1,
    data: db
  }))
}

function desktop(t) {
  let roots = new Map(t.roots.map(r => [r.id, r.value])),
    ratings = ['again', 'seen', 'hard', 'good', 'easy', 'very_easy'],
    utc = v => Date.parse(v + (/Z|[+-]\d\d:\d\d$/.test(v) ? '' : 'Z')),
    a = {
      texts: [],
      cards: {},
      pos: {},
      reviews: [],
      last: 's0'
    },
    ids = new Map()

  for (let c of t.lexemes)
    if (c.saved || c.last_reviewed) {
      let id = norm(c.surface);
      if (a.cards[id]) id += ':' + c.id;
      ids.set(c.id, id);
      a.cards[id] = {
        id,
        w: c.surface,
        lemma: c.lemma || c.surface,
        pos: c.pos || '',
        r: roots.get(c.root_id) || '',
        m: c.meaning ?? c.automatic_meaning,
        note: c.notes,
        interval: c.interval,
        repetitions: c.repetitions,
        ease: c.ease,
        due: utc(c.due)
      }
    }
  for (let v of [...t.reviews].sort((a, b) => utc(a.reviewed) - utc(b.reviewed))) {
    let id = ids.get(v.lexeme_id),
      i = ratings.indexOf(v.rating);
    a.reviews.push([id || 'desktop:' + v.lexeme_id, i, utc(v.reviewed)]);
    if (id) a.cards[id].rating = i
  }
  return a
}
async function restore(e) {
  try {
    let v = JSON.parse(await e.target.files[0].text()),
      a = v.format === 'juthoor' ? [1, 2].includes(v.version) && desktop(v.tables) : v.format === 'juthoor-web' && v
      .version === 1 && v.data
    if (!a || !Array.isArray(a.texts) || !a.cards || Array.isArray(a.cards) || Array.isArray(a.pos) || typeof a.last !==
      'string' || !Array.isArray(a.reviews) || !a.reviews.every(x => Array.isArray(x) && Number.isFinite(x[2])) || !a.texts
      .every(x => /^u\d+$/.test(x.id) && typeof x.body === 'string' && x.body.trim() && typeof x.en === 'string' &&
        typeof x.ar === 'string') || !a.pos || !Object.values(a.pos).every(x => Number.isSafeInteger(x.page) && x.page >=
        0 && Number.isSafeInteger(x.total) && x.total > 0) || !Object.entries(a.cards).every(([k, c]) => k === c.id &&
        typeof c.w === 'string' && (c.rating == null || Number.isInteger(c.rating) && c.rating >= 0 && c.rating < 6) && [c
          .due, c.interval, c.ease, c.repetitions
        ].every(Number.isFinite) && typeof c.r === 'string' && typeof c.m === 'string' && (c.note == null || typeof c
          .note === 'string')) || a.size != null && !Number.isFinite(a.size)) throw Error()
    if(Object.values(a.cards).some(c=>c.recording!=null&&(!Array.isArray(c.recording?.[0])||!c.recording[0].every(t=>typeof t==='string'&&/^\d+:\d+:\d+$/.test(t)))))throw Error()
    if (a.limit && ![60, 120, 240, 480].includes(a.limit)) throw Error()
    if (Object.values(a.cards).some(c => ['pos', 'lemma', 'phrase', 'english', 'source', 'example', 'formation','exampleGloss','examplePhrase'].some(k =>
        c[k] != null && typeof c[k] !== 'string'))) throw Error()
    const additions=a.texts.filter(t=>t.analysis&&!db.texts.some(x=>x.id===t.id)).map(t=>{
      const analysis=cleanReview(t.analysis)
      const reviewMemory=analysis.passages.map((p,i)=>{
        const m=t.reviewMemory?.[i]
        return {checked:m?.checked===reviewId(p,i)?m.checked:null,edited:Array.isArray(m?.edited)?m.edited.filter(j=>Number.isSafeInteger(j)&&j>=0&&j<p.words.length):[]}
      })
      return {reviewMemory,id:t.id,ar:t.ar,en:analysis.title,body:analysis.passages.map(p=>p.arabic).join('\n'),english:analysis.passages.map(p=>p.english).join('\n'),analysis,credit:['q','h'].includes(t.credit)?t.credit:''}
    })
    a.texts = [...db.texts,...additions];
    for (let k of Object.keys(a.pos))
      if (k.startsWith('u')) delete a.pos[k];
    for (let x of db.texts)
      if (db.pos[x.id]) a.pos[x.id] = db.pos[x.id];
    if (a.last.startsWith('u')) a.last = 's0';
    if (confirm('Replace learning progress with ' + Object.keys(a.cards).length + ' cards and ' + a.reviews.length +
        ' reviews? This replaces ' + cards().length + ' cards and ' + db.reviews.length + ' reviews.')) {
      localStorage.setItem(key, JSON.stringify(a));
      location.hash = '';
      location.reload()
    }
  } catch {
    alert('Invalid backup or insufficient storage. Existing library retained.')
  }
}
const CACHE = 'juthoor-veec08766193f24'
function applyTheme(){
  document.body.classList.toggle('dark',!!db.dark)
  const button=$('#themeToggle')
  button.title=db.dark?'Switch to light mode':'Switch to dark mode'
  button.setAttribute('aria-label',button.title)
  appearance()
}
function toggleTheme(){
  db.dark=!db.dark
  save()
  applyTheme()
  if($('#previewColors')){
    $('#previewColors').outerHTML=colorsPanel()
    syncPaletteButtons()
  }
}

async function route() {
  previewObserver?.disconnect()
  stopRecording()
  clearPreview()
  let seq = ++token,
    [t, id] = location.hash.slice(1).split('/');
  scrolling?.disconnect();
  dlg.close();
  document.body.classList.remove('focusReader');
  applyTheme()
  document.body.style.setProperty('--size', (db.size || 30) + 'px');
  updateNavigation(t,id)
  main.innerHTML = 'Loading…';
  scrollTo(0, 0)
  try {
    if (!samples) {
      let [s, c, h, graded, fiqh, practice, conversations, guide, lessons] = await Promise.all(['samples', 'chapters', 'nawawi40','graded','fiqh','practice','conversations','hadith-guide','lessons'].map(load));
      practiceBank=practice
      lessonBooks=lessons.map(x=>({...x,body:x.parts.map(p=>p.a).join('\n'),english:x.parts.map(p=>p.b).join(' ')}))
      for(const x of lessonBooks)practiceBank[x.id]=x.practice
      dialogues=conversations.map(x=>({...x,body:x.parts.map(p=>p.a).join('\n'),english:x.parts.map(p=>p.b).join(' '),desc:x.level+' · '+x.parts.length+' lines · '+practice[x.id].topic}))
      fiqhBooks=buildFiqh(fiqh)
      samples = s.map(([name, body], i) => ({
        id: 's' + i,
        ar: name.split(' · ')[0],
        en: name.split(' · ')[1],
        body,
        level: i?'A2':'A1',
        desc: (i?'A2':'A1')+' · Beginner · '+tokensOf(body).length+' words',
        english: i ?
          'In the morning, Layla went to the garden. She saw a large tree and beautiful flowers. She sat under the tree and read a short story. The weather was calm and the sun was warm. She said, “Every day is an opportunity to learn something new.”' :
          'The writer wrote a book in the library. The student went to the library. He read a new book about Arabic. On the desk are a pen and a book. Reading opens the doors of knowledge.'
      }));
      for(const story of graded){
        const body=story.parts.map(p=>p.a).join('\n')
        const band={A:'Beginner',B:'Intermediate',C:'Advanced'}[story.level[0]]
        samples.push({...story,body,english:story.parts.map(p=>p.b).join(' '),desc:story.level+' · '+band+' · '+tokensOf(body).length+' words'+(story.focus?' · '+story.focus.join(' / '):'')})
      }
      chapters = c;
      hadith = h.hadiths.map((v,i)=>({...v,guide:guide[i]}))
    }
    if (seq !== token) return
    updateNavigation(t,id)
    if (['samples', 'quran', 'hadith'].includes(t)) collection(t);
    else if(t==='fiqh')fiqhShelf();
    else if(t==='lessons')lessonShelf(id);
    else if(t==='conversations')dialogueShelf();
    else if (t === 'read') await reader(id, seq);
    else if (t === 'roots') await roots(id, seq);
    else if (t === 'review') review();
    else if (t === 'settings') settings();
    else if (t === 'vocabulary') vocabulary();
    else if(!t||t==='add') home();
    else main.innerHTML=title('Page not found')+'<p>This page is unavailable.</p>'+go('Return to Library','');
    if(seq===token&&!['read','review','add'].includes(t))main.insertAdjacentHTML('afterbegin',breadcrumbs(location.hash.slice(1)))
  } catch (e) {
    console.error(e);
    main.innerHTML = 'Unable to open this section. ' + btn('Retry', 'route()')
  }
}
// One shared preview for the whole reader, including continuous mode.
const tip = document.createElement('div')
tip.id = 'word-preview'
tip.role = 'tooltip'
tip.hidden = true
document.body.append(tip)
let currentWord = null, keyboardWord = false, lookupLexicon
const wordBar=document.createElement('aside')
wordBar.id='word-bar'
wordBar.hidden=true
wordBar.setAttribute('aria-label','Selected word')
wordBar.innerHTML=`
  <div class="word-heading">
    <button aria-label="Next word" title="Next word">← Next</button>
    <button aria-label="Previous word" title="Previous word">Prev →</button>
    <button aria-label="Close word panel" title="Close">×</button>
  </div>
  <div class="word-body">
    <div class="word-title" aria-live="polite"><bdi lang="ar"></bdi><div id="picked-meaning" dir="auto"></div></div>
    <div class="word-actions"><button>Listen</button><button>Save word</button><button class="primary">Details</button></div>
    <small id="word-audio" aria-live="polite"></small>
    <dl id="word-facts"></dl><details id="saved-family"></details>
    <div id="word-context"></div>
    <details id="grammar-section"><summary><span>Grammar${infoButton('Grammar')}</span></summary><div id="grammar-lesson"></div></details>
    <div class="word-status"><strong>Rate this word${infoButton('Rate this word')}</strong><small id="picked-level"></small></div>
    <div id="quick-levels" role="group" aria-label="Learning level"></div>
    <div id="word-notes"></div>
  </div>`
document.body.append(wordBar)
const [nextWord,previousWord,closeWord]=wordBar.querySelectorAll('.word-heading button')
closeWord.insertAdjacentHTML('beforebegin',infoButton('Word controls'))
const [listenWord,saveWord,wordDetails]=wordBar.querySelectorAll('.word-actions button')
let pinned=false
closeWord.onclick=()=>clearPreview()
function pickedInfo(i){
  const w=words[i],a=infos[i],id=cardId(w,a),c=db.cards[id]
  const [lemma,root,gloss,pos]=readings(w,a,lookupLexicon||{})[0]||[]
  if(a?.personal||a?.reviewed)return {w,a,id,c,lemma:a.lemma,root:a.root,pos:a.pos,gloss:a.gloss,meaning:a.gloss||a.phrase||c?.m||gloss||''}
  return {w,a,id,c,lemma:c?.lemma||lemma||a?.lemma,root:c?.r??a?.root??root,
    pos:c?.pos||a?.pos||pos,gloss:a?.gloss||gloss||'',meaning:c?.m?.trim()||a?.gloss||a?.phrase||gloss||''}
}
function wordFacts(i){
  const {w,a,id,c,lemma,root,pos,gloss,meaning}=pickedInfo(i)
  const part=(pos||'').split(' + ').map(p=>tags[p]||p.replaceAll('_',' ')).join(' + ')
  const count=active.counts.get(id)||1
  const fact=(label,value)=>'<div><dt>'+label+infoButton(label)+'</dt><dd>'+value+'</dd></div>'
  const rowText=(label,value)=>value?'<p><small>'+label+'</small> '+esc(value)+'</p>':''
  $('#word-facts').innerHTML=fact('Lemma',lemma?ar(lemma):'Unavailable')+
    fact('Root',root?'<a href="#roots/'+encodeURIComponent(root)+'" title="Open root family">'+ar(root)+' ↗</a>':'—')+
    fact('Part of speech',esc(part||'Unclassified'))+fact('In this reading',count+(count===1?' time':' times'))
  showFamily(root)
  $('#word-context').innerHTML=rowText('Saved meaning',a?.reviewed&&c?.m!==meaning?c?.m:'')+rowText('Dictionary',gloss!==meaning?gloss:'')+
    rowText(a?.expression||'English match',a?.phrase!==meaning||a?.expression?a?.phrase:'')+rowText('Notes',a?.notes)
  $('#grammar-lesson').innerHTML=grammarLesson(w,a)
  $('#picked-level').textContent=visibleLevel(c?.rating)
  $('#quick-levels').innerHTML=levels.map((_,n)=>'<button class="level'+n+'" aria-pressed="'+(c?.rating===n)+'" title="Shortcut '+n+'"><span aria-hidden="true">'+(c?.rating===n?'✓':n)+'</span>'+visibleLevel(n)+'</button>').join('')
  $('#quick-levels').querySelectorAll('button').forEach((b,n)=>b.onclick=()=>saveReaderWord(i,n))
  saveWord.disabled=!!c
  saveWord.textContent=c?'Saved ✓':'Save word'
  saveWord.onclick=()=>saveReaderWord(i)
  listenWord.textContent=a?.recording?'Play audio':'Listen'
  listenWord.onclick=()=>{if(a?.recording)playWord(a.recording);else speak(w)}
  $('#word-audio').innerHTML=a?.recording?'<span id="playStatus">Quran.com · online'+(a.recording[1]?' · shared recording '+esc(a.recording[1]):'')+'</span>':Object.hasOwn(clips,w)?'SILMA · offline':packedRef(w)?'Piper · offline':'Device voice'
  const slow=document.createElement('button')
  slow.textContent='Slow replay · 0.7×'
  slow.onclick=()=>a?.recording?playWord(a.recording,0.7):speak(w,w,false,0.7)
  $('#word-audio').prepend(slow)
  $('#word-notes').innerHTML=rowText('Notes',c?.note)+formationPanel(a,c)
}
function keepVisible(el){
  const r=el.getBoundingClientRect(), panel=wordBar.getBoundingClientRect()
  const bottom=matchMedia('(min-width:1050px)').matches?innerHeight:panel.top
  if(r.bottom>bottom-6||r.top<0)window.scrollBy(0,r.top+r.height/2-bottom/2)
}
function pinWord(el){
  previewWord(el,true,true)
  keepVisible(el)
}
function openWordDetails(){
  if(!currentWord)return
  const i=Number(currentWord.dataset.index),id=active.x.id,at=page,wasPinned=pinned
  if(wasPinned)dlg.addEventListener('close',()=>{
    if(location.hash.startsWith('#read/')&&active.x.id===id&&page===at&&!dlg.open){
      const el=main.querySelector('.word[data-index="'+i+'"]')
      if(el)pinWord(el)
    }
  },{once:true})
  lookup(i)
}
wordDetails.onclick=openWordDetails
nextWord.onclick=()=>moveWord('ArrowLeft')
previousWord.onclick=()=>moveWord('ArrowRight')
document.addEventListener('click',e=>{
  if(pinned&&!e.target.closest('.info-dot')&&!wordBar.contains(e.target)&&!e.target.closest('.reading .word'))clearPreview()
},true)
function clearPreview(){
  clearTranslation()
  if(pinned)stopRecording()
  pinned=false
  wordBar.hidden=true
  document.body.classList.remove('hasWordBar')
  currentWord?.removeAttribute('aria-pressed')
  currentWord?.removeAttribute('aria-describedby')
  currentWord = null
  keyboardWord = false
  tip.hidden = true
}
function placePreview(){
  if(!currentWord || tip.hidden)return
  const r=currentWord.getBoundingClientRect()
  if(r.bottom<0 || r.top>innerHeight){clearPreview();return}
  const x=r.left+(r.width-tip.offsetWidth)/2
  tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,x))+'px'
  const above=r.top-tip.offsetHeight-5
  tip.style.top=Math.max(4,above>=4?above:Math.min(innerHeight-tip.offsetHeight-4,r.bottom+5))+'px'
}
function previewWord(el,keyboard=false,pin=false){
  if(!el?.isConnected || dlg.open)return
  if(currentWord!==el){$('#grammar-section').open=false;if(pin&&pinned){currentWord?.removeAttribute('aria-pressed');stopRecording()}else clearPreview()}
  currentWord=el
  highlightTranslation(el)
  keyboardWord=keyboard
  pinned=pin
  if(pin){
    el.setAttribute('aria-pressed','true')
    el.removeAttribute('aria-describedby')
    tip.hidden=true
    wordBar.hidden=false
    document.body.classList.add('hasWordBar')
    wordBar.querySelector('.word-title bdi').textContent=words[Number(el.dataset.index)]
    previousWord.disabled=Number(el.dataset.index)===0&&(db.continuous||page===0)
    nextWord.disabled=Number(el.dataset.index)===words.length-1&&(db.continuous||page===active.pages.length-1)
  }else el.setAttribute('aria-describedby',tip.id)
  const i=Number(el.dataset.index), w=words[i], a=infos[i]
  const card=db.cards[cardId(w,a)]
  const gloss=((a?.personal||a?.reviewed)&&a.gloss)||card?.m?.trim()||a?.gloss||a?.phrase
  const show=value=>{
    if(currentWord!==el || dlg.open)return
    if(pinned){
      $('#picked-meaning').textContent=value
      wordFacts(i)
      wordBar.scrollTop=0
      return
    }
    tip.textContent=value
    tip.hidden=false
    placePreview()
  }
  if(pin&&!lookupLexicon&&(!a?.gloss||!a?.lemma)){
    load('lex').then(lex=>{
      lookupLexicon=lex
      if(currentWord===el&&pinned&&!dlg.open)wordFacts(i)
    }).catch(()=>{})
  }
  if(gloss)return show(gloss)
  if(lookupLexicon)return show(readings(w,a,lookupLexicon)[0]?.[2]||'No meaning available')
  show('Looking up…')
  load('lex').then(lex=>{
    lookupLexicon=lex
    show(readings(w,a,lex)[0]?.[2]||'No meaning available')
  }).catch(()=>show('Dictionary unavailable'))
}
main.addEventListener('pointermove',e=>{
  if(pinned||e.pointerType==='touch'||dlg.open)return
  const el=e.target.closest('.reading .word')
  if(el && (el!==currentWord||keyboardWord))previewWord(el)
  else if(!el&&currentWord)clearPreview()
})
main.addEventListener('pointerout',e=>{
  if(!pinned&&!keyboardWord && e.target===currentWord)clearPreview()
})
main.addEventListener('focusin',e=>{
  if(!pinned&&e.target.matches('.reading .word:focus-visible'))previewWord(e.target,true)
})
main.addEventListener('focusout',e=>{if(!pinned&&keyboardWord&&currentWord===e.target)clearPreview()})
window.addEventListener('scroll',placePreview,{passive:true})
window.addEventListener('resize',placePreview)
window.addEventListener('blur',()=>{if(!pinned)clearPreview()})
function adjacentLine(el,step){
  const r=el.getBoundingClientRect(), x=r.left+r.width/2
  let i=Number(el.dataset.index)+step,best=null,top,dist=Infinity
  while(i>=0&&i<words.length){
    const candidate=main.querySelector('.word[data-index="'+i+'"]')
    const box=candidate.getBoundingClientRect()
    if(!box.width){i+=step;continue}
    if(Math.abs(box.top-r.top)>r.height/2){
      if(top!=null&&Math.abs(box.top-top)>r.height/2)break
      top=box.top
      const d=Math.abs(box.left+box.width/2-x)
      if(d<dist){best=candidate;dist=d}
    }
    i+=step
  }
  return best
}
document.addEventListener('keydown',e=>{
  if(!location.hash.startsWith('#read/')||dlg.open||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||
     e.target.matches('input,textarea,select,[contenteditable]')||e.target.closest('header,.breadcrumbs,button:not(.word),a,dialog'))return
  if(e.key==='Enter'&&currentWord&&!wordBar.contains(e.target)&&(e.target===document.body||e.target.matches('.word'))){e.preventDefault();openWordDetails();return}
  if(e.key==='Escape'){clearPreview();return}
  if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)||!$('.reading .word'))return
  e.preventDefault()
  moveWord(e.key)
})
function moveWord(key){
  const keepPin=pinned
  const step=['ArrowLeft','ArrowDown'].includes(key)?1:-1
  const wordAt=i=>{
    while(i>=0&&i<words.length){
      const target=main.querySelector('.word[data-index="'+i+'"]')
      if(target&&!target.closest('[hidden]'))return target
      i+=step
    }
  }
  const el=currentWord||$('.reading .word:focus')
  let next
  if(!el)next=wordAt(0)
  else{
    next=key==='ArrowUp'||key==='ArrowDown'?adjacentLine(el,step):wordAt(Number(el.dataset.index)+step)
    if(!next&&!db.continuous&&page+step>=0&&page+step<active.pages.length){
      draw(step)
      next=wordAt(step>0?0:words.length-1)
    }
  }
  if(!next)return
  const box=next.getBoundingClientRect()
  if(box.top<65||box.bottom>innerHeight-90)next.scrollIntoView({block:'center'})
  next.focus({preventScroll:true})
  if(keepPin)pinWord(next);else previewWord(next,true)
}

installHelp()
window.onhashchange = async () => {
  mobileIndexOpen=false
  await route()
  main.focus({preventScroll:true})
};
route()
if ('serviceWorker' in navigator){
  let controlled=!!navigator.serviceWorker.controller
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(controlled)$('#updateNotice').hidden=false
    controlled=true
    offlineStatus()
  })
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>msg('Offline access unavailable'))
}
function offlineStatus(){
  const target=$('#offline')
  if(!target)return
  target.textContent='Offline library not ready yet.'
  const worker=navigator.serviceWorker?.controller
  if(!worker)return
  const channel=new MessageChannel()
  channel.port1.onmessage=({data})=>{
    if(data.name===CACHE&&data.ready)target.textContent='Offline library cached'
    if(data.name!==CACHE)$('#updateNotice').hidden=false
    channel.port1.close()
  }
  worker.postMessage('offline-status',[channel.port2])
}
