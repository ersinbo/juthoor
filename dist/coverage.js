// Count occurrences for reading coverage. Deduplicate by the reader's card key for vocabulary size.
const bandNames=['A1','A2','B1','B2','C1','C2','Unclassified']
const bandColors=['#25806f','#76bba0','#4c8bc3','#7362b2','#c27a34','#ab465f','#a6adb0']
const ratingColors=['#c15553','#da8558','#c4a032','#7da34f','#298778','#285674','#b6bfbb']
function profileFor(x,parts){
 const ratings=Array(7).fill(0),bands=Array(7).fill(0),unique=new Map()
 let total=0
 function add(base,id,n){
  const rating=db.cards[id]?.rating??6
  ratings[rating]+=n
  const band=bandNames.indexOf(vocabularyIndex.bands[base])
  bands[band<0?6:band]+=n
  total+=n
  unique.set(id,rating>=3&&rating<=5)
 }
 const entries=vocabularyIndex.profiles[x.id]
 if(entries&&!parts){
  for(let i=0;i<entries.length;i+=2){
   const [base,id]=vocabularyIndex.forms[entries[i]]
   add(base,db.cards[base]?base:id,entries[i+1])
  }
 }else{
  for(const p of parts||(x.analysis?reviewParts(x.analysis):[{a:x.body}])){
   tokensOf(p.a).forEach((w,i)=>add(norm(w),cardId(w,p.info?.[i]),1))
  }
 }
 return {total,ratings,bands,known:ratings[3]+ratings[4]+ratings[5],unique:unique.size,mastered:[...unique.values()].filter(Boolean).length}
}
function coveragePercent(n,total){
 if(!total||!n)return '0%'
 if(n===total)return '100%'
 const round=Math.round(n*1000/total)/10
 return round===0?'&lt;0.1%':round===100?'&gt;99.9%':round+'%'
}
function distribution(values,names,colors,legend=false){
 const total=values.reduce((a,b)=>a+b,0)
 const label=i=>names[i]+' '+coveragePercent(values[i],total)+' ('+values[i]+')'
 const items=values.map((n,i)=>n?i:-1).filter(i=>i>=0)
 return '<span class="mixBar" role="img" aria-label="'+items.map(label).join(', ')+'">'+items.map(i=>'<span title="'+label(i)+'" style="background:'+colors[i]+';flex:'+values[i]+'"></span>').join('')+'</span>'+
 (legend?'<span class="mixKey">'+values.map((n,i)=>'<span><i style="background:'+colors[i]+'"></i>'+label(i)+'</span>').join('')+'</span>':'')
}
function cardMix(title,values,names,colors){
 const total=values.reduce((sum,n)=>sum+n,0)
 const labels=values.map((n,i)=>n?'<span><i style="background:'+colors[i]+'"></i>'+names[i]+' '+coveragePercent(n,total)+'</span>':'').filter(Boolean)
 return distribution(values,names,colors)+'<small class="bandCaption">'+title+' · '+labels.join(' · ')+'</small>'
}
function bookStats(x){
 const f=profileFor(x)
 if(!f.total)return ''
 return '<span class="bookStats">'+
 cardMix('Your ratings',f.ratings,[...levels,'Unrated'],ratingColors)+
 cardMix('Vocabulary estimate',f.bands,bandNames,bandColors)+'</span>'
}
function readerProfile(){
 const f=profileFor(active.x,active.pages.flat())
 if(!f.total)return ''
 return '<details class="wordProfile"><summary><strong>'+coveragePercent(f.known,f.total)+' known</strong> · '+f.known+' of '+f.total+' words · Full text'+distribution(f.ratings,[...levels,'Unrated'],ratingColors)+'</summary>'+
 '<h3>Your ratings</h3>'+distribution(f.ratings,[...levels,'Unrated'],ratingColors,true)+
 '<p>Good, Easy and Very easy count as known. Seen and Hard are still in progress. Each occurrence counts, including repeats. You know <strong>'+f.mastered+' of '+f.unique+'</strong> distinct vocabulary entries.</p>'+
 '<h3>Estimated vocabulary levels</h3>'+distribution(f.bands,bandNames,bandColors,true)+
 '<p>Each spelling gets the earliest level where it appears in Juthoor’s graded texts, with First lessons at A1. Vowel marks are ignored, so different meanings can share a level. Unmatched words are unclassified. These are study estimates, not official CEFR word ratings.</p></details>'
}
