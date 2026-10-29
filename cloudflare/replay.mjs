import {replaySimulation} from '../server/runner-portable.mjs';
export function validateReplay(submission){
  const actions=submission.actions;
  if(!Number.isSafeInteger(submission.ticks)||submission.ticks<1||submission.ticks>1296000||!Array.isArray(actions)||actions.length>24000)throw Error('Invalid replay.');
  let previous=-1;
  for(const a of actions){
    if(!Array.isArray(a)||a.length!==2||!Number.isSafeInteger(a[0])||a[0]<0||a[0]<previous||a[0]>=submission.ticks||!['left','right','jump','roll','boost','board'].includes(a[1]))throw Error('Invalid input sequence.');
    previous=a[0];
  }
}
export function verifyPortableRun(run,submission){
  validateReplay(submission);
  const actual=replaySimulation(run,submission);
  for(const key of ['score','distance','coins','durationMs']){
    if(!Number.isSafeInteger(submission[key])||submission[key]<0||Math.abs(actual[key]-submission[key])>(key==='durationMs'?1:0))throw Error('Score does not match replay.');
  }
  return actual;
}
