let remoteRows=[],archiveCount=0,serialNo=0,task='',mixRows=[],pending=false
const worker=new Worker('explorer.js'),poolCount=pools.reduce((z,p)=>z+p[1],tracks.length)
const fmt=n=>n.toLocaleString('en-US')
function expandRow(r){
 if(r.length>7)return r
 let [t,a,b,y,g,s,u]=r
 return [t,a,b,y,g||'Unclassified','',50,50,50,50,s,u,50,50,50,'MusicBrainz']
}
function loadPool(options,kind){
 task=kind;pending=true
 worker.postMessage({...options,id:++serialNo})
}
function extend(arr){
 let first=deck[0],keys=new Set(db.map(x=>x.k))
 for(let r of arr){
 let k=norm(r[1]+' '+r[0]);if(keys.has(k))continue
 keys.add(k);remoteRows.push(expandRow(r))
 }
 setup()
 if(first&&task=='initial'&&first.n===0&&!query)pin=db[0]
 render()
}
function moreMix(){
 let el=$('statusPool')
 if(el)el.textContent='Loading more tracks…'
 loadPool({initial:true,limit:360},'mix')
}
function catalogue(){
 show('Catalog','<p>'+fmt(poolCount)+' built-in entries · '+fmt(archiveCount)+' attached listings</p><form id=lookup style="padding:12px;margin-bottom:10px"><input id=term class=field aria-label="Catalog search" placeholder="Artist, title or genre"><div class=row><select id=scope aria-label="Source"><option value=All>All built-in</option><option value=Spotify>Spotify data</option><option value=Standalone>Standalone</option><option value=Releases>Releases</option><option value=Archive>Attached ZIPs</option></select><select id=matchBy aria-label="Match by"><option value=any>Any field</option><option value=artist>Artist starts with</option><option value=title>Title</option><option value=genre>Genre</option></select></div><div class=row><button class=primary>Search</button><button type=button class=soft id=sample>Surprise me</button></div></form><details id=attachPanel><summary>Attach archives</summary><p>Select one or more Needle Archive ZIPs. They stay on this device. Reattach after reloading. Artist prefix is fastest.</p><input type=file id=archives multiple accept=".zip" class=field><small id=archiveMessage>'+fmt(archiveCount)+' listings attached</small></details><details><summary>Catalog credits & coverage</summary><p>MusicBrainz contributors, December 2026 standalone snapshot and tagged release sample via Meilisearch. Artist tags may fill missing genres. MusicBrainz entries have no sound measurements, so sliders use neutral defaults. Spotify features and popularity are historical. Identical artist and song names share a swipe card.</p><a target=_blank href="https://huggingface.co/datasets/meilisearch/musicbrainz-songs">Meilisearch · MusicBrainz</a><a target=_blank href="https://creativecommons.org/licenses/by-nc-sa/3.0/">CC BY-NC-SA 3.0 · Adapted metadata</a><a target=_blank href="https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset">Maharshi Pandya · Spotify dataset</a></details><div class="line between"><small id=infoPool role=status>Current mix</small><button id=useMix hidden class=primary>Use results</button></div><div id=foundPool></div>')
 $('foundPool').innerHTML=rows(deck.slice(0,24))
 $('term').value=q.value
 $('archives').onchange=e=>{if(e.target.files.length){$('archiveMessage').textContent='Reading indexes…';worker.postMessage({files:Array.from(e.target.files)})}}
 $('scope').onchange=()=>{if($('scope').value=='Archive')$('matchBy').value='artist'}
 $('lookup').onsubmit=e=>{e.preventDefault();runLookup(false)}
 $('sample').onclick=()=>runLookup(true)
 $('useMix').onclick=()=>{batch=mixRows;query=q.value='';modal.close();mix=Math.random()*100;changed();if(!deck.some(x=>batch.includes(x.k)))flash('Your current filters hide these results.')}
}
function runLookup(sample){
 let source=$('scope').value
 if(source=='Archive'&&!archiveCount){$('attachPanel').open=true;$('archiveMessage').textContent='Choose a ZIP first.';return}
 if(sample)$('term').value=''
 $('infoPool').textContent='Searching…';$('foundPool').innerHTML='';$('useMix').hidden=true
 loadPool({term:$('term').value.trim(),source,mode:$('matchBy').value},'catalog')
}
worker.onmessage=({data:r})=>{
 if(r.type=='attached'){
 archiveCount=r.sum
 if($('archiveMessage')){$('archiveMessage').textContent=fmt(r.sum)+' listings ready';$('scope').value='Archive';$('matchBy').value='artist';$('infoPool').textContent='Search by artist or try Surprise me.'}
 return
 }
 if(r.id&&r.id!=serialNo)return
 if(r.type=='problem'){pending=false;let el=$(r.id?'infoPool':'archiveMessage')||$('statusPool');el.textContent=r.error;return}
 if(r.type=='progress'){let el=$('infoPool');if(el)el.textContent=r.found+' matches · '+Math.floor(r.done/r.total*100)+'% searched';return}
 pending=false
 $('statusPool').textContent=fmt(poolCount)+' catalog entries'
 if(task=='catalog'&&!$('foundPool'))return
 if(task=='mix'){mix=Math.random()*100;batch=r.got.map(x=>norm(x[1]+' '+x[0]));query=q.value='';pin=null}
 if(task=='catalog'){
 let prev=deck[0];if(prev)pin=prev
 }
 extend(r.got)
 if(task=='catalog'){
 mixRows=r.got.map(x=>norm(x[1]+' '+x[0]))
 let byKey=new Map(db.map(x=>[x.k,x]))
 let selected=mixRows.map(k=>byKey.get(k)).filter(Boolean)
 $('infoPool').textContent=(selected.length===180?'First 180':selected.length)+' results'+(r.skip?' · Some batches unavailable':'')
 $('useMix').hidden=!selected.length
 $('foundPool').innerHTML=rows(selected)
 }
}
worker.onerror=()=>{$('statusPool').textContent='Catalog offline · starter mix available'}
$('statusPool').textContent=fmt(poolCount)+' catalog entries'
loadPool({initial:true,limit:360},'initial')
