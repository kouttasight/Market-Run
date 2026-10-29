import assert from 'node:assert/strict';
import {createApi} from '../server/core.mjs';
import {sendDuePush,validateSubscription,pushRoute} from '../server/push.mjs';
class Store{map=new Map();n=0;async get(k){return structuredClone(this.map.get(k)||null);}async put(k,data,etag){if((this.map.get(k)?.etag??null)!==etag)return false;this.map.set(k,{etag:String(++this.n),data:structuredClone(data)});return true;}async list(prefix,limit){return [...this.map.keys()].filter(k=>k.startsWith(prefix)).slice(0,limit).map(key=>({key}));}async delete(k){this.map.delete(k);}}
const store=new Store(),day=Date.parse('2026-10-23T18:00:00Z'),user={id:'u'},profile={name:'Teni',progress:{cash:10,stock:0,day:1,best:0,bagLevel:0,signLevel:0},career:{daily:{date:'',streak:0},characters:['teni'],missions:[]}},api=createApi({store,now:()=>day});
async function call(path,body){const res=await api(new Request('https://game.test/api/'+path,{method:'POST',headers:{origin:'https://game.test','content-type':'application/json'},body:JSON.stringify(body)}),user);return {status:res.status,...await res.json()};}
await call('import',{importId:'one',profile});const results=await Promise.all([call('daily',{}),call('daily',{})]);assert.equal(results.filter(r=>r.claimed).length,1);assert.equal((await store.get('players/u')).data.profile.progress.cash,110);
const s={endpoint:'https://fcm.googleapis.com/fcm/send/test',keys:{p256dh:'a'.repeat(87),auth:'b'.repeat(22)}};assert.equal(validateSubscription(s).endpoint,s.endpoint);
for(const endpoint of ['http://fcm.googleapis.com/a','https://localhost/a','https://169.254.169.254/a','https://fcm.googleapis.com.evil.test/a'])assert.throws(()=>validateSubscription({...s,endpoint}));
const env={VAPID_PUBLIC_KEY:'test',VAPID_PRIVATE_KEY:'test',VAPID_SUBJECT:'mailto:owner@example.com'};
const req=new Request('https://game.test/api/push/subscribe',{method:'POST',headers:{origin:'https://evil.test','content-type':'application/json'},body:JSON.stringify({subscription:s})});assert.equal((await pushRoute(req,user,store,env)).status,403);
await store.put('push/u/device',{userId:'u',subscription:s,createdAt:day-1000},null);
let sends=0;const send=async()=>{sends++;};await sendDuePush(store,env,day,send);assert.equal(sends,0,'Already-claimed reward must not notify');
const old=await store.get('players/u');old.data.profile.career.daily.date='2026-10-22';await store.put('players/u',old.data,old.etag);
await sendDuePush(store,{...env,APP_ORIGIN:'https://new-game.test'},day,send);assert.equal(sends,0,'Migrated subscriptions must not notify from the old domain');
const device=await store.get('push/u/device');device.data.origin='https://new-game.test';await store.put('push/u/device',device.data,device.etag);
await sendDuePush(store,{...env,APP_ORIGIN:'https://other-game.test'},day,send);assert.equal(sends,0,'Subscriptions for a different domain remain inactive');
await Promise.all([sendDuePush(store,env,day,send),sendDuePush(store,env,day,send)]);assert.equal(sends,1,'Concurrent scheduled jobs cannot repeat a reminder');
await sendDuePush(store,env,day,send);assert.equal(sends,1);
const a=await store.get('players/u');a.data.preferences.rewards=false;await store.put('players/u',a.data,a.etag);await sendDuePush(store,env,day+86400000,send);assert.equal(sends,1,'Opt-out is respected');
console.log('PASS: atomic daily claims, push endpoint safety, CSRF, claimed-reward suppression, concurrent delivery deduplication and opt-out.');
