const $=id=>document.getElementById(id),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),norm=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim(), enc=encodeURIComponent
const paths={logo:'M2 10v4M6 6v12M10 2v20M14 7v10M18 4v16M22 9v6',disc:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12q0-5 5-7M19 12q0 5-5 7',heart:'M12 21 3 12C-2 4 7 0 12 6c5-6 14-2 9 6Z',library:'M4 4v16M9 4v16M14 5l6 14',upload:'M12 16V3m-5 5 5-5 5 5M3 15v5h18v-5',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',star:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3M19 2v6M16 5h6',tune:'M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11M10 4v4M16 10v4M8 16v4',x:'M5 5l14 14M19 5 5 19',undo:'M3 10a9 9 0 1 1 2 8M3 4v6h6',shuffle:'M3 6h3c5 0 6 12 12 12h3l-3-3m3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3l-3-3m3 3-3 3',play:'M7 4v16l13-8Z'}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path '+(k=='play'?'fill="currentColor"':'')+' d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i))
const labels=['Danceability|Slow|Danceable','Energy|Easy|Energetic','Acousticness|Electric|Acoustic','Valence|Negative|Positive','Instrumentalness|Instrumental|Vocal','Liveness|Studio recording|Live performance','Popularity|Underground|Mainstream']
const defaults=()=>({r:labels.map(()=>[0,100]),seeds:'',artists:'',words:'',checks:[false,true,true,true,true,true],quick:false})
let lastArt;let state=JSON.parse(localStorage.needle3||'{}'),f=state.filters||defaults(),votes=state.votes||{},extra=state.extra||[],ratings=state.ratings||{},charts=state.charts||{},historyStack=[],pin=null,deck=[],db=[],mix=0,query='',seen=new Set(),batch=[],timer
function flash(s){toast.textContent=s;clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',2400)}
function save(){try{localStorage.needle3=JSON.stringify({filters:f,votes,extra,ratings,charts})}catch{flash('Browser storage full. Changes are temporary.')}}
function show(title,html){heading.textContent=title;content.innerHTML=html;if(!modal.open)modal.showModal();modal.scrollTop=0}
modal.onclose=()=>content.innerHTML=''
function setup(){
 db=[];let keys=new Set()
 for(let row of [...tracks,...remoteRows,...extra]){
 let [t,a,b,y,g,m,e,v,c,i,s,u,p,d,l]=row,k=norm(a+' '+t),ak=norm(a+' '+b)
 if(keys.has(k))continue;keys.add(k)
 let txt=norm([a,t,b,y,g,m].join(' ')),genre=norm(g)
 d=d??Math.round(/disco|funk|dance|house|groov|hip hop|rap/.test(txt)?70+e*.22:/ambient|classical|slowcore/.test(txt)?e*.45:Math.min(78,e*.52+v*.24))
 let chart=charts[ak]
 let feat=[d,+e,+c,+v,100-i,l??(/\blive\b/.test(norm(t))?95:5),p??50]
 db.push({raw:row,tags:norm(m).split(' '),t,a,b,y,g,m,txt,genre,k,ak,s:/^[a-zA-Z0-9]{22}$/.test(s)?s:'',u:/^[\w-]{11}$/.test(u)?u:'',feat,chart,n:db.length})
 }
}
function mode(x){f.quick=x;simple.className=x?'primary':'';advanced.className=x?'':'primary'
ranges.innerHTML=labels.map((name,j)=>{
let [title,low,high]=name.split('|'),[a,b]=f.r[j]
return '<div class=range><div class=between><b>'+title+'</b><small id=val'+j+'>'+a+' – '+b+'</small></div>'+(x?'<div class="row switch">'+['Low','Medium','High'].map((w,i)=>'<button class="'+(a==[0,34,67][i]&&b==[33,66,100][i]?'primary':'')+'" onclick="preset('+j+','+i+')">'+w+'</button>').join('')+'</div>':'<div class=rail><div id=bar'+j+'></div>'+[a,b].map((v,i)=>'<input aria-label="'+title+(i?' maximum':' minimum')+'" type=range value='+v+' oninput="slide('+j+','+i+',this)">').join('')+'</div><small class=between><span>'+low+'</span>'+high+'</small>')+'</div>'}).join('')
if(!x)labels.forEach((_,j)=>bar(j));save()}
function bar(j){let [a,b]=f.r[j];$('bar'+j).style.background='linear-gradient(90deg,#363941 '+a+'%,var(--l) '+a+'% '+b+'%,#363941 '+b+'%)';$('val'+j).textContent=a+' – '+b}
function slide(j,i,el){let r=f.r[j];el.value=r[i]=i?Math.max(r[0]+1,+el.value):Math.min(r[1]-1,+el.value);bar(j);changed()}
function preset(j,i){let r=[[0,33],[34,66],[67,100]][i];f.r[j]=String(r)==String(f.r[j])?[0,100]:r;mode(true);changed()}
function controls(){mode(f.quick);for(let key of ['seeds','words','artists']){$(key).value=f[key];$(key).oninput=()=>{f[key]=$(key).value;changed()}}
checks.innerHTML=['Previously swiped tracks','Remixes','Acoustic versions','Radio edits','Track mixes','Instrumental tracks'].map((w,i)=>'<label class=between>Include '+w.toLowerCase()+'<input type=checkbox '+(f.checks[i]?'checked':'')+' onchange="f.checks['+i+']=this.checked;changed()"></label>').join('')}
function reset(){f=defaults();controls();q.value=query='';batch=[];mix=0;changed()}
function changed(){pin=null;seen.clear();save();render()}
const list=s=>s.split(',').map(norm).filter(Boolean)
function similar(a,b){return (a.genre==b.genre?6:0)+(a.a==b.a?7:0)+a.tags.filter(w=>w&&b.tags.includes(w)).length*1.3+Math.max(0,3-a.feat.slice(0,5).reduce((n,x,i)=>n+Math.abs(x-b.feat[i]),0)/45)}
function rank(){
let seeds=list(f.seeds).slice(0,5),block=list(f.artists).slice(0,15),avoid=list(f.words),q0=norm(query),asked=db.filter(x=>[norm(x.a),norm(x.t),x.genre].some(z=>z.length>2&&(' '+q0+' ').includes(' '+z+' '))),anchors=db.filter(x=>seeds.some(z=>x.txt.includes(z))).slice(0,20)
let feedback=db.filter(x=>votes[x.k]||(ratings[x.ak]&&x.g!='Album')).slice(-60),parts=q0.split(' ').filter(w=>w.length>2&&!/^(the|like|for|and|with|want|music|some|that|but|more|song|songs|give|something|from|sounds|sound|feel|feels)$/.test(w))
let target=[],reject=[]
for(let [re,j,v] of [[/slow|sleep|calm|mellow|quiet|study|soft|relax|chill|rain/,1,20],[/upbeat|fast|energy|gym|running|heavy|loud|energetic/,1,90],[/sad|dark|cry|heartbreak|lonely|night|gloom|melanch|rain/,3,20],[/happy|sunny|summer|cheer|bright|positive|joy/,3,88],[/party|dance|club|groov/,0,92],[/acoustic|unplugged|folk/,2,90],[/electric|synth/,2,8],[/instrumental|no vocals|without vocals|focus|no lyrics/,4,2],[/singer|singing|vocalist|lyrics driven/,4,95],[/obscure|underground|hidden|unknown|deep cuts|lesser known/,6,15],[/popular|mainstream|hits/,6,90],[/live performance|concert/,5,95]])if(re.test(q0))target.push([j,v])
for(let match of q0.matchAll(/\b(?:no|without|exclude|avoid) (\w+)/g))if(!/vocals|lyrics/.test(match[1]))reject.push(match[1])
let decade=q0.match(/\b((?:19|20)?\d0)s\b/),more=/dream|float|space|haze|ethereal|night drive/.test(q0)
let rows=db.filter(x=>!seen.has(x.k)&&(f.checks[0]||!votes[x.k])&&!block.includes(norm(x.a))&&![...avoid,...reject].some(z=>x.txt.includes(z))&&x.feat.every((v,j)=>v>=f.r[j][0]&&v<=f.r[j][1])&&[true,/remix/i,/acoustic/i,/radio edit/i,/\bmix\b/i,true].every((r,i)=>f.checks[i]||(!i?true:i==5?x.feat[4]>15:!r.test(x.t))))
for(let x of rows){
let score=(mix?Math.sin((x.n+1)*mix)*4:-x.n/1000)+(x.chart?(x.chart-3)*.6:0)
if(x.g=='Album')score-=8; if(ratings[x.ak])score+=(ratings[x.ak]-3)*12
score+=feedback.reduce((n,y)=>n+similar(x,y)*((votes[y.k]||0)+(ratings[y.ak]?(ratings[y.ak]-3)*1.6:0)),0)/Math.sqrt(feedback.length||1)
if(anchors.length)score+=Math.max(...anchors.map(y=>similar(x,y)))*2
if(asked.length)score+=Math.max(...asked.map(y=>similar(x,y)))*1.8
if(q0&&x.txt.includes(q0))score+=65
for(let w of parts)if(x.txt.includes(w))score+=7
for(let [j,v] of target)score+=(50-Math.abs(x.feat[j]-v))*.32
if(more&&/dream|hazy|ethereal|ambient|shoegaze/.test(x.txt))score+=13
if(decade&&Math.floor(x.y/10)%10==+decade[1].slice(-2)/10)score+=30
if(batch.includes(x.k))score+=200
x.score=score
}
return rows.sort((a,b)=>b.score-a.score)}
function urls(x){let z=enc(x.a+' '+(x.g=='Album'?x.b:x.t));return [x.s?'https://open.spotify.com/track/'+x.s:'https://open.spotify.com/search/'+z,x.u?'https://www.youtube.com/watch?v='+x.u:'https://www.youtube.com/results?search_query='+z,'https://rateyourmusic.com/search?searchtype=l&searchterm='+enc(x.a+' '+(x.b||x.t))]}
function links(x){return '<div class="links row">'+urls(x).map((url,i)=>'<a target=_blank rel=noopener href="'+url+'">'+['<svg viewBox="0 0 24 24"><circle fill="#1ed760" stroke="none" cx="12" cy="12" r="12"/><path stroke="#111" d="M5 8q8-2 15 1M6 12q6-2 12 1M7 16q5-1 10 1"/></svg>Spotify'+(x.s?'':' search'),'<svg viewBox="0 0 24 24"><rect y="4" width="24" height="16" rx="5" fill="#ff2845" stroke="none"/><path fill="white" d="M10 9v6l5-3Z"/></svg>YouTube'+(x.u?'':' search'),'<b style="color:#94afff">RYM</b> Rate Your Music'][i]+'</a>').join('')+'</div>'}
function rows(arr){return arr.map(x=>'<button class=item onclick="player('+x.n+')">'+icon('play')+'<span>'+esc(x.t)+'<small>'+esc(x.a)+' · '+esc(x.g)+'</small></span>'+(votes[x.k]==1?icon('heart'):'')+'</button>').join('')||'<p>No tracks here yet.</p>'}
function render(){
deck=rank();if(pin)deck=[pin,...deck.filter(x=>x!=pin)]
let x=deck[0];count.textContent=Object.values(votes).filter(v=>v==1).length||'';back.disabled=!historyStack.length
note.innerHTML=query?'<div class=between><span>Closest local matches for “'+esc(query)+'”</span><button class=soft onclick="q.value=query=\'\';changed()">Clear</button></div>':batch.length?'<button onclick="batch=[];changed()">Imported mix · Clear</button>':''
total.textContent=deck.length+' in this session';queue.innerHTML=rows(deck.slice(1,5))
if(!x){card.innerHTML='<div class=panel><h2>No tracks left in this mix</h2><p>Widen your filters or include previous swipes.</p><button class=primary onclick="reset()">Reset filters</button><button onclick="f.checks[0]=true;controls();changed()">Include previous swipes</button></div>';return}
card.innerHTML='<div class=hero><canvas width=1100 height=660></canvas><span class=badge>FOR YOU</span><div class=row><button class=play title="Open player" aria-label="Open player" onclick="player('+x.n+')">'+icon('play')+'</button><span class=wave aria-hidden=true>'+Array.from({length:98},(_,i)=>'<i style="height:'+Math.round(5+Math.abs(Math.sin(i*68+x.n)*Math.cos(i*.17))*35)+'px"></i>').join('')+'</span></div></div><div class=info><div class=between><h1>'+esc(x.t)+'</h1><button class=soft aria-label="Track details" onclick="detailsFor('+x.n+')">•••</button></div><p><strong style="color:white">'+esc(x.a)+'</strong> · '+esc([x.b,x.y].filter(Boolean).join(' · '))+'</p><div class="row tags">'+[x.g,...x.m.split(' ').slice(0,3),...(ratings[x.ak]?['Your RYM '+ratings[x.ak]+'/5']:[]),...(x.chart?['RYM '+x.chart+'/5']:[])].filter(Boolean).map(w=>'<span>'+esc(w)+'</span>').join('')+'</div>'+links(x)+'</div>'
if(lastArt?.n===x.n)card.querySelector('canvas').replaceWith(lastArt.el);else{art(x.n);lastArt={n:x.n,el:card.querySelector('canvas')}}
}
function vote(v){let x=deck[0];if(!x)return;historyStack.push([x,votes[x.k]]);if(x.raw[15]&&v>0&&!extra.includes(x.raw))extra.push(x.raw);votes[x.k]=v;seen.add(x.k);pin=null;save();render();flash(v>0?'Saved to Liked':'Skipped')}
function undo(){if(!historyStack.length)return;let [x,v]=historyStack.pop();x=db.find(y=>y.k==x.k)||x;if(v)votes[x.k]=v;else delete votes[x.k];seen.delete(x.k);pin=x;save();render()}
function shuffle(){pin=null;mix=Math.random()*100;render();if(deck.length>1){pin=deck[Math.floor(Math.random()*Math.min(deck.length,10))];render()}}
search.onsubmit=e=>{e.preventDefault();query=q.value.trim();batch=[];changed();if(!query)shuffle()}
let start
card.onpointerdown=e=>{if(!e.target.closest('button,a')){start=e.clientX;card.setPointerCapture(e.pointerId)}}
card.onpointermove=e=>{if(start!=null){let d=e.clientX-start;card.style.transform='translateX('+d*.45+'px) rotate('+d*.025+'deg)'}}
card.onlostpointercapture=e=>{card.style.transform='';start=null}
card.onpointerup=e=>{if(start!=null&&Math.abs(e.clientX-start)>65)vote(e.clientX>start?1:-1)}
document.onkeydown=e=>{if(modal.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key=='ArrowLeft')vote(-1);if(e.key=='ArrowRight')vote(1)}
function art(n){
let c=card.querySelector('canvas'),ctx=c.getContext('2d'),seed=n+52,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let palette=[['#48345e','#e45a66','#ffa15e','#ffebae','#d14b46','#972f41','#521e39','#21172b','#100f1b'],['#191744','#775392','#ee92aa','#ffdbcc','#a95b97','#643b7a','#40285d','#211338','#130f21'],['#102034','#1f6974','#94dbbb','#f5f2c6','#51888b','#356577','#233c59','#132535','#0c1220'],['#191444','#5a6ae7','#dfa3ce','#ffe3cd','#9563a0','#564798','#32316e','#171643','#10102c']][n%4]
let sky=ctx.createLinearGradient(0,0,0,470);[0,.58,1].forEach((p,i)=>sky.addColorStop(p,palette[i]));ctx.fillStyle=sky;ctx.fillRect(0,0,1100,660)
let sx=615+rand()*130,sy=252+rand()*60
ctx.fillStyle=palette[3];ctx.beginPath();ctx.arc(sx,sy,131,0,7);ctx.fill()
for(let k=0;k<340;k++){ctx.fillStyle='#ffe5bc13';ctx.fillRect(rand()*1100,120+rand()*300,rand()*190,rand()*2)}
for(let k=0;k<5;k++){
ctx.fillStyle=palette[4+k];let knots=Array.from({length:9},()=>rand()*90),noise=0
for(let x=0;x<1100;x++){let z=x/150,j=Math.floor(z),a=z-j;noise=noise*.94+(rand()-.5)*6;let y=244+65*k+knots[j]*(1-a)+knots[j+1]*a+noise+Math.sin(x*.012+k*5)*29+Math.sin(x*.035+k)*6-Math.abs(x-570)*.15+83
ctx.fillRect(x,y,1,700)
if(k>=3&&rand()<.15){let h=rand()**3*(k==4?126:53)+10;for(let b=0;b<h;b++){let w=b*(.04+rand()*.16);ctx.fillRect(x-w,y-h+b,w*2+1,2)}}}}
ctx.strokeStyle='#231927';ctx.lineWidth=2.6
for(let j=0;j<10;j++){let x=260+rand()*250,y=103+rand()*116,r=4+rand()*10;ctx.beginPath();ctx.moveTo(x-r,y-r*.45);ctx.quadraticCurveTo(x-r*.25,y-r*.4,x,y+r*.28);ctx.quadraticCurveTo(x+r*.34,y-r*.6,x+r,y-r*.6);ctx.stroke()}
let img=ctx.getImageData(0,0,1100,660);for(let j=0;j<img.data.length;j+=4){let v=(rand()-.5)*39;for(let i=0;i<3;i++)img.data[j+i]+=v}ctx.putImageData(img,0,0)
}
function player(n,provider){remember(db[n]);let x=db[n],yt=provider?provider=='yt':!!x.u
show('Listen','<h3 style="margin-top:20px">'+esc(x.t)+'</h3><p>'+esc(x.a)+'</p><div class="row switch">'+(x.u?'<button class="'+(yt?'primary':'')+'" onclick="player('+n+',\'yt\')">YouTube</button>':'')+(x.s?'<button class="'+(!yt?'primary':'')+'" onclick="player('+n+',\'sp\')">Spotify</button>':'')+'</div>'+((x.u||x.s)?'<iframe title="Music player" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" height="'+(yt?255:160)+'" src="'+(yt?'https://www.youtube-nocookie.com/embed/'+x.u+'?autoplay=1':'https://open.spotify.com/embed/track/'+x.s)+'"></iframe><small>Playback depends on the provider. If unavailable, open a service below.</small>':'<p>Search for this release on your preferred service.</p>')+links(x)+'<button class=lime onclick="shelves(0,'+n+')">Add to mix</button><div class="row line"><button class=soft onclick="detailsFor('+n+')">Details</button><button class=soft onclick="nextListen('+n+',-1)">Skip</button><button class=primary onclick="nextListen('+n+',1)">Like & next</button></div>')}
function nextListen(n,v){pin=db[n];render();vote(v);if(deck.length)player(deck[0].n);else modal.close()}
function detailsFor(n){let x=db[n];show('Track details','<h3 class=line>'+esc(x.t)+'</h3><p>'+esc(x.a+' · '+x.g+' · '+x.m)+'</p>'+labels.map((s,j)=>'<div class=between>'+s.split('|')[0]+'<b>'+ (j==4?100-x.feat[j]:x.feat[j])+'</b></div>').join('')+'<p>'+(x.raw[15]=='MusicBrainz'?'MusicBrainz metadata. All seven values are unknown and default to 50.':x.raw[15]?'Historical Spotify dataset values, scaled to 100.':'Editorial estimates or imported values. Missing sound values default to 50.')+'</p><p>'+(ratings[x.ak]?'Your album rating is '+ratings[x.ak]+'/5. ':'')+(x.chart?'Imported chart average is '+x.chart+'/5. ':'')+'Similar genres, moods and artists move up after likes and down after skips. Personal album ratings carry extra weight.</p><button class=soft onclick="shelves(0,'+n+')">Add to mix</button><button class=primary onclick="seedTrack('+n+')">Find similar tracks</button>'+links(x))}
function seedTrack(n){f.seeds=db[n].t;q.value=query='';batch=[];modal.close();controls();changed();flash('Seed set in Tune')}
function library(liked){if(!liked)return catalogue();let arr=db.filter(x=>!liked||votes[x.k]==1)
show((liked?'Liked tracks':'Catalog')+' · '+arr.length,'<input id=filter class=field placeholder="Search artist, release, genre or mood">'+(liked&&arr.length?'<div class="row tags"><button class=primary onclick="likeRadio()">Find similar</button><button class=soft onclick="shelves()">Save mix</button><button class=lime onclick="download()">Export CSV</button></div>':'')+'<div id=results></div>');let input=$('filter');input.oninput=()=>$('results').innerHTML=rows(arr.filter(x=>x.txt.includes(norm(input.value))));input.oninput()}
function download(listToExport=db.filter(x=>votes[x.k]==1)){let csv=[['Title','Artist','Album','Year','Spotify','YouTube','RYM'],...listToExport.map(x=>[x.t,x.a,x.b,x.y,...urls(x)])].map(row=>row.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Needle-Tracks.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function ai(){
let prompt='Recommend 15 real, distinct songs for this request: '+(q.value||'surprise me with lesser known music')+'. '+(f.seeds?'Similar to '+f.seeds+'. ':'')+'Respect these estimated 0-100 ranges: '+labels.map((l,i)=>l.split('|')[0]+(i===4?' (0 instrumental,100 vocal)':'')+' '+f.r[i].join('-')).join(', ')+'. Exclude artists '+(f.artists||'none')+' and words '+(f.words||'none')+'. Return only a TSV code block without header or commentary. Exactly 13 tab-separated columns per line: song title, artist, album, release year, primary genre, 4 space separated mood words, energy, valence, acousticness, instrumentalness (100 instrumental), popularity, danceability, liveness. Use integer estimates 0-100. No URLs.'
show('Ask ChatGPT','<p>Use your plan in a separate chat. Copy this request, send it in ChatGPT, then paste the table below. Review the request before sharing.</p><textarea id=promptBox>'+esc(prompt)+'</textarea><div class=row><button class=primary onclick="copyPrompt()">Copy request</button><a class=soft href="https://chatgpt.com/" target=_blank rel=noopener>Open ChatGPT</a></div><textarea id=answer placeholder="Paste the TSV response here"></textarea><button class=primary onclick="ingest(answer.value,true)">Add mix</button><p id=statusLine></p>')}
async function copyPrompt(){try{await navigator.clipboard.writeText(promptBox.value);statusLine.textContent='Copied.'}catch{promptBox.select();statusLine.textContent='Select Copy on your device.'}}
let loadingSample=false;function sampleChart(){loadingSample=true;ingest(`Artist,Album,RYM Rating
Radiohead,OK Computer,4.23
Pink Floyd,Wish You Were Here,4.29
King Crimson,In the Court of the Crimson King,4.30
Radiohead,Kid A,4.21
My Bloody Valentine,Loveless,4.24
Kendrick Lamar,To Pimp a Butterfly,4.27
Pink Floyd,The Dark Side of the Moon,4.20
The Beatles,Abbey Road,4.25
The Velvet Underground & Nico,The Velvet Underground & Nico,4.24
David Bowie,The Rise and Fall of Ziggy Stardust and the Spiders from Mars,4.26`,false);loadingSample=false;batch=db.filter(x=>x.chart).map(x=>x.k);render()}
function imports(){show('Import music','<h3 class=line>Rate Your Music</h3><p>Choose your ratings CSV or a rymscraper chart CSV. Your personal ratings influence similar tracks. Chart averages add a smaller boost. Unmatched releases appear as album searches.</p><small>'+Object.keys(ratings).length+' personal ratings · '+Object.keys(charts).length+' chart scores</small><button class=lime onclick="sampleChart()">Load 10 historical chart entries</button><small>From the <a style="display:inline;padding:0" href="https://github.com/dbeley/rymscraper#chart" target=_blank rel=noopener>rymscraper example</a>. These averages predate the archive and may have changed.</small><label>Personal rating scale<select id=scale><option value=2>RYM export · 1–10</option><option value=1>Stars · 0.5–5</option></select></label><h3 class=line>Spotify & YouTube</h3><p>Import a playlist CSV with track name and artist, or YouTube video ID and title. Spotify streaming history JSON also works. Missing sound values default to 50.</p><input class=field type=file id=upload accept=".csv,.tsv,.json,.txt"><button class=primary onclick="readFile()">Import file</button><p id=statusLine role=status></p><small>Data stays in this browser. Importing a file does not change your streaming accounts.</small><details><summary>Supported columns</summary><p>Artist, Title, Album, Year, Genre, Moods, Spotify, YouTube, Energy, Valence, Acousticness, Instrumentalness, Popularity, Danceability, Liveness. Use 0–100 for sound values. For chart data use Artist, Album, RYM Rating.</p></details>')}
async function readFile(){let file=upload.files[0];if(!file){statusLine.textContent='Choose a file first.';return}try{ingest(await file.text(),false)}catch(e){statusLine.textContent='Could not read this file. Check its format.'}}
function parse(str){let sep=str.split('\n')[0].includes('\t')?'\t':str.split('\n')[0].includes(';')&&!str.split('\n')[0].includes(',')?';':',',rows=[],row=[],field='',quoted=false
for(let i=0;i<=str.length;i++){let c=str[i]||'\n';if(c=='"'){if(quoted&&str[i+1]=='"'){field+='"';i++}else quoted=!quoted}else if(!quoted&&(c==sep||c=='\n')){row.push(field.trim());field='';if(c=='\n'){if(row.some(Boolean))rows.push(row);row=[]}}else field+=c}return rows}
function ingest(str,aiMode){
str=str.trim().replace(/^`{3}[^\n]*\n/,'').replace(/`{3}$/,'').trim()
let arr
if(str.startsWith('[')){arr=JSON.parse(str).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[norm(k),String(v??'')])))}
else{let data=parse(str),headers=aiMode?'title|artist|album|year|genre|moods|energy|valence|acousticness|instrumentalness|popularity|danceability|liveness'.split('|'):(data.shift()||[]).map(norm)
arr=data.filter(row=>!aiMode||row.length==13&&/^\d{4}$/.test(row[3])&&row.slice(6).every(v=>v!==''&&+v>=0&&+v<=100)).map(row=>Object.fromEntries(headers.map((h,j)=>[h,row[j]||''])))}
let known=new Set(db.map(x=>x.k)),albums=new Set(db.map(x=>x.ak)),added=0,used=0,matched=0,newBatch=[]
for(let r of arr){
let get=(...keys)=>keys.map(k=>r[k]).find(Boolean)||'',a=get('artist','artist name s','artist name','artists','master metadata album artist name','artistname','channel title','channel')||[get('first name localized','first name'),get('last name localized','last name')].filter(Boolean).join(' '),t=get('track name','track','master metadata track name','trackname','video title','title'),b=get('album','album name','master metadata album album name','release'),s=get('spotify','spotify track uri','track uri','spotify id','track id','spotify url'),u=get('youtube','youtube url','video id','youtube id')
if(u&&!t){t='Video '+u.slice(-11)}
if(!a&&u)a='YouTube'
if(!a)continue
let release='rym rating' in r||'rym album' in r||'rating' in r&&!r['track name']||(!t&&b)
if(release){b=b||t;if(!b)continue;let ak=norm(a+' '+b),v=parseFloat(r['rym rating']||r.rating)/('rym rating' in r?1:+$('scale').value)
if(v>0&&v<=5&&(!loadingSample||!charts[ak]))('rym rating' in r?charts:ratings)[ak]=v
used++;if(albums.has(ak)){matched++;continue}albums.add(ak);t=b+' (Album)'}
if(!t)continue
let k=norm(a+' '+t);if(known.has(k)){newBatch.push(k);continue}
known.add(k);newBatch.push(k)
let num=k=>r[k]!==''&&Number.isFinite(+r[k])?Math.max(0,Math.min(100,+r[k])):50
extra.push([t,a,b,(get('year','release date','release year').match(/\d{4}/)||[''])[0],get('genre','genres','primary genres')||(release?'Album':'Imported'),get('moods','descriptors'),...['energy','valence','acousticness','instrumentalness'].map(num),s.match(/[a-zA-Z0-9]{22}/)?.[0]||'',u.match(/(?:^|v=|youtu\.be\/|embed\/)([\w-]{11})(?:$|[?&])/ )?.[1]||'',...['popularity','danceability','liveness'].map(num)]);added++}
if(!used&&!newBatch.length){statusLine.textContent='No readable entries. Check the columns and try again.';return}
setup();batch=used?[]:newBatch;query=q.value='';changed();statusLine.textContent=added+' new entries. '+(used?matched+' of '+used+' releases matched.':newBatch.length+' entries selected.')+' '+deck.length+' available with current filters.';if(aiMode){modal.close();flash('Mix added · '+added+' new entries')}}

