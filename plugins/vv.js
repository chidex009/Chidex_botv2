module.exports=(chidex,helpers)=>{chidex({cmd:"vv",type:"plugin"},async(m)=>{
try{
 await m.react("🔓");
 const ctx=m.msg.message?.extendedTextMessage?.contextInfo;
 const quotedId=ctx?.stanzaId;
 if(!quotedId)return await m.send("*_Reply To A Viewonce Message_*");
 const stored=await global.store.loadMessage(m.chat,quotedId);
 if(!stored)return await m.send("*_Reply To A Viewonce Message_*");
 
 const innerMsg=stored.message?.viewOnceMessage?.message || stored.message?.viewOnceMessageV2?.message || stored.message?.viewOnceMessageV2Extension?.message || stored.message;
 
 const img=innerMsg?.imageMessage;
 const vid=innerMsg?.videoMessage;
 const aud=innerMsg?.audioMessage;
 
 if(!img && !vid && !aud){
  const txt=innerMsg?.extendedTextMessage?.text || innerMsg?.conversation;
  if(txt)return await m.send(txt);
  return await m.send("*_Reply To A Viewonce Message_*");
 }
 
 const mediaObj=img||vid||aud;
 const mediaType=img?"image":vid?"video":"audio";
 
 let buffer;
 try{
  buffer=await helpers.downloadMediaMessage({key:stored.key,message:stored.message},"buffer",{});
 }catch(e){
  if(/no downloadable media/i.test(e?.message||""))return await m.send("_*Viewonce not available on this device*_");
  return await m.send("_*Couldn't fetch that viewonce*_");
 }
 
 if(!buffer)return await m.send("_*Couldn't fetch that viewonce*_");
 
 let outMsg;
 const caption=mediaObj.caption||"";
 if(mediaType==="image")outMsg={image:buffer,caption};
 else if(mediaType==="video")outMsg={video:buffer,caption};
 else if(mediaType==="audio")outMsg={audio:buffer,ptt:false};
 else{return await m.send("_*Unsupported media type*_")}
 
 let target=m.args.join(" ").trim(),sendTo=m.chat;
 if(target==='chat')sendTo=m.sender;
 else if(target==='owner')sendTo=CONFIG.OWNER_NUMBER+"@s.whatsapp.net";
 else if(/^\d{5,16}$/.test(target))sendTo=target+"@s.whatsapp.net";
 else if(/^\d{5,16}@s\.whatsapp\.net$/.test(target))sendTo=target;
 
 await m.sock.sendMessage(sendTo,outMsg,{quoted:m.msg});
}catch(err){
 console.error("vv plugin",err);
 if(/no downloadable media/i.test(err?.message||""))return await m.send("_*Viewonce not available on this device*_");
 return await m.send("_*Couldn't fetch that viewonce*_");
}})};