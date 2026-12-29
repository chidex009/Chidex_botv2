const fs=require("fs");
const {downloadMediaMessage}=require("@whiskeysockets/baileys");
const FILE="autovv.json";
let state={on:false};
try{state=JSON.parse(fs.readFileSync(FILE,"utf8"))}catch{}
const save=()=>fs.writeFileSync(FILE,JSON.stringify(state));
const OWNER=(process.env.OWNER_NUMBER||"2347073456177")+"@s.whatsapp.net";
global.__autoVV=async(sock,msg,chat,sender)=>{
 if(!state.on||msg.key.fromMe)return;
 const raw=msg.message;
 const inner=raw.viewOnceMessage?.message||raw.viewOnceMessageV2?.message||raw.viewOnceMessageV2Extension?.message||null;
 const media=inner||raw;
 const type=media.imageMessage?"image":media.videoMessage?"video":media.audioMessage?"audio":null;
 if(!type)return;
 const isVO=!!inner||media[type+"Message"]?.viewOnce;
 if(!isVO)return;
 const buffer=await downloadMediaMessage({key:msg.key,message:media},"buffer",{},{reuploadRequest:sock.updateMediaMessage});
 const cap="👁️ *Auto VV*\nFrom: "+String(sender).split("@")[0]+"\nWhere: "+(chat.endsWith("@g.us")?"Group "+chat:"DM")+"\n"+((media.imageMessage||media.videoMessage)?.caption||"");
 const payload=type==="audio"?{audio:buffer,ptt:false}:{ [type]:buffer,caption:cap};
 await sock.sendMessage(OWNER,payload);
 if(type==="audio")await sock.sendMessage(OWNER,{text:cap});
 console.log("AutoVV sent from",sender,chat);
};
module.exports=(chidex)=>{
 chidex({cmd:"autovv",type:"utilities",owner:true,desc:"Auto open view-once to owner"},async m=>{
  const a=String(m.args||"").trim().toLowerCase();
  if(a==="on"||a==="off"){state.on=a==="on";save();return m.send("👁️ Auto VV "+(state.on?"ON ✅ Any view-once go come owner DM":"OFF ❌"))}
  return m.send("👁️ Auto VV: "+(state.on?"ON":"OFF")+"\nUse *+autovv on* / *+autovv off*");
 });
};
