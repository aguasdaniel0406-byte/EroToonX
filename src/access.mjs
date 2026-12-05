// Server-side access guard for a private administrative Worker.
const decode = s => Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')), c => c.charCodeAt(0));
const parse = s => JSON.parse(new TextDecoder().decode(decode(s)));
const response = (status,message) => new Response(JSON.stringify({error:message}),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export async function identity(request, env, fetchKeys = fetch) {
  try {
    const issuer = env.ACCESS_ISSUER, audience = env.ACCESS_AUD;
    if(typeof issuer !== 'string' || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) || typeof audience !== 'string' || !audience) return null;
    const token = request.headers.get('Cf-Access-Jwt-Assertion');
    if(!token || token.length > 16384) return null;
    const parts=token.split('.');
    if(parts.length!==3 || parts.some(p=>!p || !/^[A-Za-z0-9_-]+$/.test(p))) return null;
    const [h,p,s]=parts, header=parse(h), claims=parse(p);
    if(header.alg!=='RS256' || typeof header.kid!=='string' || !header.kid) return null;
    const now=Math.floor(Date.now()/1000);
    if(claims.iss!==issuer || !Array.isArray(claims.aud) || !claims.aud.includes(audience) || !Number.isFinite(claims.exp) || claims.exp<=now || (claims.nbf!==undefined && (!Number.isFinite(claims.nbf)||claims.nbf>now)) || typeof claims.sub!=='string' || !claims.sub || typeof claims.email!=='string') return null;
    const r=await fetchKeys(issuer+'/cdn-cgi/access/certs',{redirect:'error'});
    if(!r.ok)return null;
    const {keys}=await r.json();
    if(!Array.isArray(keys))return null;
    const jwk=keys.find(k=>k.kid===header.kid && k.kty==='RSA');
    if(!jwk)return null;
    const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
    if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),new TextEncoder().encode(h+'.'+p)))return null;
    const roles=JSON.parse(env.ADMIN_ROLES||'{}');
    const email=claims.email.toLowerCase();
    if(!Object.hasOwn(roles,email)||!['owner','moderator','viewer'].includes(roles[email]))return null;
    return {email,sub:claims.sub,role:roles[email]};
  } catch {return null;}
}
export async function guard(request,env,allowedRoles,fetchKeys=fetch) {
  const user=await identity(request,env,fetchKeys);
  if(!user)return {denial:response(401,'Acceso no autorizado')};
  if(!allowedRoles.includes(user.role))return {denial:response(403,'Permisos insuficientes')};
  if(!['GET','HEAD','OPTIONS'].includes(request.method)){
    if(request.headers.get('Origin')!==new URL(request.url).origin)return {denial:response(403,'Origen no autorizado')};
  }
  return {user};
}
