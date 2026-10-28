const {spawnSync}=require('node:child_process');
const r=spawnSync('cmd.exe',['/d','/s','/c','npx.cmd --yes netlify-cli env:list --json'],{encoding:'utf8',windowsHide:true,timeout:120000});
if(r.status!==0){console.log('Could not inspect server variable names.');process.exit(1);}
try{const data=JSON.parse(r.stdout);console.log('Server variable names:',Array.isArray(data)?data.map(x=>x.key||x.name):Object.keys(data));}catch{console.log('Could not parse variable metadata; response withheld.');}
(async()=>{for(const path of ['/api/config','/api/leaderboard','/api/push/config','/.netlify/identity/settings']){
  try{const r=await fetch('https://marketrun.netlify.app'+path,{signal:AbortSignal.timeout(15000)});const t=await r.text();let d;try{d=JSON.parse(t);}catch{};
  console.log(path,JSON.stringify({status:r.status,configured:d?.configured,enabled:d?.enabled,entries:Array.isArray(d?.entries)?d.entries.length:undefined,signupDisabled:d?.disable_signup,error:d?.error,html:t.trim().startsWith('<')}));
  }catch{console.log(path,'unreachable');}
}})();
