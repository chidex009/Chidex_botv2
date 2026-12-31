const fs=require("fs");
const FILE="data/match-alerts.json";
const LEAGUES={"premier league":"eng.1","epl":"eng.1","la liga":"esp.1","serie a":"ita.1","bundesliga":"ger.1","ligue 1":"fra.1","champions league":"uefa.champions","ucl":"uefa.champions","europa league":"uefa.europa","conference league":"uefa.europa.conf","fa cup":"eng.fa","carabao cup":"eng.league_cup","efl championship":"eng.2","championship":"eng.2","eredivisie":"ned.1","primeira liga":"por.1","super lig":"tur.1","saudi pro league":"ksa.1","mls":"usa.1","world cup":"fifa.world","afcon":"caf.nations","nations league":"uefa.nations","copa america":"conmebol.america","libertadores":"conmebol.libertadores","npfl":"nga.1","scottish premiership":"sco.1","a-league":"aus.1"};
let DB={alerts:[],pending:{}};try{DB=JSON.parse(fs.readFileSync(FILE))}catch(e){}
const save=()=>{try{fs.writeFileSync(FILE,JSON.stringify(DB,null,1))}catch(e){}};
let SOCK=null;const cache={};
const norm=s=>String(s||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const dstr=off=>{const d=new Date(Date.now()+off*864e5);return d.toISOString().slice(0,10).replace(/-/g,"")};
async function board(code,off){const k=code+dstr(off);if(cache[k]&&Date.now()-cache[k].t<3e4)return cache[k].v;
 const r=await fetch(`https://site.web.api.espn.com/apis/site/v2/sports/soccer/${code}/scoreboard?dates=${dstr(off)}&limit=1000`,{headers:{"user-agent":"Mozilla/5.0"}});
 if(!r.ok)throw new Error("ESPN "+r.status);const j=await r.json();const v=(j.events||[]).map(e=>({...e,_league:code}));cache[k]={t:Date.now(),v};return v}
async function scan(code,days){let out=[];for(const o of days){try{out.push(...await board(code,o))}catch(e){}}return out}
const teams=e=>{const c=e.competitions[0].competitors;const h=c.find(x=>x.homeAway==="home")||c[0],a=c.find(x=>x.homeAway==="away")||c[1];return[h,a]};
const nameHit=(e,q)=>teams(e).some(t=>{const n=norm(t.team.displayName),s=norm(t.team.shortDisplayName);return n.includes(q)||q.includes(n)||s===q||n.split(" ").includes(q)});
function fmt(e){const[h,a]=teams(e),st=e.status.type;let when="";
 if(st.state==="pre")when="🕐 "+new Date(e.date).toLocaleString("en-NG",{timeZone:"Africa/Lagos",weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
 else if(st.state==="in")when="🔴 LIVE "+(e.status.displayClock||st.shortDetail);
 else when="✅ "+st.shortDetail;
 const sc=st.state==="pre"?"vs":`${h.score??0} - ${a.score??0}`;
 return `⚽ *${h.team.displayName} ${sc} ${a.team.displayName}*\n${when}${e.venue?.fullName?"\n🏟️ "+e.venue.fullName:""}`}
function evList(e){const d=e.competitions[0].details||[];const[h,a]=teams(e);const tn=id=>String(h.team.id)===String(id)?h.team.shortDisplayName:a.team.shortDisplayName;
 const lines=d.filter(x=>x.scoringPlay||x.yellowCard||x.redCard).map(x=>`${x.scoringPlay?"⚽":x.redCard?"🟥":"🟨"} ${x.clock?.displayValue||""} ${x.athletesInvolved?.[0]?.displayName||""} (${tn(x.team?.id)})${x.ownGoal?" OG":""}${x.penaltyKick&&x.scoringPlay?" pen":""}`);
 return lines.length?"\n\n"+lines.join("\n"):"\n\nNo goals/cards yet."}
const matchAlert=(al,e)=>al.kind==="team"?nameHit(e,norm(al.value)):al.kind==="vs"?(nameHit(e,norm(al.value[0]))&&nameHit(e,norm(al.value[1]))):true;
async function alertEvents(al){if(al.kind==="league"){const code=LEAGUES[norm(al.value)];if(!code)return[];return scan(code,[-1,0])}
 return (await scan("all",[-1,0])).filter(e=>matchAlert(al,e))}
async function deliver(al,text){if(!SOCK)return;let chats=[al.chat];
 if(al.dest==="all-gc"){try{chats=Object.keys(await SOCK.groupFetchAllParticipating())}catch(e){}}
 else if(al.dest)chats=[al.dest];
 for(const c of chats){try{await SOCK.sendMessage(c,{text})}catch(e){}}}
async function poll(){if(!SOCK||!DB.alerts.length)return;
 for(const al of [...DB.alerts]){if(!al.active||al.muted)continue;let evs=[];try{evs=await alertEvents(al)}catch(e){continue}
  al.seen=al.seen||{};
  for(const e of evs){const st=e.status.type,[h,a]=teams(e),score=`${h.score}-${a.score}`,det=(e.competitions[0].details||[]).length;
   const prev=al.seen[e.id];
   if(!prev){al.seen[e.id]={state:st.state,period:e.status.period,name:st.name,score,det};
    if(al.kind==="vs"&&st.state==="post"){DB.alerts=DB.alerts.filter(x=>x!==al)}continue}
   let msgs=[];
   if(prev.state==="pre"&&st.state==="in")msgs.push("🟢 *KICKOFF*\n"+fmt(e));
   if(prev.period===1&&e.status.period===2&&st.state==="in"&&st.name!=="STATUS_HALFTIME")msgs.push("🟢 *SECOND HALF*\n"+fmt(e));
   if(prev.name!=="STATUS_HALFTIME"&&st.name==="STATUS_HALFTIME")msgs.push("⏸️ *HALF-TIME*\n"+fmt(e)+evList(e));
   if(det>prev.det){const nd=(e.competitions[0].details||[]).slice(prev.det).filter(x=>x.scoringPlay||x.redCard||x.yellowCard);
    for(const x of nd)msgs.push(`${x.scoringPlay?"⚽ *GOAL!*":x.redCard?"🟥 *RED CARD*":"🟨 *Yellow card*"}\n${fmt(e)}\n${x.clock?.displayValue||""} ${x.athletesInvolved?.[0]?.displayName||""}`)}
   if(prev.state!=="post"&&st.state==="post"){msgs.push("🏁 *FULL-TIME*\n"+fmt(e)+evList(e));
    if(al.kind==="vs")DB.alerts=DB.alerts.filter(x=>x!==al)}
   al.seen[e.id]={state:st.state,period:e.status.period,name:st.name,score,det};
   for(const t of msgs)await deliver(al,t)}}
 save()}
setInterval(()=>poll().catch(e=>console.log("MATCH POLL",e.message)),6e4);
const USAGE=`⚽ *Match Usage:*\n+match <team/country>\n+match <team1> vs <team2>\n+match <team1> vs <team2> --events\n+match -alert (see alert options)`;
const ALERT_USAGE=`🔔 *Alert Usage:*\n+match -alert team <team name>\n+match -alert league <league name>\n+match -alert <team1> vs <team2>\n+match -alert confirm\n+match -alert list\n+match -alert stop <id>\n+match -alert mute <id>\n+match -alert unmute <id>\n\nSend to a specific number instead of this chat:\n+match -alert team Arsenal to 2348012345678\n\nSend to every group the bot is in:\n+match -alert all-gc league Premier League\n\nAlerts fire on kickoff, second-half start, goals, half-time, and full-time. Cards and goal scorers are included where ESPN has the fixture. Match-specific alerts stop automatically once the match ends.`;
module.exports=(chidex,helpers)=>{
 chidex({cmd:"match",type:"plugin",desc:"Live scores + match alerts"},async(m)=>{
  SOCK=m.sock;
  let q=(Array.isArray(m.args)?m.args.join(" "):String(m.args||"")).trim();
  const owner=m.isOwner||m.msg?.key?.fromMe;
  try{
   if(!q)return m.reply(USAGE);
   if(/^-alert\b/i.test(q)){
    let rest=q.replace(/^-alert\s*/i,"").trim();
    if(!rest)return m.reply(ALERT_USAGE);
    const low=rest.toLowerCase();
    if(low==="confirm"){const p=DB.pending[m.sender];if(!p)return m.reply("No pending alert. Create one first.");
     p.active=true;p.id=Date.now().toString(36).slice(-5);DB.alerts.push(p);delete DB.pending[m.sender];save();
     poll().catch(()=>{});
     return m.reply(`✅ Alert *${p.id}* active: ${p.kind} ${Array.isArray(p.value)?p.value.join(" vs "):p.value}${p.dest==="all-gc"?" → all groups":p.dest?" → "+p.dest.split("@")[0]:""}`)}
    if(low==="list"){const mine=DB.alerts.filter(a=>a.by===m.sender);
     return m.reply(mine.length?"🔔 *Your alerts:*\n"+mine.map(a=>`• *${a.id}* ${a.kind} ${Array.isArray(a.value)?a.value.join(" vs "):a.value}${a.muted?" 🔇":""}${a.dest==="all-gc"?" (all-gc)":a.dest?" (→"+a.dest.split("@")[0]+")":""}`).join("\n"):"No alerts yet.")}
    const ctl=low.match(/^(stop|mute|unmute)\s+(\S+)$/);
    if(ctl){const al=DB.alerts.find(a=>a.id===ctl[2]&&(a.by===m.sender||owner));
     if(!al)return m.reply("Alert not found (check +match -alert list).");
     if(ctl[1]==="stop")DB.alerts=DB.alerts.filter(a=>a!==al);else al.muted=ctl[1]==="mute";save();
     return m.reply(`✅ Alert ${al.id} ${ctl[1]==="stop"?"stopped":ctl[1]+"d"}.`)}
    let dest=null;
    if(/^all-gc\s+/i.test(rest)){if(!owner)return m.reply("❌ all-gc na owner only.");dest="all-gc";rest=rest.replace(/^all-gc\s+/i,"")}
    const to=rest.match(/\s+to\s+(\+?\d{7,15})$/i);
    if(to){if(!owner)return m.reply("❌ Sending to a number na owner only.");dest=to[1].replace(/\D/g,"")+"@s.whatsapp.net";rest=rest.slice(0,to.index).trim()}
    let kind,value;
    if(/^team\s+/i.test(rest)){kind="team";value=rest.replace(/^team\s+/i,"").trim()}
    else if(/^league\s+/i.test(rest)){kind="league";value=rest.replace(/^league\s+/i,"").trim();
     if(!LEAGUES[norm(value)])return m.reply("❌ League no dey my list yet. Supported: "+Object.keys(LEAGUES).filter((v,i,a)=>a.indexOf(v)===i).join(", "))}
    else if(/\s+vs\.?\s+/i.test(rest)){kind="vs";value=rest.split(/\s+vs\.?\s+/i).map(s=>s.trim())}
    else return m.reply(ALERT_USAGE);
    DB.pending[m.sender]={kind,value,chat:m.chat,by:m.sender,dest,active:false,muted:false,seen:{}};save();
    return m.reply(`🔔 Pending alert: *${kind} ${Array.isArray(value)?value.join(" vs "):value}*${dest==="all-gc"?" → all groups":dest?" → "+dest.split("@")[0]:""}\nSend *+match -alert confirm* to activate.`);
   }
   const wantEvents=/--events/i.test(q);q=q.replace(/--events/i,"").trim();
   let evs;
   if(/\s+vs\.?\s+/i.test(q)){const[a,b]=q.split(/\s+vs\.?\s+/i).map(s=>norm(s));
    evs=(await scan("all",[-2,-1,0,1,2,3,4,5,6,7])).filter(e=>nameHit(e,a)&&nameHit(e,b))}
   else{const t=norm(q);evs=(await scan("all",[-2,-1,0,1,2,3,4,5,6,7])).filter(e=>nameHit(e,t))}
   if(!evs.length)return m.reply(`❌ No match found for *${q}* (last 2 / next 7 days). Check spelling.`);
   evs.sort((x,y)=>Math.abs(Date.now()-new Date(x.date))-Math.abs(Date.now()-new Date(y.date)));
   const e=evs[0];
   return m.reply(fmt(e)+(wantEvents||e.status.type.state!=="pre"?evList(e):""));
  }catch(err){console.log("MATCH ERR",err);return m.reply("❌ "+err.message)}
 });
};
