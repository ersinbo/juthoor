const ankiFields='JuthoorID Arabic English ExampleArabic ExampleEnglish Root PartOfSpeech Source WordFormation Audio'.split(' ')
const webNoteId=c=>'juthoor-web-'+encodeURIComponent(c.id)
const noteId=c=>/^juthoor-[a-f0-9]{24}$/.test(c.ankiLink)?c.ankiLink:webNoteId(c)
function ankiPanel(){
 return `<section id="ankiPanel">
  <div class="row"><strong id="count"></strong><button id="toggleCards">Select none</button></div>
  <div id="ankiList"></div><small id="missing"></small>
  <label><input id="withAudio" type="checkbox" checked> Include audio · use local SILMA for missing clips</label>
  <small id="audioCount"></small>
  <label>Deck name for download<input id="packName" value="Juthoor" maxlength="100"></label>
  <div class="actions"><button id="package" class="primary">Download .apkg</button><button id="csvNotes">Download Anki CSV</button></div>
  <small>Open the package in Anki or AnkiDroid. Repeat imports use stable IDs within web packages. CSV exports the first nine fields. Leave Audio unmapped when importing CSV. For existing desktop cards, link them below and use CSV or direct sending to avoid duplicates.</small>
  <details id="connectBox"><summary>Send directly to Anki Desktop</summary>
  <p>Open Anki with AnkiConnect on this computer. Allow local network access if prompted. Only approve the origin <b></b> if you trust all pages on it. If blocked, download a deck instead.</p>
  <label>API key if configured<input type="password" id="ankiKey" autocomplete="off"></label>
  <button id="connect">Connect to Anki</button>
  <div hidden id="connected"><label>Existing deck<select id="decks"></select></label>
  <label><input id="overwrite" type="checkbox"> Update matching notes across decks</label>
  <small>Duplicates are skipped by default. Updates replace fields and preserve scheduling and existing audio when no new clip is available.</small>
  <button class="primary" id="send">Send selected cards</button>
  <button id="repairAudio">Repair missing audio</button>
  <small>Checks selected existing Anki notes by ID. Only missing audio is filled. Other fields and schedules stay unchanged.</small></div></details>
  <details id="linkBox"><summary>Link existing desktop notes</summary>
  <p>Load a local Juthoor Anki CSV or connect above. Choose the correct meaning for each matching word. Links are saved in this browser. Leave different senses separate.</p>
  <input type="file" id="sourceCsv" accept=".csv"><div id="matches"></div></details>
  <p id="ankiResult" aria-live="polite"></p>
  <details id="templates"><summary>Anki setup &amp; card templates</summary><p>Use the Juthoor Arabic note type with these fields in order. Match on the first field and enable HTML. Add Audio as field ten for recordings.</p><code>${ankiFields.join(', ')}</code><div id="templateBody"></div></details>
 </section>`
}
function clipUrls(c){
 if(Object.hasOwn(clips,c.w))return [clips[c.w]]
 const q=c.recording?.[0]
 if(!q&&packedRef(c.w)){
  const [pack,start]=packedRef(c.w)
  return ['packed-'+wordPacks[pack].slice(7,-4)+'-'+start+'.mp3']
 }
 if(!Array.isArray(q)||!q.length||!q.every(s=>/^\d{1,3}:\d{1,3}:\d{1,3}$/.test(s)))return []
 return q.map(s=>'https://audio.qurancdn.com/wbw/'+s.split(':').map(n=>n.padStart(3,'0')).join('_')+'.mp3')
}
function fieldsFor(c){
 return [noteId(c),esc(c.w),esc(c.m),...cardExamples(c),esc(c.r),esc(c.pos),esc(c.source),esc(c.formation),''].map(s=>s.replace(/\r?\n/g,'<br>').replaceAll('\x1f',' '))
}
function desktopRows(text){
 const rows=[]
 let quoted=false,row=[],s=''
 for(let i=0;i<=text.length;i++){
  const ch=text[i]??'\n'
  if(ch==='"'&&quoted&&text[i+1]==='"'){s+='"';i++}
  else if(ch==='"')quoted=!quoted
  else if(!quoted&&(ch===','||ch==='\n')){
   row.push(s.trim());s=''
   if(ch==='\n'){if(row.length>=3&&/^juthoor-[a-f0-9]{24}$/.test(row[0]))rows.push(row);row=[]}
  }else s+=ch
 }
 return rows
}
function setupAnki(){
 const panel=$('#ankiPanel'),el=id=>panel.querySelector('#'+id)
 const report=s=>{
  const box=el('ankiResult')
  box.classList.toggle('sendSummary',typeof s!=='string')
  if(typeof s==='string'){box.textContent=s;return}
  const {added,updated,unchanged,skipped,withAudio}=s
  box.innerHTML='<strong>Anki send complete</strong><span>'+added+' added · '+updated+' updated · '+unchanged+' unchanged</span>'+
   '<small>'+((added+updated)?withAudio+' sent with audio. ':'')+(skipped?skipped+' duplicates skipped because updates were off. ':'')+
   (unchanged>skipped?(unchanged-skipped)+' already up to date.':'')+'</small>'
  box.scrollIntoView({block:'nearest'})
 }
 let pool=[],excluded=new Set(),existing=[],connected=false
 const selection=()=>pool.filter(c=>!excluded.has(c.id))
 el('connectBox').querySelector('b').textContent=location.origin
 function counts(){
  const list=selection(),n=list.length
  el('count').textContent=n+' cards ready'
  el('toggleCards').textContent=n?'Select none':'Select all'
  for(const id of ['package','csvNotes','send'])el(id).disabled=!n
  el('audioCount').textContent=el('withAudio').checked?list.filter(c=>clipUrls(c).length).length+' of '+n+' have recordings. Missing clips use the private desktop helper. CSV is text only.':'Audio off'
 }
 function matches(){
  const lines=[]
  pool.forEach((c,i)=>{
   const opts=existing.filter(([id,w])=>id===c.ankiLink||[norm(c.w),norm(c.lemma||c.w)].includes(norm(w)))
   if(!opts.length&&!c.ankiLink)return
   if(c.ankiLink&&!opts.some(r=>r[0]===c.ankiLink))opts.push([c.ankiLink,c.w,'Previously linked'])
   lines.push('<label>'+ar(c.w)+' · '+esc(c.m)+'<select data-i="'+i+'"><option value="">Separate web note</option>'+opts.map(([id,w,m])=>'<option value="'+esc(id)+'" '+(id===c.ankiLink?'selected':'')+'>'+esc(w+' · '+m+' · '+id.slice(-6))+'</option>').join('')+'</select></label>')
  })
  el('matches').innerHTML=lines.join('')||'<small>No matching desktop words found.</small>'
  if(lines.length)el('linkBox').open=true
 }
 el('matches').onchange=e=>{
  const c=pool[e.target.dataset.i],id=e.target.value
  if(id&&cards().some(x=>x.id!==c.id&&x.ankiLink===id)){report('Already linked to another word.');matches();return}
  c.ankiLink=db.cards[c.id].ankiLink=id
  save();report(id?'Desktop note linked.':'Link removed.')
 }
 el('toggleCards').onclick=()=>{const off=selection().length>0;for(const c of pool)off?excluded.add(c.id):excluded.delete(c.id);render()}
 el('withAudio').onchange=counts
 function render(){
  el('ankiList').innerHTML=pool.map((c,i)=>'<div class="anki-entry"><label><input type="checkbox" data-i="'+i+'" '+(excluded.has(c.id)?'':'checked')+'>'+ar(c.w)+'<span dir="auto">'+esc(c.m||'No meaning')+'</span></label>'+
   '<details><summary>Preview</summary><div dir="rtl" lang="ar">'+fieldsFor(c)[3]+'</div><p>'+fieldsFor(c)[4]+'</p><small>'+[c.r,c.pos,c.source,clipUrls(c).length?'Recording available':'Needs local SILMA'].filter(Boolean).map(esc).join(' · ')+'</small><p>'+esc(c.formation)+'</p></details></div>').join('')
  counts();matches()
 }
 el('ankiList').onchange=e=>{const id=pool[e.target.dataset.i].id;e.target.checked?excluded.delete(id):excluded.add(id);counts()}
 el('csvNotes').onclick=()=>download('juthoor-anki.csv','#separator:Comma\n#html:true\n'+selection().map(c=>fieldsFor(c).slice(0,9).map(s=>'"'+s.replaceAll('"','""')+'"').join(',')).join('\r\n'))
 const api=async(action,params={})=>{
  const key=el('ankiKey').value
  let response
  try{
   response=await fetch('http://127.0.0.1:8765',{method:'POST',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(30000),body:JSON.stringify({action,params,version:6,...(key?{key}:{})})})
  }catch{throw Error('Cannot reach AnkiConnect. Check Anki Desktop, local network access and allowed origins. You can still download a deck.')}
  const {result,error}=await response.json()
  if(error)throw Error(error)
  return result
 }
 function run(id,fn){
  el(id).onclick=async()=>{
   const preventClose=e=>e.preventDefault()
   dlg.addEventListener('cancel',preventClose)
   const controls=[...dlg.querySelectorAll('button,input,select')].filter(e=>!e.disabled)
   controls.forEach(e=>e.disabled=true)
   report('Preparing…')
   try{await fn()}catch(e){report(e.message)}
   finally{dlg.removeEventListener('cancel',preventClose);controls.forEach(e=>e.disabled=false);counts()}
  }
 }
 el('sourceCsv').onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  existing=desktopRows(await file.text());matches();report(existing.length+' desktop notes loaded.')
 }
 run('connect',async()=>{
  connected=false;el('connected').hidden=true
  const permission=await api('requestPermission')
  if(permission.permission!=='granted')throw Error('AnkiConnect access denied.')
  const names=await api('deckNames')
  el('decks').replaceChildren(...names.map(n=>new Option(n,n,false,n==='Juthoor')))
  if(!names.length)throw Error('Create a deck in Anki first.')
  const ids=await api('findNotes',{query:'"note:Juthoor Arabic"'})
  existing=[]
  for(let i=0;i<ids.length;i+=250){
   const notes=await api('notesInfo',{notes:ids.slice(i,i+250)})
   for(const n of notes){
    const f=n.fields,id=f?.JuthoorID?.value
    if(/^juthoor-[a-f0-9]{24}$/.test(id))existing.push([id,f.Arabic?.value||'',f.English?.value||''])
   }
  }
  matches();connected=true;el('connected').hidden=false;report('Connected. Check desktop matches before sending.')
 })
 run('package',async()=>{
  const name=el('packName').value.trim()
  if(!name||/[\x00-\x1f"<>]/.test(name)||name.split('::').some(x=>!x.trim()))throw Error('Enter a valid deck name.')
  const list=selection()
  if(list.some(c=>c.ankiLink)&&!confirm('Packages cannot match existing desktop notes by JuthoorID. Use direct send or CSV for those notes. Download anyway?'))return report('Download cancelled.')
  const rows=list.map(c=>fieldsFor({...c,ankiLink:null})),files=await ankiMedia(list,rows,el('withAudio').checked,report)
  const data=await deckPackage(name,rows,files)
  download('Juthoor.apkg',data)
  report(rows.length+' cards packaged · '+files.size+' audio files. '+(rows.filter(r=>!r[9]).length)+' cards without audio.')
 })
 run('repairAudio',async()=>{
  if(connected&&selection().length)await sendNotes(api,selection(),el('decks').value,false,true,report,true)
 })
 run('send',async()=>{
  if(!connected)return
  const list=selection(),deck=el('decks').value,update=el('overwrite').checked
  const unresolved=list.filter(c=>!c.ankiLink&&existing.some(([,w])=>[norm(c.w),norm(c.lemma||c.w)].includes(norm(w))))
  if(unresolved.length&&!confirm(unresolved.length+' words have possible desktop matches. Continue without linking them?'))return report('Check Link existing desktop notes.')
  await sendNotes(api,list,deck,update,el('withAudio').checked,report)
 })
 return (items,missing)=>{pool=items;el('missing').textContent=missing.length?'Missing meanings: '+missing.map(c=>c.w).join(', '):'';render()}
}
async function localWordAudio(word,files){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(word))
 const name='juthoor-silma-'+Array.from(new Uint8Array(digest).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('')+'.mp3'
 if(!files.has(name)){
  const r=await fetch('http://127.0.0.1:8787/speech',{method:'POST',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(175000),
   headers:{'Content-Type':'application/json','X-Juthoor-Review':'1'},body:JSON.stringify({word})})
  if(!r.ok)throw Error('Local speech unavailable')
  const bytes=Uint8Array.from(atob((await r.json()).audio),c=>c.charCodeAt(0))
  if(bytes.length<2000||!(bytes[0]===255||bytes[0]===73))throw Error('Missing MP3')
  files.set(name,bytes)
 }
 return '[sound:'+name+']'
}
async function ensureAudioTemplate(api,modelName,fields){
 const templates=await api('modelTemplates',{modelName})
 if(!templates||!Object.keys(templates).length)throw Error('Cannot verify Anki audio playback. Check the note template.')
 const edits={}
 for(const [name,t] of Object.entries(templates)){
  if(!/\{\{\s*Audio\s*\}\}/.test(t.Front+' '+t.Back))edits[name]={Front:t.Front+'\n{{Audio}}'}
 }
 if(!fields.includes('Audio')||Object.keys(edits).length){
  if(!confirm('Enable playback on the Juthoor Arabic note type? This adds the missing Audio field or playback tag for all cards using this note type.'))throw Error('Cancelled. No cards sent.')
  if(!fields.includes('Audio')){
   await api('modelFieldAdd',{modelName,fieldName:'Audio'})
   fields.push('Audio')
  }
  if(Object.keys(edits).length)await api('updateModelTemplates',{model:{name:modelName,templates:edits}})
 }
}
async function ankiMedia(list,rows,enabled,report){
 const files=new Map()
 if(!enabled)return files
 for(let i=0;i<list.length;i++){
  const urls=clipUrls(list[i])

  report('Preparing audio '+(i+1)+' / '+list.length)
  try{
   const names=[]
   for(const url of urls){
    const name='juthoor-web-'+url.split('/').pop()
    if(!files.has(name)){
     if(url.startsWith('packed-')){
      files.set(name,await packedBytes(list[i].w))
     }else{
     const res=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(10000)})
     if(!res.ok)throw Error()
     const bytes=new Uint8Array(await res.arrayBuffer())
     if(bytes.length<128||!(bytes[0]===255||bytes[0]===73))throw Error()
     files.set(name,bytes)
     }
    }
    names.push('[sound:'+name+']')
   }
   rows[i][9]=names.join('')
  }catch{/* Try the offline model below. */}
  if(!rows[i][9]){
   report('Generating local SILMA audio '+(i+1)+' / '+list.length+' · first word may take a minute')
   try{rows[i][9]=await localWordAudio(list[i].w,files)}catch{/* Warn before sending. */}
  }
 }
 const missing=list.filter((_,i)=>!rows[i][9]).map(c=>c.w)
 if(missing.length&&!confirm('No recording for '+missing.length+' words: '+missing.slice(0,12).join('، ')+'. Check the local Juthoor helper and network permission. Continue without these clips?'))throw Error('Cancelled. No cards sent.')
 return files
}
async function sendNotes(api,list,deckName,update,audio,report,repair=false){
 const modelName='Juthoor Arabic',rows=list.map(fieldsFor)
 if(!(await api('deckNames')).includes(deckName))throw Error('Reconnect and choose an existing deck.')
 if(!(await api('modelNames')).includes(modelName)){
  if(repair)throw Error('No Juthoor Arabic note type found.')
  if(!confirm('Create the Juthoor Arabic note type in Anki?'))return report('Cancelled.')
  const {templates:t}=await load('extras')
  await api('createModel',{modelName,inOrderFields:ankiFields,css:t['style.css'],cardTemplates:[{Name:'Arabic',Front:t['front.html']+'{{Audio}}',Back:t['back.html']}]})
 }
 const fields=await api('modelFieldNames',{modelName})
 if(fields[0]!=='JuthoorID'||!ankiFields.slice(0,9).every(f=>fields.includes(f)))throw Error('Check the Juthoor Arabic fields under Anki setup.')
 const pack=r=>Object.fromEntries(ankiFields.flatMap((f,i)=>fields.includes(f)&&(i!==9||r[i])?[[f,r[i]]]:[]))
 const note=r=>({deckName,modelName,fields:pack(r),tags:['juthoor']})
 if(new Set(rows.map(r=>r[0])).size!==rows.length)throw Error('Two selections share an ID. Check desktop links.')
 const checks=await api('canAddNotesWithErrorDetail',{notes:rows.map(note)})
 if(checks.length!==rows.length)throw Error('Incomplete validation. Nothing sent.')
 const pending=[],skipped=[]
 for(const [i,check] of checks.entries()){
  const row=rows[i]
  let id,existingFields
  if(repair&&check.canAdd){skipped.push(list[i].w);continue}
  if(!check.canAdd){
   if(check.error!=='cannot create note because it is a duplicate')throw Error(check.error||'Validation failed.')
   if(!update&&!repair){skipped.push(list[i].w);continue}
   const ids=await api('findNotes',{query:'"note:Juthoor Arabic" "JuthoorID:'+row[0]+'"'})
   if(ids.length!==1)throw Error('Ambiguous duplicate. Nothing updated.')
   const [old]=await api('notesInfo',{notes:ids})
   if(old?.modelName!==modelName||old.fields.JuthoorID.value!==row[0])throw Error('Note ID mismatch. Nothing updated.')
   if(repair){
    const value=old.fields.Audio?.value?.trim()||''
    const names=Array.from(value.matchAll(/\[sound:([^\]]+)\]/g),m=>m[1])
    if(value&&(!names.length||(await Promise.all(names.map(filename=>api('retrieveMediaFile',{filename})))).every(Boolean))){
     skipped.push(list[i].w);continue
    }
   }
   existingFields=old.fields
   id=ids[0]
  }
  pending.push({i,id,row,existingFields})
 }
 let updates=pending.filter(p=>p.id)
 if(repair&&!updates.length){await ensureAudioTemplate(api,modelName,fields);return report('No missing files found on matching notes. Check links and selected levels.')}
 if(repair&&!confirm('Attach missing audio to '+updates.length+' matching Anki notes?'))return report('Cancelled.')

 if(audio&&pending.length)await ensureAudioTemplate(api,modelName,fields)
 const files=await ankiMedia(pending.map(p=>list[p.i]),pending.map(p=>p.row),audio&&fields.includes('Audio'),report)
 const newCards=pending.filter(p=>!p.id)
 if(!repair){
  const changed=[]
  for(const entry of updates){
   const {row,existingFields}=entry
   let differs=Object.entries(pack(row)).some(([name,value])=>(existingFields[name]?.value??'')!==value)
   if(!differs&&row[9]){
    for(const [,filename] of row[9].matchAll(/\[sound:([^\]]+)\]/g)){
     if(!await api('retrieveMediaFile',{filename})){differs=true;break}
    }
   }
   if(differs)changed.push(entry)
  }
  updates=changed
  if(updates.length&&!confirm('Replace fields on '+updates.length+' existing notes across decks?'))return report('Cancelled.')
 }
 const sending=[...newCards,...updates]
 const needed=new Set(sending.flatMap(p=>Array.from(p.row[9].matchAll(/\[sound:([^\]]+)\]/g),m=>m[1])))
 for(const [filename,bytes] of files){
  if(!needed.has(filename))continue
  let raw=''
  for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
  const stored=await api('storeMediaFile',{filename,data:btoa(raw),overwrite:true})
  if(stored!==filename)throw Error('Anki could not save audio.')
 }
 let updated=0,added=0
 try{
  for(const {id,row} of updates){if(repair&&!row[9])continue;await api('updateNoteFields',{note:{id,fields:repair?{Audio:row[9]}:pack(row)}});updated++}
  const notes=newCards.map(p=>note(p.row))
  if(notes.length){
   const ids=await api('addNotes',{notes})
   added=ids.filter(Boolean).length
   if(added!==notes.length)throw Error('Some cards were rejected.')
  }
 }catch(e){throw Error(added+' confirmed added · '+updated+' updated. Check Anki before retrying. '+e.message)}
 if(repair)return report(updated+' audio repaired · '+(updates.length-updated)+' unavailable · '+skipped.length+' skipped')
 report({added,updated,unchanged:list.length-added-updated,skipped:skipped.length,withAudio:sending.filter(p=>p.row[9]).length})
}
function vendorScript(file){
 return new Promise((ok,fail)=>{
  const s=document.createElement('script')
  s.src='vendor/'+file+'.js';s.onload=ok;s.onerror=()=>fail(Error('Deck tools unavailable. Reload online.'))
  document.head.append(s)
 })
}
let sqlModule
async function deckPackage(name,rows,media){
 if(!window.initSqlJs)await vendorScript('sql-wasm')
 if(!window.fflate)await vendorScript('fflate')
 sqlModule??=await initSqlJs({locateFile:f=>'vendor/'+f})
 const res=await fetch('vendor/anki-template.bin')
 if(!res.ok)throw Error('Missing deck template.')
 const sql=new sqlModule.Database(new Uint8Array(await res.arrayBuffer()))
 const bytes=s=>new TextEncoder().encode(s)
 const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes(s))),v=>v.toString(16).padStart(2,'0')).join('')
 const now=Date.now(),sec=Math.floor(now/1000),mid=1830402151
 const did=parseInt((await digest('Juthoor deck '+name)).slice(0,12),16)
 try{
  const decks=JSON.parse(sql.exec('SELECT decks FROM col')[0].values[0][0])
  const deck=decks[1830402152];delete decks[1830402152]
  decks[did]={...deck,id:did,name,mod:sec}
  sql.run('UPDATE col SET decks=?,mod=?',[JSON.stringify(decks),now])
  sql.run('BEGIN')
  for(const [i,row] of rows.entries()){
   const hash=await digest(row[0]),id=now+i*2
   sql.run('INSERT INTO notes VALUES(?,?,?,?,?,?,?,?,?,?,?)',[id,hash.slice(0,20),mid,sec,-1,' juthoor ',row.join('\x1f'),row[1],0,0,''])
   sql.run('INSERT INTO cards VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',[id+1,id,did,0,sec,-1,0,0,i+1,0,0,0,0,0,0,0,0,''])
  }
  sql.run('COMMIT')
  const archive={'collection.anki2':sql.export()},index={}
  let n=0
  for(const [name,data] of media){index[n]=name;archive[n++]=data}
  archive.media=bytes(JSON.stringify(index))
  return fflate.zipSync(archive,{level:1})
 }finally{sql.close()}
}

// Work from the selected occurrence, even if the spelling repeats in the passage.
function exampleSentences(text){
 return [...text.matchAll(/[^.!?؟۔\n]+[.!?؟۔]*[»”"’)]*/gu)].filter(m=>m[0].trim()).map(m=>({
  start:m.index,end:m.index+m[0].length,text:m[0].trim()
 }))
}
function cardExamples(c){
 const arabic=c.example||'',english=c.english||''
 const tokens=[...arabic.matchAll(tokenPattern)].filter(t=>isWord(t[0]))
 let j=c.exampleIndex
 if(!Number.isInteger(j)||tokens[j]?.[0]!==c.w)j=tokens.findIndex(t=>t[0]===c.w)
 const hit=tokens[j]
 if(!hit)return [esc(arabic),esc(english)]
 const sentences=exampleSentences(arabic),translations=exampleSentences(english)
 const n=sentences.findIndex(s=>s.start<=hit.index&&hit.index<s.end),s=sentences[n]
 if(!s)return [esc(arabic),esc(english)]
 const arHTML=esc(arabic.slice(s.start,hit.index).trimStart())+'<b>'+esc(c.w)+'</b>'+esc(arabic.slice(hit.index+c.w.length,s.end).trimEnd())
 const sample=samples?.find(x=>x.body.trim()===arabic.trim()&&x.english===english)
 const fixed=sample&&samplePositions[sample.id]?.[j]
 let en=translations.length===sentences.length?translations[n]:null
 const a={phrase:c.examplePhrase||c.phrase,gloss:c.exampleGloss||c.m}
 const locate=(text,idx,count)=>translationPositions(englishTokens(text),a,idx,{info:Array.from({length:count},(_,k)=>k===idx?a:{})})
 if(!en&&translations.length){
  const words=englishTokens(english),pos=locate(english,j,tokens.length)[0]
  const offset=words[pos]?.start
  en=translations.find(t=>t.start<=offset&&offset<t.end)
 }
 if(!en)return [arHTML,'']
 const text=en.text,words=englishTokens(text)
 const before=tokens.filter(t=>t.index<s.start).length
 const count=tokens.filter(t=>t.index>=s.start&&t.index<s.end).length
 const positions=fixed==null?locate(text,j-before,count):[fixed].flat().map(i=>i-englishTokens(english.slice(0,en.start)).length)
 let out='',cursor=0
 for(const i of positions){
  const t=words[i]
  if(!t)continue
  out+=esc(text.slice(cursor,t.start))+'<mark style="background:#ffdf89;color:#342707;border-radius:3px">'+esc(text.slice(t.start,t.end))+'</mark>'
  cursor=t.end
 }
 return [arHTML,out+esc(text.slice(cursor))]
}
