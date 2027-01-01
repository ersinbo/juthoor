// Look up the exact vocalisation. Different vowels can change a word's meaning.
const soundCache=new Map()
let soundRequest=0
function packedRef(w){
 return wordOffsets[w.normalize('NFC').replaceAll('ـ','')]
}
async function packedBytes(w){
 const [pack,start,size]=packedRef(w)
 if(!soundCache.has(pack)){
  if(soundCache.size>=5)soundCache.delete(soundCache.keys().next().value)
  soundCache.set(pack,fetch(wordPacks[pack]).then(r=>{
   if(!r.ok)throw Error('Missing audio')
   return r.arrayBuffer()
  }).catch(e=>{soundCache.delete(pack);throw e}))
 }
 const data=await soundCache.get(pack)
 return new Uint8Array(data,start,size)
}
async function packedSound(w){
 const data=await packedBytes(w)
 let raw=''
 for(let i=0;i<data.length;i+=8192)raw+=String.fromCharCode(...data.subarray(i,i+8192))
 return 'data:audio/mpeg;base64,'+btoa(raw)
}
