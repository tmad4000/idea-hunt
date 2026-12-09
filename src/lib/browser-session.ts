import {createHash, randomBytes} from 'node:crypto';
import {CompactEncrypt, compactDecrypt} from 'jose';
import {postgres} from './pg';
import {issuer, provider} from './staging-id';

const digest=(label:string,value:string)=>createHash('sha256').update(label).update(value).digest();
const index=(key:string)=>digest('Idea Hunt session:',key).toString('hex');
export const marker=(key:string)=>digest('Idea Hunt logout:',key).toString('base64url');
export const opaque=(value:unknown): value is string=>typeof value==='string' && /^[a-zA-Z0-9_-]{43}$/.test(value);
export async function bind(userId:number,receipt:string,hint:string) {
  const key=randomBytes(32).toString('base64url');
  const encrypted=await new CompactEncrypt(new TextEncoder().encode(JSON.stringify({receipt,hint})))
    .setProtectedHeader({alg:'dir',enc:'A256GCM'}).encrypt(digest('Idea Hunt binding:',key));
  await postgres().query("INSERT INTO browser_sessions(hash,user_id,binding,expires_at) VALUES($1,$2,$3,now()+interval '7 days')",[index(key),userId,encrypted]);
  return key;
}
export async function forget(key:string) { await postgres().query('DELETE FROM browser_sessions WHERE hash=$1',[index(key)]); }
export async function binding(key:string) {
  const {rows}=await postgres().query('SELECT u.id,u.username,s.binding FROM browser_sessions s JOIN users u ON u.id=s.user_id WHERE s.hash=$1 AND s.expires_at>now()',[index(key)]);
  if(!rows.length)return null;
  const {plaintext}=await compactDecrypt(rows[0].binding,digest('Idea Hunt binding:',key),{keyManagementAlgorithms:['dir'],contentEncryptionAlgorithms:['A256GCM']});
  const {receipt,hint}=JSON.parse(new TextDecoder().decode(plaintext));
  if(!opaque(receipt)||typeof hint!=='string')throw Error('Invalid session binding');
  return {receipt,hint,userId:Number(rows[0].id),username:String(rows[0].username)};
}
export async function active(receipt:string) {
  const result=await fetch(issuer+'/oauth2/session-status',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(3500),
    headers:{'content-type':'application/json'},body:JSON.stringify({client_id:process.env.IDEAFLOW_CLIENT_ID,receipt})});
  if(!result.ok)throw Error('Identity provider unavailable');
  const {active}=await result.json();if(typeof active!=='boolean')throw Error('Bad identity response');return active;
}
export async function end(receipt:string,hint:string) {
  const endpoint=(await provider()).serverMetadata().end_session_endpoint;
  if(!endpoint||new URL(endpoint).origin!==new URL(issuer).origin)throw Error('Invalid end session endpoint');
  const url=new URL(endpoint);url.searchParams.set('client_id',process.env.IDEAFLOW_CLIENT_ID!);url.searchParams.set('id_token_hint',hint);
  const res=await fetch(url,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(5000)});await res.body?.cancel();
  if(!res.ok||await active(receipt))throw Error('Sign-out could not be confirmed');
}
