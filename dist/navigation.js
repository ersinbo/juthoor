// Shared destinations for navigation, breadcrumbs and reading return links.
const siteDestinations = {
  primary: [
    {path:'',label:'Library'}, {path:'vocabulary',label:'Vocabulary'},
    {path:'roots',label:'Roots'}, {path:'review',label:'Review'}
  ],
  collections: [
    {path:'lessons',label:'First lessons'}, {path:'samples',label:'Short readings'},
    {path:'conversations',label:'Everyday conversations'}, {path:'fiqh',label:'Towards al-Fiqh al-Akbar'},
    {path:'quran',label:'Qur’an'}, {path:'hadith',label:'Nawawi’s Forty'}
  ],
  settings:{path:'settings',label:'Settings'}
}
let storyReturnPath='samples'
function readingCollection(x){
  if(x.lesson)return {path:'lessons/'+x.lesson,label:'Lesson '+x.lesson+' · '+lessonTopics[x.lesson-1].title}
  if(x.task)return siteDestinations.collections.find(d=>d.path==='conversations')
  const path=({s:'samples',f:'fiqh',q:'quran',h:'hadith'})[x.id[0]]
  if(path==='samples')return {path:storyReturnPath,label:'Short readings'}
  return siteDestinations.collections.find(d=>d.path===path)
}
function navigationTrail(path,x){
  const home=siteDestinations.primary[0]
  if(path==='')return []
  if(path==='read'&&x){
    const collection=readingCollection(x)
    return [home,...(x.lesson?[siteDestinations.collections[0]]:[]),...(collection?[collection]:[]),{label:x.en}]
  }
  if(path.startsWith('lessons/')&&/^[1-6]$/.test(path.split('/')[1])){
    const n=Number(path.split('/')[1])
    return [home,siteDestinations.collections[0],{label:'Lesson '+n+' · '+lessonTopics[n-1].title}]
  }
  if(path.startsWith('roots/')){
    let root=path.slice(6)
    try{root=decodeURIComponent(root)}catch{}
    return [home,siteDestinations.primary[2],{label:root}]
  }
  const section=[...siteDestinations.primary,...siteDestinations.collections,siteDestinations.settings]
    .find(d=>d.path===path.split('/')[0])
  return section?[home,{label:section.label}]:[]
}
function breadcrumbs(path,x){
  const trail=navigationTrail(path,x)
  if(trail.length<2)return ''
  return '<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>'+trail.map((d,i)=>
    '<li>'+(i===trail.length-1?'<span aria-current="page">'+esc(d.label)+'</span>':
      '<a href="#'+d.path+'">'+esc(d.label)+'</a>')+'</li>').join('')+'</ol></nav>'
}
function closeBrowse(restore=false){
  const button=$('#browseToggle'), panel=$('#browsePanel')
  if(!button||!panel||panel.hidden)return
  panel.hidden=true
  button.setAttribute('aria-expanded','false')
  if(restore)button.focus()
}
function updateNavigation(t,id){
  renderLessonIndex(t,id)
  closeBrowse()
  const x=t==='read'&&id&&samples?library().find(v=>v.id===id):null
  const collection=x?readingCollection(x):siteDestinations.collections.find(d=>d.path===t)
  const primary=siteDestinations.primary.some(d=>d.path===t&&d.path!=='')?t:
    t==='settings'||collection?null:''
  const nav=$('#mainNav')
  nav.innerHTML=siteDestinations.primary.map(d=>
    '<a href="#'+d.path+'"'+(primary===d.path?' class="active" aria-current="'+
      (t===d.path||(!t&&!d.path)?'page':'true')+'"':'')+'>'+d.label+'</a>').join('')+
    '<div class="browseWrap"><button id="browseToggle" type="button" aria-expanded="false" aria-controls="browsePanel"'+
    (collection?' class="active"':'')+'>Browse <span aria-hidden="true">⌄</span></button>'+
    '<div id="browsePanel" class="browsePanel" hidden><strong>Collections</strong>'+
    siteDestinations.collections.map(d=>'<a href="#'+d.path+'"'+
      (collection?.path.split('/')[0]===d.path?' aria-current="'+(t===d.path?'page':'true')+'"':'')+
      '>'+d.label+'</a>').join('')+'</div></div>'
  $('#browseToggle').onclick=()=>{
    const panel=$('#browsePanel'),button=$('#browseToggle')
    if(!panel.hidden){closeBrowse();return}
    panel.hidden=false
    button.setAttribute('aria-expanded','true')
  }
  const settings=$('#settings')
  if(t==='settings')settings.setAttribute('aria-current','page')
  else settings.removeAttribute('aria-current')
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('#browsePanel')&&!$('#browsePanel').hidden){
    e.preventDefault()
    closeBrowse(true)
  }
})
document.addEventListener('click',e=>{
  if(!e.target.closest('.browseWrap')||e.target.closest('#browsePanel a'))closeBrowse()
})

document.addEventListener('focusout',e=>{
  if(e.target.closest('.browseWrap')&&!e.relatedTarget?.closest('.browseWrap'))closeBrowse()
})

const wideIndex=matchMedia('(min-width:1100px)')
let mobileIndexOpen=false
function renderLessonIndex(t,id){
  const host=$('#lessonIndex')
  if(!host)return
  const x=t==='read'&&samples?library().find(v=>v.id===id):null
  const current=t==='lessons'?Number(id):x?.lesson
  const overview=t==='lessons'&&!id
  const show=(t==='lessons'&&(!id||/^[1-6]$/.test(id)))||Boolean(x?.lesson)
  host.hidden=!show
  host.parentElement.classList.toggle('withLessonIndex',show)
  if(!show){host.innerHTML='';return}
  const done=lessonBooks.filter(b=>db.pos[b.id]?.done).length
  host.innerHTML='<details class="indexDisclosure" '+(wideIndex.matches||mobileIndexOpen?'open':'')+'>'+
    '<summary>Lesson index <span>'+done+' / '+lessonBooks.length+' readings</span></summary>'+
    '<nav aria-label="First lessons index"><div class="indexHeading">Study index</div>'+
    '<a class="indexOverview" href="#lessons" '+(overview?'aria-current="page"':'')+'>First lessons</a>'+
    '<p class="indexProgress">'+done+' of '+lessonBooks.length+' readings completed</p><ol>'+
    lessonTopics.map((topic,i)=>{
      const books=lessonBooks.filter(b=>b.lesson===i+1)
      const completed=books.filter(b=>db.pos[b.id]?.done).length
      return '<li><a href="#lessons/'+(i+1)+'" '+(current===i+1?'aria-current="location"':'')+'>'+
        '<span class="indexNumber">'+String(i+1).padStart(2,'0')+'</span><span>'+esc(topic.title)+
        '<small>'+completed+' / '+books.length+' readings</small></span></a></li>'
    }).join('')+'</ol></nav></details>'
  const details=host.querySelector('details')
  details.ontoggle=()=>{if(!wideIndex.matches)mobileIndexOpen=details.open}
}
wideIndex.addEventListener('change',()=>{
  const details=$('#lessonIndex details')
  if(details)details.open=wideIndex.matches||mobileIndexOpen
})
