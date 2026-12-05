import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import {guard} from '../src/access.mjs';
if(!globalThis.crypto)globalThis.crypto=webcrypto;
const key=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk=await crypto.subtle.exportKey('jwk',key.publicKey);jwk.kid='test-key';
const env={ACCESS_ISSUER:'https://test.cloudflareaccess.com',ACCESS_AUD:'app',ADMIN_ROLES:JSON.stringify({'owner@example.com':'owner','mod@example.com':'moderator'})};
const keys=async()=>Response.json({keys:[jwk]});
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
async function token(overrides={}){const h=enc({alg:'RS256',kid:'test-key'}),p=enc({iss:env.ACCESS_ISSUER,aud:['app'],exp:Math.floor(Date.now()/1000)+300,sub:'test-user',email:'owner@example.com',...overrides});const s=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key.privateKey,new TextEncoder().encode(h+'.'+p));return h+'.'+p+'.'+Buffer.from(s).toString('base64url');}
function req(t,opts={}){return new Request('https://admin.example.com/private',{...opts,headers:{...(opts.headers||{}),...(t?{'Cf-Access-Jwt-Assertion':t}:{})}});}
for(const [name,overrides] of [['expired',{exp:1}],['wrong audience',{aud:['other']}],['wrong issuer',{iss:'https://other.cloudflareaccess.com'}],['unlisted email',{email:'unknown@example.com'}],['not yet valid',{nbf:Math.floor(Date.now()/1000)+600}]])test(name,async()=>assert.equal((await guard(req(await token(overrides)),env,['owner'],keys)).denial.status,401));
test('anonymous',async()=>assert.equal((await guard(req(),env,['owner'],keys)).denial.status,401));
test('valid owner',async()=>assert.equal((await guard(req(await token()),env,['owner'],keys)).user.role,'owner'));
test('moderator cannot act as owner',async()=>assert.equal((await guard(req(await token({email:'mod@example.com'})),env,['owner'],keys)).denial.status,403));
test('invalid signature',async()=>{let t=await token();let a=t.split('.');a[2]=(a[2][0]==='A'?'B':'A')+a[2].slice(1);assert.equal((await guard(req(a.join('.')),env,['owner'],keys)).denial.status,401)});
test('cross-origin write',async()=>assert.equal((await guard(req(await token(),{method:'POST',headers:{Origin:'https://evil.example'}}),env,['owner'],keys)).denial.status,403));
test('same-origin write',async()=>assert.equal((await guard(req(await token(),{method:'POST',headers:{Origin:'https://admin.example.com'}}),env,['owner'],keys)).user.role,'owner'));
test('key service unavailable',async()=>assert.equal((await guard(req(await token()),env,['owner'],async()=>new Response('',{status:503}))).denial.status,401));
