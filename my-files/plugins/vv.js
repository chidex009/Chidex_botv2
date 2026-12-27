const fs=require("fs");
const {downloadMediaMessage,normalizeMessageContent}=require("@whiskeysockets/baileys");
const revive=v=>{
 if(Array.isArray(v))return v.map(revive);
 if(v&&typeof v==="object"){
  if(v.type==="Buffer"&&Array.isArray(v.data))return Buffer.from(v.data);
  const o={};for(const k in v)o[k]=revive(v[k]);return o}
 return v};
function innerOf(raw){
 const msg=raw?.message||{};
 return normalizeMessageContent(msg)||msg}
function mediaOf(inner){
 const type=["image","video","audio"].find(k=>inner?.[k+"Message"]?.mediaKey?.length);
 return type?{type,obj:inner[type+"Message"]}:null}
module.exports=(chidex,helpers)=>{chidex({cmd:"vv",type:"utilities"},async m=>{
 try{
  const vals=Object.values(m.msg.message||{});
  const ctx=m.msg.message?.extendedTextMessage?.contextInfo||vals.find(v=>v?.contextInfo)?.contextInfo;
  const quotedId=ctx?.stanzaId;
  if(!quotedId)return m.send("*_Reply To A Viewonce Message_*");
  let stored=await global.store.loadMessage(m.chat,quotedId);
  let inner=innerOf(stored),found=mediaOf(inner);
  if(!found){
   const files=fs.readdirSync("vv-store").filter(f=>f.endsWith(".json"))
    .map(f=>[f,fs.statSync("vv-store/"+f).mtimeMs]).sort((a,b)=>b[1]-a[1]);
   let best=null;
   for(const [f] of files.slice(0,200)){
    try{
     const cand=revive(JSON.parse(fs.readFileSync("vv-store/"+f,"utf8")));
     if(cand.key?.remoteJid!==m.chat)continue;
     const ci=innerOf(cand),cm=mediaOf(ci);
     if(!cm||!cm.obj.viewOnce)continue;
     const senderMatch=[cand.key.participant,cand.key.participantAlt].includes(ctx.participant);
     const timeDiff=Math.abs(Number(cand.messageTimestamp||0)-Number(stored?.messageTimestamp||0));
     const score=(senderMatch?0:1000000000)+timeDiff;
     if(!best||score<best.score)best={score,cand,ci,cm};
    }catch{}}
   if(best){stored=best.cand;inner=best.ci;found=best.cm}}
  if(!found){
   const text=inner?.extendedTextMessage?.text||inner?.conversation;
   if(text)return m.send(text);
   return m.send("_*Viewonce not available on this device*_")}
  const buffer=await downloadMediaMessage({key:stored.key,message:inner},"buffer",{});
  const caption=found.obj.caption||"";
  const payload=found.type==="audio"
   ?{audio:buffer,ptt:false,mimetype:found.obj.mimetype||"audio/ogg"}
   :{[found.type]:buffer,caption};
  const target=String(m.args||"").trim();
  let sendTo=m.chat;
  if(target==="chat")sendTo=m.sender;
  else if(target==="owner")sendTo=(process.env.OWNER_NUMBER||process.env.BOT_NUMBER||"2347073456177")+"@s.whatsapp.net";
  else if(/^\d{5,16}$/.test(target))sendTo=target+"@s.whatsapp.net";
  else if(/^\d{5,16}@s\.whatsapp\.net$/.test(target))sendTo=target;
  await m.sock.sendMessage(sendTo,payload,{quoted:m.msg});
 }catch(err){
  console.error("vv plugin",err);
  return m.send("_*Couldn't fetch that viewonce: "+err.message+"*_")}
})};
