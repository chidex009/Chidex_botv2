const fs=require("fs");
module.exports=(chidex,helpers)=>{
 const F="chatbot.json";
 const load=()=>{try{return JSON.parse(fs.readFileSync(F))}catch{return{}}};
 const save=s=>fs.writeFileSync(F,JSON.stringify(s,null,2));
 const cool={};
 chidex({cmd:"chatbot",type:"ai",desc:"Chatbot on/off for this chat"},async m=>{
  const a=(m.args||"").trim().toLowerCase(),s=load();
  if(a==="on"||a==="off"){s[m.chat]=a==="on";save(s);
   return m.send("🤖 Chatbot *"+a.toUpperCase()+"* for this chat"+(a==="on"?". I go reply messages automatically.":""))}
  if(!a||a==="status")return m.send("🤖 Chatbot: *"+(s[m.chat]?"ON":"OFF")+"*\nUse +chatbot on / +chatbot off");
  await helpers.askAI(m,"Chat naturally, keep reply short.\n"+m.args)});
 global.__chatbot=async(sock,msg,chat,sender,body)=>{
  if(msg.key.fromMe||!body||/^[+.!/]/.test(body.trim()))return;
  if(!load()[chat])return;
  if(Date.now()-(cool[chat]||0)<3000)return;cool[chat]=Date.now();
  const m={sock,msg,chat,sender,body,args:body,pushName:msg.pushName||"User",isGroup:chat.endsWith("@g.us"),
   send:t=>sock.sendMessage(chat,{text:String(t)},{quoted:msg}),
   reply:t=>sock.sendMessage(chat,{text:String(t)},{quoted:msg}),
   react:e=>sock.sendMessage(chat,{react:{text:e,key:msg.key}})};
  await helpers.askAI(m,"You are Merlin chatbot in a WhatsApp chat. Reply naturally and short, Nigerian Pidgin mix if user use am. No mention commands.\n"+(msg.pushName||"User")+": "+body)};
};
