const tags = {
  VOC:'Vocative',INTG:'Interrogative',COND:'Conditional',EMPH:'Emphatic particle',
  FUT:'Future particle',REM:'Resumptive particle',SUB:'Subordinating particle',
  LOC:'Location',T:'Time',JUS:'Jussive',SUBJ:'Subjunctive',IND:'Indicative',
  INL:'Qur’anic initials',CIRC:'Circumstantial particle',RSLT:'Result particle',
  N: 'Noun',
  V: 'Verb',
  PN: 'Proper noun',
  ADJ: 'Adjective',
  P: 'Preposition',
  DET: 'Article',
  PRON: 'Pronoun',
  CONJ: 'Conjunction',
  REL: 'Relative pronoun',
  DEM: 'Demonstrative',
  NEG: 'Negation',
  GEN: 'Genitive',
  ACC: 'Accusative',
  NOM: 'Nominative',
  PERF: 'Perfect',
  IMPF: 'Imperfect',
  IMPV: 'Imperative',
  M: 'Masculine',
  F: 'Feminine',
  MS: 'Masculine singular',
  FS: 'Feminine singular',
  MP: 'Masculine plural',
  FP: 'Feminine plural',
  PASS: 'Passive',
  ACT: 'Active'
}

function describe(f) {
  if (typeof f === 'string') return f.split(' · ').filter(Boolean).map(x => tags[x] || x).join(' · ')
  const desc = {
    asp: {
      p: 'Perfect',
      i: 'Imperfect',
      c: 'Imperative'
    },
    vox: {
      a: 'Active',
      p: 'Passive'
    },
    per: {
      1: 'First person',
      2: 'Second person',
      3: 'Third person'
    },
    gen: {
      m: 'Masculine',
      f: 'Feminine'
    },
    num: {
      s: 'Singular',
      d: 'Dual',
      p: 'Plural'
    },
    cas: {
      g: 'Genitive',
      a: 'Accusative',
      n: 'Nominative'
    },
    stt: {
      d: 'Definite',
      i: 'Indefinite'
    }
  }
  return Object.keys(desc).map(k => desc[k][f?.[k]]).filter(Boolean).join(' · ')
}
const tokenPattern = /[\p{Script=Arabic}\p{M}]+/gu

function isWord(w) {
  return /[ء-يٱ]/.test(w.replace(/ـ/g, ''))
}
async function annotate(id, parts) {
  const q = id.startsWith('q'),
    idx = Number(id.slice(1))
  if (id.startsWith('u')) return
  const [records, links, audio] = await Promise.all([load(q ? 'grammar' : 'readings'), load('align'), q ? load(
    'recordings') : null])
  let n = 0,
    base = 0
  for (const part of parts) {
    const row = q ? records.verses[idx][part.n - 1] : records[id],
      pairs = q ? links[id][part.n - 1] : links[id]
    if (q) n = base = 0
    part.info = []
    for (const match of part.a.matchAll(tokenPattern)) {
      if (!isWord(match[0])) continue
      let item = row[n++],
        phrase = pairs?.[base + match.index]
      if (!q && item?.[0] !== match[0]) {
        const j = row.findIndex((a, i) => i >= n - 1 && i < n + 2 && a[0] === match[0])
        if (j >= 0) {
          item = row[j];
          n = j + 1
        } else {
          n--;
          item = null
        }
      }
      const [lemma, root, pos, features] = q ? (item || []) : [item?.[1], item?.[2], item?.[4], item?.[5]]
      part.info.push({
        recording: audio?.[idx][part.n - 1][part.info.length],
        lemma,
        root,
        pos,
        features,
        phrase,
        gloss: sampleGlosses[id]?.[n - 1] || item?.[3] && !q && item[3],
        source: q ? 'Quranic Arabic Corpus' : item?.[6] === 'sentence' ? 'CAMeL · sentence analysis' :
          'CAMeL · dictionary'
      })
    }
    base += part.a.length
  }
}
let infos = [],
  contexts = []

function cardId(word, a) {
  let base = norm(word)
  if (db.cards[base] || !a?.lemma) return base
  const id='lex:' + a.lemma + ':' + (a.pos || '').split(' + ').filter(t => !['DET', 'P', 'CONJ', 'PRON'].includes(t)).join('+')
  return !db.cards[id]&&a.priorLexeme&&db.cards[a.priorLexeme]?a.priorLexeme:id
}

function renderArabic(part,text=part.a,i=0,preview=false) {
  return esc(text).replace(tokenPattern, w => {
    if (!isWord(w)) return w
    const wordIndex=i++,a = part.info?.[wordIndex],
      idx = words.length
    const display=db.plain?w.replace(/\p{M}/gu,''):w
    if(preview){
      const rating=db.cards[cardId(w,a)]?.rating??preview[wordIndex]
      return '<button class="word '+(rating==null?'':'saved level'+rating)+'" disabled>'+display+'</button>'
    }
    words.push(w);
    infos.push({
      ...a,
      wordIndex,
      part
    });
    contexts.push(part.a.length <= 340 ? part.a : part.a.split(/[.؟!\n]/).find(t => t.includes(w))?.slice(0, 340))
    let c = db.cards[cardId(w, a)]
    return '<button class="word ' + (c ? 'saved level' + Number(c.rating) : '') + '" data-index="' + idx +
      '" onclick="pinWord(this)">' +
      display + '</button>'
  }).replace(/(«|“)?(<button class="word [^>]+>[^<]+<\/button>)([؟،؛.!»”]+)?/gu,
    (html,open,word,close)=>open||close?'<span class="punctuated">'+html+'</span>':word)
}

function grammarPanel(a) {
  if (!a) return ''
  let pos = (a.pos || '').split(' + ').map(p => tags[p] || p).join(' + ')
  return '<section class="analysis">' + (a.lemma || a.pos ? '<small>' + esc(a.source) + '</small>' + row(ar(a.lemma || '') +
    (a.root ? ' <a class="btn" href="#roots/' + encodeURIComponent(a.root) + '">Root ' + esc(a.root) + ' →</a>' : ''),
    esc(pos)) + '<div>' + esc(a.grammar||[describe(a.features),a.syntax].filter(Boolean).join(' · ')) + '</div>' : '') + (a.phrase ?
    '<p><small>Estimated English match</small><br>' + esc(a.phrase) + '</p>' : '') + '</section>'
}

function schedule(c, i) {
  let now = Date.now()
  if (i === 0) {
    c.repetitions = 0;
    c.interval = 10 / 1440;
    c.ease = Math.max(1.3, c.ease - .2)
  } else if (i <= 2) {
    c.interval = Math.max(1, c.interval * 1.2);
    c.ease = Math.max(1.3, c.ease - .15)
  } else if (i === 3) {
    c.interval = c.repetitions === 0 ? 1 : c.repetitions === 1 ? 6 : c.interval * c.ease;
    c.repetitions++
  } else {
    c.interval = Math.max(i === 4 ? 4 : 7, c.interval * c.ease * (i === 4 ? 1.3 : 1.6));
    c.ease += i === 4 ? .15 : .2;
    c.repetitions++
  }
  c.rating = i;
  c.due = now + c.interval * day;
  db.reviews.push([c.id, i, now])
}

function progress() {
  const list = cards(),
    today = new Date().toISOString().slice(0, 10)
  return '<section class="panel">' + row('<h2>Progress'+infoButton('Progress')+'</h2>', go('Vocabulary', 'vocabulary')) + '<p>' + Object.values(db.pos)
    .filter(p => p.done).length + ' completed · ' + list.length + ' saved words · ' + db.reviews.length + ' reviews</p>' +
    actions(...levels.map((l, i) => '<span class="badge level' + i + '">' + l + ' ' + list.filter(c => c.rating === i)
      .length + '</span>')) + '<p class="muted">' + db.reviews.filter(r => new Date(r[2]).toISOString().slice(0, 10) ===
      today).length +
    ' reviews today (UTC) · ' + list.filter(c => c.rating == null).length + ' unrated</p>' + weekly() + '</section>'
}
let player

function stopRecording() {
  soundRequest++
  endListening()
  window.speechSynthesis?.cancel()
  if (player) {
    player.pause();
    player = null
  }
}

function playWord(recording,rate=speed()) {
  stopRecording()
  const [queue] = recording
  let step = 0

  function next() {
    if (step >= queue.length) return
    let code = queue[step++].split(':').map(n => n.padStart(3, '0')).join('_')
    const track = new Audio('https://audio.qurancdn.com/wbw/' + code + '.mp3')
    track.playbackRate=rate
    player = track
    track.onended = () => {
      if (player === track) next()
    }
    track.play().catch(() => {
      if (player === track && $('#playStatus')) $('#playStatus').textContent =
        'Recording unavailable. Try device speech or reconnect.'
    })
  }
  next()
}

function soundControls(a) {
  if (!a?.recording) return btn('Listen', 'say()')
  return actions(btn('Play recording', 'playSelected()', 'primary'), btn('Device speech', 'say()')) +
    '<small id="playStatus">Quran.com · online' + (a.recording[1] ? ' · shared recording ' + esc(a.recording[1]) : '') +
    '</small>'
}
const sampleGlosses = {
  s0: 'wrote|the writer|a book|in|the library|went|the student|to|the library|read|a book|new|about|the language|Arabic|on|the desk|a pen|and a book|reading|opens|the doors|knowledge'
    .split('|'),
  s1: 'in|the morning|went out|Layla|to|the garden|saw|a tree|large|and flowers|beautiful|sat|under|the tree|and read|a story|short|was|the weather|calm|and the sun|warm|said|every|day|an opportunity|to learn|something|new'
    .split('|')
}

// Explain the selected occurrence, keeping grammatical case distinct from
// syntactic role unless the reading has a checked example.
function grammarLesson(w,a){
  const f=a?.features||{},codes=typeof f==='string'?f.split(' · '):[]
  const pos=(a?.pos||'').split(' + ')
  const rows=[]
  function add(label,text){if(text)rows.push('<div><strong>'+esc(label)+'</strong><p>'+esc(text)+'</p></div>')}
  if(a?.grammar)add('Grammar in context',a.grammar)
  if(a?.reviewed){
    add('Word form',describe(a.features))
    add('Reading pattern',a.part?.hint)
    return rows.join('')+(a.part?.a?'<div><strong>In context</strong><p class="ar" lang="ar">'+highlight(a.part.a,w)+'</p></div>':'')
  }
  const has=t=>codes.includes(t)
  const verb=pos.includes('V')||pos.includes('verb')
  const noun=pos.includes('N')||pos.includes('noun')
  const adj=pos.includes('ADJ')||pos.includes('adj')
  const tagsOfWord=codes.find(x=>/^[123]?[MF]?[SDP]$/.test(x))||''
  const gender=({m:'M',f:'F'})[f.gen]||tagsOfWord.match(/[MF]/)?.[0]||(has('M')?'M':has('F')?'F':'')
  const number=({s:'S',d:'D',p:'P'})[f.num]||tagsOfWord.slice(-1)
  const person=Number(f.per)||Number(tagsOfWord[0])
  const grammaticalCase=({a:'ACC',n:'NOM',g:'GEN'})[f.cas]||codes.find(x=>['ACC','NOM','GEN'].includes(x))
  const indefinite=(noun||adj)&&(f.stt==='i'||has('INDEF'))
  const article=pos.includes('DET')||f.prc0==='Al_det'
  const ending=w.includes('ً')?'an':w.includes('ٌ')?'un':w.includes('ٍ')?'in':''
  const sentence=a?.part?.a||''
  const example=sampleGrammar[active.x.id]?.[Number(currentWord?.dataset.index)]
  if(example||a?.syntax)add('In this sentence',example||a.syntax)
  if(a?.part?.hint)add('Reading pattern',a.part.hint)
  if(ending&&indefinite)add('Ending · tanwīn','The double vowel mark gives the ending “-'+ending+'” when read in connected speech. Here it marks an indefinite form.'+(ending==='an'&&w.endsWith('ا')?' The final alif supports the written ending.':''))
  if(grammaticalCase==='ACC')add('Accusative · مَنْصُوب','Direct objects normally take this case. It can also mark other roles, such as expressions of time or manner.')
  if(grammaticalCase==='NOM')add('Nominative · مَرْفُوع','This is the usual case for the subject of a verb and for the topic of a nominal sentence.')
  if(grammaticalCase==='GEN')add('Genitive · مَجْرُور','A noun takes this case after a preposition or as the second noun in a possessive construction (iḍāfa).')
  if(article)add('Definite article · الـ','The attached article points to a specific or identifiable noun. On an adjective it can mark agreement with a definite noun.')
  else if(indefinite)add('Indefinite · نَكِرَة','The form does not identify a particular item.'+(noun&&number==='S'?' English often uses “a” or “an” here.':''))
  else if(f.stt==='d')add('Definite · مَعْرِفَة','The form refers to something identifiable in context.')
  if(pos.includes('P')||pos.includes('prep')||/_prep$/.test(f.prc1||''))add('Preposition','A preposition connects a noun or pronoun to the rest of the sentence and governs the genitive case.')
  if(pos.includes('CONJ')||pos.includes('conj'))add('Conjunction','This links words or clauses. Arabic can attach a conjunction directly to the next word.')
  if(pos.includes('PRON')||pos.includes('pron')||f.enc0&&f.enc0!=='0'&&f.enc0!=='na')add('Pronoun','A pronoun stands for someone or something. When attached to a noun it can indicate possession, and on a verb it can indicate the object.')
  if(pos.includes('NEG')||pos.includes('part_neg'))add('Negation','This particle makes the following expression negative.')
  if(pos.includes('REL'))add('Relative pronoun','This introduces a clause describing a person or thing, like “who” or “which”.')
  if(pos.includes('DEM'))add('Demonstrative','This points to someone or something, like “this” or “that”.')
  if(adj)add('Adjective · صِفَة','A descriptive adjective usually follows its noun and agrees with it in case and definiteness.')
  if(verb||has('PERF')||has('IMPF')||has('IMPV')){
    if(f.asp==='p'||has('PERF'))add('Perfect · مَاضٍ','The action is presented as a whole, usually as something that happened in the past.')
    if(f.asp==='i'||has('IMPF'))add('Imperfect · مُضَارِع','This form can describe an ongoing, habitual or future action. Context determines the time.')
    if(f.asp==='c'||has('IMPV'))add('Imperative · أَمْر','This form directly asks or tells someone to do something.')
    if(f.vox==='p'||has('PASS'))add('Passive voice','The verb focuses on what happened to the grammatical subject without naming the doer.')
    else if(f.vox==='a')add('Active voice','The subject performs the action.')
  }
  if(has('PCPL'))add('Participle',has('PASS')?'This derived form describes someone or something affected by the action.':'This derived form describes a participant in an action or a resulting state.')
  if(has('VN'))add('Verbal noun · مَصْدَر','This names the action itself without assigning a tense.')
  if(person)add(['','First person','Second person','Third person'][person],['','Refers to the speaker, alone or with others.','Refers to the person or people being addressed.','Refers to someone or something being spoken about.'][person])
  if(number)add(({S:'Singular · مُفْرَد',D:'Dual · مُثَنَّى',P:'Plural · جَمْع'})[number],({S:'This form marks one person or thing.',D:'This form marks exactly two people or things.',P:'This form marks a group of more than two.'})[number])
  if(gender)add(gender==='M'?'Masculine · مُذَكَّر':'Feminine · مُؤَنَّث',noun?'Grammatical gender affects agreement with adjectives and other related words. It applies to objects as well as people.':'This form carries grammatical gender through agreement.')
  if(!rows.length&&a?.pos)add('Word class',pos.map(t=>tags[t]||t.replaceAll('_',' ')).join(' + '))
  if(!rows.length)add('Limited analysis','No detailed grammar was verified for this occurrence. Use the surrounding words to check its role.')
  return rows.join('')+(sentence?'<div><strong>In context</strong><p class="ar" lang="ar">'+highlight(sentence.split(/[.؟!\n]/).find(x=>x.includes(w))||w,w)+'</p></div>':'')
}
const sampleGrammar={
 s0:[
 'كَتَبَ means “he wrote”. The final fatḥa belongs to the past-tense verb. The next word names the writer.',
 'Who wrote? الْكَاتِبُ is the subject of كَتَبَ. The final ḍamma (ـُ) marks the nominative.',
 'What did the writer write? كِتَابًا means “a book”, the direct object of كَتَبَ (wrote). الْكَاتِبُ (the writer) is the subject.',
 'فِي means “in”. Together with الْمَكْتَبَةِ it tells us where the writing happened.',
 'The preposition فِي puts الْمَكْتَبَةِ in the genitive. Listen for the final -i in connected speech.',
 'ذَهَبَ means “went”. The next noun tells us who went.',
 'الطَّالِبُ is the subject of ذَهَبَ. The final -u marks the nominative.',
 'إِلَى introduces the destination. The noun that follows it is genitive.',
 'Here الْمَكْتَبَةِ is the destination. The ending -i follows the preposition إِلَى.',
 'The subject of قَرَأَ is understood from the verb and the preceding sentence. It is the student who read.',
 'What did the student read? كِتَابًا is the direct object of قَرَأَ (read). The adjective جَدِيدًا (new) agrees with it.',
 'جَدِيدًا describes كِتَابًا. Both are masculine, singular, indefinite and accusative.',
 'عَنِ means “about”. The final -i helps connect the preposition to the next word beginning with the definite article.',
 'اللُّغَةِ follows عَنِ, so it is genitive. The next word describes which language.',
 'الْعَرَبِيَّةِ describes اللُّغَةِ. It shares the noun’s feminine singular form, definiteness and genitive case.',
 'عَلَى means “on”. The sentence starts with the location before naming what is there.',
 'الْمَكْتَبِ follows عَلَى and is genitive. Here it means “desk”, distinct from مَكْتَبَة (library).',
 'قَلَمٌ names the first thing on the desk. It is nominative even though the location comes first.',
 'The initial وَ means “and”. كِتَابٌ joins قَلَمٌ and shares its nominative case.',
 'الْقِرَاءَةُ means “reading”. It names the activity that the sentence is about.',
 'تَفْتَحُ means “opens”. Its feminine singular form agrees with الْقِرَاءَةُ.',
 'أَبْوَابَ is the direct object of تَفْتَحُ. It is also the first noun in “the doors of knowledge”, so it has no tanwīn.',
 'الْمَعْرِفَةِ is the second noun of أَبْوَابَ الْمَعْرِفَةِ. Its genitive ending expresses “of knowledge”.'
 ],
 s1:[
 'فِي introduces a time expression here, “in the morning”.',
 'الصَّبَاحِ follows فِي and takes a genitive ending.',
 'The final تْ in خَرَجَتْ marks a feminine singular subject. The following name identifies her.',
 'لَيْلَى is the subject of خَرَجَتْ. The final alif maqṣūra does not show a short case vowel.',
 'إِلَى introduces the destination of Layla’s journey.',
 'الْحَدِيقَةِ follows إِلَى, so the noun is genitive.',
 'رَأَتْ means “she saw”. The feminine ending refers back to Layla.',
 'شَجَرَةً is what Layla saw. It is the direct object of رَأَتْ.',
 'كَبِيرَةً describes شَجَرَةً and agrees with it in gender, number, case and definiteness.',
 'وَ joins زُهُورًا to شَجَرَةً. Both are things Layla saw.',
 'جَمِيلَةً describes زُهُورًا. A nonhuman plural commonly takes a feminine singular adjective.',
 'جَلَسَتْ means “she sat”. The final تْ refers back to Layla.',
 'تَحْتَ tells us where she sat. It forms a phrase with the following genitive noun.',
 'الشَّجَرَةِ completes تَحْتَ الشَّجَرَةِ, “under the tree”.',
 'وَ connects the actions “sat” and “read”. The final تْ marks the same feminine subject.',
 'قِصَّةً is the direct object of قَرَأَتْ. It answers “What did she read?”',
 'قَصِيرَةً describes قِصَّةً and shares its feminine singular, indefinite, accusative form.',
 'كَانَ places the description in the past. Its subject is nominative and its predicate accusative.',
 'الْجَوُّ is the nominative subject of كَانَ.',
 'هَادِئًا is the predicate of كَانَ. The accusative ending here marks a description, not a direct object.',
 'وَ starts a second description. الشَّمْسُ is the feminine noun that دَافِئَةً describes.',
 'دَافِئَةً agrees with الشَّمْسُ in gender and continues the description introduced by كَانَ.',
 'قَالَتْ introduces Layla’s words. The ending تْ marks a feminine singular speaker.',
 'كُلُّ means “every” here. The following noun completes the phrase and takes the genitive.',
 'يَوْمٍ completes كُلُّ يَوْمٍ, “every day”. The ending -in marks the genitive.',
 'فُرْصَةٌ tells us what every day is. Arabic needs no present-tense “is” here.',
 'The initial لِـ means “for”. تَعَلُّمِ is a verbal noun meaning “learning”.',
 'شَيْءٍ completes تَعَلُّمِ شَيْءٍ, literally “the learning of something”.',
 'جَدِيدٍ describes شَيْءٍ. Both are indefinite and genitive.'
 ]
}

// Zero-based English word positions for the two fixed translations. Some Arabic
// words correspond to discontinuous English phrases, or share a single word.
const samplePositions={
 s0:[2,[0,1],[3,4],5,[6,7],10,[8,9],11,[12,13],[14,15],[16,18],17,19,20,20,21,[22,23],[25,26],[27,28,29],30,31,[32,33],[34,35]],
 s1:[0,[1,2],4,3,5,[6,7],[8,9],[10,12],11,[13,15],14,[16,17],18,[19,20],[21,22],[23,25],24,28,[26,27],29,[30,31,32],34,[35,36],37,38,[40,41],[42,43],44,45]
}
let translatedMarks=[]
function clearTranslation(){
 for(const mark of translatedMarks){
  const parent=mark.parentNode
  if(parent){mark.replaceWith(mark.textContent);parent.normalize()}
 }
 translatedMarks=[]
}
function englishTokens(text){
 return [...text.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}]+)*/gu)].map(m=>({
  start:m.index,end:m.index+m[0].length,value:m[0].toLowerCase().replaceAll('’',"'")
 }))
}
function translationPositions(tokens,a,j,part){
 const hints=[a.phrase,a.gloss].filter(Boolean).flatMap(s=>s.split(/[;…]/)).map(s=>englishTokens(s).map(t=>t.value)).filter(v=>v.length)
 const candidates=[...hints,...hints.flatMap(v=>v.filter(t=>t.length>2&&!['the','and','his','her','its','was','are','for','with'].includes(t)).map(t=>[t]))]
 for(const hint of candidates){
  const hits=[]
  tokens.forEach((t,i)=>{if(hint.every((v,n)=>tokens[i+n]?.value===v))hits.push(i)})
  if(!hits.length)continue
  const same=part.info.map((x,n)=>x.gloss===a.gloss&&x.phrase===a.phrase?n:-1).filter(n=>n>=0)
  const target=(j+.5)/part.info.length*tokens.length-.5
  const best=same.length===hits.length?hits[same.indexOf(j)]:hits.reduce((x,y)=>Math.abs(y-target)<Math.abs(x-target)?y:x)
  return hint.map((_,n)=>best+n)
 }
 return []
}
function markTranslation(line,ranges){
 if(!line||!ranges.length)return
 const text=line.textContent,fragment=document.createDocumentFragment()
 let cursor=0
 for(const {start,end} of ranges){
  const mark=document.createElement('mark')
  mark.className='translationMatch'
  mark.textContent=text.slice(start,end)
  fragment.append(text.slice(cursor,start),mark)
  translatedMarks.push(mark)
  cursor=end
 }
 fragment.append(text.slice(cursor))
 line.replaceChildren(fragment)
}
function highlightTranslation(el){
 clearTranslation()
 const a=infos[Number(el.dataset.index)],part=a?.part
 if(!part?.info)return
 const section=el.closest('section[data-page]'),j=a.wordIndex
 if(!section)return
 const scope=active.x.parts?' [data-part="'+part.order+'"]':''
 const natural=section.querySelector('.naturalLine p'+scope+',details:not(.literalLine) > p[lang="en"]')
 const literal=section.querySelector('.literalLine p'+scope)
 for(const line of [natural,literal]){
  if(!line || (part.summary&&line===natural))continue
  if(line===literal&&!part.literal){
   const arabic=tokensOf(part.a)
   const spans=part.info.map((x,i)=>(x.gloss||x.phrase||'').trim()||'['+arabic[i]+']')
   const start=spans.slice(0,j).reduce((n,s)=>n+s.length+3,0)
   if(spans[j]&&line.textContent.slice(start,start+spans[j].length)===spans[j])markTranslation(line,[{start,end:start+spans[j].length}])
   continue
  }
  const tokens=englishTokens(line.textContent)
  const fixed=line===natural?(a.englishPositions??samplePositions[active.x.id]?.[j]):null
  const positions=fixed==null?translationPositions(tokens,a,j,part):[fixed].flat()
  const ranges=[]
  for(const n of positions){
   const t=tokens[n]
   if(!t)continue
   if(ranges.length&&ranges.at(-1).end===tokens[n-1]?.end)ranges.at(-1).end=t.end
   else ranges.push({start:t.start,end:t.end})
  }
  markTranslation(line,ranges)
 }
}
