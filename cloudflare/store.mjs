// Same conditional-write contract as the existing Netlify Blob adapter.
// Use the primary database for strong reads: do not opt into read replicas here.
export function d1Store(db, {uuid=()=>crypto.randomUUID(), now=()=>Date.now()}={}) {
  const keyCheck=key=>{
    if(typeof key!=='string'||!key.length||key.length>2048||/[^\x20-\x7e]/.test(key))
      throw new TypeError('Record keys must be printable ASCII (encode identifiers).');
  };
  return {
    async get(key) {
      keyCheck(key);
      const row=await db.prepare('SELECT data, etag FROM records WHERE key = ?').bind(key).first();
      return row ? {data:JSON.parse(row.data),etag:row.etag} : null;
    },
    async put(key,data,etag) {
      keyCheck(key);
      if(etag!==null&&typeof etag!=='string')throw new TypeError('An ETag or null is required');
      const json=JSON.stringify(data);
      if(json===undefined)throw new TypeError('JSON data is required');
      const next=uuid(),time=now();
      const result=etag===null
        ? await db.prepare('INSERT INTO records (key, data, etag, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO NOTHING').bind(key,json,next,time).run()
        : await db.prepare('UPDATE records SET data = ?, etag = ?, updated_at = ? WHERE key = ? AND etag = ?').bind(json,next,time,key,etag).run();
      if(!result.success)throw new Error('Database write failed');
      return result.meta.changes===1;
    },
    async list(prefix,limit) {
      if(prefix!=='')keyCheck(prefix);
      if(!Number.isSafeInteger(limit)||limit<0||limit>10000)throw new TypeError('Invalid list limit');
      // All stored keys are ASCII, so DEL bounds the literal prefix without LIKE wildcards.
      const result=await db.prepare('SELECT key FROM records WHERE key >= ? AND key < ? ORDER BY key LIMIT ?').bind(prefix,prefix+'\x7f',limit).all();
      if(!result.success)throw new Error('Database listing failed');
      return result.results.map(({key})=>({key}));
    },
    async delete(key) {
      keyCheck(key);
      const result=await db.prepare('DELETE FROM records WHERE key = ?').bind(key).run();
      if(!result.success)throw new Error('Database deletion failed');
    }
  };
}
