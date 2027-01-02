'use strict';
const learningPalettes = {
  muted: {
    name: 'Muted earth',
    light: ['#eeede8', '#e4c7b9', '#e8cc95', '#d5ddb0', '#c3d4b3', '#a9ccc5'],
    dark: ['#303532', '#62483e', '#715523', '#505b32', '#455b3b', '#335d56']
  },
  sage: {
    name: 'Sage gradient',
    text_color: '#ffffff',
    light: ['#303532', '#344238', '#40563d', '#49633f', '#536f43', '#5b7948'],
    dark: ['#303532', '#344238', '#40563d', '#49633f', '#536f43', '#5b7948']
  },
  colorful: {
    name: 'Colorful',
    light: ['#e2e8f0', '#ffc9bf', '#dbbba3', '#ffe29a', '#d2ed9b', '#89ded1'],
    dark: ['#374151', '#743c38', '#694b34', '#67501e', '#425d29', '#175b55']
  },
  original: {
    name: 'Original soft colors',
    light: ['#e5eff8', '#f9e5d9', '#edcf91', '#c2cf94', '#a6c995', '#83bca0'],
    dark: ['#253e53', '#633f35', '#665326', '#4f5d2d', '#3b683f', '#287659']
  }
};
const visibleLevel = i => i === 0 ? 'Unknown' : levels[i] || 'New'

function palette() {
  const theme = db.dark ? 'dark' : 'light'
  return learningPalettes.muted[theme].map((v, i) => /^#[0-9a-f]{6}$/i.test(db.colors?.[theme]?.[i]) ? db.colors[theme][i] :
    v)
}

function wordHighlightMode() {
  return ['subtle','none'].includes(db.highlights) ? db.highlights : 'full'
}

function appearance() {
  document.body.dataset.highlights=wordHighlightMode()
  const root = document.body.style
  root.setProperty('--leading', [1.6, 2, 2.5].includes(db.leading) ? db.leading : 2)
  palette().forEach((v, i) => {
    const lum = [1, 3, 5].map(k => parseInt(v.slice(k, k + 2), 16) / 255).map(t => t <= .04 ? t / 12.92 : ((t + .055) /
      1.055) ** 2.4)
    root.setProperty('--bg' + i, v);
    root.setProperty('--fg' + i, lum[0] * .2126 + lum[1] * .7152 + lum[2] * .0722 > .179 ? '#101913' : '#fff')
  })
}

function readerPrefs() {
  return '<div class="actions prefs"><label>Line spacing <select onchange="db.leading=Number(this.value);save();appearance()">' +
    [1.6, 2, 2.5].map((n, i) => '<option value="' + n + '" ' + ((db.leading || 2) === n ? 'selected' : '') + '>' + [
      'Compact', 'Regular', 'Wide'
    ][i] + '</option>').join('') + '</select></label>' + btn(db.plain ? 'Show diacritics' : 'Hide diacritics',
      'toggleMarks()') + '<label>Word highlights <select id="wordHighlights" onchange="db.highlights=this.value;save();appearance()">'+
      ['subtle','full','none'].map(v=>'<option value="'+v+'" '+(v===wordHighlightMode()?'selected':'')+'>'+({subtle:'Subtle',full:'Full color',none:'Off'})[v]+'</option>').join('')+'</select></label></div>'
}

function toggleMarks() {
  db.plain = !db.plain;
  save()
  if (location.hash.startsWith('#read')) redraw();
  else settings()
}

function redraw() {
  const y = scrollY;
  draw();
  scrollTo(0, y)
}

function colorsPanel() {
  return '<section id="previewColors"><h2>Word colors'+infoButton('Word colors')+'</h2>' + actions(...Object.keys(learningPalettes).map((k, i) => btn(
      learningPalettes[k].name, 'useColors(' + i + ')'))) + '<p class="muted">Customize the current ' + (db.dark ? 'dark' :
      'light') + ' theme.</p><div class="colorPickers">' + palette().map((v, i) => '<label class="badge level' + i + '">' +
      visibleLevel(i) + '<input type="color" value="' + v + '" oninput="setColor(' + i + ',this.value)"></label>').join(
    '') + '</div></section>'
}

function syncPaletteButtons(){
  const selected=palette(),theme=db.dark?'dark':'light'
  document.querySelectorAll('#previewColors .actions button').forEach((button,i)=>{
    const colors=Object.values(learningPalettes)[i][theme]
    button.setAttribute('aria-pressed',String(colors.every((v,j)=>v===selected[j])))
  })
}

function useColors(i) {
  const p = Object.values(learningPalettes)[i];
  db.colors = {
    light: [...p.light],
    dark: [...p.dark]
  };
  save();
  appearance()
  document.querySelectorAll('#previewColors input').forEach((input,j)=>input.value=palette()[j])
  syncPaletteButtons()
}

function setColor(i, v) {
  const t = db.dark ? 'dark' : 'light',
    a = palette();
  a[i] = v;
  db.colors = {
    ...db.colors,
    [t]: a
  };
  save();
  appearance()
  syncPaletteButtons()
}

function weekly() {
  const today = new Date().toISOString().slice(0, 10)
  const days = Array.from({
    length: 7
  }, (_, i) => new Date(Date.parse(today) - (6 - i) * day))
  const counts = days.map(d => db.reviews.filter(r => r[2] >= +d && r[2] < +d + day).length)
  return '<div class="weekly">' + row('<strong>Reviews · 7 days</strong>', '<small>UTC</small>') + '<div class="week">' +
    days.map((d, i) => '<div><small>' + counts[i] + '</small><div style="height:' + Math.max(3, 52 * counts[i] / Math.max(...
      counts, 1)) + 'px"></div><small>' + d.toLocaleDateString('en', {
      weekday: 'short',
      timeZone: 'UTC'
    }) + '</small></div>').join('') + '</div><small>' + new Set(cards().map(c => c.r).filter(Boolean)).size +
    ' saved roots · ' + due().length + ' due now</small></div>'
}

function pageStats() {
  const ids = words.map((w, i) => cardId(w, infos[i]))
  const known = ids.filter(id => db.cards[id]?.rating >= 3).length
  const learning = ids.filter(id => db.cards[id]?.rating > 0 && db.cards[id].rating < 3).length
  return '<small>' + (db.continuous ? 'Full reading' : 'This page') + ' · ' + words.length + ' words · ' + Math.round(100 *
      known / (ids.length || 1)) + '% known · ' + learning + ' learning · ' + (ids.length - known - learning) +
    ' unknown</small>'
}

function readerTools() {
  const pages = active.pages
  return '<details class="readingTools"><summary>Reading options'+infoButton('Reading options')+'</summary><div id="stats"></div>' + readerPrefs() + actions(btn('Review text & words','textReview(true)'),btn('Focus mode',
      'focusReader()'), btn(db.continuous ? 'Page mode' : 'Continuous reading', 'changeMode()'), btn('Export to Anki',
      'anki(true)')) +
    '<label>Page <select class="pageSelect" onchange="jump(Number(this.value))">' + pages.map((ps, i) => '<option value="' +
      i + '" ' + (i === page ? 'selected' : '') + '>' + (i + 1) + (ps[0].n ? ' · verse ' + ps[0].n : '') + '</option>').join(
      '') + '</select></label> <label>Words per page <select onchange="repaginate(Number(this.value))">' + [60, 120, 240,
      480].map(n => '<option ' + ((db.limit || 120) === n ? 'selected' : '') + '>' + n + '</option>').join('') +
    '</select></label><small class="readerHint">Select a word for its meaning or tap a speaker to listen.<span> Use the arrow keys to move, Enter for details and 0–5 to rate.</span></small></details>'
}

function focusReader() {
  document.body.classList.toggle('focusReader');
  $('.readingTools').open = false
}

function jump(i) {
  if (i >= 0 && i < active.pages.length) {
    page = i;
    draw()
  }
}

function repaginate(n) {
  const start = active.pages[page][0].order
  db.limit = n;
  active.pages = (active.x.id.startsWith('f')?adaptivePages:paginate)(active.pages.flat());
  jump(Math.max(0, active.pages.findIndex(ps => ps.some(p => p.order === start))))
}

function paginate(parts) {
  const pages = [];
  let count = 0
  parts.forEach((p, i) => {
    p.order = i
    const n = (p.a.match(tokenPattern) || []).filter(isWord).length
    if (!pages.length || count + n > (db.limit || 120)) {
      pages.push([]);
      count = 0
    }
    p.page = pages.length - 1;
    pages.at(-1).push(p);
    count += n
  })
  return pages
}

function highlight(text, target) {
  if (!target) return esc(text)
  const i = text.toLowerCase().indexOf(target.toLowerCase())
  return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + target.length)) + '</mark>' + esc(text
    .slice(i + target.length))
}

function selectedContext(i) {
  const p = infos[i]?.part
  if (!p) return ''
  return '<details class="passage"><summary>In this passage</summary><p class="ar">' + highlight(p.a, words[i]) + '</p><p>' +
    highlight(p.b || '', infos[i].phrase) + '</p></details>'
}
async function examples(w, root, lemma, request) {
  const [texts, en, grammar, links, extras] = await Promise.all(['arabic', 'english-saheeh', 'grammar', 'align', 'extras']
    .map(load))
  if (request !== lookupRequest || !$('#examples')) return
  const target = norm(w),
    base = norm(lemma || ''),
    exact = [],
    related = []
  texts.forEach((c, i) => c.verses.forEach((v, j) => {
    let n = 0,
      same, relative
    for (const m of v.text.matchAll(tokenPattern)) {
      if (!isWord(m[0])) continue
      const rec = grammar.verses[i][j][n++]
      if (norm(m[0]) === target || (base && rec?.[0] && norm(rec[0]) === base)) {
        same = m;
        break
      }
      if (root && rec?.[1] === root && !relative) relative = m
    }
    if (same || relative)(same ? exact : related).push([i, j, same || relative])
  }))

  function group(list, label) {
    if (!list.length) return ''
    list.sort((a, b) => texts[a[0]].verses[a[1]].text.length - texts[b[0]].verses[b[1]].text.length)
    return '<details><summary>' + label + ' · ' + list.length + ' verses</summary>' + list.slice(0, 20).map(([i, j, m],
      n) => (n === 3 ? '<details><summary>Show more</summary>' : '') + '<article><a href="#read/q' + i + '/' + (j + 1) +
      '">' + esc(chapters[i].transliteration) + ' ' + (i + 1) + ':' + (j + 1) + ' →</a><p class="ar">' + highlight(texts[
        i].verses[j].text, m[0]) + '</p><p>' + highlight(en[i].verses[j].translation, links['q' + i][j][m.index]) +
      '</p></article>').join('') + (list.length > 3 ? '</details>' : '') + '</details>'
  }
  const notes = extras.notes[root] || []
  $('#examples').innerHTML = group(exact, 'Word or lemma') + group(related, 'Other words with this root') + (Array.isArray(
    notes) && notes.length ? '<details><summary>More root connections</summary>' + notes.map(n => '<article>' + ar(n
    .arabic) + '<p>' + esc(n.note) + '</p><a target="_blank" rel="noopener" href="' + esc(n.url) + '">' + esc(n
    .reference) + '</a></article>').join('') + '</details>' : '') + (!exact.length && !related.length ?
    '<small>No indexed examples for this reading.</small>' : '')
}

function bindExamples(w, root, lemma, request) {
  const box = $('#linksBox')
  if (box) box.ontoggle = () => {
    if (box.open && $('#examples').textContent === 'Searching…') examples(w, root.value, lemma(), request).catch(() => {
      if ($('#examples')) $('#examples').textContent = 'Examples unavailable.'
    })
  }
}
let filteredCards = [],
  vocabState = {
    q: '',
    level: 'all',
    root: '',
    sort: 'lemma'
  }

function vocabulary() {
  const all = cards(),
    groups=savedFamilies(), roots=[...groups.keys()].sort()
  if (!roots.includes(vocabState.root)) vocabState.root = ''
  main.innerHTML = row(title('Vocabulary'), go('Review ' + due().length, 'review', 'primary')) + actions(btn('Download CSV',
      'csv()'), btn('Export to Anki', 'anki(false)'), btn('Review history', 'historyPanel()')) +
    '<input type="search" dir="auto" aria-label="Search vocabulary" placeholder="Search words, lemmas, notes or meanings" id="query"><div class="actions"><select id="difficulty" aria-label="Level"><option value="all">All levels</option><option value="new">Unrated</option>' +
    levels.map((_, i) => '<option value="' + i + '">' + visibleLevel(i) + '</option>').join('') +
    '</select><select id="family" aria-label="Root"><option value="">All roots</option>' + roots.map(r => '<option value="'+esc(r)+'">' + esc(r)+' ('+groups.get(r).length+')</option>').join('') +
    '</select><select aria-label="Sort" id="sort"><option value="lemma">By lemma</option><option value="due">Due first</option><option value="recent">Recently rated</option></select></div><div id="results"></div>'
  const recent = new Map(db.reviews.map(r => [r[0], r[2]]))

  function show() {
    const q = norm(vocabState.q.toLowerCase()),
      s = vocabState
    filteredCards = all.filter(c => (s.level === 'all' || String(c.rating ?? 'new') === s.level) && (!s.root || rootKey(c.r) === s
      .root) && norm([c.w, c.lemma, c.m, c.r, c.note, c.pos].join(' ').toLowerCase()).includes(q))
    filteredCards.sort((a, b) => s.sort === 'due' ? a.due - b.due : s.sort === 'recent' ? (recent.get(b.id) || 0) - (recent
      .get(a.id) || 0) : String(a.lemma || a.w).localeCompare(b.lemma || b.w, 'ar'))
    $('#results').innerHTML = '<p class="muted top">' + filteredCards.length + ' of ' + all.length + ' saved words</p>' +
      filteredCards.map((c, i) => '<button class="item row entry" onclick="lookup(0,filteredCards[' + i + '])"><span>' + ar(c
          .w) + '<small>' + esc(c.r) + ' ' + esc(c.pos) + '</small></span><span>' + esc(c.m) +
        '</span><span class="badge level' + Number(c.rating) + '">' + visibleLevel(c.rating) + '</span></button>').join('')
  }
  for (const [id, k] of [
      ['query', 'q'],
      ['family', 'root'],
      ['difficulty', 'level'],
      ['sort', 'sort']
    ]) {
    const el = $('#' + id);
    el.value = vocabState[k];
    el.oninput = () => {
      vocabState[k] = el.value;
      show()
    }
  }
  show()
}

function historyPanel() {
  dialog('<h2>Review history</h2><p>Latest 100 ratings · UTC</p>' + db.reviews.slice(-100).reverse().map(([id, i, t]) =>
    '<div class="item">' + row(ar(db.cards[id]?.w || '—'), esc(visibleLevel(i))) + '<small>' + esc(new Date(t)
      .toUTCString()) + '</small></div>').join(''))
}

function cardContext(i) {
  const a = infos[i],
    part = a?.part
  return {
    recording:a?.recording,
    example: part?.a || contexts[i] || '',
    exampleIndex:a?.wordIndex, exampleGloss:a?.gloss||'',
    english: part?.b || '',
    source: active.x.en + (part?.n ? ' · ' + part.n : ''),
    pos: a?.pos || '',
    formation: explain(a),
    phrase: a?.phrase || ''
  }
}

function anki(reader) {
  dialog('<h2>Export to Anki</h2><div class="actions">' + levels.map((_, i) => '<label class="badge level' + i +
      '"><input class="pick" type="checkbox" value="' + i + '" ' + ([2, 3].includes(i) ? 'checked' : '') + '>' +
      visibleLevel(i) + '</label>').join('') + '</div><p><label><input id="scope" type="checkbox" ' + (reader ? 'checked' :
      '') + '>' + (reader ? 'Current page only' : 'Apply vocabulary search and root filter') +
    '</label></p><label><input id="empty" type="checkbox"> Include missing meanings</label>' + ankiPanel())
  const panel = setupAnki()
  function update() {
    const chosen = [...dlg.querySelectorAll('.pick:checked')].map(e => Number(e.value))
    let pool = cards()
    if (reader) {
      const map = new Map()
      const parts = $('#scope').checked ? active.pages[page] : active.pages.flat()
      for (const p of parts) {
        let j = 0
        for (const [w] of p.a.matchAll(tokenPattern)) {
          if (!isWord(w)) continue
          const a = p.info?.[j++],
            id = cardId(w, a),
            c = db.cards[id]
          if (c && !map.has(id)) map.set(id, {
            ...c,
            w,
            recording: a?.recording,
            example: p.a,
            exampleIndex:j-1, exampleGloss:a?.gloss||'', examplePhrase:a?.phrase||'',
            english: p.b,
            source: active.x.en + (p.n ? ' · ' + p.n : ''),
            formation: explain(a) || c.formation
          })
        }
      }
      pool = [...map.values()]
    } else if ($('#scope').checked) {
      const s = vocabState
      pool = pool.filter(c => (!s.root || rootKey(c.r) === s.root) && norm([c.w, c.lemma, c.m, c.r, c.note, c.pos].join(' ')
        .toLowerCase()).includes(norm(s.q.toLowerCase())))
    }
    pool = pool.filter(c => chosen.includes(c.rating))
    const missing = pool.filter(c => !c.m.trim())
    panel(pool.filter(c => c.m.trim() || $('#empty').checked),missing)
  }
  dlg.querySelectorAll('.pick,#scope,#empty').forEach(el => el.onchange = update)
  update()
  $('#templates').ontoggle = async () => {
    const el = $('#templateBody');
    if (!el) return;
    const data = await load('extras');
    el.innerHTML = Object.entries(data.templates).map(([k, v]) => '<label>' + k + '<textarea readonly>' + esc(v+(k==='front.html'?'{{Audio}}':'')) +
      '</textarea></label>').join('')
  }
}
document.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.target.matches('input,textarea,select,[contenteditable]'))
    return
  if (e.key === 'Escape' && !dlg.open) document.body.classList.remove('focusReader')
  if (!/^[0-5]$/.test(e.key)) return
  if (dlg.open) {
    const button = dlg.querySelectorAll('.ratings button')[Number(e.key)]
    if (button) {
      e.preventDefault();
      button.click()
    }
    return
  }
  if (location.hash === '#review' && $('#answerLevels')) {
    e.preventDefault();
    rate(Number(e.key));
    return
  }
  if (!location.hash.startsWith('#read/')) return
  const el = currentWord || $('.word:hover') || $('.word:focus');
  if (!el) return
  e.preventDefault()
  saveReaderWord(Number(el.dataset.index),Number(e.key))
})
function saveReaderWord(i,rating){
  const {w,a,id,lemma,root,meaning,pos}=pickedInfo(i)
  const c=db.cards[id]??={id,w,lemma:lemma||w,r:root||'',m:meaning,note:'',interval:0,ease:2.5,
    repetitions:0,due:Date.now(),...cardContext(i),pos:pos||''}
  if(Number.isInteger(rating))schedule(c,rating)
  save()
  document.querySelectorAll('.reading .word').forEach((b,j)=>{
    if(cardId(words[j],infos[j])===id)b.className='word saved'+(c.rating==null?'':' level'+c.rating)
  })
  refreshSummary()
  if(pinned&&currentWord?.dataset.index===String(i))wordFacts(i)
  else msg(w+' · '+visibleLevel(c.rating))
}

function explain(a,includeGrammar=true) {
  if(a?.formation)return a.formation
  if (!a) return ''
  const r = a.root || '',
    l = a.lemma || '',
    bits = []
  if (r && l) bits.push(r.split('').join(' · ') + ' → ' + l)
  if (r.length === 3 && new Set(r).size === 3 && !/[وايأإآءؤئى]/.test(r)) {
    for (const [pattern, label] of formationRules.PATTERNS) {
      if (pattern.replace(/[فعل]/g, c => r['فعل'.indexOf(c)]) === l) bits.push(pattern + ' · ' + label)
    }
  }
  for (const k of ['prc3', 'prc2', 'prc1', 'prc0']) {
    const prefix = formationRules.PREFIXES[a.features?.[k]]
    if (prefix) bits.push(prefix)
  }
  if (a.pos?.split(' + ').includes('DET')) bits.push(formationRules.PREFIXES.Al_det)
  const detail = describe(a.features)
  if (includeGrammar && detail) bits.push(detail)
  return bits.join(' · ')
}

function formationPanel(a, c) {
  const value = c?.formation || explain(a)
  return value ? '<details class="passage"><summary>How this word is formed'+infoButton('How this word is formed')+'</summary><p dir="auto">' + esc(value) +
    '</p><small>Based on stored morphology. Check the reading in context.</small></details>' : ''
}
let scrolling

function trackScroll() {
  scrolling?.disconnect()
  if (!db.continuous) return
  const sections = [...document.querySelectorAll('.reading section[data-page]')]

  if (page) sections.find(el => Number(el.dataset.page) === page)?.scrollIntoView()
  scrolling = new IntersectionObserver(entries => {
    if (!location.hash.startsWith('#read/')) return
    const el = entries.find(x => x.isIntersecting && x.target.isConnected)?.target
    if (!el) return
    const i = Number(el.dataset.page)
    if (page === i) return
    page = i;
    Object.assign(db.pos[active.x.id], {
      page,
      start: active.pages[i][0].order
    });
    save()
    const select = $('.readingTools .pageSelect');
    if (select) select.value = page
  }, {
    rootMargin: '-10% 0px -65% 0px'
  })
  for (const el of sections) scrolling.observe(el)
}

function changeMode() {
  db.continuous = !db.continuous;
  save();
  draw()
}

function occurrences(parts) {
  const summary = new Map()
  for (const p of parts) {
    let j = 0
    for (const [w] of p.a.matchAll(tokenPattern)) {
      if (!isWord(w)) continue
      const id = cardId(w, p.info?.[j++])
      summary.set(id, (summary.get(id) || 0) + 1)
    }
  }
  return summary
}

function familiarity(x) {
  const map = active.counts
  let count = 0,
    known = 0,
    learning = 0
  for (const [id, n] of map) {
    count += n
    const rating = db.cards[id]?.rating
    if (rating >= 3) known += n
    else if (rating > 0) learning += n
  }
  return {
    count,
    known,
    learning,
    unknown: count - known - learning
  }
}

function refreshSummary() {
  const p = db.pos[active.x.id]
  p.familiarity = familiarity()
  save()
  const el = $('#stats');
  if (el) el.innerHTML = pageStats()
  const profile=$('#readingProfile')
  if(profile){
    const open=profile.firstElementChild?.open
    profile.innerHTML=readerProfile()
    if(open&&profile.firstElementChild)profile.firstElementChild.open=true
  }
}



// Shared contextual help. Keep one tooltip outside scrolling reader panels.
const helpText = new Map(Object.entries({
  'Word controls':'Listen plays the word. Save adds it to vocabulary without a rating. Details opens editing, examples and related words.',
  'Lemma':'The dictionary form of this word. For example, “books” is looked up under “book”.',
  'Root':'The Arabic letters shared by related words. Follow the link to explore the family, such as كِتَاب and كَاتِب from ك ت ب.',
  'Part of speech':'The job of this word in the passage, such as a noun, verb or preposition. A plus sign separates attached parts.',
  'In this reading':'Counts occurrences of this entry in the entire open reading, including other pages. It does not count clicks.',
  'Grammar':'Open the explanation of case, endings, gender and other features available for this occurrence.',
  'How this word is formed':'See how the root, recognized patterns and attached parts contribute to this word’s form.',
  'Rate this word':'Choose how easily you recalled the meaning. A rating saves the word and schedules its next review. Keys 0–5 do the same.',
  'Reading options':'Change spacing, diacritics and page length, switch reading modes, listen or export cards.',
  'Vocabulary':'Search and edit saved words, filter by root or difficulty, and export your cards.',
  'Review':'Recall the meaning before revealing it. Your rating determines when the card returns.',
  'Root families':'Search Arabic roots and English meanings, then open a family to see related forms and Qur’an occurrences.',
  'Your library':'Choose a collection or resume your last passage. Your reading position is saved in this browser.',
  'Progress':'See completed readings, saved vocabulary and review activity. Each rating counts as one review.',
  'Backup and transfer':'Download your progress before changing devices. Import replaces the receiving browser’s progress.',
  'Word colors':'Choose a palette or adjust individual level colours. Changing colours does not change ratings.',
  'Next word':'Move one word forward in Arabic reading order. Shortcut: Left arrow.',
  'Previous word':'Move one word back in Arabic reading order. Shortcut: Right arrow.',
  'Close word panel':'Clear the pinned selection and return to hover previews.',
  'Listen':'Hear the recorded word or your selected Arabic voice.',
  'Play audio':'Stream the recorded pronunciation from Quran.com. Requires internet.',
  'Play recording':'Stream the recorded pronunciation from Quran.com. Requires internet.',
  'Save word':'Keep this word in Vocabulary without changing its review level.',
  'Saved ✓':'This word is already in Vocabulary. Use Details to edit it.',
  'Details':'Edit the meaning, lemma, root and notes, or explore examples in context.',
  'In this passage':'See the selected word in its surrounding text and the available English translation.',
  'Qur’an examples & root connections':'Find matching words, related roots and curated notes across the Qur’an.',
  'A−':'Make the Arabic text smaller.',
  'A+':'Make the Arabic text larger.',
  'English on':'Show the English translation under each passage.',
  'English off':'Hide the translation to practise reading Arabic.',
  'Focus mode':'Hide site navigation to give the passage more room. Press Escape to return.',
  'Continuous reading':'Read the full text by scrolling instead of turning pages.',
  'Page mode':'Divide the reading into pages and resume at the current section.',
  'Hide diacritics':'Hide vowel marks while reading. The original Arabic text is preserved.',
  'Show diacritics':'Restore the original vowel marks in this reading.',
  'Listen to page':'Hear the current passage. Downloaded readings use Piper or SILMA, Qur’an pages stream Alafasy recitation and other passages use your selected Arabic voice.',
  'Stop audio':'Stop the current recording or device speech.',
  'Export to Anki':'Choose the levels and examples to include in a flashcard import file.',
  'Download CSV':'Download all saved vocabulary as a spreadsheet-compatible file.',
  'Review history':'See your latest 100 ratings and their times in UTC.',
  'Reveal answer':'Show the meaning and rate how well you remembered it.',
  'Download backup':'Save a private JSON copy of your progress and preferences.',
  'Level':'Filter vocabulary by its most recent rating.',
  'Sort':'Order vocabulary by lemma, next review or recent ratings.',
  'Settings':'Adjust reading preferences and colours or transfer your progress.',
  'Page':'Jump to a different page of the current reading.',
  'Words per page':'Set a target page length. Whole verses stay together.',
  'Line spacing':'Control the vertical space between Arabic lines.'
}))
const ratingHelp=[
  'Unknown · Review again in 10 minutes. Resets the repetition count.',
  'Seen · You recognize the word but cannot recall it yet. Review in at least one day.',
  'Hard · Recall took effort. Review in at least one day.',
  'Good · You recalled the meaning. The first two Good intervals are one and six days.',
  'Easy · You remembered quickly. The next interval is at least four days.',
  'Very easy · You know it confidently. The next interval is at least seven days.'
]
function infoButton(label){
  return '<button type="button" class="info-dot" data-help="'+esc(label)+'" aria-label="About '+esc(label)+'"></button>'
}
function installHelp(){
  const bubble=document.createElement('div')
  bubble.id='control-help'
  bubble.setAttribute('role','tooltip')
  bubble.hidden=true
  let owner
  function hide(){
    owner?.removeAttribute('aria-describedby')
    owner=null
    bubble.hidden=true
  }
  function show(el){
    if(!el||el.matches('.word'))return
    const level=el.closest('#quick-levels,.ratings,#answerLevels')&&el.className.match(/\blevel(\d)\b/)
    const label=el.dataset.help||el.getAttribute('aria-label')||(el.tagName==='SELECT'?el.closest('label')?.firstChild?.textContent:el.textContent)?.trim()
    const text=level?ratingHelp[Number(level[1])]:helpText.get(label)
    if(!text)return
    hide()
    owner=el
    if(el.title)el.removeAttribute('title')
    el.setAttribute('aria-describedby',bubble.id)
    ;(el.closest('dialog')||document.body).append(bubble)
    bubble.textContent=text
    bubble.hidden=false
    const r=el.getBoundingClientRect(),width=bubble.offsetWidth,height=bubble.offsetHeight
    bubble.style.left=Math.max(8,Math.min(innerWidth-width-8,r.left+(r.width-width)/2))+'px'
    const y=r.top>height+12?r.top-height-8:r.bottom+8
    bubble.style.top=Math.max(6,Math.min(innerHeight-height-6,y))+'px'
  }
  const target=e=>e.target.closest('button,summary,select,nav a,#settings')
  document.addEventListener('pointerover',e=>{if(e.pointerType!=='touch'&&target(e)!==owner)show(target(e))})
  document.addEventListener('pointerout',e=>{if(owner&&owner.contains(e.target)&&!owner.contains(e.relatedTarget))hide()})
  document.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))show(target(e))})
  document.addEventListener('focusout',e=>{if(owner===e.target)hide()})
  document.addEventListener('click',e=>{
    const dot=e.target.closest('.info-dot')
    if(dot){e.preventDefault();e.stopPropagation();show(dot)}
    else hide()
  },true)
  document.addEventListener('keydown',e=>{if(owner&&e.key==='Escape'){hide();e.preventDefault();e.stopImmediatePropagation()}},true)
  window.addEventListener('scroll',hide,true)
  window.addEventListener('resize',hide)
  window.addEventListener('blur',hide)
  window.addEventListener('hashchange',hide)
}
