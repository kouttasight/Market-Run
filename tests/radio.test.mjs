import test from 'node:test';
import assert from 'node:assert/strict';
import {createRadioRoute,cleanStation} from '../server/radio.mjs';
import {RadioPlayer} from '../client/radio-player.mjs';
const station={id:'test-radio',name:'Test station',countryCode:'NG',streamUrl:'https://stream.example/live',tags:['news']};
test('Catalogue uses documented bearer auth, paginates, caches and never returns the secret',async()=>{
 let calls=0,now=0;const key='TEST_SECRET_ONLY',route=createRadioRoute({getKey:()=>key,now:()=>now,fetcher:async(url,options)=>{calls++;assert.equal(new URL(url).origin,'https://fm.puzzofme.com');assert.equal(options.headers.Authorization,'Bearer '+key);assert.equal(options.redirect,'manual');return Response.json({data:[station,{...station,id:'bad',streamUrl:'http://unsafe.test/live'},{...station,id:'leak',name:key}],pagination:{nextOffset:100},meta:{stale:false}});}});
 const req=()=>new Request('https://game.test/api/radio/stations?offset=0');
 const [a,b]=await Promise.all([route(req()),route(req())]);assert.equal(calls,1);const json=await a.json();assert.equal(json.stations.length,1);assert.equal(json.nextOffset,100);assert.equal(JSON.stringify(json).includes(key),false);assert.equal(b.status,200);
 await route(req());assert.equal(calls,1);now=300001;await route(req());assert.equal(calls,2);
 assert.equal((await route(new Request('https://game.test/api/radio/stations?offset=1'))).status,400);
 assert.equal((await route(new Request('https://game.test/api/radio/stations',{method:'POST'}))).status,405);
 assert.equal(cleanStation({...station,streamUrl:'https://user:password@host.test'}),null);
 const bad=createRadioRoute({getKey:()=>key,fetcher:async()=>Response.json({error:key},{status:401})});const error=await bad(req());assert.equal(error.status,503);assert.equal((await error.text()).includes(key),false);
});
test('Provider redirects are rejected without forwarding the API credential',async()=>{
 let calls=0;const route=createRadioRoute({getKey:()=> 'TEST_ONLY',fetcher:async(url,options)=>{calls++;assert.equal(options.redirect,'manual');return new Response(null,{status:302,headers:{location:'https://elsewhere.example/'}});}});
 assert.equal((await route(new Request('https://game.test/api/radio/stations'))).status,503);assert.equal(calls,1);
});
class AudioStub{
 events={};src='';volume=1;muted=false;paused=true;playCalls=0;failure=null;
 setAttribute(){}removeAttribute(){this.src='';}load(){}addEventListener(e,fn){this.events[e]=fn;}
 pause(){this.paused=true;this.events.pause?.();}play(){this.playCalls++;this.paused=false;return this.failure?Promise.reject(this.failure):Promise.resolve();}
 fire(e){this.events[e]?.();}
}
function setup(){const timers=new Map(),audio=new AudioStub(),duck=[];let creations=0,id=0;const p=new RadioPlayer({createAudio:()=>{creations++;return audio;},onDucking:v=>duck.push(v),schedule:fn=>{timers.set(++id,fn);return id;},cancel:id=>timers.delete(id)});const tick=()=>{const [id,fn]=timers.entries().next().value||[];if(fn){timers.delete(id);fn();}};return {p,audio,timers,duck,tick,creations:()=>creations};}
test('One audio instance, explicit play, switch isolation, pause and preferences',async()=>{
 const {p,audio,timers,duck,creations}=setup();assert.equal(creations(),0);p.setVolume(.2);p.setMuted(true);p.play(station);assert.equal(audio.volume,.2);assert.equal(audio.muted,true);audio.fire('playing');assert.equal(p.status,'playing');assert.equal(duck.at(-1),true);
 p.play({...station,id:'two',streamUrl:'https://stream.example/two'});assert.equal(creations(),1);assert.equal(audio.src,'https://stream.example/two');audio.fire('playing');p.stop();assert.equal(audio.paused,true);assert.equal(audio.src,'');assert.equal(timers.size,0);assert.equal(duck.at(-1),false);assert.equal(p.station.id,'two');
 audio.fire('playing');assert.equal(audio.paused,true,'A stale playing event cannot restart stopped radio');
});
test('Network recovery is bounded; cancellation releases timers; autoplay denial waits for a tap',async()=>{
 const {p,audio,timers,tick}=setup();p.play(station);audio.fire('error');assert.equal(p.status,'reconnecting');tick();audio.fire('error');tick();audio.fire('error');assert.equal(p.status,'unavailable');assert.equal(audio.playCalls,3);assert.equal(timers.size,0);
 p.play(station);audio.fire('stalled');tick();assert.equal(p.status,'reconnecting');p.stop();assert.equal(timers.size,0);
 audio.failure={name:'NotAllowedError'};p.play(station);await Promise.resolve();assert.equal(p.status,'tap');assert.equal(p.wanted,false);assert.equal(timers.size,0);
});
test('Late play rejection from a previous station does not stop the selected stream',async()=>{
 const {p,audio}=setup();let reject;audio.play=()=>new Promise((_,r)=>reject=r);p.play(station);const old=reject;p.play({...station,id:'two'});audio.fire('playing');old({name:'AbortError'});await Promise.resolve();assert.equal(p.status,'playing');assert.equal(p.station.id,'two');
});
test('Browser timers are invoked without binding them to the player instance',()=>{
 const originalSet=globalThis.setTimeout,originalClear=globalThis.clearTimeout;
 try{globalThis.setTimeout=function(){assert.equal(this instanceof RadioPlayer,false);return 1;};globalThis.clearTimeout=function(){assert.equal(this instanceof RadioPlayer,false);};
 const p=new RadioPlayer({createAudio:()=>new AudioStub()});p.play(station);assert.equal(p.status,'loading');p.stop();assert.equal(p.status,'paused');
 }finally{globalThis.setTimeout=originalSet;globalThis.clearTimeout=originalClear;}
});
