const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(process.argv[2]||'game.html','utf8'),js=html.match(/<script>([\s\S]*?)<\/script>/)[1];new vm.Script(js);const disk=new Map(),noop=()=>{};function boot(){const els={};const imageCalls=[];const listeners={};const ctx=new Proxy({},{get:(_,k)=>k==='drawImage'?(...args)=>imageCalls.push(args):(k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop:noop}):noop,set:()=>true});function el(id){return els[id]??={value:'500',textContent:'',hidden:false,style:{},classList:{add:noop,remove:noop,toggle:noop},getContext:()=>ctx,getBoundingClientRect:()=>({width:800,height:560}),addEventListener:(type,fn)=>{(listeners[id]??={})[type]=fn},setPointerCapture:noop,replaceChildren:noop,appendChild:noop,focus:noop,click:noop,setAttribute:noop};}const env={setTimeout:()=>{},document:{querySelector:()=>el('gameShell'),querySelectorAll:()=>[],getElementById:el,createElement:tag=>tag==='canvas'?el('scratch'):({...el('created'+Math.random()),append:noop})},localStorage:{getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,v)},addEventListener:noop,requestAnimationFrame:noop,Image:class{},devicePixelRatio:1,confirm:()=>true,console};vm.createContext(env);vm.runInContext(js,env);env.OyaGame.authorize(true);return {run:code=>vm.runInContext(code,env),el,imageCalls,listeners};}


const app=boot();app.el('profileName').value='Market Life QA';app.el('profileForm').onsubmit({preventDefault:noop});
app.run(`
function check(v,m){if(!v)throw Error(m)}
check(stallStage({bagLevel:0,signLevel:0})===0,'Old starter save remains a table');
check(stallStage({bagLevel:1,signLevel:1})===1,'Existing two upgrades unlock kiosk');
check(stallStage({bagLevel:3,signLevel:2})===2,'Existing five upgrades unlock shop');
check(stallStage({bagLevel:4,signLevel:5})===3,'Existing nine upgrades unlock buka');
check(stallStage({bagLevel:1000,signLevel:1000})===3,'Legacy high levels remain bounded');
for(let i=0;i<4;i++){const art=stallIllustration(i);check(art.includes('<svg')&&art.includes('</svg>'),'Every stall stage has valid bounded art');}
setGameState(GAME_STATE.READY);save=initial();save.cash=20000;stallActionUntil=0;
$('upgradeBag').onclick();const bank=save.cash;const level=save.bagLevel;$('upgradeBag').onclick();check(save.cash===bank&&save.bagLevel===level,'Rapid repeat upgrade charged only once');
stallActionUntil=0;$('upgradeSign').onclick();renderStall();check(stallStage()===1&&$('stallStageName').textContent==='Canopy kiosk','Purchase immediately changes visible stall');
$('price').value='500';save.stock=100;stallActionUntil=0;const before=save.cash;$('sell').onclick();const earned=save.cash;const stock=save.stock;$('sell').onclick();check(save.cash===earned&&save.stock===stock&&earned>before,'Lunch repeat is blocked');
renderStall();check(Number($('stallCustomers').textContent)===Math.max(2,Math.floor(17-500/75+save.signLevel*3)),'Visible customer forecast matches actual formula');
persist();const id=activeId;const disk=JSON.parse(localStorage.getItem(PROFILE_KEY));check(disk.players.find(p=>p.id===id).progress.bagLevel===save.bagLevel,'Stall upgrades survive save');check(cleanSave(save).signLevel===save.signLevel,'Existing save schema unchanged');
start();clearObjects();nextRow=Infinity;clock=2;dist=40;currentSpeed=10;visualLane=1;
const bus=addObject('bus',1,dist+PLAYER_DEPTH+14);check(trafficThreat()===bus,'Approaching vehicle in player lane warns');
const originalSound=playSfx;let horns=0;playSfx=name=>{if(name==='horn')horns++};updateTrafficFeedback();updateTrafficFeedback();check(horns===1&&bus.flashUntil>clock,'Horn and lights activate once');
visualLane=0;check(trafficThreat()===null,'Changing lane clears warning');visualLane=1;
pause();ui();check($('trafficAlert').hidden&&trafficThreat()===null,'Pause hides traffic warning');const frozen=clock;updateSimulation(.5);check(clock===frozen,'Pause freezes warning light timing');pause();
resetRunV2();check(lastTrafficHorn===-100,'Restart resets horn cooldown');playSfx=originalSound;
let audioRequests=0;const oldInit=initSfx;initSfx=()=>{audioRequests++};sfxContext=null;career.settings.sounds=false;playSfx('horn');check(audioRequests===0,'Sound toggle silences horns');initSfx=oldInit;career.settings.sounds=true;
for(const character of ['kunle','teni','bisi','seyi']){career.character=character;career.outfit='market';gaitArt.complete=teniRun.complete=jumpArt.complete=teniActions.complete=true;gaitArt.naturalWidth=teniRun.naturalWidth=jumpArt.naturalWidth=teniActions.naturalWidth=1024;gaitArt.naturalHeight=teniRun.naturalHeight=jumpArt.naturalHeight=512;teniActions.naturalHeight=1024;gaitPhase=.11;check(drawRunFrame(180),'Run animation works for every character');jumpStart=clock-.25;jumpFlight=.8;check(drawJumpSequence(180),'Jump transitions work for every character');career.settings.reduced=true;check(drawRunFrame(180)&&drawJumpSequence(180),'Reduced motion retains readable action poses');career.settings.reduced=false;}
`);
console.log('PASS: four stall stages, legacy upgrades, visible growth, forecast, save compatibility, repeat-purchase/service guards, lane-specific traffic warnings, one horn, pause/restart/mute and four-character animation.');
app.run(`
{ check(districtAt(0)===0&&districtAt(479.99)===0&&districtAt(480)===1&&districtAt(959)===1&&districtAt(960)===0,'Districts alternate at fixed world positions');
const marketX=buildingData(2,1).x-routeX(24),parkX=buildingData(42,1).x-routeX(504);
check(parkX>marketX+4,'Bus park buildings leave room for roadside parking');
const stableX=buildingData(42,1).x;dist+=100;check(buildingData(42,1).x===stableX,'Scenery stays world anchored');
resetRunV2();setGameState(GAME_STATE.RUNNING);clock=5;dist=500;nextRow=Infinity;currentSpeed=10;stumbleUntil=0;slideUntil=0;landingGrace=0;boostUntil=0;visualLane=lane=1;jumpHeight=1.2;verticalVelocity=0;flightHeight=0;
for(let i=0;i<3;i++){jumpHeight=1.2;verticalVelocity=0;addObject('crate',1,dist+PLAYER_DEPTH);updateSimulation(1/60);}
check(skillStreak===3&&skillBonusCoins===15&&runCoins===15,'Three genuine jump clears award exactly 15 coins');
updateSimulation(1/60);check(skillStreak===3&&runCoins===15,'Same obstacle cannot reward twice');
pause();rewardSkill();const frozen=runCoins;updateSimulation(1);check(runCoins===frozen&&skillStreak===3,'Pause freezes streak rewards');pause();
powers.jetpack=clock+8;rewardSkill();check(skillStreak===3,'Flying past obstacles cannot farm skill bonuses');powers.jetpack=0;
hitObstacle({type:'crate'});check(skillStreak===0,'Stumble breaks streak');stumbleUntil=0;landingGrace=0;
for(let i=0;i<30;i++)rewardSkill();check(skillBonusCoins===15+15+20+25+30*7,'Increasing streak reward caps at 30 coins');
const wallet=save.cash,earned=runCoins;finish('caught');finish('caught');check(save.cash===wallet+earned,'Streak coins settle once into existing wallet');
const saved=JSON.parse(localStorage.getItem(PROFILE_KEY));check(saved.players.find(p=>p.id===activeId).progress.cash===save.cash,'Bonus earnings saved in compatible progress');
ending=null;start();check(skillStreak===0&&skillBonusCoins===0,'Restart clears per-run counters');
dist=500;updateDistrictHUD();check($('districtChip').textContent.includes('Ojuelegba'),'District readable during run');pause();updateDistrictHUD();check($('districtChip').hidden,'District chip hidden on pause'); }
`);
console.log('PASS: anchored alternating districts, roadside clearance, actual jump streaks, reward cap, pause/flight exclusion, collision reset, settlement once, saved earnings and restart.');

