import {readFile,writeFile} from 'node:fs/promises';
import {transform} from 'esbuild';

// Compile trusted source at build time. Workers cannot create a VM/eval code at runtime.
const raw=await readFile('server/runner-simulation.js','utf8');
// Browser global getters are not lexical variables inside an ES module.
// Resolve only identifier references through the isolated runtime, preserving strings/properties.
const {code:source}=await transform(raw,{define:{running:'globalThis.running',paused:'globalThis.paused',homeMode:'globalThis.homeMode'},target:'es2022'});
const header=`import {headlessEnvironment} from '../cloudflare/headless.mjs';
export function replaySimulation(run, submission) {
const globalThis=headlessEnvironment();
const {document, Image, localStorage, setTimeout, requestAnimationFrame, addEventListener, devicePixelRatio}=globalThis;
`;
const footer=`
persist=()=>{};playSfx=()=>{};spark=()=>{};ui=()=>{};
globalThis.OyaGame.loadCloud(structuredClone(run.profile),'ranked');
globalThis.OyaGame.authorize(true);setRunSeed(run.seed);start();
let actionIndex=0;
for(let tick=0;tick<submission.ticks;tick++){
  while(actionIndex<submission.actions.length&&submission.actions[actionIndex][0]===tick){
    const kind=submission.actions[actionIndex++][1];
    if(kind==='boost')boost();else if(kind==='board')activateBoard();else enqueueInput(kind);
  }
  if(gameState!=='RUNNING')throw Error('Run ended before reported finish');
  updateSimulation(1/60);
}
if(gameState!=='GAME_OVER')throw Error('Run was not completed');
return {score:Math.floor(score),distance:Math.floor(dist),coins:runCoins,durationMs:Math.round(clock*1000)};
}
`;
await writeFile('server/runner-portable.mjs',header+source+footer);
