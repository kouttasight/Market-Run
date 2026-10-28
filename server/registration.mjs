import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse} from '@simplewebauthn/server';
const hash=s=>createHash('sha256').update(s).digest('hex'),token=()=>randomBytes(32).toString('base64url');
const error=(status,code,message)=>{throw Object.assign(Error(message),{status,code});};
export function username(value){const name=String(value||'').trim();if(!/^[A-Za-z][A-Za-z0-9_]{2,19}$/.test(name))error(400,'USERNAME','Use 3–20 letters, numbers or underscores, starting with a letter.');return name;}
export function registrationService({store,origin,now=()=>Date.now(),webauthn={generateRegistrationOptions,verifyRegistrationResponse,generateAuthenticationOptions,verifyAuthenticationResponse}}){
 const rpID=new URL(origin).hostname,cookieName='__Host-market-session';
 const cookie=(value,age=2592000)=>`${cookieName}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
 async function cas(key,fn){for(let i=0;i<12;i++){const old=await store.get(key),data=structuredClone(old?.data??{}),result=await fn(data);if(await store.put(key,data,old?.etag??null))return result;}error(409,'RETRY','Please retry; another update is finishing.');}
 async function rankUpsert(row){return cas('ranking/v2',data=>{data.rows??=[];const previous=data.rows.find(r=>r.id===row.id);if(previous){previous.username=row.username;previous.score=Math.max(previous.score||0,row.score||0);previous.games=Math.max(previous.games||0,row.games||0);}else data.rows.push({id:row.id,username:row.username,score:row.score||0,games:row.games||0,registeredAt:row.registeredAt||now()});data.rows.sort((a,b)=>b.score-a.score||a.registeredAt-b.registeredAt||a.id.localeCompare(b.id));data.updatedAt=now();});}
 async function claim(name,id){name=username(name);const key='usernames/'+name.toLowerCase(),old=await store.get(key);if(old){if(old.data.id===id)return name;error(409,'USERNAME_TAKEN','That username is already registered.');}if(!await store.put(key,{id,username:name,createdAt:now()},null))error(409,'USERNAME_TAKEN','That username was just registered. Choose another.');return name;}
 async function ensurePlayer(user,name){const key='players/'+encodeURIComponent(user.id);const row=await cas(key,async a=>{if(a.deleted)error(401,'ACCOUNT_DELETED','This account was deleted.');if(!a.username){a.username=await claim(name,user.id);a.id=user.id;a.registeredAt=a.createdAt||now();}return {id:user.id,username:a.username,score:a.bestScore||0,games:a.runsCompleted||0,registeredAt:a.registeredAt};});await rankUpsert(row);return row;}
 async function resolve(request){const value=(request.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);if(!value||!/^[A-Za-z0-9_-]{43}$/.test(value))return null;const record=(await store.get('sessions/'+hash(value)))?.data;if(!record||record.expiresAt<now()||record.revoked)return null;const a=(await store.get('auth/'+record.id))?.data;if(!a||a.deleted||record.version!==(a.version||0))return null;return {id:record.id,username:a.username,provider:'passkey',roles:a.roles||[],sessionKey:'sessions/'+hash(value)};}
 async function issue(id){const a=(await store.get('auth/'+id))?.data;if(!a||a.deleted)error(401,'ACCOUNT','Account is unavailable.');const value=token();await store.put('sessions/'+hash(value),{id,version:a.version||0,createdAt:now(),expiresAt:now()+2592000000},null);await cas('auth/'+id,a=>{a.lastLogin=now();});return cookie(value);}
 async function rate(key,limit,window=60000){await cas('limits/'+hash(key),r=>{if(!r.until||r.until<=now()){r.count=0;r.until=now()+window;}if(r.count>=limit)error(429,'RATE_LIMIT','Too many attempts. Wait a minute and retry.');r.count++;});}
 async function body(request){if(request.headers.get('origin')!==origin)error(403,'ORIGIN','Same-origin request required.');if(!request.headers.get('content-type')?.startsWith('application/json'))error(415,'JSON','JSON required.');const text=await request.text();if(text.length>24000)error(413,'SIZE','Request is too large.');try{return JSON.parse(text);}catch{error(400,'JSON','Invalid request.');}}
 async function challenge(kind,data,options){const id=token();await store.put('challenges/'+hash(id),{kind,...data,challenge:options.challenge,expiresAt:now()+300000,used:false},null);return {attempt:id,options};}
 async function consume(id,kind){if(typeof id!=='string'||id.length>100)error(400,'CHALLENGE','Start again.');return cas('challenges/'+hash(id),c=>{if(c.kind!==kind||c.used||c.expiresAt<now())error(400,'CHALLENGE','This request expired. Please start again.');c.used=true;return structuredClone(c);});}
 async function route(request,user,ip='unknown'){
  const url=new URL(request.url),path=url.pathname.replace('/api/auth/',''),method=request.method;let headers={};
  if(method==='GET'&&path==='session')return {body:{user:user?{id:user.id,username:user.username,provider:user.provider||'identity'}:null}};
  if(method==='GET'&&path==='availability'){await rate('availability:'+ip,60);const name=username(url.searchParams.get('username'));return {body:{username:name,available:!await store.get('usernames/'+name.toLowerCase())}};}
  if(method!=='POST')error(404,'ROUTE','Unknown account route.');const b=await body(request);await rate('auth:'+ip,30);let result;
  if(path==='register/options'){
   const name=username(b.username);if(await store.get('usernames/'+name.toLowerCase()))error(409,'USERNAME_TAKEN','That username is already registered.');
   if('email' in b||'password' in b)error(400,'PASSKEY_ONLY','Use a username and passkey. Email and password registration are unavailable.');
   const id='pk-'+token(),options=await webauthn.generateRegistrationOptions({rpName:'MARKET RUN',rpID,userID:Buffer.from(id),userName:name,attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}});
   result=await challenge('register',{id,username:name},options);
  }else if(path==='register/verify'){
   const c=await consume(b.attempt,'register');let verification;try{verification=await webauthn.verifyRegistrationResponse({response:b.response,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true});}catch{error(400,'PASSKEY','Passkey verification failed. Please try again.');}
   if(!verification.verified)error(400,'PASSKEY','Passkey verification failed.');const credential=verification.registrationInfo.credential;
   await claim(c.username,c.id);const recovery=token();const a={id:c.id,username:c.username,version:0,createdAt:now(),lastLogin:now(),recoveryHash:hash(recovery),credential:{id:credential.id,publicKey:Buffer.from(credential.publicKey).toString('base64url'),counter:credential.counter,transports:credential.transports||[]}};
   await store.put('auth/'+c.id,a,null);if(!await store.put('credentials/'+hash(credential.id),{id:c.id},null))error(409,'CREDENTIAL','This passkey is already registered.');await ensurePlayer({id:c.id},c.username);headers['Set-Cookie']=await issue(c.id);result={registered:true,recoveryCode:recovery,username:c.username};
  }else if(path==='link/options'){
   if(!user||user.provider!=='identity')error(401,'SIGN_IN','An existing signed-in session is required.');
   const player=(await store.get('players/'+encodeURIComponent(user.id)))?.data;
   if(!player||player.deleted||!player.username)error(409,'USERNAME_REQUIRED','Choose your username first.');
   if(await store.get('auth/'+user.id))error(409,'PASSKEY_EXISTS','This account already has a passkey. Sign in with it.');
   const options=await webauthn.generateRegistrationOptions({rpName:'MARKET RUN',rpID,userID:Buffer.from(user.id),userName:player.username,attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}});
   result=await challenge('link',{id:user.id,username:player.username},options);
  }else if(path==='link/verify'){
   if(!user||user.provider!=='identity')error(401,'SIGN_IN','Your existing session is required.');
   const c=await consume(b.attempt,'link');if(c.id!==user.id)error(403,'ACCOUNT','This request belongs to another player.');
   const player=(await store.get('players/'+encodeURIComponent(user.id)))?.data;if(!player||player.deleted)error(401,'ACCOUNT_DELETED','Account is unavailable.');
   let v;try{v=await webauthn.verifyRegistrationResponse({response:b.response,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true});}catch{error(400,'PASSKEY','Passkey verification failed.');}
   if(!v.verified)error(400,'PASSKEY','Passkey verification failed.');
   const credential=v.registrationInfo.credential,recovery=token();
   if(!await store.put('credentials/'+hash(credential.id),{id:user.id},null))error(409,'CREDENTIAL','This passkey is already registered.');
   const record={id:user.id,username:c.username,version:0,createdAt:now(),lastLogin:now(),roles:user.roles||[],recoveryHash:hash(recovery),credential:{id:credential.id,publicKey:Buffer.from(credential.publicKey).toString('base64url'),counter:credential.counter,transports:credential.transports||[]}};
   if(!await store.put('auth/'+user.id,record,null))error(409,'PASSKEY_EXISTS','Another passkey setup completed first. Sign in again.');
   headers['Set-Cookie']=await issue(user.id);result={linked:true,username:c.username,recoveryCode:recovery};
  }else if(path==='login/options'){
   const options=await webauthn.generateAuthenticationOptions({rpID,userVerification:'required'});result=await challenge('login',{},options);
  }else if(path==='login/verify'){
   const c=await consume(b.attempt,'login'),owner=(await store.get('credentials/'+hash(String(b.response?.id||''))))?.data,a=owner&&(await store.get('auth/'+owner.id))?.data;if(!a||a.deleted)error(401,'PASSKEY','No matching active account.');let verification;
   try{verification=await webauthn.verifyAuthenticationResponse({response:b.response,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true,credential:{...a.credential,publicKey:Buffer.from(a.credential.publicKey,'base64url')}});}catch{error(401,'PASSKEY','Passkey verification failed.');}
   if(!verification.verified)error(401,'PASSKEY','Passkey verification failed.');await cas('auth/'+owner.id,record=>{if(record.credential.counter!==a.credential.counter)error(409,'PASSKEY','Sign-in changed. Please retry.');record.credential.counter=verification.authenticationInfo.newCounter;});await ensurePlayer({id:a.id},a.username);headers['Set-Cookie']=await issue(owner.id);result={signedIn:true};
  }else if(path==='recover/options'){
   await rate('recovery:'+ip,5,900000);const name=username(b.username),owner=(await store.get('usernames/'+name.toLowerCase()))?.data,a=owner&&(await store.get('auth/'+owner.id))?.data;const candidate=hash(String(b.code||''));if(!a||a.deleted||!a.recoveryHash||!timingSafeEqual(Buffer.from(candidate),Buffer.from(a.recoveryHash)))error(401,'RECOVERY','Recovery details did not match.');
   const options=await webauthn.generateRegistrationOptions({rpName:'MARKET RUN',rpID,userID:Buffer.from(a.id),userName:a.username,attestationType:'none',authenticatorSelection:{residentKey:'required',userVerification:'required'}});result=await challenge('recover',{id:a.id,recoveryHash:candidate},options);
  }else if(path==='recover/verify'){
   const c=await consume(b.attempt,'recover');let v;try{v=await webauthn.verifyRegistrationResponse({response:b.response,expectedChallenge:c.challenge,expectedOrigin:origin,expectedRPID:rpID,requireUserVerification:true});}catch{error(400,'PASSKEY','New passkey could not be verified.');}if(!v.verified)error(400,'PASSKEY','New passkey could not be verified.');const credential=v.registrationInfo.credential,newCode=token();await cas('auth/'+c.id,a=>{if(a.recoveryHash!==c.recoveryHash)error(401,'RECOVERY','Recovery code was already used.');a.credential={...credential,publicKey:Buffer.from(credential.publicKey).toString('base64url')};a.recoveryHash=hash(newCode);a.version=(a.version||0)+1;});await store.put('credentials/'+hash(credential.id),{id:c.id},null);headers['Set-Cookie']=await issue(c.id);result={recovered:true,recoveryCode:newCode};
  }else if(path==='logout'){if(user?.sessionKey)await cas(user.sessionKey,s=>{s.revoked=true;});headers['Set-Cookie']=cookie('',0);result={signedOut:true};}
  else if(path==='username'){if(!user)error(401,'SIGN_IN','Sign in first.');result=await ensurePlayer(user,username(b.username));}
  else error(404,'ROUTE','Unknown account route.');return {body:result,headers};
 }
 async function leaderboard(url,user){const rows=(await store.get('ranking/v2'))?.data?.rows||[],query=(url.searchParams.get('q')||'').trim().toLowerCase().slice(0,20),mode=url.searchParams.get('mode')||'top',page=Math.max(0,Math.min(1000000,parseInt(url.searchParams.get('page')||'0')||0));const ranked=rows.map((r,i)=>({rank:i+1,id:r.id,displayName:r.username,username:r.username,score:r.score,isMe:r.id===user?.id}));const filtered=(mode==='top'?ranked.slice(0,100):ranked).filter(r=>!query||r.username.toLowerCase().includes(query));const mine=ranked.find(r=>r.isMe);return {entries:filtered.slice(page*25,page*25+25),totalPlayers:rows.length,totalMatches:filtered.length,page,hasNext:(page+1)*25<filtered.length,myRank:mine?.rank??null,myBest:mine?.score||0,tieBreak:'Best score, then earlier registration, then stable player ID.'};}
 async function remove(id){await cas('ranking/v2',d=>{d.rows=(d.rows||[]).filter(r=>r.id!==id);});const a=(await store.get('auth/'+id))?.data;if(a)await cas('auth/'+id,d=>{d.deleted=true;d.version=(d.version||0)+1;d.recoveryHash=null;});}
 return {resolve,route,ensurePlayer,rankUpsert,leaderboard,rate,remove};
}
