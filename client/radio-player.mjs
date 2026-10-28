// Event-driven player: one media element, bounded retries, no animation-loop work.
export class RadioPlayer{
 constructor({createAudio=()=>new Audio(),onChange=()=>{},onDucking=()=>{},schedule=(fn,ms)=>setTimeout(fn,ms),cancel=id=>clearTimeout(id)}={}){
  Object.assign(this,{createAudio,onChange,onDucking,schedule,cancel,audio:null,station:null,status:'off',wanted:false,generation:0,retries:0,timer:null,volume:.65,muted:false});
 }
 emit(status){this.status=status;this.onDucking(status==='playing');this.onChange(this);}
 clearTimer(){if(this.timer!==null)this.cancel(this.timer);this.timer=null;}
 ensureAudio(){if(this.audio)return;const a=this.audio=this.createAudio();a.preload='none';a.setAttribute('playsinline','');a.volume=this.volume;a.muted=this.muted;
  a.addEventListener('playing',()=>{if(!this.wanted){a.pause();return;}this.clearTimer();this.emit('playing');});
  for(const name of ['waiting','stalled'])a.addEventListener(name,()=>{if(this.wanted&&this.status!=='reconnecting'){this.emit('buffering');if(this.timer===null)this.armTimeout();}});
  for(const name of ['error','ended'])a.addEventListener(name,()=>{if(this.wanted)this.failed();});
  a.addEventListener('pause',()=>{if(this.wanted&&this.status==='playing'){this.wanted=false;this.clearTimer();this.emit('paused');}});
 }
 armTimeout(){this.clearTimer();const gen=this.generation;this.timer=this.schedule(()=>{this.timer=null;if(gen===this.generation&&this.wanted)this.failed();},12000);}
 play(station=this.station){if(!station)return;this.stop(false);this.station=station;this.retries=0;this.wanted=true;try{this.ensureAudio();this.attempt();}catch(error){console.warn('Radio initialisation failed:',error?.name||'AudioError');this.wanted=false;this.emit('unavailable');}}
 attempt(){const gen=++this.generation;this.clearTimer();const a=this.audio;this.emit('loading');
  try{a.src=this.station.streamUrl;a.load();this.armTimeout();const p=a.play();p?.catch(error=>{if(gen!==this.generation||!this.wanted)return;if(error?.name==='NotAllowedError'){this.stop(false);this.emit('tap');}else this.failed();});}catch{this.failed();}
 }
 failed(){if(!this.wanted||this.status==='reconnecting')return;this.clearTimer();++this.generation;this.wanted=false;this.audio?.pause();
  if(this.retries>=2){this.emit('unavailable');return;}
  this.retries++;this.wanted=true;this.emit('reconnecting');const gen=this.generation;
  this.timer=this.schedule(()=>{this.timer=null;if(gen===this.generation&&this.wanted){this.status='loading';this.attempt();}},1500*this.retries);
 }
 stop(release=true){this.wanted=false;++this.generation;this.clearTimer();if(this.audio){this.audio.pause();if(release){this.audio.removeAttribute('src');this.audio.load();}}this.emit(this.station?'paused':'off');}
 setVolume(value){this.volume=Math.max(0,Math.min(1,Number(value)||0));if(this.audio)this.audio.volume=this.volume;}
 setMuted(value){this.muted=!!value;if(this.audio)this.audio.muted=this.muted;}
}
