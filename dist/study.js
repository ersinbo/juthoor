const tags = {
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
  return 'lex:' + a.lemma + ':' + (a.pos || '').split(' + ').filter(t => !['DET', 'P', 'CONJ', 'PRON'].includes(t)).join('+')
}

function renderArabic(part) {
  let i = 0
  return esc(part.a).replace(tokenPattern, w => {
    if (!isWord(w)) return w
    const a = part.info?.[i++],
      idx = words.length
    words.push(w);
    infos.push({
      ...a,
      part
    });
    contexts.push(part.a.length <= 340 ? part.a : part.a.split(/[.؟!\n]/).find(t => t.includes(w))?.slice(0, 340))
    let c = db.cards[cardId(w, a)]
    return '<button class="word ' + (c ? 'saved level' + Number(c.rating) : '') + '" data-index="' + idx +
      '" onclick="lookup(' + idx + ')">' +
      (db.plain ? w.replace(/\p{M}/gu, '') : w) + '</button>'
  })
}

function grammarPanel(a) {
  if (!a) return ''
  let pos = (a.pos || '').split(' + ').map(p => tags[p] || p).join(' + ')
  return '<section class="analysis">' + (a.lemma || a.pos ? '<small>' + esc(a.source) + '</small>' + row(ar(a.lemma || '') +
    (a.root ? ' <a class="btn" href="#roots/' + encodeURIComponent(a.root) + '">Root ' + esc(a.root) + ' →</a>' : ''),
    esc(pos)) + '<div>' + esc(describe(a.features)) + '</div>' : '') + (a.phrase ?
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
  return '<section class="panel">' + row('<h2>Progress</h2>', go('Vocabulary', 'vocabulary')) + '<p>' + Object.values(db.pos)
    .filter(p => p.done).length + ' completed · ' + list.length + ' saved words · ' + db.reviews.length + ' reviews</p>' +
    actions(...levels.map((l, i) => '<span class="badge level' + i + '">' + l + ' ' + list.filter(c => c.rating === i)
      .length + '</span>')) + '<p class="muted">' + db.reviews.filter(r => new Date(r[2]).toISOString().slice(0, 10) ===
      today).length +
    ' reviews today (UTC) · ' + list.filter(c => c.rating == null).length + ' unrated</p>' + weekly() + '</section>'
}
let player

function stopRecording() {
  if (player) {
    player.pause();
    player = null
  }
}

function playWord(recording) {
  stopRecording()
  const [queue] = recording
  let step = 0

  function next() {
    if (step >= queue.length) return
    let code = queue[step++].split(':').map(n => n.padStart(3, '0')).join('_')
    const track = new Audio('https://audio.qurancdn.com/wbw/' + code + '.mp3')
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
