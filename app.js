const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const audio = $('#audio');
let tracks = [], playlists = [], currentIndex = -1, currentView = 'home', libraryFilter = 'all';
let shuffle = false, repeat = false, deferredPrompt = null;
const DB_NAME='sonora-local-library', DB_VERSION=1;
let db;
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,DB_VERSION);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains('tracks'))d.createObjectStore('tracks',{keyPath:'id'});if(!d.objectStoreNames.contains('playlists'))d.createObjectStore('playlists',{keyPath:'id'});};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function store(name,mode='readonly'){return db.transaction(name,mode).objectStore(name);}
function reqPromise(req){return new Promise((res,rej)=>{req.onsuccess=()=>res(req.result);req.onerror=()=>rej(req.error);});}
function saveTrack(t){return reqPromise(store('tracks','readwrite').put(t));}
function savePlaylist(p){return reqPromise(store('playlists','readwrite').put(p));}
function removeTrack(id){return reqPromise(store('tracks','readwrite').delete(id));}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2200);}
function fmt(sec){if(!Number.isFinite(sec))return '0:00';return `${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`;}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function trackTitle(t){return t.title||t.name.replace(/\.[^.]+$/,'');}
function renderTrack(t,i){const liked=t.liked?'liked':'';return `<div class="track"><div class="track-art">♫</div><div class="track-meta"><b>${escapeHTML(trackTitle(t))}</b><span>${escapeHTML(t.artist||'Local audio')}</span></div><span class="track-duration">${fmt(t.duration)}</span><button class="track-play" data-play="${i}" aria-label="Play">▶</button><button class="track-like ${liked}" data-like="${t.id}" aria-label="Like">${t.liked?'♥':'♡'}</button></div>`;}
function bindTrackButtons(root=document){root.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>playIndex(Number(b.dataset.play)));root.querySelectorAll('[data-like]').forEach(b=>b.onclick=()=>toggleLike(b.dataset.like));root.querySelectorAll('[data-add-playlist]').forEach(b=>b.onclick=()=>addTrackToPlaylist(b.dataset.addPlaylist));}
function render(){const home=tracks.slice(-6).reverse();$('#home-tracks').innerHTML=home.map(t=>renderTrack(t,tracks.indexOf(t))).join('');$('#home-empty').hidden=tracks.length>0;bindTrackButtons($('#home-tracks'));
 $('#library-empty').hidden=tracks.length>0||playlists.length>0;
 $('#library-tracks').innerHTML=(libraryFilter==='playlists'?[]:tracks.map((t,i)=>({t,i})).reverse()).map(x=>renderTrack(x.t,x.i)).join('');$('#library-playlists').innerHTML=(libraryFilter==='songs'?[]:playlists).map(p=>`<button class="playlist-card" data-open-playlist="${p.id}"><div class="playlist-art">♫</div><b>${escapeHTML(p.name)}</b><span>${p.ids.length} songs</span></button>`).join('');
 bindTrackButtons($('#library-tracks'));$('#library-playlists').querySelectorAll('[data-open-playlist]').forEach(b=>b.onclick=()=>openPlaylist(b.dataset.openPlaylist));
 const q=$('#search-input').value.trim().toLowerCase();const found=tracks.map((t,i)=>({t,i})).filter(x=>!q||trackTitle(x.t).toLowerCase().includes(q)||(x.t.artist||'').toLowerCase().includes(q));$('#search-results').innerHTML=found.map(x=>renderTrack(x.t,x.i)).join('');$('#search-empty').hidden=found.length>0;bindTrackButtons($('#search-results'));
 if(currentView==='playlist')openPlaylist(currentPlaylistId,false);
}
function setView(view){currentView=view;$$('.view').forEach(v=>v.classList.toggle('active',v.id===view+'-view'));$$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));if(view==='library')render();window.scrollTo(0,0);}
$$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$$('[data-goto]').forEach(b=>b.onclick=()=>setView(b.dataset.goto));
$('#hero-add').onclick=$('#empty-add').onclick=$('#library-add').onclick=$('#library-empty-add').onclick=()=>$('#file-input').click();
$('#quick-all').onclick=()=>setView('library');$('#quick-liked').onclick=()=>{setView('library');libraryFilter='songs';$('#library-tracks').innerHTML=tracks.filter(t=>t.liked).map(t=>renderTrack(t,tracks.indexOf(t))).join('');bindTrackButtons($('#library-tracks'));};$('#quick-recent').onclick=()=>setView('library');
$('#create-playlist').onclick=()=>$('#playlist-dialog').showModal();$('#liked-shortcut').onclick=$('#quick-liked').onclick;
$('#playlist-form').onsubmit=e=>{e.preventDefault();const name=$('#playlist-input').value.trim();if(!name)return;const p={id:crypto.randomUUID(),name,ids:[]};playlists.push(p);savePlaylist(p);$('#playlist-dialog').close();$('#playlist-input').value='';render();toast('Playlist created');};
$('#playlist-dialog').addEventListener('click',e=>{if(e.target===$('#playlist-dialog'))$('#playlist-dialog').close();});
$('#file-input').onchange=async e=>{const files=[...e.target.files];for(const file of files){if(!file.type.startsWith('audio/')&&!/\.(mp3|m4a|wav|ogg|flac)$/i.test(file.name))continue;const t={id:crypto.randomUUID(),name:file.name,title:file.name.replace(/\.[^.]+$/,''),artist:'Local audio',duration:0,liked:false,blob:file,added:Date.now()};tracks.push(t);await saveTrack(t);const temp=URL.createObjectURL(file);const probe=new Audio();probe.src=temp;probe.onloadedmetadata=async()=>{t.duration=probe.duration;await saveTrack(t);URL.revokeObjectURL(temp);render();};}render();toast(`${files.length} file(s) added to your library`);e.target.value='';};
function playIndex(i){if(i<0||i>=tracks.length)return;currentIndex=i;const t=tracks[i];if(audio.src)URL.revokeObjectURL(audio.src);audio.src=URL.createObjectURL(t.blob);audio.play().then(()=>updatePlayer()).catch(()=>toast('Tap play to start audio'));$('#now-title').textContent=trackTitle(t);$('#now-artist').textContent=t.artist||'Local audio';$('#player-like').classList.toggle('liked',!!t.liked);$('#player-like').textContent=t.liked?'♥':'♡';$('#mini-cover').textContent='♫';t.duration=t.duration||0;t.lastPlayed=Date.now();saveTrack(t);render();}
function updatePlayer(){const playing=!audio.paused;$('#play-btn').textContent=playing?'Ⅱ':'▶';}
$('#play-btn').onclick=()=>{if(currentIndex<0){if(tracks.length)playIndex(0);else toast('Add some music first');return;}if(audio.paused)audio.play().catch(()=>{});else audio.pause();updatePlayer();};
$('#next-btn').onclick=nextTrack;$('#prev-btn').onclick=()=>{if(audio.currentTime>3){audio.currentTime=0;}else nextTrack(true);};
function nextTrack(back=false){if(!tracks.length)return;let i;if(shuffle)i=Math.floor(Math.random()*tracks.length);else i=(currentIndex+(back?-1:1)+tracks.length)%tracks.length;playIndex(i);}
audio.onplay=updatePlayer;audio.onpause=updatePlayer;audio.onended=()=>{if(repeat){audio.currentTime=0;audio.play();}else nextTrack();};
audio.ontimeupdate=()=>{if(!audio.duration)return;$('#seek').value=audio.currentTime/audio.duration*1000;$('#current-time').textContent=fmt(audio.currentTime);$('#duration').textContent=fmt(audio.duration);};
$('#seek').oninput=e=>{if(audio.duration)audio.currentTime=Number(e.target.value)/1000*audio.duration;};
$('#volume').oninput=e=>audio.volume=Number(e.target.value);audio.volume=.8;
$('#shuffle-btn').onclick=()=>{shuffle=!shuffle;$('#shuffle-btn').classList.toggle('selected',shuffle);toast(shuffle?'Shuffle on':'Shuffle off');};
$('#repeat-btn').onclick=()=>{repeat=!repeat;$('#repeat-btn').classList.toggle('selected',repeat);toast(repeat?'Repeat one on':'Repeat off');};
\nasync function addTrackToPlaylist(trackId){if(!playlists.length){toast('Create a playlist first');$('#playlist-dialog').showModal();return;}const choices=playlists.map((p,i)=>`${i+1}. ${p.name}`).join('\\n');const answer=prompt(`Add this song to which playlist?\\n${choices}\\nEnter a number:`);const n=Number(answer)-1;if(!Number.isInteger(n)||n<0||n>=playlists.length)return;const p=playlists[n];if(!p.ids.includes(trackId)){p.ids.push(trackId);await savePlaylist(p);toast(`Added to ${p.name}`);}else toast('Song is already in that playlist');render();}\nasync function toggleLike(id){const t=tracks.find(x=>x.id===id);if(!t)return;t.liked=!t.liked;await saveTrack(t);if(currentIndex>=0&&tracks[currentIndex].id===id){$('#player-like').classList.toggle('liked',t.liked);$('#player-like').textContent=t.liked?'♥':'♡';}render();}
$('#player-like').onclick=()=>{if(currentIndex>=0)toggleLike(tracks[currentIndex].id);};
$('#search-input').oninput=render;
$$('[data-filter]').forEach(b=>b.onclick=()=>{libraryFilter=b.dataset.filter;$$('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));render();});
let currentPlaylistId=null;
function openPlaylist(id,changeView=true){currentPlaylistId=id;const p=playlists.find(x=>x.id===id);if(!p)return;if(changeView){$$('.view').forEach(v=>v.classList.remove('active'));$('#playlist-view').classList.add('active');currentView='playlist';}$('#playlist-name').textContent=p.name;const items=p.ids.map(id=>tracks.find(t=>t.id===id)).filter(Boolean);$('#playlist-count').textContent=`${items.length} songs`;$('#playlist-tracks').innerHTML=items.map(t=>renderTrack(t,tracks.indexOf(t))).join('');$('#playlist-empty').hidden=items.length>0;bindTrackButtons($('#playlist-tracks'));}
$('#playlist-back').onclick=()=>setView('library');
async function init(){try{db=await openDB();tracks=await reqPromise(store('tracks').getAll());playlists=await reqPromise(store('playlists').getAll());render();}catch(e){console.error(e);toast('Local storage could not be opened');}}
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;$('#install-btn').hidden=false;});
$('#install-btn').onclick=async()=>{if(deferredPrompt){deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;}else toast('On iPhone: Share → Add to Home Screen');};
if(/iphone|ipad|ipod/i.test(navigator.userAgent))$('#install-btn').onclick=()=>toast('In Safari: Share → Add to Home Screen');
init();
