const fs=require("fs");
const FILE="events.json";
let S={};try{S=JSON.parse(fs.readFileSync(FILE,"utf8"))}catch{}
const save=()=>fs.writeFileSync(FILE,JSON.stringify(S,null,1));
const num=x=>String(x||"").split("@")[0].split(":")[0].replace(/\D/g,"");
const def=()=>({on:false,welcome:true,goodbye:true,promote:true,demote:true,antipromote:false,antidemote:false,welcomeText:"",goodbyeText:""});
const cfg=c=>S[c]={...def(),...(S[c]||{})};
global.__groupEvents=async(sock,id,participants,action,author)=>{
 const e=S[id];if(!e||!e.on)return;
 const me=[num(sock.user?.id),num(sock.user?.lid)];
 const pid=p=>typeof p==="string"?p:(p.phoneNumber||p.id||p.lid||"");
 let mt=null;try{mt=await sock.groupMetadata(id)}catch{}
 const fill=(t,p)=>t.replace(/[@&]user/g,"@"+num(pid(p))).replace(/[@&]gname/g,mt?.subject||"group").replace(/[@&]gdesc/g,mt?.desc||"").replace(/[@&]count/g,String(mt?.participants?.length||0)).replace(/[@&]time/g,new Date().toLocaleString("en-NG",{timeZone:"Africa/Lagos"})).replace(/[@&](pp|ad)/g,"").trim();
 const send=async(t,p)=>{
  const jid=pid(p);let pp=null;
  if(/[@&]pp/.test(t))pp=await sock.profilePictureUrl(jid,"image").catch(()=>null);
  const body=fill(t,p);
  const ctx=/[@&]ad/.test(t)?{contextInfo:{externalAdReply:{title:mt?.subject||"chidex",body:"Group event",thumbnailUrl:pp||await sock.profilePictureUrl(id,"image").catch(()=>undefined),mediaType:1,renderLargerThumbnail:true}}}:{};
  if(pp)await sock.sendMessage(id,{image:{url:pp},caption:body,mentions:[jid],...ctx}).catch(()=>{});
  else await sock.sendMessage(id,{text:body,mentions:[jid],...ctx}).catch(()=>{});
 };
 for(const p of participants){
  const jid=pid(p);if(!jid)continue;
  if(action==="add"&&e.welcome)await send(e.welcomeText||"╭━━━々 𝚆 𝙴 𝙻 𝙲 𝙾 𝙼 𝙴 々━━━╮\n┃ ➺ *々 Welcome @user to @gname*\n┃ ➺ *々 Members: @count*\n┃ ➺ We Hope You Have A Nice Time Here!\n┗━━━━━━━━━━━━━━━━━━━ @pp",p);
  else if(action==="remove"&&e.goodbye)await send(e.goodbyeText||"╭━━━々 𝙶 𝙾 𝙾 𝙳 𝙱 𝚈 𝙴 々━━━╮\n┃ ➺ *々 @user don leave @gname*\n┃ ➺ *々 Members: @count*\n┗━━━━━━━━━━━━━━━━━━━ @pp",p);
  else if(action==="promote"||action==="demote"){
   const anti=action==="promote"?e.antipromote:e.antidemote;
   const guard=global.__evGuard||(global.__evGuard=new Map());
   if(anti&&!me.includes(num(author))&&!(guard.get(id+jid+action)>Date.now())){
    guard.set(id+jid+(action==="promote"?"demote":"promote"),Date.now()+15000);
    await sock.groupParticipantsUpdate(id,[jid],action==="promote"?"demote":"promote").catch(()=>{});
    await sock.sendMessage(id,{text:"🛡️ Anti"+action+": @"+num(jid)+" "+(action==="promote"?"demoted back":"promoted back")+".",mentions:[jid]}).catch(()=>{});
   }else if(e[action])await send(action==="promote"?"⬆️ *@user don become admin for @gname* 🎉":"⬇️ *@user don comot as admin for @gname*",p);
  }
 }
};
module.exports=(chidex)=>{
 chidex({cmd:"events",type:"group"},async m=>{
  if(!m.isGroup)return m.send("👥 Group only.");
  const mt=await m.sock.groupMetadata(m.chat).catch(()=>null);
  const isAdmin=m.isOwner||mt?.participants.some(x=>(num(x.id)===num(m.sender)||num(x.lid)===num(m.sender))&&x.admin);
  if(!isAdmin)return m.send("⛔ Admin only.");
  const e=cfg(m.chat),raw=m.args.trim(),p=raw.toLowerCase().split(/\s+/).filter(Boolean),a=p[0],b=p[1];
  const usage="*_Group Events Settings_*\n_*Usage:*_\n+events on/off\n+events clear\n+events welcome on/off\n+events goodbye on/off\n+events promote on/off\n+events demote on/off\n+events antipromote on/off\n+events antidemote on/off\n+events setwelcome text\n+events setgoodbye text\n\n*Variables:* @user @gname @gdesc @count @time @pp @ad\n\nStatus: "+(e.on?"ON ✅":"OFF ❌")+" | welcome:"+(e.welcome?"on":"off")+" goodbye:"+(e.goodbye?"on":"off")+" promote:"+(e.promote?"on":"off")+" demote:"+(e.demote?"on":"off")+" antipromote:"+(e.antipromote?"on":"off")+" antidemote:"+(e.antidemote?"on":"off");
  if(!a)return m.send(usage);
  if(a==="on"||a==="off"){e.on=a==="on";save();return m.send(e.on?"✓ Group events notifications enabled with default messages":"❌ Group events disabled")}
  if(a==="clear"){delete S[m.chat];save();return m.send("🧹 Group events settings cleared")}
  if(["welcome","goodbye","promote","demote","antipromote","antidemote"].includes(a)){
   if(b!=="on"&&b!=="off")return m.send("Use: +events "+a+" on/off");
   e[a]=b==="on";e.on=true;save();return m.send("✓ Events "+a+" "+b)}
  if(a==="setwelcome"||a==="setgoodbye"){
   const txt=raw.slice(a.length).trim();if(!txt)return m.send("Use: +events "+a+" Welcome @user to @gname @pp");
   e[a==="setwelcome"?"welcomeText":"goodbyeText"]=txt;e.on=true;save();return m.send("✓ "+a.replace("set","")+" message set:\n"+txt)}
  return m.send(usage)});
};
