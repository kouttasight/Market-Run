import {RadioPlayer} from './radio-player.mjs';
import css from './radio.css';
const game=globalThis.OyaGame;
if(game){
 const style=document.createElement('style');style.textContent=css;document.head.append(style);
 const root=document.createElement('div');root.id='oyaRadio';root.dataset.gameInputIgnore='';
 root.innerHTML=`<button id="radioOpen" aria-label="Open Nigerian radio" aria-expanded="false">📻</button>
 <div id="radioMini" hidden><button id="radioExpand" aria-label="Open radio directory"><small id="radioMiniState">RADIO</small><span id="radioMiniName"></span></button><button id="radioMiniPlay" aria-label="Pause radio">Ⅱ</button><button id="radioMute" aria-label="Mute radio">🔊</button><button id="radioMinimise" aria-label="Minimise radio">−</button></div>
 <section id="radioPanel" role="region" aria-label="Nigerian radio" hidden>
 <header><div><small>MARKET AIRWAVES</small><h2>Market radio <span>NG</span></h2></div><button id="radioClose" aria-label="Close radio directory">×</button></header>
 <div class="radio-tuned"><small id="radioStatus" role="status" aria-live="polite">Choose your station</small><strong id="radioNow">Your run. Your soundtrack.</strong><div class="radio-transport"><button id="radioPrev" aria-label="Previous station">◀</button><button id="radioPlay">Play</button><button id="radioNext" aria-label="Next station">▶</button></div></div>
 <div class="radio-mix"><label>Radio <input id="radioVolume" type="range" min="0" max="100" aria-label="Radio volume"></label><label>Game effects <input id="radioEffects" type="range" min="0" max="100" aria-label="Game effects volume"></label></div>
 <p class="radio-hint">Radio continues when you pause the run. On iPhone, use your phone’s volume buttons for radio.</p>
 <div class="radio-filters"><input id="radioSearch" type="search" placeholder="Find a station…" aria-label="Search stations"><select id="radioCategory" aria-label="Station category"><option value="">All stations</option><option value="favourites">★ Favourites</option></select></div>
 <p id="radioDirectoryStatus" role="status"></p><button id="radioRetry" hidden>Retry directory</button><div id="radioStations"></div>
 <footer><a href="https://fm.puzzofme.com/radio" target="_blank" rel="noopener noreferrer">Powered by Naija Radio ↗</a><span>Live streams use mobile data</span></footer></section>`;
 document.body.append(root);
 const el=id=>root.querySelector('#'+id),panel=el('radioPanel');
 let stations=[],loading=null,loadedAt=0,prefs={},profileId=null,miniHidden=false,failed=new Set(),lastListKey='',directoryError='';
 const busy=()=>['playing','loading','buffering','reconnecting'].includes(player.status);
 const labels={off:'Choose your station',paused:'Paused · tap Play',playing:'● LIVE',loading:'Connecting…',buffering:'Buffering…',reconnecting:'Reconnecting…',tap:'Tap Play to enable audio',unavailable:'Station temporarily unavailable'};
 function persist(){game.setRadioPreferences({...prefs});}
 function renderPlayer(){
  const s=player.station;el('radioStatus').textContent=labels[player.status];el('radioNow').textContent=s?.name||'Your run. Your soundtrack.';
  el('radioPlay').textContent=busy()?'Pause':'Play';el('radioMiniPlay').textContent=busy()?'Ⅱ':'▶';el('radioMiniPlay').setAttribute('aria-label',busy()?'Pause radio':'Play radio');
  el('radioMiniName').textContent=s?.name||'';el('radioMiniState').textContent=player.status==='playing'?'● LIVE RADIO':labels[player.status];
  el('radioMini').hidden=!s||miniHidden||!panel.hidden;el('radioOpen').classList.toggle('radio-live',player.status==='playing');
  el('radioMute').textContent=player.muted?'🔇':'🔊';el('radioMute').setAttribute('aria-label',player.muted?'Unmute radio':'Mute radio');
  if(player.status==='unavailable'&&s)failed.add(s.id);
  renderList();
 }
 const player=new RadioPlayer({createAudio:()=>{const audio=document.createElement('audio');audio.id='radioAudio';audio.hidden=true;root.append(audio);return audio;},onChange:renderPlayer,onDucking:value=>game.duckMusic(value)});
 function loadPrefs(){const p=game.snapshot(),id=p?.localId||'';if(id!==profileId){player.stop();player.station=null;profileId=id;miniHidden=false;failed.clear();}
  prefs=game.radioPreferences();player.setVolume(prefs.volume);player.setMuted(prefs.muted);el('radioVolume').value=Math.round(prefs.volume*100);el('radioEffects').value=Math.round(prefs.effectsVolume*100);
  if(!player.wanted)player.station=stations.find(s=>s.id===prefs.selected)||null;lastListKey='';renderPlayer();
 }
 globalThis.OyaRadio={profileChanged:loadPrefs};
 function select(station){if(!station)return;failed.delete(station.id);prefs.selected=station.id;persist();miniHidden=false;player.play(station);}
 let supportsHls;
 function playable(s){if(!/\.m3u8(?:\?|$)/i.test(s.streamUrl))return true;if(supportsHls===undefined)supportsHls=!!document.createElement('audio').canPlayType('application/vnd.apple.mpegurl');return supportsHls;}
 async function loadDirectory(force=false){if(loading)return loading;if(!force&&stations.length&&Date.now()-loadedAt<300000)return;
  loading=(async()=>{directoryError='';el('radioDirectoryStatus').textContent='Finding Nigerian stations…';el('radioRetry').hidden=true;
   try{let offset=0,list=[],stale=false;const seen=new Set();do{if(seen.has(offset))throw Error('Repeated page');seen.add(offset);const response=await fetch('/api/radio/stations?offset='+offset,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Directory unavailable');const body=await response.json();if(!Array.isArray(body.stations))throw Error('Invalid directory');list.push(...body.stations.filter(playable));stale||=body.stale;offset=body.nextOffset;if(offset!==null&&(!Number.isInteger(offset)||offset<0||offset>10000))throw Error('Invalid page');}while(offset!==null);
    stations=[...new Map(list.map(s=>[s.id,s])).values()];loadedAt=Date.now();
    const selectEl=el('radioCategory'),previous=selectEl.value;selectEl.querySelectorAll('option[data-tag]').forEach(o=>o.remove());
    const tags=[...new Set(stations.flatMap(s=>s.tags.map(t=>t.toLowerCase())))].sort();for(const tag of tags){const option=document.createElement('option');option.value=tag;option.textContent=tag;option.dataset.tag='';selectEl.append(option);}selectEl.value=previous;
    if(!player.station)player.station=stations.find(s=>s.id===prefs.selected)||null;
    directoryError=stale?'Catalogue is older; availability is checked when you play.':'';lastListKey='';renderPlayer();
   }catch{directoryError='Directory unavailable. Your run can continue.';el('radioRetry').hidden=false;}finally{loading=null;renderList();}
  })();return loading;
 }
 function filtered(){const q=el('radioSearch').value.toLowerCase().trim(),category=el('radioCategory').value;return stations.filter(s=>(!category||(category==='favourites'?prefs.favourites.includes(s.id):s.tags.some(t=>t.toLowerCase()===category)))&&[s.name,s.frequency,s.city,s.state,...s.tags].join(' ').toLowerCase().includes(q));}
 function renderList(){if(!prefs.favourites)return;const list=filtered();el('radioDirectoryStatus').textContent=directoryError||(stations.length?`${list.length} stations · availability checked on play`:loading?'Finding Nigerian stations…':'No compatible stations available');
  el('radioPlay').disabled=!player.station&&!stations.length;el('radioPrev').disabled=el('radioNext').disabled=!list.some(s=>!failed.has(s.id));
  if(panel.hidden)return;const key=JSON.stringify([list.map(s=>s.id),prefs.favourites,player.station?.id,[...failed]]);if(key===lastListKey)return;lastListKey=key;
  const container=el('radioStations');container.replaceChildren();for(const s of list){const row=document.createElement('div');row.className='radio-station';row.classList.toggle('selected',s.id===player.station?.id);
   const tune=document.createElement('button');tune.className='radio-tune';tune.setAttribute('aria-label','Play '+s.name);
   if(s.logo){const img=document.createElement('img');img.src=s.logo;img.loading='lazy';img.alt='';img.referrerPolicy='no-referrer';img.onerror=()=>img.hidden=true;tune.append(img);}
   const text=document.createElement('span'),name=document.createElement('strong'),meta=document.createElement('small');name.textContent=s.name;meta.textContent=failed.has(s.id)?'Temporarily unavailable · retry':[s.frequency,s.city||s.state,s.tags.slice(0,2).join(' · ')].filter(Boolean).join(' · ');text.append(name,meta);tune.append(text);tune.onclick=()=>select(s);
   const star=document.createElement('button');star.className='radio-favourite';const favourite=prefs.favourites.includes(s.id);star.textContent=favourite?'★':'☆';star.setAttribute('aria-label',(favourite?'Remove favourite ':'Favourite ')+s.name);star.setAttribute('aria-pressed',String(favourite));star.onclick=()=>{prefs.favourites=favourite?prefs.favourites.filter(id=>id!==s.id):[...prefs.favourites,s.id].slice(-150);persist();renderList();};row.append(tune,star);container.append(row);
  }
 }
 function open(){panel.hidden=false;el('radioOpen').setAttribute('aria-expanded','true');renderPlayer();loadDirectory();el('radioClose').focus({preventScroll:true});}
 function close(){panel.hidden=true;el('radioOpen').setAttribute('aria-expanded','false');renderPlayer();el('radioOpen').focus({preventScroll:true});}
 function toggle(){if(busy())player.stop();else select(player.station||stations.find(s=>s.id===prefs.selected)||stations[0]);}
 el('radioOpen').onclick=()=>panel.hidden?open():close();el('radioExpand').onclick=open;el('radioClose').onclick=close;el('radioPlay').onclick=toggle;el('radioMiniPlay').onclick=toggle;el('radioMinimise').onclick=()=>{miniHidden=true;renderPlayer();};
 el('radioMute').onclick=()=>{prefs.muted=!player.muted;player.setMuted(prefs.muted);persist();renderPlayer();};
 for(const [id,step] of [['radioNext',1],['radioPrev',-1]])el(id).onclick=()=>{const list=filtered().filter(s=>!failed.has(s.id));if(!list.length)return;const i=list.findIndex(s=>s.id===player.station?.id);select(list[(Math.max(i,0)+step+list.length)%list.length]);};
 el('radioVolume').oninput=e=>{prefs.volume=Number(e.target.value)/100;player.setVolume(prefs.volume);};el('radioVolume').onchange=persist;
 el('radioEffects').oninput=e=>{prefs.effectsVolume=Number(e.target.value)/100;game.setEffectsVolume(prefs.effectsVolume);};el('radioEffects').onchange=persist;
 el('radioSearch').oninput=renderList;el('radioCategory').onchange=renderList;el('radioRetry').onclick=()=>loadDirectory(true);
 // Leave canvas gestures alone; consume only events originating inside the radio UI.
 for(const event of ['pointerdown','pointerup','pointermove','touchstart','touchmove','touchend','click','dblclick'])root.addEventListener(event,e=>e.stopPropagation(),{passive:true});
 root.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'&&!panel.hidden){e.preventDefault();close();}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)player.stop();});window.addEventListener('pagehide',()=>player.stop());
 loadPrefs();
}
