// One-time owner-authorized setup. Never print private keys or CLI responses.
const fs=require('node:fs'),{spawnSync}=require('node:child_process'),webpush=require('web-push');
const site='871e2cf7-c2ce-442c-bb0e-3516c34a8347';
const path='.env.deploy';
if(!fs.existsSync(path)){
  const keys=webpush.generateVAPIDKeys();
  fs.writeFileSync(path,`VAPID_PUBLIC_KEY=${keys.publicKey}\nVAPID_PRIVATE_KEY=${keys.privateKey}\nVAPID_SUBJECT=https://marketrun.netlify.app\n`,{flag:'wx',mode:0o600});
}
function command(args){
  const r=spawnSync('cmd.exe',['/d','/s','/c',`npx.cmd --yes netlify-cli ${args}`],{encoding:'utf8',windowsHide:true,timeout:120000});
  if(r.status!==0)throw Error('Netlify configuration command failed; response withheld to protect key values.');
}
command(`env:import .env.deploy --site ${site}`);
console.log('Notification variables uploaded to marketrun.');
command(`env:set VAPID_PRIVATE_KEY --secret --scope functions --site ${site}`);
console.log('Private notification key marked secret and scoped to functions.');
fs.unlinkSync(path);
console.log('Temporary local key file removed.');
