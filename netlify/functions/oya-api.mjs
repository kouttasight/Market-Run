import {pushRoute} from '../../server/push.mjs';
import {radioRoute} from '../../server/radio.mjs';
import {getStore} from '@netlify/blobs';
import {getUser,getIdentityConfig,admin} from '@netlify/identity';
import {createApi} from '../../server/core.mjs';
import {registrationService} from '../../server/registration.mjs';
import {verifyRun} from '../../server/replay.mjs';
import {migrateRegistrations} from '../../server/migrate-registrations.mjs';

export function blobAdapter(blobs){return {
  async get(key){const item=await blobs.getWithMetadata(key,{type:'json',consistency:'strong'});if(item&&!item.etag)throw Error('Storage revision unavailable');return item;},
  async put(key,data,etag){const result=await blobs.setJSON(key,data,etag===null?{onlyIfNew:true}:{onlyIfMatch:etag});return result.modified===true;},
  async list(prefix,limit){const out=[];for await(const page of blobs.list({prefix,paginate:true})){for(const blob of page.blobs){out.push({key:blob.key});if(out.length>=limit)return out;}}return out;},
  async delete(key){await blobs.delete(key);}
};}

export default async function handler(request){
  try{
    const path=new URL(request.url).pathname;
    if(path==='/api/radio/stations')return radioRoute(request);
    const identity=getIdentityConfig();
    if(path==='/api/config')return Response.json({configured:true,registrationRequired:true,passkeys:true,emailRegistration:false,emailLogin:false},{headers:{'Cache-Control':'no-store'}});
    const store=blobAdapter(getStore({name:'oya-market-run-v1',consistency:'strong'}));
    const accounts=registrationService({store,origin:new URL(process.env.URL||request.url).origin});
    const raw=identity?await getUser():null,converted=raw?await store.get('auth/'+raw.id):null,user=await accounts.resolve(request)||(!converted&&raw?{id:raw.id,roles:raw.roles||[],provider:'identity'}:null);
    if(identity&&user&&(path==='/api/me'||path==='/api/leaderboard'))await migrateRegistrations(store,accounts,options=>admin.listUsers(options));
    if(path.startsWith('/api/auth/')){try{const r=await accounts.route(request,user,request.headers.get('x-nf-client-connection-ip')||'unknown');return Response.json(r.body,{headers:{...r.headers,'Cache-Control':'no-store'}});}catch(e){return Response.json({error:e.status?e.message:'Account service temporarily unavailable. Please retry.',code:e.code||'UNAVAILABLE'},{status:e.status||503,headers:{'Cache-Control':'no-store'}});}}
    if(user){const a=(await store.get('players/'+encodeURIComponent(user.id)))?.data;user.username=a?.username;}
    if(user?.provider==='identity'&&!['/api/me','/api/save','/api/presence'].includes(path))return Response.json({error:'Connect a passkey to keep using your existing account.',code:'PASSKEY_REQUIRED'},{status:409});
    if(path==='/api/leaderboard'){if(!user)return Response.json({error:'Sign in to view worldwide rankings.'},{status:401});return Response.json(await accounts.leaderboard(new URL(request.url),user),{headers:{'Cache-Control':'no-store'}});}
    if(path!=='/api/me'&&user&&!user.username)return Response.json({error:'Choose your unique username before continuing.',code:'USERNAME_REQUIRED'},{status:409});
    if(user&&path==='/api/runs/finish'){try{await accounts.rate('finish:'+user.id,8);}catch(e){return Response.json({error:e.message,code:e.code},{status:e.status||429});}}
    const api=createApi({store,verifyRun,ownerId:process.env.OWNER_USER_ID||'',identityUrl:identity?.url||'',deleteIdentity:async id=>{await accounts.remove(id);if(!id.startsWith('pk-'))await admin.deleteUser(id);}});
    if(path.startsWith('/api/push/'))return pushRoute(request,user,store);
    const result=await api(request,user);
    if(result.ok&&user&&path==='/api/runs/finish'){const a=(await store.get('players/'+encodeURIComponent(user.id)))?.data;await accounts.rankUpsert({id:user.id,username:a.username,score:a.bestScore,games:a.runsCompleted,registeredAt:a.registeredAt||a.createdAt});}
    if(request.method==='DELETE'&&path==='/api/account'&&result.ok&&user){for(const entry of await store.list('push/'+encodeURIComponent(user.id)+'/',10))await store.delete(entry.key);}
    return result;
  }catch{return Response.json({error:'Online service temporarily unavailable. Please retry to sign in and play.',code:'UNAVAILABLE'},{status:503,headers:{'Cache-Control':'no-store'}});}
}

// Root deployment can use this route or an equivalent /api/* rewrite in netlify.toml.
export const config={path:'/api/*'};
