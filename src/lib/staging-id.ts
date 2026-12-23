import { createHash } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import * as oidc from 'openid-client';
import { transaction } from './pg';

export const issuer = 'https://id.stg.ideaflow.page:9026/api/auth';
export const origin = 'https://idea-hunt.stg.ideaflow.page:9026';
export const callback = origin + '/api/auth/ideaflow/callback';
export const pendingCookie = '__Host-ih-oidc';
let config: Promise<oidc.Configuration> | undefined;

export function stagingEnabled() {
  return process.env.IDEA_HUNT_STAGING_ID === '1' && process.env.IDEA_HUNT_STORE === 'postgres';
}
function key() {
  const value = process.env.JWT_SECRET;
  if (!stagingEnabled() || !value || value.length < 32) throw new Error('staging session key required');
  return new TextEncoder().encode(value);
}
export function provider() {
  if (!stagingEnabled()) throw new Error('staging issuer required');
  return config ??= oidc.discovery(new URL(issuer), process.env.IDEAFLOW_CLIENT_ID!, undefined,
    oidc.ClientSecretBasic(process.env.IDEAFLOW_CLIENT_SECRET!), {timeout: 10, execute:[oidc.enableNonRepudiationChecks]})
    .catch(e=>{config=undefined;throw e;});
}
export async function startLogin(prompt?:'none'|'select_account',next='/') {
  const cfg = await provider(), verifier = oidc.randomPKCECodeVerifier(), state = oidc.randomState(), nonce = oidc.randomNonce();
  const location = oidc.buildAuthorizationUrl(cfg, {redirect_uri:callback, scope:'openid email profile',response_type:'code',
    state,nonce,...(prompt?{prompt}:{}),code_challenge:await oidc.calculatePKCECodeChallenge(verifier),code_challenge_method:'S256'});
  const pending = await new SignJWT({verifier,state,nonce,silent:prompt==='none',next}).setProtectedHeader({alg:'HS256'})
    .setIssuer(origin).setAudience(callback).setExpirationTime('5m').sign(key());
  return {location,pending};
}
export async function completeLogin(url: URL, cookie: string) {
  const {payload} = await jwtVerify(cookie,key(),{algorithms:['HS256'],issuer:origin,audience:callback});
  if(typeof payload.verifier!=='string'||typeof payload.state!=='string'||typeof payload.nonce!=='string')throw Error('invalid transaction');
  const next=typeof payload.next==='string'?payload.next:'/';
  if(payload.silent && url.searchParams.get('state')===payload.state && ['login_required','interaction_required','consent_required','account_selection_required'].includes(url.searchParams.get('error')||''))return {guest:true as const,next};
  const token=await oidc.authorizationCodeGrant(await provider(),url,{pkceCodeVerifier:payload.verifier,expectedState:payload.state,
    expectedNonce:payload.nonce,idTokenExpected:true});
  const claims=token.claims();
  if(!claims || claims.iss!==issuer || !claims.sub || !claims.email_verified || typeof claims.email!=='string')throw Error('verified account required');
  const sub=claims.sub,email=claims.email;
  const user=await transaction(async c=>{
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[issuer+' '+sub]);
    const current=await c.query('SELECT u.id,u.username FROM staging_subjects s JOIN users u ON u.id=s.user_id WHERE s.issuer=$1 AND s.subject=$2',[issuer,sub]);
    if(current.rowCount)return current.rows[0] as {id:number;username:string};
    const username='staging-'+createHash('sha256').update(issuer+' '+sub).digest('hex').slice(0,20);
    // A collision with an imported email stays unlinked.
    const user=await c.query('INSERT INTO users(username,email,password_hash) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,username',[username,email,'!oidc-only']);
    if(!user.rowCount)throw Error('existing account requires reviewed binding');
    await c.query('INSERT INTO staging_subjects VALUES($1,$2,$3)',[issuer,sub,user.rows[0].id]);
    return user.rows[0] as {id:number;username:string};
  });
  return {guest:false as const,next,user,receipt:token.ideaflow_session_receipt,hint:token.id_token};
}
