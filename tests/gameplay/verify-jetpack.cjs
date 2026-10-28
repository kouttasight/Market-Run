const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync('game.html','utf8'),js=html.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(js);const disk=new Map(),noop=()=>{};function boot(){const els={};const imageCalls=[];const listeners={};const ctx=new Proxy({},{get:(_,k)=>k==='drawImage'?(...args)=>imageCalls.push(args):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop:noop}):noop,set:()=>true});function el(id){return els[id]??={value:'500',textContent:'',hidden:false,style:{},classList:{add:noop,remove:noop,toggle:noop},getContext:()=>ctx,getBoundingClientRect:()=>({width:800,height:560}),addEventListener:(type,fn)=>{(listeners[id]??={})[type]=fn},setPointerCapture:noop,replaceChildren:noop,appendChild:noop,focus:noop,click:noop,setAttribute:noop};}const env={setTimeout:()=>{},document:{querySelector:()=>el('gameShell'),querySelectorAll:()=>[],getElementById:el,createElement:tag=>tag==='canvas'?el('scratch'):({...el('created'+Math.random()),append:noop})},localStorage:{getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,v)},addEventListener:noop,requestAnimationFrame:noop,Image:class{},devicePixelRatio:1,confirm:()=>true,console};vm.createContext(env);vm.runInContext(js,env);env.OyaGame.authorize(true);return {run:code=>vm.runInContext(code,env),el,imageCalls,listeners};}

const app=boot();app.el('profileName').value='Okada QA';app.el('profileForm').onsubmit({preventDefault:noop});app.run(`
function check(v,m){if(!v)throw Error(m)}
function step(s){for(let i=0;i<Math.ceil(s*60);i++)updateSimulation(1/60)}
start();clearObjects();nextRow=1e9;lane=visualLane=2;stumbleUntil=clock+2;
addObject('bus',2,dist+50);addObject('gate',1,dist+80);jumpHeight=1;verticalVelocity=3;boostUntil=clock+4;
activatePower('jetpack');
check(stumbleUntil===clock&&jumpHeight===0&&flightHeight===0&&boostUntil===clock,'Mount cancels stumble, jump and boost');
check(isOkadaRiding()&&items.every(o=>o.type==='coin'),'Mount clears traffic from the bonus road');
check(items.length>18&&items.every(o=>o.y===.7&&Math.abs(o.l-lane)<=1),'Ground coin route uses reachable adjacent lanes');
const slow=currentSpeed;step(.1);check(currentSpeed>slow&&currentSpeed-slow<.5&&flightHeight===0,'Smooth acceleration without flight');
enqueueInput('left');step(.2);check(lane===1&&visualLane<2,'Steering works on the motorcycle');
enqueueInput('jump');enqueueInput('roll');step(.2);check(jumpHeight===0&&clock>=slideUntil,'Jump/slide blocked while mounted');
enqueueInput('right');step(1);check(runCoins>0,'Ground coins can be collected on the ride');
spawnRow();check(items.every(o=>!['bus','taxi','keke','crate','gate'].includes(o.type)),'No new traffic during protected bonus route');
pause();const frozen=JSON.stringify([clock,dist,currentSpeed,powers.jetpack]);step(2);check(frozen===JSON.stringify([clock,dist,currentSpeed,powers.jetpack]),'Pause freezes duration and movement');pause();
hitObstacle({type:'bus'});check(gameState==='RUNNING','Mounted ride retains original bonus protection');
const end=powers.jetpack;while(clock<end+.05)step(1/60);
check(!isOkadaRiding()&&flightHeight===0&&landingGrace>clock,'Eight second ride expires with safe dismount');
enqueueInput('jump');step(.2);check(jumpHeight>0,'Normal jumping resumes after dismount');
activatePower('jetpack');step(.2);finish('bus');step(1.4);start();check(!isOkadaRiding()&&flightHeight===0&&!activePower('jetpack'),'Restart clears motorcycle');
for(const character of ['kunle','teni','bisi','seyi']){career.character=character;career.outfit='market';gaitArt.complete=teniRun.complete=true;gaitArt.naturalWidth=teniRun.naturalWidth=1024;gaitArt.naturalHeight=teniRun.naturalHeight=512;activatePower('jetpack');drawOkadaRider(200,400,180);career.settings.reduced=true;drawOkadaRider(200,400,180);career.settings.reduced=false;}
`);
assert.ok(!html.includes('Palm Jetpack')&&!html.includes('Fly above hazards'),'Old visible jetpack instructions removed');
assert.ok(html.includes('Okada Express · 8s')&&html.includes('Pickups start appearing after 400m.'));
console.log('PASS: Okada mount, all characters, ground coin trail, steering, no flight, smooth speed, protection, blocked jump/roll, pause, expiry, safe dismount, restart and reduced motion.');
