// Keep every character, including paragraph breaks and closing quotation marks.
function sentenceSlices(text){
 const slices=[]
 let start=0
 for(const m of text.matchAll(/[.؟!?۔]+[»”"’)]*\s*|\n+/gu)){
  const end=m.index+m[0].length
  if(!/[ء-يٱ]/.test(text.slice(start,end)))continue
  slices.push(text.slice(start,end))
  start=end
 }
 if(start<text.length){
  const tail=text.slice(start)
  if(slices.length&&!/[ء-يٱ]/.test(tail))slices[slices.length-1]+=tail
  else slices.push(tail)
 }
 return slices
}
function readingPassages(text){
 const chunks=[]
 let size=0
 for(const s of sentenceSlices(text)){
  const n=s.trim().split(/\s+/).length
  if(!chunks.length||size+n>100){chunks.push('');size=0}
  chunks[chunks.length-1]+=s
  size+=n
 }
 return chunks
}

function spokenSlices(p){
 return p.n?[p.a]:sentenceSlices(p.a)
}
function replayIcon(label,action){
 return '<button type="button" class="sentencePlay" lang="en" aria-label="'+label+'" title="'+label+'" onclick="'+action+'">'+
 '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q6 6 0 12"/></svg></button>'
}
function sentenceArabic(p,dialogue=false){
 const pieces=spokenSlices(p)
 let offset=0
 return pieces.map((piece,i)=>{
  const id=p.order+'-'+i
  const label=p.n?'Play verse '+p.n:'Play sentence '+(p.order+1)+(pieces.length>1?' · '+(i+1):'')
  const icon=dialogue&&pieces.length===1?'':replayIcon(label,'replaySentence('+p.order+','+i+')')
  const text=piece.trimEnd()
  const html=renderArabic(p,text,offset)
  offset+=tokensOf(text).length
  return '<span data-sentence="'+p.order+'" data-audio="'+id+'">'+html+icon+'</span>'+esc(piece.slice(text.length))
 }).join('')
}
function replaySentence(order,i){
 const p=listeningParts().find(p=>p.order===order)
 if(!p)return
 if(session?.single&&session.queue[session.index]?.key===order+'-'+i)return stopRecording()
 speakReading({p,i})
}
