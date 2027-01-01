const name='juthoor-v57e5084692bfc3',assets=['./','index.html','app.js','study.js','tools.js','formation.js','extras.json','grammar.json','recordings.json','align.json','readings.json','style.css','textbook.css','navigation.js','garden.svg','manifest.webmanifest','icons/juthoor.svg','icons/juthoor-192.png','icons/juthoor-512.png','fonts/NotoNaskhArabic-Regular.ttf','samples.json','chapters.json','nawawi40.json','arabic.json','english-saheeh.json','root-index.json','lex.json','NOTICE.txt','ROOT-NOTICE.txt','dictionary-LICENSE.txt','fonts/LICENSE.txt']
importScripts('./voices.js','./narration.js','./word-index.js')
assets.push(...wordPacks,'sentences.js','lessons.json','word-index.js','word-sound.js','lessons.js','profiles.js','coverage.js','hadith-guide.json','dialogue.js','conversations.json','listen.js','narration.js',...new Set(Object.values(narration)),'practice.js','practice.json','syntax.js','fiqh.js','fiqh.json','graded.json','text-review.js','anki.js','vendor/sql-wasm.js','vendor/sql-wasm.wasm','vendor/fflate.js','vendor/anki-template.bin','voices.js','speech/NOTICE.txt',...new Set(Object.values(clips)))
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('juthoor-')&&k!==name).map(k=>caches.delete(k)))).then(()=>clients.claim()))

// Media elements can ask for a byte range even for a cached, short MP3.
async function serve(request){
 const response=await (await caches.open(name)).match(request,{ignoreSearch:request.mode==='navigate'})
 if(!response)return fetch(request)
 const match=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range'))
 if(!match||!request.url.endsWith('.mp3'))return response
 const bytes=await response.arrayBuffer(),n=bytes.byteLength
 const start=Number(match[1]),end=match[2]?Math.min(n-1,Number(match[2])):n-1
 if(start>=n||start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}})
 return new Response(bytes.slice(start,end+1),{status:206,headers:{
   'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Accept-Ranges':'bytes',
   'Content-Range':'bytes '+start+'-'+end+'/'+n}})
}
self.onfetch=e=>{if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(serve(e.request))}

self.onmessage=e=>{
 if(e.data!=='offline-status'||!e.ports[0])return
 e.waitUntil(caches.open(name).then(c=>c.keys()).then(keys=>{
   const cached=new Set(keys.map(k=>k.url))
   e.ports[0].postMessage({name,ready:assets.every(a=>cached.has(new URL(a,self.registration.scope).href))})
 }))
}
