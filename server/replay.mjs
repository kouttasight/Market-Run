import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync('server/runner-simulation.js','utf8');
const script=new vm.Script(source,{filename:'market-run-simulation.js'});
// No browser-supplied code is executed. Only bounded typed input events enter the shared simulation.
export function verifyRun(run,submission){
 const actions=submission.actions;if(!Number.isSafeInteger(submission.ticks)||submission.ticks<1||submission.ticks>1296000||!Array.isArray(actions)||actions.length>24000)throw Error('Invalid replay.');
 let previous=-1;for(const a of actions){if(!Array.isArray(a)||a.length!==2||!Number.isSafeInteger(a[0])||a[0]<previous||a[0]>=submission.ticks||!['left','right','jump','roll','boost','board'].includes(a[1]))throw Error('Invalid input sequence.');previous=a[0];}
 const noop=()=>{},elements={},context=new Proxy({},{get:()=>noop,set:()=>true});
 const el=id=>elements[id]??={value:'500',hidden:true,textContent:'',style:{},classList:{toggle:noop,add:noop,remove:noop},getContext:()=>context,getBoundingClientRect:()=>({width:390,height:844}),addEventListener:noop,replaceChildren:noop,appendChild:noop,focus:noop,setAttribute:noop};
 const env={document:{getElementById:el,querySelector:()=>el('shell'),querySelectorAll:()=>[],createElement:()=>({...el('scratch'),append:noop})},Image:class{},localStorage:{getItem:()=>null,setItem:noop},setTimeout:noop,requestAnimationFrame:noop,addEventListener:noop,devicePixelRatio:1,profile:structuredClone(run.profile),seed:run.seed,actions,ticks:submission.ticks};
 vm.createContext(env);script.runInContext(env,{timeout:3000});
 vm.runInContext(`persist=()=>{};playSfx=()=>{};spark=()=>{};ui=()=>{};OyaGame.loadCloud(profile,'ranked');OyaGame.authorize(true);setRunSeed(seed);start();let ai=0;for(let t=0;t<ticks;t++){while(ai<actions.length&&actions[ai][0]===t){const kind=actions[ai++][1];if(kind==='boost')boost();else if(kind==='board')activateBoard();else enqueueInput(kind);}if(gameState!=='RUNNING')throw Error('Run ended before reported finish');updateSimulation(1/60);}if(gameState!=='GAME_OVER')throw Error('Run was not completed');result={score:Math.floor(score),distance:Math.floor(dist),coins:runCoins,durationMs:Math.round(clock*1000)};`,env,{timeout:15000});
 const actual=env.result;for(const k of ['score','distance','coins','durationMs'])if(Math.abs(actual[k]-submission[k])>(k==='durationMs'?1:0))throw Error('Score does not match replay.');return actual;
}
