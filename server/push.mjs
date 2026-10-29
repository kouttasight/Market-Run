import {createHash} from 'node:crypto';
import webpush from 'web-push';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const hash=s=>createHash('sha256').update(s).digest('hex');
export function pushEnabled(env=process.env){return !!(env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY&&env.VAPID_SUBJECT);}
export function validateSubscription(s){
  const u=new URL(s?.endpoint||'');
  const hosts=['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','notify.windows.com'];
  if(u.protocol!=='https:'||u.port||u.username||u.password||!hosts.some(h=>u.hostname===h||u.hostname.endsWith('.'+h)))throw Error('Unsupported push endpoint');
  if(!/^[A-Za-z0-9_-]{80,100}$/.test(s.keys?.p256dh||'')||!/^[A-Za-z0-9_-]{20,30}$/.test(s.keys?.auth||''))throw Error('Invalid push keys');
  return {endpoint:u.href,keys:{p256dh:s.keys.p256dh,auth:s.keys.auth}};
}
export async function pushRoute(req,user,store,env=process.env){const path=new URL(req.url).pathname;
  if(path==='/api/push/config')return json({enabled:pushEnabled(env),publicKey:env.VAPID_PUBLIC_KEY||''});
  if(!user)return json({error:'Sign in to manage push notifications'},401);
  if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Same-origin JSON required'},403);
  const text=await req.text();if(text.length>4096)return json({error:'Subscription too large'},413);
  let body;try{body=JSON.parse(text);}catch{return json({error:'Invalid JSON'},400);}
  const account=(await store.get('players/'+encodeURIComponent(user.id)))?.data;
  if(!account||account.deleted)return json({error:'Connect a cloud player first'},409);
  if(path==='/api/push/unsubscribe'){if(typeof body.endpoint!=='string')return json({error:'Endpoint required'},400);await store.delete('push/'+encodeURIComponent(user.id)+'/'+hash(body.endpoint));return json({ok:true});}
  if(path!=='/api/push/subscribe')return json({error:'Unknown route'},404);
  if(!pushEnabled(env))return json({error:'Push delivery is not configured yet'},503);
  let subscription;try{subscription=validateSubscription(body.subscription);}catch(e){return json({error:e.message},400);}
  const prefix='push/'+encodeURIComponent(user.id)+'/',key=prefix+hash(subscription.endpoint),existing=await store.get(key);
  if(!existing&&(await store.list(prefix,6)).length>=5)return json({error:'Limit of five devices reached. Disable push on an old device first.'},409);
  if(!await store.put(key,{userId:user.id,subscription,origin:new URL(req.url).origin,createdAt:existing?.data.createdAt||Date.now()},existing?.etag??null))return json({error:'Subscription changed; retry'},409);
  return json({ok:true});
}
// Runs on Netlify even when all game tabs are closed. At most one reward and one
// update per device per UTC day, with a conditional delivery claim before sending.
export async function sendDuePush(store,env=process.env,now=Date.now(),send=webpush.sendNotification.bind(webpush)){
  if(!pushEnabled(env))return {configured:false,sent:0};
  const day=new Date(now).toISOString().slice(0,10),hour=new Date(now).getUTCHours();
  const rows=await store.list('push/',501),announcements=(await store.get('announcements'))?.data?.items||[];let sent=0,failed=0;
  for(const row of rows.slice(0,500)){
    const sub=(await store.get(row.key))?.data;if(!sub)continue;
    // Subscriptions belong to their original website. A hosting migration must
    // wait for the player to enable notifications on the new domain.
    if(env.APP_ORIGIN&&sub.origin!==env.APP_ORIGIN)continue;
    const account=(await store.get('players/'+encodeURIComponent(sub.userId)))?.data;
    if(!account||account.deleted){await store.delete(row.key);continue;}
    const messages=[];
    if(hour>=17&&account.preferences.rewards&&account.profile&&account.profile.career.daily?.date!==day)messages.push({id:'daily-'+day,title:'MARKET RUN · Your daily bonus is ready',body:'Visit the market to claim today’s coins.'});
    const update=announcements.find(a=>a.createdAt>sub.createdAt&&now-a.createdAt<86400000);
    if(update&&account.preferences.updates)messages.push({...update,kind:'update'});
    for(const m of messages){const delivery='push-delivery/'+hash(row.key)+'/'+(m.kind==='update'?'update-'+day:m.id);if(!await store.put(delivery,{claimedAt:now},null))continue;
      try{await send(sub.subscription,JSON.stringify({title:m.title,body:m.body,tag:m.id,url:'/'}),{TTL:3600,timeout:8000,vapidDetails:{subject:env.VAPID_SUBJECT,publicKey:env.VAPID_PUBLIC_KEY,privateKey:env.VAPID_PRIVATE_KEY}});sent++;}
      catch(e){failed++;if(e.statusCode===404||e.statusCode===410)await store.delete(row.key);}
    }
  }
  return {configured:true,sent,failed,limited:rows.length>500};
}
