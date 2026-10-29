import {DurableObject} from 'cloudflare:workers';
import webpush from 'web-push';
import {d1Store} from './store.mjs';
import {verifyPortableRun} from './replay.mjs';
import {createApi} from '../server/core.mjs';
import {registrationService} from '../server/registration.mjs';
import {createRadioRoute} from '../server/radio.mjs';
import {pushRoute,sendDuePush} from '../server/push.mjs';

const json=(body,status=200,headers={})=>Response.json(body,{status,headers:{'Cache-Control':'no-store',...headers}});
// Durable Objects provide the CPU budget for real replay verification on the free plan.
// The front Worker only routes requests; static game assets never invoke the object.
export class MarketApi extends DurableObject {
  constructor(ctx,env){super(ctx,env);this.env=env;this.store=d1Store(env.DB);this.radio=createRadioRoute({getKey:()=>env.NIGERIAN_RADIO_API_KEY,fetcher:async(url,options)=>{try{const r=await fetch(url,options);if(!r.ok)console.warn(JSON.stringify({event:'radio_provider_http',status:r.status}));return r;}catch(e){console.warn(JSON.stringify({event:'radio_provider_network',type:e.name,detail:String(e.message).replaceAll(env.NIGERIAN_RADIO_API_KEY||'__absent_key__','[redacted]').slice(0,250)}));throw e;}}});}
  async handle(request){
    try{
      const env=this.env,store=this.store,url=new URL(request.url),path=url.pathname;
      if(!env.APP_ORIGIN||url.origin!==env.APP_ORIGIN)return json({error:'Hosting migration is being configured.',code:'MIGRATION_SETUP'},503);
      if(path==='/api/config')return json({configured:true,registrationRequired:true,passkeys:true,emailRegistration:false,emailLogin:false,migratedFrom:'https://marketrun.netlify.app'});
      if(path==='/api/radio/stations')return this.radio(request);
      const accounts=registrationService({store,origin:env.APP_ORIGIN});
      const user=await accounts.resolve(request);
      if(path.startsWith('/api/auth/')){
        const r=await accounts.route(request,user,request.headers.get('cf-connecting-ip')||'unknown');
        return json(r.body,200,r.headers);
      }
      if(user){const a=(await store.get('players/'+encodeURIComponent(user.id)))?.data;user.username=a?.username;}
      if(path==='/api/leaderboard')return user?json(await accounts.leaderboard(url,user)):json({error:'Sign in to view worldwide rankings.'},401);
      if(path!=='/api/me'&&user&&!user.username)return json({error:'Choose your unique username before continuing.',code:'USERNAME_REQUIRED'},409);
      if(user&&path==='/api/runs/finish')await accounts.rate('finish:'+user.id,8);
      if(path.startsWith('/api/push/'))return pushRoute(request,user,store,env);
      const api=createApi({store,verifyRun:verifyPortableRun,ownerId:env.OWNER_USER_ID||'',deleteIdentity:id=>accounts.remove(id)});
      const result=await api(request,user);
      if(result.ok&&user&&path==='/api/runs/finish'){
        const a=(await store.get('players/'+encodeURIComponent(user.id)))?.data;
        await accounts.rankUpsert({id:user.id,username:a.username,score:a.bestScore,games:a.runsCompleted,registeredAt:a.registeredAt||a.createdAt});
      }
      if(request.method==='DELETE'&&path==='/api/account'&&result.ok&&user){
        for(const entry of await store.list('push/'+encodeURIComponent(user.id)+'/',10))await store.delete(entry.key);
      }
      return result;
    }catch(e){if(!e.status)console.error(JSON.stringify({event:'api_failure',path:new URL(request.url).pathname,type:e.name||'Error'}));return json({error:e.status?e.message:'Online service temporarily unavailable. Please retry.',code:e.code||'UNAVAILABLE'},e.status||503);}
  }
  async notify(){
    // Use standard fetch for delivery; web-push supplies encrypted payload and VAPID headers.
    return sendDuePush(this.store,this.env,Date.now(),async(subscription,payload,options)=>{
      const details=webpush.generateRequestDetails(subscription,payload,options);
      const response=await fetch(details.endpoint,{method:details.method,headers:details.headers,body:details.body,redirect:'manual',signal:AbortSignal.timeout(8000)});
      if(!response.ok)throw Object.assign(new Error('Push delivery failed'),{statusCode:response.status});
      return {statusCode:response.status};
    });
  }
}
export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname;
    if(path==='/api'||path.startsWith('/api/')){
      if(path==='/api/radio/stations')return env.API.getByName('radio-catalogue').handle(request);
      // Keep expensive replay work separate for each session. D1 conditional writes
      // still coordinate shared usernames/rankings and multiple devices per player.
      const session=(request.headers.get('cookie')||'').match(/(?:^|;\s*)__Host-market-session=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1];
      const identity=session?'session:'+session:'guest:'+(request.headers.get('cf-connecting-ip')||'local');
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(identity));
      const key=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
      return env.API.getByName('api:'+key).handle(request);
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(event,env,ctx){ctx.waitUntil(env.API.getByName('notifications').notify());}
};
