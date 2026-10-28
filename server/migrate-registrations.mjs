// Idempotent additive migration. Existing identities, account IDs, balances and scores are untouched.
export async function migrateRegistrations(store,accounts,listUsers){
 if((await store.get('migrations/registered-ranking-v2'))?.data?.complete)return;
 for(let page=1;;page++){
  const users=await listUsers({page,perPage:100});
  for(const user of users){const existing=(await store.get('players/'+encodeURIComponent(user.id)))?.data;if(existing?.deleted)continue;let base=String(existing?.username||existing?.profile?.name||user.user_metadata?.full_name||'Runner').replace(/[^A-Za-z0-9_]/g,'').slice(0,13);if(!/^[A-Za-z]/.test(base)||base.length<3)base='Runner';
   try{await accounts.ensurePlayer(user,existing?.username||base);}catch(e){if(e.code!=='USERNAME_TAKEN')throw e;await accounts.ensurePlayer(user,base+'_'+user.id.replace(/[^A-Za-z0-9]/g,'').slice(-6));}
  }
  if(users.length<100)break;
 }
 await store.put('migrations/registered-ranking-v2',{complete:true,at:Date.now()},null);
}
