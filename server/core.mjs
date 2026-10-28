import {randomBytes} from 'node:crypto';
// OYA server core. Identity and atomic strongly-consistent storage are injected.
const MAX_BODY=512000, MAX_LIST=1000;
const number=(n,max=1e9)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const fail=(status,code,message)=>{throw Object.assign(new Error(message),{status,code});};
const cleanText=(s,max)=>typeof s==='string'?s.trim().slice(0,max):'';
export function validateProfile(p){
  if(!p||typeof p!=='object'||Array.isArray(p))fail(400,'INVALID_PROFILE','Invalid profile');
  const name=cleanText(p.name,24);if(!name)fail(400,'INVALID_PROFILE','A player name is required');
  const progress={};for(const k of ['cash','stock','day','best','bagLevel','signLevel']){if(!number(p.progress?.[k]))fail(400,'INVALID_PROFILE','Invalid progress: '+k);progress[k]=p.progress[k];}
  if(progress.day<1||progress.bagLevel>1000||progress.signLevel>1000)fail(400,'INVALID_PROFILE','Invalid upgrades');
  const career=p.career;if(!career||typeof career!=='object'||Array.isArray(career))fail(400,'INVALID_PROFILE','Career required');
  // Preserve future-compatible career keys, but reject non-finite/deep or oversized values.
  function valid(v,depth=0){if(depth>8)return false;if(v===null||typeof v==='boolean')return true;if(typeof v==='number')return Number.isFinite(v)&&Math.abs(v)<=1e9;if(typeof v==='string')return v.length<=1000;if(Array.isArray(v))return v.length<=200&&v.every(x=>valid(x,depth+1));if(v&&typeof v==='object')return Object.keys(v).length<=100&&Object.entries(v).every(([k,x])=>!['__proto__','constructor','prototype'].includes(k)&&valid(x,depth+1));return false;}
  if(!valid(career)||JSON.stringify(career).length>45000)fail(400,'INVALID_PROFILE','Invalid career data');
  return {name,progress,career:structuredClone(career)};
}
const emptyAccount=(now)=>({revision:0,profile:null,createdAt:now,lastSeen:now,days:[],preferences:{rewards:true,updates:true},imports:[],activeRun:null,settledRuns:[],runsStarted:0,runsCompleted:0,totalRunMs:0,bestScore:0,readIds:[],clearIds:[],notifications:[]});
const publicAccount=a=>({username:a.username||null,revision:a.revision||0,profile:a.profile||null,displayName:a.username||a.profile?.name||'Player',preferences:a.preferences});
export function createApi({store,ownerId='',now=()=>Date.now(),uuid=()=>crypto.randomUUID(),deleteIdentity,identityUrl='',verifyRun=null}){
  const keyFor=id=>'players/'+encodeURIComponent(id);
  async function mutate(id,fn){const key=keyFor(id);for(let i=0;i<5;i++){const old=await store.get(key),a=old?{...emptyAccount(now()),...structuredClone(old.data)}:emptyAccount(now());if(a.deleted)fail(409,'ACCOUNT_DELETED','Account deletion in progress');const result=await fn(a);if(await store.put(key,a,old?.etag??null))return {a,result};}fail(409,'RETRY','Account changed; please retry');}
  async function listAccounts(){const keys=await store.list('players/',MAX_LIST+1),limited=keys.length>MAX_LIST,rows=[];for(let i=0;i<Math.min(keys.length,MAX_LIST);i+=25){const group=await Promise.all(keys.slice(i,i+25).map(x=>store.get(x.key)));for(const row of group)if(row&&!row.data.deleted)rows.push(row.data);}return {rows,limited};}
  const notify=(a,title,body,id)=>{if(a.preferences.rewards&&!a.notifications.some(n=>n.id===id))a.notifications=[{id,title,body,createdAt:now()},...a.notifications].slice(0,50);};
  async function inbox(a){const anns=(await store.get('announcements'))?.data?.items||[],today=new Date(now()).toISOString().slice(0,10),daily=a.profile&&a.preferences.rewards&&a.profile.career.daily?.date!==today?[{id:'daily-'+today,title:'Daily reward available',body:'Visit Daily Rewards to claim today’s bonus.',createdAt:Date.parse(today+'T00:00:00Z')}]:[];return [...a.notifications,...daily,...(a.preferences.updates?anns:[])].filter(x=>!a.clearIds.includes(x.id)).sort((x,y)=>y.createdAt-x.createdAt).slice(0,100).map(x=>({...x,read:a.readIds.includes(x.id)}));}
  async function route(request,user){
    const url=new URL(request.url),path=url.pathname.replace(/^\/\.netlify\/functions\/oya-api/,'/api').replace(/^\/api/,'')||'/',method=request.method.toUpperCase();
    const admin=!!user&&(user.id===ownerId||user.roles?.includes('admin'));
    if(method==='GET'&&path==='/config')return {configured:true,identityUrl};
    if(method==='GET'&&path==='/me'){if(!user)return {signedIn:false};const a=(await store.get(keyFor(user.id)))?.data;return {signedIn:true,account:a&&!a.deleted?publicAccount(a):{revision:0,profile:null,displayName:'Player',preferences:{rewards:true,updates:true}},isAdmin:admin};}
    if(method==='GET'&&path==='/leaderboard'){
      const {rows,limited}=await listAccounts(),scores=rows.filter(a=>a.bestScore>0&&a.profile).sort((a,b)=>b.bestScore-a.bestScore||a.createdAt-b.createdAt),mine=user?(await store.get(keyFor(user.id)))?.data:null;
      return {entries:scores.slice(0,50).map((a,i)=>({rank:i+1,displayName:a.profile.name,score:a.bestScore})),myBest:mine?.bestScore||0,myRank:mine?.bestScore?scores.filter(a=>a.bestScore>mine.bestScore).length+1:null,limited,verification:'Server-issued run tickets and plausibility checks; browser reports are not cheat-proof.'};
    }
    if(!user?.id)fail(401,'SIGN_IN','Sign in to use this feature');
    if(path.startsWith('/admin/')&&!admin)fail(403,'FORBIDDEN','Administrator access required');
    let body={};if(!['GET','HEAD'].includes(method)){
      if(request.headers.get('origin')!==url.origin)fail(403,'ORIGIN','Same-origin request required');
      if(!request.headers.get('content-type')?.startsWith('application/json'))fail(415,'JSON_REQUIRED','JSON body required');
      if(Number(request.headers.get('content-length'))>MAX_BODY)fail(413,'TOO_LARGE','Request too large');
      const reader=request.body?.getReader(),chunks=[];let size=0;
      if(reader){while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY){await reader.cancel();fail(413,'TOO_LARGE','Request too large');}chunks.push(value);}}
      const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
      try{body=JSON.parse(new TextDecoder().decode(bytes)||'{}');}catch{fail(400,'INVALID_JSON','Invalid JSON');}
      if(!body||typeof body!=='object'||Array.isArray(body))fail(400,'INVALID_JSON','JSON object required');
    }
    const conflict=(a,code)=>{const e=Object.assign(new Error('Cloud progress changed. Choose which save to keep.'),{status:409,code,extra:publicAccount(a)});throw e;};
    if(method==='POST'&&path==='/import'){
      const profile=validateProfile(body.profile),importId=cleanText(body.importId,100);if(!/^[\w.-]{1,100}$/.test(importId))fail(400,'IMPORT_ID','Import ID required');
      const {a,result}=await mutate(user.id,a=>{if(a.imports.includes(importId))return {duplicate:true};if(a.profile)conflict(a,'CLOUD_EXISTS');if(a.username)profile.name=a.username;a.profile=profile;a.revision++;a.imports.push(importId);notify(a,'Progress saved','Your player is now saved to your account.','welcome');return {duplicate:false};});return {...publicAccount(a),...result};
    }
    if(method==='PUT'&&path==='/save'){
      const profile=validateProfile(body.profile);if(!number(body.revision))fail(400,'REVISION','Revision required');
      const {a}=await mutate(user.id,a=>{if(a.revision!==body.revision)conflict(a,'SAVE_CONFLICT');if(!a.profile)fail(409,'IMPORT_REQUIRED','Choose a local profile to import first');
        const before=a.profile.career,after=profile.career;
        for(const category of ['characters','outfits','boards'])for(const id of Array.isArray(after[category])?after[category]:[]){if(typeof id==='string'&&!(before[category]||[]).includes(id))notify(a,'New unlock',`${id.slice(0,40)} is now available in your collection.`,('unlock-'+category+'-'+id).slice(0,100));}
        for(const mission of Array.isArray(after.missions)?after.missions:[]){if(mission?.done===true&&typeof mission.id==='string'&&!(before.missions||[]).some(m=>m?.id===mission.id&&m.done))notify(a,'Mission complete!','Your mission reward is included in your saved progress.',('mission-'+mission.id).slice(0,100));}
        if(a.username)profile.name=a.username;profile.career.daily=structuredClone(a.profile.career.daily||{date:'',streak:0});a.profile=profile;a.revision++;});return publicAccount(a);
    }
    if(method==='POST'&&path==='/daily'){
      const today=new Date(now()).toISOString().slice(0,10),yesterday=new Date(now()-86400000).toISOString().slice(0,10);
      const {a,result}=await mutate(user.id,a=>{if(!a.profile)fail(409,'IMPORT_REQUIRED','Connect a cloud player first');const c=a.profile.career;if(c.daily?.date===today)return {claimed:false,amount:0};const streak=c.daily?.date===yesterday?(Number(c.daily.streak)||0)%7+1:1,amount=100+(streak-1)*25;c.daily={date:today,streak};a.profile.progress.cash+=amount;a.revision++;notify(a,'Daily reward claimed','+'+amount+' coins added.','claimed-'+today);return {claimed:true,amount};});return {...publicAccount(a),...result};
    }
    if(method==='POST'&&path==='/runs/start'){
      const ticket=uuid(),startedAt=now();const {result}=await mutate(user.id,a=>{if(!a.profile)fail(409,'IMPORT_REQUIRED','Save a player first');if(a.activeRun&&startedAt-a.activeRun.startedAt<2000)fail(429,'RUN_LIMIT','Please wait before starting again');if(verifyRun&&body.version!==2)fail(409,'UPDATE_REQUIRED','Reload the game for the current ranked runner.');const seed=randomBytes(4).readUInt32LE();a.activeRun={ticket,startedAt,seed,profile:structuredClone(a.profile)};a.runsStarted++;a.lastSeen=startedAt;return {ticket,startedAt,seed};});return result;
    }
    if(method==='POST'&&path==='/runs/finish'){
      for(const k of ['score','distance','coins','durationMs'])if(!number(body[k],k==='durationMs'?21600000:1e8))fail(400,'INVALID_RUN','Invalid run values');
      const {a,result}=await mutate(user.id,async a=>{const previous=a.settledRuns.find(r=>r.ticket===body.ticket);if(previous)return {accepted:true,duplicate:true};const r=a.activeRun;if(!r||r.ticket!==body.ticket)fail(409,'RUN_TICKET','No matching active run');const elapsed=now()-r.startedAt,seconds=body.durationMs/1000;
        if(body.durationMs>elapsed+2000||elapsed>21600000||body.distance>seconds*35+30||body.score>body.distance*40+1000||body.coins>seconds*45+50)fail(400,'IMPLAUSIBLE_RUN','Run values do not match elapsed play time');
        if(verifyRun){try{verifyRun(r,body);}catch{await store.put('run-history/'+user.id+'/'+r.ticket,{playerId:user.id,startedAt:r.startedAt,finishedAt:now(),status:'rejected',reason:'Replay mismatch'},null);fail(400,'REPLAY_MISMATCH','This score did not match the recorded gameplay. Your local progress is preserved.');}}await store.put('run-history/'+user.id+'/'+r.ticket,{playerId:user.id,startedAt:r.startedAt,finishedAt:now(),score:body.score,distance:body.distance,coins:body.coins,status:verifyRun?'verified':'legacy'},null);a.activeRun=null;a.runsCompleted++;a.totalCoins=(a.totalCoins||0)+body.coins;a.totalRunMs+=body.durationMs;a.bestScore=Math.max(a.bestScore,body.score);a.settledRuns=[{ticket:body.ticket,score:body.score},...a.settledRuns].slice(0,100);a.lastSeen=now();return {accepted:true,duplicate:false};});return {...result,bestScore:a.bestScore};
    }
    if(method==='POST'&&path==='/presence'){
      await mutate(user.id,a=>{const day=new Date(now()).toISOString().slice(0,10);a.lastSeen=now();if(!a.days.includes(day))a.days=[...a.days,day].slice(-400);});return {ok:true};
    }
    if(method==='GET'&&path==='/notifications'){const a=(await store.get(keyFor(user.id)))?.data||emptyAccount(now()),items=await inbox(a);return {items,unread:items.filter(x=>!x.read).length};}
    if(method==='POST'&&['/notifications/read','/notifications/clear'].includes(path)){
      if(body.ids!==undefined&&(!Array.isArray(body.ids)||body.ids.length>100||body.ids.some(x=>typeof x!=='string'||x.length>100)))fail(400,'INVALID_IDS','Invalid notification IDs');
      await mutate(user.id,async a=>{const delivered=await inbox(a),allowed=new Set(delivered.map(x=>x.id)),ids=body.ids?.length?body.ids.filter(x=>allowed.has(x)):Array.from(allowed),key=path.endsWith('read')?'readIds':'clearIds';a[key]=Array.from(new Set([...a[key],...ids])).slice(-200);});return {ok:true};
    }
    if(method==='PUT'&&path==='/preferences'){
      if(typeof body.rewards!=='boolean'||typeof body.updates!=='boolean')fail(400,'PREFERENCES','Choose reward and update preferences');
      const {a}=await mutate(user.id,a=>{a.preferences={rewards:body.rewards,updates:body.updates};});return {preferences:a.preferences};
    }
    if(method==='DELETE'&&path==='/account'){
      if(body.confirmation!=='DELETE')fail(400,'CONFIRM_DELETE','Explicit confirmation required');
      if(!deleteIdentity)fail(503,'DELETE_UNAVAILABLE','Account deletion is not configured');
      // Mark deleted atomically before removing identity; stale saves cannot recreate data.
      const key=keyFor(user.id),old=await store.get(key);if(!old?.data.deleted){const tombstone={deleted:true,deletedAt:now()};if(!await store.put(key,tombstone,old?.etag??null))fail(409,'RETRY','Account changed; retry deletion');}
      await deleteIdentity(user.id);return {ok:true};
    }
    if(method==='GET'&&path==='/admin/stats'){
      const {rows,limited}=await listAccounts(),today=new Date(now()).toISOString().slice(0,10),runsCompleted=rows.reduce((s,a)=>s+a.runsCompleted,0);
      return {registeredPlayers:rows.length,activeToday:rows.filter(a=>a.days.includes(today)).length,returningToday:rows.filter(a=>a.days.includes(today)&&a.days.length>1).length,runsStarted:rows.reduce((s,a)=>s+a.runsStarted,0),runsCompleted,averageRunSeconds:runsCompleted?Math.round(rows.reduce((s,a)=>s+a.totalRunMs,0)/runsCompleted/1000):0,activeNow:rows.filter(a=>now()-a.lastSeen<300000).length,limited,definitions:'Signed-in accounts only. Active now: seen within 5 minutes. Anonymous guests are not tracked. At most 1,000 accounts scanned.'};
    }
    if(method==='POST'&&path==='/admin/announcements'){
      const title=cleanText(body.title,80),text=cleanText(body.body,500);if(!title||!text)fail(400,'ANNOUNCEMENT','Title and message required');const item={id:uuid(),title,body:text,createdAt:now()};
      for(let i=0;i<5;i++){const old=await store.get('announcements'),items=[item,...(old?.data?.items||[])].slice(0,50);if(await store.put('announcements',{items},old?.etag??null))return {id:item.id};}fail(409,'RETRY','Please retry');
    }
    fail(404,'NOT_FOUND','Unknown API route');
  }
  return async(request,user)=>{try{return Response.json(await route(request,user),{headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}catch(e){return Response.json({error:e.status?e.message:'Online service temporarily unavailable',code:e.code||'UNAVAILABLE',...e.extra},{status:e.status||503,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}};
}
