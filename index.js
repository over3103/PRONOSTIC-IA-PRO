const BASE="https://v3.football.api-sports.io";
const ROUTES={fixtures:"fixtures","team-statistics":"teams/statistics",standings:"standings",leagues:"leagues",injuries:"injuries",headtohead:"fixtures/headtohead"};
const headersFor=(origin,env)=>({ "Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Accept, Content-Type","Vary":"Origin"});
const reply=(body,status,h)=>new Response(JSON.stringify(body),{status,headers:{...h,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export default {async fetch(req,env){
 const origin=req.headers.get("Origin")||"", allowed=(env.ALLOWED_ORIGIN||"").split(",").map(x=>x.trim()).filter(Boolean), h=headersFor(allowed.includes(origin)?origin:"null",env);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:h});
 if(req.method!=="GET")return reply({error:"Méthode non autorisée."},405,h);
 if(!allowed.includes(origin))return reply({error:"Origine non autorisée."},403,h);
 const u=new URL(req.url);if(u.pathname==="/api/health")return reply({service:"PRONOSTIC IA PRO API",time:new Date().toISOString()},200,h);
 if(!u.pathname.startsWith("/api/"))return reply({error:"Route inconnue."},404,h);
 if(!env.API_FOOTBALL_KEY)return reply({error:"Secret API_FOOTBALL_KEY absent."},503,h);
 const route=u.pathname.slice(5),endpoint=ROUTES[route];if(!endpoint)return reply({error:"Endpoint non autorisé."},404,h);
 const p=new URLSearchParams();for(const [k,v] of u.searchParams){if(!/^[a-zA-Z0-9_-]{1,30}$/.test(k)||v.length>120)return reply({error:"Paramètre invalide."},400,h);p.set(k,v)}
 const required={fixtures:[], "team-statistics":["league","season","team"],standings:["league","season"],leagues:[],injuries:[],headtohead:["h2h"]}[route];
 if(required.some(k=>!p.has(k))||(route==="fixtures"&&!["date","live","id"].some(k=>p.has(k)))||(route==="leagues"&&!["search","id"].some(k=>p.has(k)))||(route==="injuries"&&!["fixture","team"].some(k=>p.has(k))))return reply({error:"Paramètres requis manquants."},400,h);
 const upstream=await fetch(`${BASE}/${endpoint}?${p}`,{headers:{"x-apisports-key":env.API_FOOTBALL_KEY,"Accept":"application/json"}});
 const data=await upstream.json().catch(()=>null);if(!upstream.ok)return reply({error:`API-Football HTTP ${upstream.status}`,details:data?.errors||null},502,h);
 if(data?.errors&&Object.keys(data.errors).length)return reply({error:"Erreur API-Football.",details:data.errors},502,h);
 return reply({response:data?.response||[],results:data?.results??null,paging:data?.paging??null},200,h);
}};
