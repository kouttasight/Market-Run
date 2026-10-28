const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(process.argv[2]||'game.html','utf8'),js=html.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(js);const disk=new Map(),noop=()=>{};function boot(){const els={};const imageCalls=[];const listeners={};const ctx=new Proxy({},{get:(_,k)=>k==='drawImage'?(...args)=>imageCalls.push(args):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop:noop}):noop,set:()=>true});function el(id){return els[id]??={value:'500',textContent:'',hidden:false,style:{},classList:{add:noop,remove:noop,toggle:noop},getContext:()=>ctx,getBoundingClientRect:()=>({width:800,height:560}),addEventListener:(type,fn)=>{(listeners[id]??={})[type]=fn},setPointerCapture:noop,replaceChildren:noop,appendChild:noop,focus:noop,click:noop,setAttribute:noop};}const env={setTimeout:()=>{},document:{querySelector:()=>el('gameShell'),querySelectorAll:()=>[],getElementById:el,createElement:tag=>tag==='canvas'?el('scratch'):({...el('created'+Math.random()),append:noop})},localStorage:{getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,v)},addEventListener:noop,requestAnimationFrame:noop,Image:class{},devicePixelRatio:1,confirm:()=>true,console};vm.createContext(env);vm.runInContext(js,env);env.OyaGame.authorize(true);return {run:code=>vm.runInContext(code,env),el,imageCalls,listeners};}

const app=boot();app.el('profileName').value='Barrier QA';app.el('profileForm').onsubmit({preventDefault:noop});
app.run(`
start();function assertIt(v,m){if(!v)throw Error(m)}
function fresh(){setGameState(GAME_STATE.READY);ending=null;start();clearObjects();nextRow=Infinity;chaseGap=100;}
function step(time,dt=1/60){if(!last)last=1000;for(let t=0;t<time-1e-6;t+=dt)frame(last+Math.min(dt,time-t)*1000);}
function encounter(kind,feet,roll){fresh();dist=20;clock=2;jumpHeight=feet;verticalVelocity=0;slideStart=clock;slideUntil=roll?clock+SLIDE_DURATION:0;addObject(kind,1,dist+PLAYER_DEPTH+.05);updateSimulation(.016);}
encounter('gate',1.12,false);assertIt(jumpClears===1&&chaseGap>99,'Original barrier can be jumped');
encounter('gate',0,true);assertIt(slideClears===1&&chaseGap>99,'Original barrier can be slid under');
encounter('gate',0,false);assertIt(chaseGap<70,'Standing player hits original barrier');
encounter('gate',.4,false);assertIt(jumpClears===0&&chaseGap<70,'Low jump cannot pass through visible crossbar');
encounter('crate',0,true);assertIt(chaseGap<70,'Solid crate still blocks slide');
encounter('bus',1.1,true);assertIt(gameState==='GAME_OVER','Bus remains fatal');
for(const dt of [1/60,.1]){fresh();jump();step(.28,dt);addObject('gate',1,dist+PLAYER_DEPTH+.04);step(.02,dt);assertIt(jumpClears===1,'Timed jump clears the original barrier at both frame rates');fresh();slide();step(.12,dt);addObject('gate',1,dist+PLAYER_DEPTH+.04);step(.02,dt);assertIt(slideClears===1,'Timed slide clears the original barrier at both frame rates');}
for(const character of ['kunle','teni','bisi','seyi']){fresh();career.character=character;slide();step(.1);assertIt(clock<slideUntil&&slideUntil-slideStart===SLIDE_DURATION,'Shared responsive slide');pause();const frozen=[clock,slideStart,slideUntil].join();updateSimulation(.5);assertIt(frozen===[clock,slideStart,slideUntil].join(),'Pause freezes slide');pause();step(1);assertIt(clock>slideUntil,'Slide recovers to run');jump();step(1);assertIt(jumpHeight===0&&landingStrength>0,'Jump lands with compression');const speed=currentSpeed;stumble();assertIt(currentSpeed===speed,'Stumble does not snap speed');step(.1);assertIt(currentSpeed<speed,'Stumble brakes naturally');step(1);assertIt(clock>stumbleUntil,'Stumble recovery completes');}
fresh();const seen=new Set();for(let i=0;i<1200;i++){clearObjects();dist=i*10;currentSpeed=9+i%16;spawnRow();for(const o of items){seen.add(o.type);assertIt(o.type!=='barrier','Labelled hurdle never spawns');}assertIt(new Set(items.filter(o=>['gate','crate','bus','keke'].includes(o.type)).map(o=>o.l)).size<3,'Escape lane always open');}
assertIt(seen.has('gate')&&seen.has('bus')&&seen.has('crate')&&seen.has('keke'),'Original obstacle variety retained');assertIt(LANE_WIDTH===2.35,'Lane width preserved');
`);
assert(!js.includes('JUMP / SLIDE'),'No obstacle instruction label');
console.log('PASS: original barrier jump/slide, visible clearance, vehicles/crates, 60/10 FPS action timing, four-character slide/recovery, pause, landing, smooth stumble, 1,200 fair rows without labelled hurdles.');

app.run(`
for(const kind of ['bus','taxi','keke']){
 fresh();const vehicle=addObject(kind,0,dist+62),crate=addObject('crate',2,dist+62),initial=vehicle.worldZ,road=crate.worldZ,travelStart=dist,timeStart=clock;
 step(.6);assertIt(vehicle.worldZ<initial,'Vehicle travels forward in world space');
 assertIt(Math.abs(initial-vehicle.worldZ-(clock-timeStart)*trafficSpeed(kind))<1e-8,'Vehicle has its own speed, independent of runner distance');
 assertIt(crate.worldZ===road,'Stationary obstacles stay anchored');
 pause();const frozen=vehicle.worldZ;updateSimulation(.5);assertIt(vehicle.worldZ===frozen,'Pause freezes traffic');pause();
}
// Traffic closes at 1.65 times runner speed: even at maximum boosted speed it gives over two seconds to react.
assertIt((Math.max(82,CONFIG.maxSpeed*CONFIG.boostMultiplier*4)-PLAYER_DEPTH)/(CONFIG.maxSpeed*CONFIG.boostMultiplier*1.65)>2,'Moving traffic has fair warning');
for(const dt of [1/60,.1]){fresh();const vehicle=addObject('taxi',0,dist+62);step(.6,dt);globalThis['traffic'+dt]=vehicle.worldZ;}
assertIt(Math.abs(globalThis['traffic'+(1/60)]-globalThis['traffic'+.1])<.02,'Traffic is frame-rate independent');
fresh();const reused=addObject('bus',0,dist+62);step(.1);clearObjects();const coin=addObject('coin',0,dist+62);const at=coin.worldZ;step(.1);assertIt(coin.worldZ===at,'Recycled coin does not inherit vehicle movement');
`);
console.log('PASS: moving bus/taxi/keke, anchored props, paused traffic, fair approach time, 60/10 FPS travel and pooled reuse.');

app.run(`
for(const kind of ['bus','taxi','keke']){fresh();const o=addObject(kind,0,50),fixedRoad=dist;advanceTraffic(o,1);assertIt(o.worldZ===50-trafficSpeed(kind)&&dist===fixedRoad,'Traffic drives with camera fixed');assertIt(o.travel===trafficSpeed(kind),'Wheel phase follows actual travel');}
fresh();addObject('bus',1,dist+PLAYER_DEPTH+1);nextRow=0;const count=items.length;spawnRow();assertIt(items.length===count,'Generator cannot overlap approaching obstacle groups');
fresh();addObject('taxi',1,dist+PLAYER_DEPTH+1);step(.1);assertIt(gameState==='GAME_OVER','Approaching vehicle collision ends run');
fresh();lane=0;visualLane=0;addObject('bus',1,dist+PLAYER_DEPTH+1);step(.2);assertIt(gameState==='RUNNING','Left dodge avoids oncoming bus');
fresh();lane=2;visualLane=2;addObject('keke',1,dist+PLAYER_DEPTH+1);step(.2);assertIt(gameState==='RUNNING','Right dodge avoids oncoming keke');
fresh();const o=addObject('taxi',0,80);advanceTraffic(o,.5);clearObjects();const recycled=addObject('taxi',0,80);assertIt(recycled.travel===0,'Pooled wheel animation resets');
`);
console.log('PASS: independent driving with stationary camera, wheel travel, non-overlapping encounter groups, real approaching collision and left/right dodges.');
