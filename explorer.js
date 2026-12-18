importScripts('pool.js','data.js')
const folded=s=>String(s||'').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
const n=s=>folded(s).replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const mix=array=>{for(let i=array.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[array[i],array[j]]=[array[j],array[i]]}return array}
let local=[],serial=0
async function unpack(blob){
 let text=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).text()
 return JSON.parse(text)
}
const cache=new Map()
async function hosted(i){
 if(cache.has(i))return cache.get(i)
 let response=await fetch('pool/'+i+'.bin')
 if(!response.ok)throw Error('Catalog batch unavailable. Try again.')
 let data=await unpack(await response.blob())
 if(cache.size>=4)cache.delete(cache.keys().next().value)
 cache.set(i,data);return data
}
async function attach(files){
 let expanded=[]
 for(let file of files){
 let foot=await file.slice(-32).text()
 if(!/^NEEDLE01\d{24}$/.test(foot))throw Error('Choose an original Needle Archive ZIP without unzipping it.')
 let start=Number(foot.slice(8,20)),size=Number(foot.slice(20))
 if(size>2000000)throw Error('Invalid catalog index')
 let ix=JSON.parse(await file.slice(start,start+size).text())
 for(let [off,len,num,a,b] of ix)expanded.push({file,off,len,num,a,b})
 }
 local=expanded
 postMessage({type:'attached',sum:local.reduce((s,r)=>s+r.num,0)})
}
onmessage=async({data:{id,files,term='',source='All',mode='any',limit=180,initial=false}})=>{
 try{
 if(files)return await attach(files)
 serial=id
 let key=n(term),words=key.split(' ').filter(Boolean),got=[],seen=new Set(),archive=source=='Archive',skip=0
 let chunks=archive?local.slice():pools.filter(p=>source=='All'||source==p[2])
 if(archive&&mode=='artist'&&term){
 let start=folded(term.trim()).slice(0,48)
 chunks=chunks.filter(z=>z.b>=start&&z.a<=start+'\u{10ffff}')
 }
 if(!key)mix(chunks);if(source=='All'&&key)chunks.unshift([-1])
 if(initial)chunks=['Spotify','Standalone','Releases'].map(src=>chunks.find(p=>p[2]==src)).filter(Boolean)
 let done=0
 for(let part of chunks){
 if(serial!=id)return
 let data
 try{data=archive?await unpack(part.file.slice(part.off,part.off+part.len)):part[0]==-1?tracks:await hosted(part[0])}
 catch(e){if(archive)throw e;skip++;continue}
 let before=got.length,start=key?0:Math.floor(Math.random()*data.length)
 for(let i=0;i<data.length;i++){
 let raw=data[(start+i)%data.length]
 let row=archive&&!Array.isArray(raw)?[raw.title,raw.artist,raw.album||'',raw.yr,raw.g,'','']:raw
 let [t,a,b,y,g]=row
 if(key){
 if(mode=='artist'){if(!folded(a).startsWith(folded(term.trim())))continue}
 else {let hay=n(mode=='genre'?g:mode=='title'?t:[a,t,b,y,g].join(' '));if(!words.every(w=>hay.includes(w)))continue}
 }
 let unique=n(a+' '+t)
 if(seen.has(unique))continue
 seen.add(unique);got.push(row)
 if(got.length>=limit||(!key&&got.length-before>=(initial?120:60)))break
 }
 done++
 if(serial!=id)return
 if(got.length>=limit)break
 if(done%4==0)postMessage({type:'progress',id,done,total:chunks.length,found:got.length})
 }
 if(skip&&skip==chunks.length)throw Error('Could not load the catalog. Try again online.')
 if(serial==id)postMessage({id,type:'results',got,skip})
 }catch(e){postMessage({id,type:'problem',error:e.message})}
}
