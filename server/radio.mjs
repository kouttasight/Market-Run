// Official API: https://fm.puzzofme.com/api/v1/openapi
// The secret authenticates catalogue requests only. Audio goes straight to broadcasters.
const TTL=300000;
export function safeUrl(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!/^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[)/i.test(u.hostname)?u.href:null;}catch{return null;}}
const short=(value,n=160)=>typeof value==='string'?value.slice(0,n):'';
export function cleanStation(s,key=''){
 const streamUrl=safeUrl(s?.streamUrl);
 if(!s||s.countryCode!=='NG'||!streamUrl||!/^[A-Za-z0-9_-]{1,80}$/.test(s.id)||!s.name||key&&JSON.stringify(s).includes(key))return null;
 // Browser-safe direct streams only; playlists requiring a separate resolver are omitted.
 if(/\.(pls|m3u)(?:\?|$)/i.test(streamUrl))return null;
 return {id:s.id,name:short(s.name),frequency:short(s.frequency,40),city:short(s.city),state:short(s.state),streamUrl,logo:safeUrl(s.logo),tags:Array.isArray(s.tags)?s.tags.filter(t=>typeof t==='string').slice(0,12).map(t=>short(t,40)):[]};
}
export function createRadioRoute({getKey=()=>process.env.NIGERIAN_RADIO_API_KEY,fetcher=fetch,now=Date.now}={}){
 const cache=new Map(),pending=new Map();
 return async function radioRoute(request){
  const url=new URL(request.url),raw=url.searchParams.get('offset')||'0',offset=Number(raw);
  if(request.method!=='GET')return Response.json({error:'Method not allowed'},{status:405});
  if(!/^\d+$/.test(raw)||!Number.isInteger(offset)||offset<0||offset>10000||offset%100!==0)return Response.json({error:'Invalid page'},{status:400});
  const key=getKey();if(!key)return Response.json({error:'Radio is not configured yet.'},{status:503});
  const cached=cache.get(offset);
  try{
   let data=cached?.until>now()?cached.data:null;
   if(!data){
    if(!pending.has(offset))pending.set(offset,(async()=>{
     // Manual mode works on both Workers and Node. Non-2xx responses below are
     // rejected, so redirects can never forward the private Authorization header.
     const res=await fetcher('https://fm.puzzofme.com/api/v1/stations?countryCode=NG&limit=100&offset='+offset,{headers:{Authorization:'Bearer '+key,Accept:'application/json'},redirect:'manual',signal:AbortSignal.timeout(10000)});
     if(!res.ok)throw Error('Provider unavailable');
     const body=await res.json();if(!Array.isArray(body.data))throw Error('Invalid catalogue');
     const next=body.pagination?.nextOffset;
     const result={stations:body.data.map(s=>cleanStation(s,key)).filter(Boolean),nextOffset:Number.isInteger(next)&&next>offset&&next<=10000&&next%100===0?next:null,stale:body.meta?.stale===true};
     cache.set(offset,{data:result,until:now()+TTL});return result;
    })().finally(()=>pending.delete(offset)));
    data=await pending.get(offset);
   }
   return Response.json(data,{headers:{'Cache-Control':'public, max-age=120','Netlify-CDN-Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
  }catch{return Response.json({error:'Radio directory temporarily unavailable. Please try again.'},{status:503,headers:{'Cache-Control':'no-store'}});}
 };
}
export const radioRoute=createRadioRoute();
