import assert from 'node:assert/strict';
import {generateKeyPairSync,randomBytes,createHash,sign} from 'node:crypto';
import {encodeCBOR} from '@levischuck/tiny-cbor';
import {registrationService} from '../server/registration.mjs';
const data=new Map();let revision=0;
const store={async get(k){return structuredClone(data.get(k)||null);},async put(k,d,e){if((data.get(k)?.etag??null)!==e)return false;data.set(k,{data:structuredClone(d),etag:String(++revision)});return true;}};
const origin='https://game.test',auth=registrationService({store,origin}),hash=b=>createHash('sha256').update(b).digest();
const call=async(path,b={},user=null)=>auth.route(new Request(origin+'/api/auth/'+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(b)}),user,'crypto-test');
const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),jwk=publicKey.export({format:'jwk'}),id=randomBytes(32),id64=id.toString('base64url');
const cose=encodeCBOR(new Map([[1,2],[3,-7],[-1,1],[-2,Buffer.from(jwk.x,'base64url')],[-3,Buffer.from(jwk.y,'base64url')]]));
function registrationResponse(options){
 const len=Buffer.alloc(2);len.writeUInt16BE(id.length);const authData=Buffer.concat([hash('game.test'),Buffer.from([0x45]),Buffer.alloc(4),Buffer.alloc(16),len,id,cose]);
 const client=Buffer.from(JSON.stringify({type:'webauthn.create',origin,challenge:options.challenge}));
 return {id:id64,rawId:id64,type:'public-key',clientExtensionResults:{},response:{clientDataJSON:client.toString('base64url'),attestationObject:Buffer.from(encodeCBOR(new Map([['fmt','none'],['attStmt',new Map()],['authData',authData]]))).toString('base64url'),transports:['internal']}};
}
const initial=(await call('register/options',{username:'CryptoRunner'})).body;
assert.equal(initial.options.rp.id,'game.test');assert.equal(initial.options.authenticatorSelection.userVerification,'required');
const created=await call('register/verify',{attempt:initial.attempt,response:registrationResponse(initial.options)});
const user=await auth.resolve(new Request(origin,{headers:{cookie:created.headers['Set-Cookie'].split(';')[0]}}));assert.ok(user);
async function login({badSignature=false,badOrigin=false,uv=true}={}){
 const options=(await call('login/options')).body,counter=Buffer.alloc(4);counter.writeUInt32BE(1);
 const authData=Buffer.concat([hash('game.test'),Buffer.from([uv?5:1]),counter]),client=Buffer.from(JSON.stringify({type:'webauthn.get',origin:badOrigin?'https://evil.test':origin,challenge:options.options.challenge}));
 const signature=sign('sha256',Buffer.concat([authData,hash(client)]),privateKey);if(badSignature)signature[signature.length-1]^=1;
 return call('login/verify',{attempt:options.attempt,response:{id:id64,rawId:id64,type:'public-key',clientExtensionResults:{},response:{clientDataJSON:client.toString('base64url'),authenticatorData:authData.toString('base64url'),signature:signature.toString('base64url')}}});
}
await assert.rejects(()=>login({badSignature:true}),e=>e.code==='PASSKEY');
await assert.rejects(()=>login({badOrigin:true}),e=>e.code==='PASSKEY');
await assert.rejects(()=>login({uv:false}),e=>e.code==='PASSKEY');
assert.equal((await login()).body.signedIn,true);
assert.equal((await auth.leaderboard(new URL(origin+'/api/leaderboard'),user)).totalPlayers,1);
console.log('PASS: real ES256/CBOR registration and signed authentication through SimpleWebAuthn; bad signature, wrong origin and missing user verification rejected. Uses a software test authenticator, not a physical phone.');
