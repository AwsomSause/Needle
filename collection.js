const shelf=JSON.parse(localStorage.getItem('needleShelf1')||'{"mixes":[],"recent":[],"stations":[]}')
const saveShelf=()=>{try{localStorage.setItem('needleShelf1',JSON.stringify(shelf));return true}catch{flash('Storage full. Export likes and free up browser storage.');return false}}
const keyFor=row=>norm(row[1]+' '+row[0])
function remember(x){
 if(!x)return
 shelf.recent=[{row:x.raw,time:Date.now()},...shelf.recent.filter(a=>keyFor(a.row)!==x.k)].slice(0,100)
 saveShelf()
}
function recall(list){
 let known=new Set(db.map(x=>x.k)),changedDB=false
 for(let row of list)if(!known.has(keyFor(row))){known.add(keyFor(row));remoteRows.push(row);changedDB=true}
 if(changedDB){setup();render()}
 let byKey=new Map(db.map(x=>[x.k,x]))
 return list.map(row=>byKey.get(keyFor(row))).filter(Boolean)
}
function shelves(tab=0,adding=-1){
 let nav='<div class="row switch shelfNav">'+['Mixes','History','Stations'].map((t,i)=>'<button class="'+(i===tab?'primary':'')+'" onclick="shelves('+i+')">'+t+'</button>').join('')+'</div>'
 if(tab==1){
 let list=recall(shelf.recent.map(item=>item.row))
 show('Recently opened',nav+'<p>Last 100 tracks opened in this browser. Opening a player doesn’t confirm playback.</p>'+list.map((x,i)=>'<div class="between recent"><button class=item onclick="player('+x.n+')">'+icon('play')+'<span>'+esc(x.t)+'<small>'+esc(x.a)+'</small></span></button><small>'+esc(new Date(shelf.recent[i].time).toLocaleDateString(undefined,{month:'short',day:'numeric'}))+'</small></div>').join('')+(list.length?'<button onclick="clearRecent()">Clear history</button>':'<p>Open any track to start your history.</p>'));return
 }
 let isStation=tab===2,groups=isStation?shelf.stations:shelf.mixes
 let intro=isStation?'Save your current description, sound filters, seeds and exclusions. The recommendations can change as your taste evolves.':adding>=0?'Choose a mix for '+esc(db[adding].t)+'.':'Save collections of tracks in this browser. Start with your current recommendations or liked tracks.'
 let entry='<form id=makeGroup class="line shelfForm"><input class=field required maxlength=56 id=groupName aria-label="Name" placeholder="'+(isStation?'Station name':'Mix name')+'">'+(!isStation&&adding<0?'<select id=fromList aria-label="Start with"><option value=deck>Top 25 recommendations</option><option value=liked>All liked tracks</option><option value=empty>Empty mix</option></select>':'')+'<button class=primary>'+(isStation?'Save station':'Create mix')+'</button><small id=groupError role=status></small></form>'
 show(adding>=0?'Add to mix':'Your library',(adding>=0?'':nav)+'<p>'+intro+'</p>'+entry+groups.map((g,i)=>'<div class="between line"><button class=item onclick="'+(isStation?'tuneIn('+i+')':adding>=0?'addSong('+i+','+adding+')':'openMix('+i+')')+'"><span>'+esc(g.name)+'<small>'+esc(isStation?(g.query||g.filters.seeds||'Sound filters'):g.rows.length+' tracks')+'</small></span>'+(adding>=0?'+':'Open')+'</button>'+(adding<0?'<button class=soft aria-label="Delete '+esc(g.name)+'" onclick="removeGroup('+tab+','+i+')">'+icon('x')+'</button>':'')+'</div>').join(''))
 $('makeGroup').onsubmit=e=>{
 e.preventDefault();let name=$('groupName').value.trim()
 if(!name||groups.some(g=>norm(g.name)==norm(name))){$('groupError').textContent='Choose a different name.';return}
 if(isStation){groups.unshift({name,query:q.value.trim(),filters:JSON.parse(JSON.stringify(f))})}
 else{
 let list=adding>=0?[db[adding]]:$('fromList').value=='deck'?deck.slice(0,25):$('fromList').value=='liked'?db.filter(x=>votes[x.k]===1):[]
 groups.unshift({name,rows:list.map(x=>x.raw)})
 }
 if(!saveShelf()){groups.shift();$('groupError').textContent='Insufficient browser storage.';return}
 isStation?shelves(2):openMix(0)
 }
}
function removeGroup(tab,i){
 let a=tab==2?shelf.stations:shelf.mixes
 if(confirm('Delete “'+a[i].name+'” from your library?')){a.splice(i,1);saveShelf();shelves(tab)}
}
function clearRecent(){if(confirm('Clear recently opened tracks?')){shelf.recent=[];saveShelf();shelves(1)}}
function addSong(i,n){
 let a=shelf.mixes[i].rows
 if(!a.some(r=>keyFor(r)===db[n].k)){a.push(db[n].raw);if(!saveShelf()){a.pop();$('groupError').textContent='Insufficient browser storage.';return}}
 openMix(i)
}
function openMix(i){
 let group=shelf.mixes[i],list=recall(group.rows)
 show(group.name,'<div class="row shelfNav"><button class=soft onclick="shelves()">Mixes</button>'+(list.length?'<button class=primary onclick="player('+list[0].n+')">Open first</button><button class=soft onclick="download(recall(shelf.mixes['+i+'].rows))">Export CSV</button>':'')+'</div><p>'+list.length+' tracks · Add more from any track’s details.</p>'+list.map((x,j)=>'<div class="between recent"><button class=item onclick="player('+x.n+')">'+icon('play')+'<span>'+esc(x.t)+'<small>'+esc(x.a)+'</small></span></button><button aria-label="Remove track" onclick="shelf.mixes['+i+'].rows.splice('+j+',1);saveShelf();openMix('+i+')">'+icon('x')+'</button></div>').join(''))
}
function tuneIn(i){let station=shelf.stations[i];f=JSON.parse(JSON.stringify(station.filters));q.value=query=station.query;batch=[];mix=0;modal.close();controls();changed();flash('Loaded '+station.name)}
function likeRadio(){
 let likes=db.filter(x=>votes[x.k]==1)
 if(!likes.length)return
 let best=likes.slice(-5)
 modal.close();batch=[];query=q.value='';mix=0;f.seeds=best.map(x=>x.t.replaceAll(',',' ')).join(', ');f.checks[0]=false;controls();changed();flash('Using '+best.length+' liked tracks as seeds')
}
