import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {d1Store} from '../cloudflare/store.mjs';
import {createApi} from '../server/core.mjs';

function database(){
  const sql=new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('../cloudflare/migrations/0001_records.sql',import.meta.url),'utf8'));
  // Actual SQLite statements, exposing D1's documented result shape.
  const db={prepare(query){const stmt=sql.prepare(query);return {bind(...args){return {
    async first(){return stmt.get(...args)??null;},
    async run(){return {success:true,meta:{changes:Number(stmt.run(...args).changes)}};},
    async all(){return {success:true,results:stmt.all(...args)};}
  };}};}};
  return {sql,store:d1Store(db)};
}
test('D1 storage preserves JSON, rejects stale writes and prevents duplicate creates',async()=>{
  const {sql,store}=database();
  try {
    const data={revision:7,profile:{name:'Teni',coins:123},unlocks:['okada'],extra:null};
    const outcomes=await Promise.all(Array.from({length:8},()=>store.put('players/one',data,null)));
    assert.equal(outcomes.filter(Boolean).length,1);
    const old=await store.get('players/one');assert.deepEqual(old.data,data);
    assert.equal(await store.put('players/one',{...data,revision:8},old.etag),true);
    assert.equal(await store.put('players/one',{revision:0},old.etag),false);
    assert.equal((await store.get('players/one')).data.revision,8);
    await store.delete('players/one');assert.equal(await store.get('players/one'),null);
    assert.equal(await store.put('players/one',data,null),true);
    assert.equal(await store.put('players/one',{revision:0},old.etag),false,'Old ETag must not match recreated record');
  } finally {sql.close();}
});
test('D1 list uses literal case-sensitive prefixes and bounds; keys cannot inject SQL',async()=>{
  const {sql,store}=database();
  try {
    for(const key of ['players/a','players/b','Players/c','players_%/a',"players/x'; DROP TABLE records;--"])
      await store.put(key,{key},null);
    assert.equal((await store.list('players/',2)).length,2);
    assert.equal((await store.list('players/',10)).length,3);
    assert.deepEqual(await store.list('players_%/',10),[{key:'players_%/a'}]);
    assert.equal((await store.list('',10)).length,5);
    await assert.rejects(()=>store.list('',-1));
    await assert.rejects(()=>store.put('players/é',{},null));
  } finally {sql.close();}
});
test('Existing account API keeps migrated progress and makes daily rewards idempotent on D1',async()=>{
  const {sql,store}=database();
  try {
    const api=createApi({store,now:()=>Date.parse('2026-10-29T12:00:00Z')}),user={id:'migrated-player'};
    const call=async(path,method='GET',body)=>{
      const response=await api(new Request('https://game.test/api/'+path,{method,headers:{Origin:'https://game.test','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined}),user);
      assert.equal(response.ok,true);return response.json();
    };
    const profile={name:'Kunle',progress:{cash:250,stock:4,day:2,best:140,bagLevel:2,signLevel:1},career:{characters:['kunle','teni'],daily:{date:'',streak:0}}};
    await call('import','POST',{importId:'migration-test',profile});
    assert.deepEqual((await call('me')).account.profile,profile);
    await call('daily','POST',{});
    const earned=(await call('me')).account.profile.progress.cash;
    await call('daily','POST',{});
    assert.equal((await call('me')).account.profile.progress.cash,earned);
    assert.ok(earned>250);
  } finally {sql.close();}
});
