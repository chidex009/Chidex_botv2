const fs=require("fs");
const {downloadMediaMessage}=require("@whiskeysockets/baileys");
const FILE="group-settings.json";
let S={};try{S=JSON.parse(fs.readFileSync(FILE,"utf8"))}catch{}
const save=()=>fs.writeFileSync(FILE,JSON.stringify(S,null,1));
const gs=c=>S[c]||(S[c]={});
const num=x=>String(x||"").replace(/\D/g,"");
const spam=new Map();
function target(m){
 const ctx=m.msg.message?.extendedTextMessage?.contextInfo;
 if(ctx?.mentionedJid?.length)return ctx.mentionedJid;
 if(ctx?.participant)return[ctx.participant];
 const n=num(m.args);return n.length>=7?[n+"@s.whatsapp.net"]:[];
}
async function meta(m){return m.sock.groupMetadata(m.chat)}
async function isAdmin(m,meta){if(m.isOwner)return true;const p=meta.participants.find(x=>num(x.id)===num(m.sender)||num(x.lid)===num(m.sender));return!!p?.admin}
async function botAdmin(m,meta){const me=num(m.sock.user?.id),lid=num(m.sock.user?.lid);const p=meta.participants.find(x=>[num(x.id),num(x.lid)].includes(me)||[num(x.id),num(x.lid)].includes(lid));return!!p?.admin}
global.__groupGuard=async(sock,msg,chat,sender,body)=>{
 if(!chat.endsWith("@g.us")||msg.key.fromMe)return;
 const s=S[chat];if(!s)return;
 const del=()=>sock.sendMessage(chat,{delete:msg.key}).catch(()=>{});
 const kick=()=>sock.groupParticipantsUpdate(chat,[sender],"remove").catch(()=>{});
 if(msg.message?.groupStatusMentionMessage&&s.antigcstatus)return del();
 if(s.antitag&&(msg.message?.extendedTextMessage?.contextInfo?.mentionedJid?.length||0)>5)return del();
 const punish=async(kind)=>{
   await del();
   const mode=s[kind+"Mode"]||"delete";
   if(mode==="kick"){await sock.sendMessage(chat,{text:"🚫 @"+num(sender)+" kicked ("+kind+").",mentions:[sender]}).catch(()=>{});await kick()}
   else if(mode==="warn"){s.warns=s.warns||{};const lim=s[kind+"Warn"]||3,n=(s.warns[sender]=(s.warns[sender]||0)+1);save();
    await sock.sendMessage(chat,{text:"⚠️ @"+num(sender)+" warning "+n+"/"+lim+" ("+kind+")",mentions:[sender]}).catch(()=>{});
    if(n>=lim){s.warns[sender]=0;save();await kick()}}
 };
 if(s.antilink&&/(https?:\/\/|chat\.whatsapp\.com|wa\.me\/)/i.test(body||"")&&!(s.allowLinks||[]).some(u=>(body||"").toLowerCase().includes(u))){await punish("antilink");return}
 if(s.antiword?.length&&body&&s.antiword.some(w=>body.toLowerCase().includes(w)))return del();
 if(s.antispam){const lim=s.spamLimit||[5,10],k=chat+sender,now=Date.now(),a=(spam.get(k)||[]).filter(t=>now-t<lim[1]*1000);a.push(now);spam.set(k,a);
  if(a.length>lim[0]){spam.set(k,[]);await punish("antispam")}}
};
global.__groupEvents=async(sock,id,participants,action)=>{
 if(!S[id]?.events)return;
 for(const p of participants)await sock.sendMessage(id,{text:action==="add"?"👋 Welcome @"+num(p):"👋 @"+num(p)+" don leave.",mentions:[p]}).catch(()=>{});
};
module.exports=(chidex)=>{
 const reg=(cmd,fn,opts={})=>chidex({cmd,type:"group",...opts},async m=>{
  try{
   if(opts.group!==false&&!m.isGroup)return m.send("👥 Group only.");
   let mt=null;
   if(m.isGroup){mt=await meta(m);if(opts.admin!==false&&!(await isAdmin(m,mt)))return m.send("⛔ Admin only.");}
   await fn(m,mt);
  }catch(e){await m.send("❌ "+e.message)}
 });
 const part=(action,label)=>async(m,mt)=>{
  const t=target(m);if(!t.length)return m.send("Tag/reply person or give number.");
  if(!(await botAdmin(m,mt)))return m.send("⛔ Make bot admin first.");
  await m.sock.groupParticipantsUpdate(m.chat,t,action);
  await m.send(label+" "+t.map(x=>"@"+num(x)).join(" "),);
 };
 reg("add",part("add","✅ Added"));
 reg("kick",part("remove","✅ Kicked"));
 reg("tkick",part("remove","✅ Kicked"));
 reg("kickr",part("remove","✅ Kicked"));
 reg("promote",part("promote","✅ Promoted"));
 reg("demote",part("demote","✅ Demoted"));
 reg("gname",async m=>{if(!m.args)return m.send("Use +gname New Name");await m.sock.groupUpdateSubject(m.chat,m.args);await m.send("✅ Group name updated.")});
 reg("gdesc",async m=>{await m.sock.groupUpdateDescription(m.chat,m.args||"");await m.send("✅ Group description updated.")});
 reg("gpp",async m=>{
  const ctx=m.msg.message?.extendedTextMessage?.contextInfo;
  const raw=ctx?.quotedMessage||m.msg.message;
  if(!raw?.imageMessage)return m.send("Reply image with +gpp");
  const buf=await downloadMediaMessage({key:{remoteJid:m.chat,id:ctx?.stanzaId||m.msg.key.id,participant:ctx?.participant},message:raw},"buffer",{});
  await m.sock.updateProfilePicture(m.chat,buf);await m.send("✅ Group picture updated.")});
 reg("mute",async m=>{await m.sock.groupSettingUpdate(m.chat,"announcement");await m.send("🔇 Group muted, only admins fit talk.")});
 reg("unmute",async m=>{await m.sock.groupSettingUpdate(m.chat,"not_announcement");await m.send("🔊 Group unmuted.")});
 reg("lock",async m=>{
  const t=m.args.trim().match(/^(\d+)\s*(s|sec|seconds|m|min|minutes)?$/i);
  if(t){const secs=parseInt(t[1])*((t[2]||"s").startsWith("m")?60:1);
   await m.sock.groupSettingUpdate(m.chat,"announcement");
   await m.send("🔒 Group locked for "+secs+" seconds.");
   setTimeout(async()=>{await m.sock.groupSettingUpdate(m.chat,"not_announcement").catch(()=>{});
    await m.sock.sendMessage(m.chat,{text:"🔓 Group unlocked."}).catch(()=>{})},secs*1000);
   return}
  await m.sock.groupSettingUpdate(m.chat,"locked");await m.send("🔒 Group info locked, only admins fit edit. Use +lock 10 to lock chat 10 seconds.")});
 reg("unlock",async m=>{await m.sock.groupSettingUpdate(m.chat,"unlocked");await m.send("🔓 Group info unlocked.")});
 reg("invite",async m=>{const c=await m.sock.groupInviteCode(m.chat);await m.send("🔗 https://chat.whatsapp.com/"+c)},{admin:false});
 reg("revoke|reset",async m=>{const c=await m.sock.groupRevokeInvite(m.chat);await m.send("♻️ Invite reset:\nhttps://chat.whatsapp.com/"+c)});
 reg("tagall|all",async(m,mt)=>{
  const ids=mt.participants.map(p=>p.id);
  await m.sock.sendMessage(m.chat,{text:"📢 "+(m.args||"Tag all")+"\n"+ids.map(x=>"@"+num(x)).join(" "),mentions:ids},{quoted:m.msg})});
 reg("tag",async m=>{const t=target(m);if(!t.length)return m.send("Tag/reply person: +tag @person message");await m.sock.sendMessage(m.chat,{text:t.map(x=>"@"+num(x)).join(" ")+" "+m.args.replace(/@\d+/g,"").trim(),mentions:t})});
 reg("creategc",async m=>{const t=target(m);const g=await m.sock.groupCreate(m.args.replace(/\d{7,}/g,"").trim()||"Chidex Group",t);await m.send("✅ Group created: "+g.id)},{group:false,admin:false});
 const toggle=(name,key,label)=>reg(name,async m=>{
  const a=m.args.trim().toLowerCase(),s=gs(m.chat);
  if(a==="on"||a==="off"){s[key]=a==="on";save();return m.send(label+" "+(s[key]?"ON ✅":"OFF ❌"))}
  return m.send(label+": "+(s[key]?"ON":"OFF")+"\nUse +"+name+" on/off")});

 const antiCfg=(name,label,extra)=>reg(name,async m=>{
  const s=gs(m.chat),p=m.args.trim().toLowerCase().split(/\s+/).filter(Boolean),a=p[0];
  const menu=()=>m.send("┌─────────❖\n│▸ "+label+" CONFIG\n└─────────❖\n+"+name+" kick\n+"+name+" delete\n+"+name+" warn 4"+(extra||"")+"\n+"+name+" status\n+"+name+" off\n\nuse +reset to reset warn");
  if(!a)return menu();
  if(a==="off"){s[name]=false;save();return m.send(label+" OFF ❌")}
  if(a==="status")return m.send(label+": "+(s[name]?"ON ✅":"OFF ❌")+"\nMode: "+(s[name+"Mode"]||"delete")+"\nWarn limit: "+(s[name+"Warn"]||3)+(name==="antilink"?"\nAllowed: "+((s.allowLinks||[]).join(", ")||"none"):"\nLimit: "+((s.spamLimit||[5,10]).join(" msgs / "))+"s"));
  if(["kick","delete"].includes(a)){s[name]=true;s[name+"Mode"]=a;save();return m.send(label+" ON, mode: "+a+" ✅")}
  if(a==="warn"){s[name]=true;s[name+"Mode"]="warn";s[name+"Warn"]=parseInt(p[1])||3;save();return m.send(label+" ON, warn limit "+s[name+"Warn"]+" ✅")}
  if(name==="antilink"&&a==="allow"&&p[1]){s.allowLinks=s.allowLinks||[];s.allowLinks.push(p[1]);save();return m.send("✅ Allowed: "+p[1])}
  if(name==="antilink"&&a==="unallow"&&p[1]){s.allowLinks=(s.allowLinks||[]).filter(u=>u!==p[1]);save();return m.send("✅ Removed: "+p[1])}
  if(name==="antilink"&&a==="listallow")return m.send("✅ Allowed links:\n"+((s.allowLinks||[]).map(u=>"• "+u).join("\n")||"none"));
  if(name==="antispam"&&a==="limit"&&p[1]){s.spamLimit=[parseInt(p[1])||5,parseInt(p[2])||10];save();return m.send("✅ Spam limit: "+s.spamLimit[0]+" msgs / "+s.spamLimit[1]+"s")}
  return menu()});
 antiCfg("antilink","ANTILINK","\n+antilink allow (url)\n+antilink unallow (url)\n+antilink listallow");
 antiCfg("antispam","ANTISPAM","\n+antispam limit 5 10");
 reg("reset",async m=>{const s=gs(m.chat),t=target(m)[0];
  if(t&&s.warns){delete s.warns[t];save();return m.send("✅ Warn reset for @"+num(t))}
  s.warns={};save();await m.send("✅ All warns reset.")});
 toggle("events","events","👋 Events welcome/leave");
 toggle("akick","akick","🛡️ Antilink auto-kick");
 toggle("antigcstatus","antigcstatus","🛡️ Anti group-status mention");
 toggle("antibot","antibot","🛡️ Antibot");
 toggle("antitag","antitag","🛡️ Antitag");
 toggle("antifake","antifake","🛡️ Antifake");
 toggle("antigroup","antilink","🛡️ Anti group-link");
 reg("antiword",async m=>{
  const s=gs(m.chat);s.antiword=s.antiword||[];
  const a=m.args.trim().toLowerCase();
  if(a==="off"){s.antiword=[];save();return m.send("🛡️ Antiword cleared.")}
  if(a){s.antiword.push(a);save();return m.send("🛡️ Antiword added: "+a)}
  return m.send("🛡️ Antiwords: "+(s.antiword.join(", ")||"none")+"\n+antiword word | +antiword off")});
 reg("warn",async(m,mt)=>{
  const t=target(m)[0];if(!t)return m.send("Tag/reply person to warn.");
  const s=gs(m.chat);s.warns=s.warns||{};const n=(s.warns[t]=(s.warns[t]||0)+1);save();
  await m.sock.sendMessage(m.chat,{text:"⚠️ @"+num(t)+" warning "+n+"/3",mentions:[t]});
  if(n>=3){s.warns[t]=0;save();await m.sock.groupParticipantsUpdate(m.chat,[t],"remove").catch(()=>{})}});
 reg("listrequest",async m=>{
  const r=await m.sock.groupRequestParticipantsList(m.chat);
  await m.send(r.length?"📥 Join requests:\n"+r.map(x=>"• "+num(x.jid)).join("\n")+"\nUse +gapprove number / +reject number":"📥 No join request.")});
 const req=action=>async m=>{
  const t=target(m);if(!t.length)return m.send("Give number.");
  await m.sock.groupRequestParticipantsUpdate(m.chat,t,action);await m.send("✅ "+action+" done.")};
 reg("gapprove",req("approve"));
 reg("reject|greject",req("reject"));
 reg("pick",async(m,mt)=>{
  const p=mt.participants[Math.floor(Math.random()*mt.participants.length)];
  await m.sock.sendMessage(m.chat,{text:"🎯 Picked: @"+num(p.id)+(m.args?"\n"+m.args:""),mentions:[p.id]})},{admin:false});
 reg("savecontact",async m=>{
  const t=target(m)[0];if(!t)return m.send("Tag/reply person or give number.");
  const n=num(t);
  await m.sock.sendMessage(m.chat,{contacts:{displayName:n,contacts:[{vcard:"BEGIN:VCARD\nVERSION:3.0\nFN:"+n+"\nTEL;type=CELL;type=VOICE;waid="+n+":+"+n+"\nEND:VCARD"}]}})},{admin:false});
 reg("gcstatus",async m=>{
  const ctx=m.msg.message?.extendedTextMessage?.contextInfo;
  const raw=ctx?.quotedMessage;
  let payload;
  if(raw?.imageMessage||raw?.videoMessage){
   const type=raw.imageMessage?"image":"video";
   const buf=await downloadMediaMessage({key:{remoteJid:m.chat,id:ctx.stanzaId,participant:ctx.participant},message:raw},"buffer",{});
   payload={[type]:buf,caption:m.args||""};
  }else if(m.args){payload={text:m.args}}
  else return m.send("Use +gcstatus your text, or reply image/video with +gcstatus caption");
  await m.sock.sendMessage(m.chat,payload,{groupStatus:true});
  await m.send("✅ Posted to group status.")});
};
