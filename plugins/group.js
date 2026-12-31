const fs=require("fs");
const {downloadMediaMessage,generateMessageID}=require("@whiskeysockets/baileys");
const FILE="group-settings.json";
let S={};try{S=JSON.parse(fs.readFileSync(FILE,"utf8"))}catch{}
const save=()=>fs.writeFileSync(FILE,JSON.stringify(S,null,1));
const gs=c=>S[c]||(S[c]={});
const num=x=>String(x||"").split("@")[0].split(":")[0].replace(/\D/g,"");
const spam=new Map();const yap=new Map();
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
 if(s.mutedUsers){const mids=[sender,msg.key.participant,msg.key.participantAlt].map(num).filter(Boolean);const exp=mids.map(id=>s.mutedUsers[id]).find(Boolean);if(exp){if(exp===true||exp>Date.now())return del();mids.forEach(id=>delete s.mutedUsers[id]);save()}}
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
 if(s.antibeg&&body&&(/\b(sapa|aza|urgent|hunger|starving|famished|begging|shishi|kobo|stranded|palliative|giveaway|donate|donation|contribution|contribute|fundraising|broke|zero balance|empty account|no money|no transport|no food|landlord|hospital bill|medical bill|school fees|feeding money|transport fare|tfare|opay|palmpay|kuda|moniepoint|dash me|wire me|credit me|fund me|sub me|recharge me|bless me|show love|drop aza|send aza|borrow me|loan me|lend me|assist me|support me|rescue me|save me|update me|run me|gift me|i broke|i never chop|no chop|send money|send airtime|send data|anything for me|wetin for me|help your boy|help your girl|make una help|who fit help|anybody fit help|pay back|owing|debt|airtime|recharge card|data don finish|sub don finish|find me something|find something for me|do something for me|run something for me|drop something|show something|comot something|settle me|settle your boy|package me|my package|how far my package|show doings|big doings|doings|raba|ego|owo|kudi|flex me|spoil me|pamper me|upkeep|pocket money|weekend money|carry me along|carry me|put me on|plug me|connect me|link me|change my story|change my life|miracle money|credit alert|send alert|make alert enter|cash out|cashout|load me|top up|topup|balance me|complete am|remain small|last card|epp me|epp|god go bless you|as you bless me|sow seed|seed sowing|no fall my hand|your boy dey loyal|na your boy|bless your boy|remember me|no forget me|do me well|treat me well|take care of me|chairman abeg|oga abeg|boss abeg|odogwu|big man abeg|baller|show working|levels|upgrade me|borrow data|borrow airtime|lend me data|emergency|help o|i dey on my knees|na beg i dey beg|wetin you fit do|anything you fit do|how you fit help|make e complete|add something join|vtu|night plan|weekly plan)\b/i.test(body)||/\b(abeg|biko|ejo|pls|please|help me|send me|give me|i need|make una|who fit|anybody fit|assist|support)\b[^.]{0,40}\b(money|cash|airtime|data|sub|transfer|naira|\d+k|account|food|chop|garri|rent|fuel|phone|laptop|mtn|glo|airtel|change|small thing|anything)\b/i.test(body)||/\b(opay|palmpay|kuda|moniepoint|gtb|gtbank|access bank|first bank|uba|zenith|fidelity|sterling|wema)\b[^.]{0,30}\b\d{10}\b/i.test(body))){const ins=["💀 @X your sapa no be ordinary, na generational curse with subscription.", "😂 @X begging don turn your full-time job, yet salary still no dey.", "🤡 @X professional liability, everywhere you enter na expense you be.", "😭 @X your account balance dey do hide and seek, zero na your best friend.", "🚫 @X shame suppose dey your body but e don resign since.", "💀 @X urgent 2k warlord, your whole existence na emergency broadcast.", "😂 @X aza merchant, na only account number you sabi recite for sleep.", "🤣 @X hunger dey kill you but pride to work no gree resurrect.", "🙄 @X dash me, dash me, even beggar for junction get more dignity.", "💀 @X your sapa get office, staff and branch for this group.", "😂 @X borrow me today, disappear tomorrow, na your family business be that?", "🤡 @X clown with empty pocket and loud mouth, complete disgrace package.", "😭 @X show love, show love, who show you love when you dey useless?", "🚶 @X carry your poverty mentality waka comot, e dey smell for here.", "💀 @X bless me ke? Even blessings dey dodge your address.", "😂 @X tfare no dey, food no dey, sense no dey, na wetin dey? Begging.", "🤣 @X opay warrior, your number don suffer pass public toilet.", "🙄 @X sub me, data me, airtime me, next na breathe for me?", "💀 @X your begging level don pass shame, e don enter talent show.", "😂 @X help your boy, your boy don turn grandfather for begging.", "🤡 @X update me, run me, wire me, na begging dictionary be your brain.", "😭 @X sapa dey beat you like drum, you come dey disturb our peace join.", "🚫 @X this group no be orphanage, carry your pity story go front.", "💀 @X zero balance, zero plan, zero shame, but hundred percent mouth.", "😂 @X credit me, credit me, make thunder credit you small sense.", "🤣 @X loan shark victim, borrow borrow don turn your surname.", "🙄 @X hunger minister, abeg go find farm, no be chat be kitchen.", "💀 @X your aza don tire bank sef, dem dey beg you to rest.", "😂 @X anything for me, anything for me, na dustbin you be?", "🤡 @X beggar with confidence, you dey drop account like celebrity advert.", "😭 @X stranded today, stranded tomorrow, your life na permanent bus stop.", "🚫 @X no shishi gang leader, abeg shift make serious people talk.", "💀 @X palliative hunter, free thing na your religion.", "😂 @X giveaway addict, if dem share sense you go still miss am.", "🤣 @X donate for me ke? Na charity case you turn yourself to?", "🙄 @X landlord dey pursue you, sapa dey pursue you, shame sef dey run from you.", "💀 @X hospital bill, school fees, rent, feeding, na only bill you dey contribute.", "😂 @X rescue me, rescue me, even lifeguard don tire for your matter.", "🤡 @X assist me ambassador, your hand only dey stretch, e no dey work.", "😭 @X broke and loud, na dangerous combination be that.", "🚶 @X waka go hustle, begging no go build house for you.", "💀 @X your pocket empty but your begging script full like textbook.", "😂 @X send money, send data, send airtime, send yourself comot here.", "🤣 @X kobo kobo beggar, change na your dream salary?", "🙄 @X starving but online 24/7, na data you dey chop?", "💀 @X contribution collector, every week na your turn to collect.", "😂 @X owing everybody but still dey borrow, na talent be that o.", "🤡 @X uselessness with packaging, begging na your brand.", "😭 @X make una help, make una help, una don help tire, help yourself.", "🚫 @X begging no be content, stop posting your disgrace daily.", "💀 @X your sapa don get verified badge for this group.", "😂 @X wire me, wire me, make NEPA wire you current small.", "🤣 @X fund me ke? Na project you be? Abandoned project.", "🙄 @X gift me, gift me, birthday no reach but begging don reach.", "💀 @X recharge me king, your phone dey alive pass your future.", "😂 @X i need, i need, na only need you sabi, give no dey your dictionary.", "🤡 @X pity me specialist, tears na your business strategy.", "😭 @X no transport, no food, no money, but full energy to beg.", "🚫 @X shift abeg, your begging dey pollute this group.", "💀 @X account number dropper, shame no fit locate you again.", "😂 @X small thing, small thing, small thing don turn big disgrace.", "🤣 @X support me, support me, na building wey wan collapse you be?", "🙄 @X bless me with 5k, make God bless you with job and sense.", "💀 @X beggar pro max, ultra edition, no be here be your market.", "😂 @X your life na urgent urgent, even alarm clock dey fear you.", "🤡 @X clown of sapa kingdom, crown na empty account.", "😭 @X dash me small, dash me small, dignity sef you don dash away.", "🚶 @X comot for road, hustle dey call you since but you block am.", "💀 @X hunger, sapa, debt, borrow, na your four best friends be that.", "😂 @X aza aza, if dem ask your name na account number you go talk."];await del();await sock.sendMessage(chat,{text:ins[Math.floor(Math.random()*ins.length)].replace("@X","@"+num(sender)),mentions:[sender]}).catch(()=>{});await punish("antibeg");return}
 if(s.antiword?.length&&body&&s.antiword.some(w=>body.toLowerCase().includes(w)))return del();
 if(s.antiyap&&body){const lim=s.yapLimit||[15,60],k=chat+sender,now=Date.now(),a=(yap.get(k)||[]).filter(t=>now-t<lim[1]*1000);a.push(now);yap.set(k,a);
  if(a.length>lim[0]){yap.set(k,[]);const ins=["😂 @X your mouth no dey pain you? Rest small!","🗣️ @X na only you dey this group? Allow others talk!","🤣 @X chat don turn your personal diary. Calm down!","💀 @X "+lim[0]+" messages just now, you no get work?","🙄 @X talk talk talk, sense no follow am. Breathe!","😭 @X keyboard warrior, your fingers never tire?","🚫 @X group admin by force, na you dey run commentary since.","🤡 @X if talking na money, you for don buy Benz."];await sock.sendMessage(chat,{text:ins[Math.floor(Math.random()*ins.length)].replace("@X","@"+num(sender)),mentions:[sender]}).catch(()=>{})}}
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
  const done=action==="promote"?"promoted":action==="demote"?"demoted":null;await m.sock.sendMessage(m.chat,{text:done?t.map(x=>"_*\u2713 @"+num(x)+" "+done+"*_").join("\n"):label+" "+t.map(x=>"@"+num(x)).join(" "),mentions:t},{quoted:m.msg});
 };
 reg("add",part("add","✅ Added"));
 reg("dbgadmin",async(m,mt)=>{const me=m.sock.user;const admins=mt.participants.filter(x=>x.admin).map(x=>"id="+x.id+" lid="+x.lid+" pn="+x.phoneNumber+" admin="+x.admin).join("\n");await m.send("ME id="+me?.id+"\nME lid="+me?.lid+"\nADMINS:\n"+admins)},{admin:false});
 reg("mute-user|muteuser",async(m,mt)=>{const t=target(m)[0];if(!t)return m.send("Reply/tag person: .mute-user @x 20m");const tm=m.args.match(/(\d+)\s*(s|m|h|d)\b/i);const ms=tm?tm[1]*{s:1e3,m:6e4,h:36e5,d:864e5}[tm[2].toLowerCase()]:0;const exp=ms?Date.now()+ms:true;const part=mt.participants.find(x=>num(x.id)===num(t)||num(x.lid)===num(t)||num(x.phoneNumber)===num(t));const ids=[...new Set([num(t),num(part?.id),num(part?.lid),num(part?.phoneNumber)].filter(Boolean))];const st=gs(m.chat);st.mutedUsers=st.mutedUsers||{};ids.forEach(id=>st.mutedUsers[id]=exp);save();const pn=num(part?.phoneNumber)||num(t);await m.sock.sendMessage(m.chat,{text:"🔇 @"+pn+" muted"+(ms?" for "+tm[1]+tm[2].toLowerCase():" permanently")+". Any message go delete.",mentions:[pn+"@s.whatsapp.net"]},{quoted:m.msg})});
 reg("unmute-user|unmuteuser",async(m,mt)=>{const t=target(m)[0];if(!t)return m.send("Reply/tag person: .unmute-user @x");const part=mt.participants.find(x=>num(x.id)===num(t)||num(x.lid)===num(t)||num(x.phoneNumber)===num(t));const st=gs(m.chat);st.mutedUsers=st.mutedUsers||{};[num(t),num(part?.id),num(part?.lid),num(part?.phoneNumber)].filter(Boolean).forEach(id=>delete st.mutedUsers[id]);save();const pn=num(part?.phoneNumber)||num(t);await m.sock.sendMessage(m.chat,{text:"🔊 @"+pn+" unmuted.",mentions:[pn+"@s.whatsapp.net"]},{quoted:m.msg})});
 reg("muted|mutelist",async m=>{const st=gs(m.chat),now=Date.now(),list=Object.entries(st.mutedUsers||{}).filter(([,e])=>e===true||e>now);await m.send(list.length?"🔇 Muted:\n"+list.map(([id,e])=>"• "+id+(e===true?" (permanent)":" ("+Math.ceil((e-now)/60000)+"m left)")).join("\n"):"🔊 Nobody muted.")},{admin:false});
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
 reg("invite",async(m,mt)=>{const c=await m.sock.groupInviteCode(m.chat);let thumb;try{const u=await m.sock.profilePictureUrl(m.chat,"preview");if(u)thumb=Buffer.from(await(await fetch(u)).arrayBuffer())}catch{}try{await m.sock.relayMessage(m.chat,{groupInviteMessage:{groupJid:m.chat,inviteCode:c,inviteExpiration:Math.floor(Date.now()/1000)+259200,groupName:mt?.subject||"Group",caption:"Group chat invite",...(thumb?{jpegThumbnail:thumb}:{})}},{messageId:generateMessageID()})}catch(e){await m.send("❌ Invite card: "+e.message+" 🔗 https://chat.whatsapp.com/"+c)}},{admin:false});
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
  if(a==="status")return m.send(label+": "+(s[name]?"ON ✅":"OFF ❌")+"\nMode: "+(s[name+"Mode"]||"delete")+"\nWarn limit: "+(s[name+"Warn"]||3)+(name==="antilink"?"\nAllowed: "+((s.allowLinks||[]).join(", ")||"none"):name==="antispam"?"\nLimit: "+((s.spamLimit||[5,10]).join(" msgs / "))+"s":""));
  if(["kick","delete"].includes(a)){s[name]=true;s[name+"Mode"]=a;save();return m.send(label+" ON, mode: "+a+" ✅")}
  if(a==="warn"){s[name]=true;s[name+"Mode"]="warn";s[name+"Warn"]=parseInt(p[1])||3;save();return m.send(label+" ON, warn limit "+s[name+"Warn"]+" ✅")}
  if(name==="antilink"&&a==="allow"&&p[1]){s.allowLinks=s.allowLinks||[];s.allowLinks.push(p[1]);save();return m.send("✅ Allowed: "+p[1])}
  if(name==="antilink"&&a==="unallow"&&p[1]){s.allowLinks=(s.allowLinks||[]).filter(u=>u!==p[1]);save();return m.send("✅ Removed: "+p[1])}
  if(name==="antilink"&&a==="listallow")return m.send("✅ Allowed links:\n"+((s.allowLinks||[]).map(u=>"• "+u).join("\n")||"none"));
  if(name==="antispam"&&a==="limit"&&p[1]){s.spamLimit=[parseInt(p[1])||5,parseInt(p[2])||10];save();return m.send("✅ Spam limit: "+s.spamLimit[0]+" msgs / "+s.spamLimit[1]+"s")}
  return menu()});
 antiCfg("antilink","ANTILINK","\n+antilink allow (url)\n+antilink unallow (url)\n+antilink listallow");
 antiCfg("antispam","ANTISPAM","\n+antispam limit 5 10");
 antiCfg("antibeg","ANTIBEG");
 reg("antiyap",async m=>{const s=gs(m.chat),p=m.args.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if(p[0]==="on"||p[0]==="off"){s.antiyap=p[0]==="on";save();return m.send("🗣️ Antiyap "+(s.antiyap?"ON ✅":"OFF ❌")+"\nLimit: "+((s.yapLimit||[15,60]).join(" msgs / "))+"s")}
  if(p[0]==="limit"&&p[1]){s.antiyap=true;s.yapLimit=[parseInt(p[1])||15,parseInt(p[2])||60];save();return m.send("✅ Antiyap ON, limit: "+s.yapLimit[0]+" msgs / "+s.yapLimit[1]+"s")}
  return m.send("🗣️ Antiyap: "+(s.antiyap?"ON ✅":"OFF ❌")+"\nLimit: "+((s.yapLimit||[15,60]).join(" msgs / "))+"s\nUse:\n+antiyap on/off\n+antiyap limit 15 60")});
 reg("reset",async m=>{const s=gs(m.chat),t=target(m)[0];
  if(t&&s.warns){delete s.warns[t];save();return m.send("✅ Warn reset for @"+num(t))}
  s.warns={};save();await m.send("✅ All warns reset.")});
 toggle("eventsold","events","👋 Events welcome/leave");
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
