import { guard } from './access.mjs';
const reply = (status, data) => Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const ADMIN='/admin1043130208';
function protectedPath(path){return path===ADMIN||path===ADMIN+'/'||path==='/api/admin/stats';}
async function asset(req,env,path,privateAsset=false){
 const url=new URL(req.url);url.pathname=path;url.search='';
 const source=await env.ASSETS.fetch(new Request(url,{method:req.method}));
 const headers=new Headers(source.headers);
 headers.set('Cache-Control','no-store');headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','no-referrer');headers.set('X-Frame-Options','DENY');headers.set('X-Robots-Tag','noindex, nofollow');
 // The retained prototypes use inline JS/CSS. No external scripts or network connections are needed.
 headers.set('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
 return new Response(source.body,{status:source.status,headers});
}
export async function handle(req,env,check=guard){
 const path=new URL(req.url).pathname;
 if(!['GET','HEAD'].includes(req.method))return reply(405,{error:'Entorno de prueba: sin operaciones remotas de escritura'});
 if(protectedPath(path)){
  const {denial,user}=await check(req,env,['owner']);if(denial)return denial;
  if(path==='/api/admin/stats')return reply(200,{ok:true,environment:'staging',role:user.role,databaseConnected:false});
  return asset(req,env,'/panel.html',true);
 }
 if(path==='/'||path==='/index.html')return asset(req,env,'/index.html');
 return reply(404,{error:'Ruta no disponible'});
}
export default {fetch(req,env){return handle(req,env)}};
