const {downloadMediaMessage}=require("@whiskeysockets/baileys");
module.exports=(chidex,helpers)=>{
 const own=m=>{if(!m.isOwner){m.send("❌ Owner only");return false}return true};
 const resolve=async(m,j)=>{if(!j||!j.endsWith("@lid"))return j;try{return await m.sock.signalRepository?.lidMapping?.getPNForLID(j)||j}catch{return j}};
 const ctx=m=>m.msg.message?.extendedTextMessage?.contextInfo;
 chidex({cmd:"jid",type:"user"},async m=>{
  const t=await resolve(m,helpers.target(m));
  await m.send("🆔 *JID*\nChat: "+m.chat+"\nYou: "+m.sender+(t&&t!==m.sender?"\nTarget: "+t:""))});
 chidex({cmd:"getpp",type:"user"},async m=>{
  const t=await resolve(m,helpers.target(m)||m.sender);
  try{const url=await m.sock.profilePictureUrl(t,"image");
   await m.sock.sendMessage(m.chat,{image:{url},caption:"🖼️ @"+t.split("@")[0],mentions:[t]},{quoted:m.msg});
  }catch{await m.send("❌ No profile picture / privacy lock am")}});
 chidex({cmd:"pp",type:"user"},async m=>{
  if(!own(m))return;
  const c=ctx(m);let raw=c?.quotedMessage,id=c?.stanzaId,part=c?.participant;
  if(!raw?.imageMessage){raw=m.msg.message;id=m.msg.key.id;part=m.msg.key.participant}
  if(!raw?.imageMessage)return m.send("Reply an image with +pp");
  try{const buf=await downloadMediaMessage({key:{remoteJid:m.chat,id,participant:part},message:raw},"buffer",{},{reuploadRequest:m.sock.updateMediaMessage});
   await m.sock.updateProfilePicture(m.sock.user.id,{img:buf});
   await m.send("✅ Profile picture updated");
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"removepp",type:"user"},async m=>{
  if(!own(m))return;
  try{await m.sock.removeProfilePicture(m.sock.user.id);await m.send("✅ Profile picture removed")}
  catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"setname",type:"user"},async m=>{
  if(!own(m))return;
  if(!m.args)return m.send("Use +setname Merlin 🧙");
  try{await m.sock.updateProfileName(m.args);await m.send("✅ Name: "+m.args)}
  catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"bio",type:"user"},async m=>{
  if(!own(m))return;
  if(!m.args)return m.send("Use +bio your status text");
  try{await m.sock.updateProfileStatus(m.args);await m.send("✅ Bio updated")}
  catch(e){await m.send("❌ "+e.message)}});
 const blockCmd=(cmd,status)=>chidex({cmd,type:"user"},async m=>{
  if(!own(m))return;
  const t=helpers.target(m);
  if(!t)return m.send("Tag/reply person or +"+cmd+" 2348012345678");
  try{await m.sock.updateBlockStatus(t,status);
   await m.send((status==="block"?"🚫 Blocked @":"✅ Unblocked @")+t.split("@")[0]);
  }catch(e){await m.send("❌ "+e.message)}});
 blockCmd("block","block");blockCmd("unblock","unblock");
 chidex({cmd:"blocklist",type:"user"},async m=>{
  if(!own(m))return;
  try{const list=await m.sock.fetchBlocklist();
   await m.send(list.length?"🚫 *Blocked*\n"+list.map((x,i)=>(i+1)+". "+x.split("@")[0]).join("\n"):"Nobody blocked");
  }catch(e){await m.send("❌ "+e.message)}});
 const modify=(cmd,mod,ok)=>chidex({cmd,type:"user"},async m=>{
  if(!own(m))return;
  try{await m.sock.chatModify(mod(m),m.chat);await m.send(ok)}
  catch(e){await m.send("❌ "+e.message)}});
 modify("archive",m=>({archive:true,lastMessages:[{key:m.msg.key,messageTimestamp:Date.now()/1000}]}),"🗄️ Archived");
 modify("unarchive",m=>({archive:false,lastMessages:[{key:m.msg.key,messageTimestamp:Date.now()/1000}]}),"📂 Unarchived");
 modify("pinchat",()=>({pin:true}),"📌 Chat pinned");
 modify("unpinchat",()=>({pin:false}),"📌 Chat unpinned");
 chidex({cmd:"clear",type:"user"},async m=>{
  try{await m.sock.chatModify({clear:{messages:[{id:m.msg.key.id,fromMe:!!m.msg.key.fromMe,timestamp:Math.floor(Date.now()/1000)}]}},m.chat)}catch(e){console.log("CLEAR ERR",e.message)}
  await m.send("*_chat cleared_*")});
 chidex({cmd:"delete",type:"user"},async m=>{
  const c=ctx(m);
  if(!c?.stanzaId)return m.send("Reply the message with +delete");
  try{await m.sock.sendMessage(m.chat,{delete:{remoteJid:m.chat,id:c.stanzaId,participant:c.participant,fromMe:c.participant===m.sock.user?.id}});
  }catch(e){await m.send("❌ "+e.message+" (bot must own am or be admin)")}});
 chidex({cmd:"forward",type:"user"},async m=>{
  const c=ctx(m),q=c?.quotedMessage;
  const text=q?.conversation||q?.extendedTextMessage?.text||q?.imageMessage?.caption||q?.videoMessage?.caption;
  const num=(m.args||"").replace(/\D/g,"");
  if(!text)return m.send("Reply a text message with +forward 2348012345678");
  if(!num)return m.send("Use +forward 2348012345678 (reply the message)");
  try{await m.sock.sendMessage(num+"@s.whatsapp.net",{text});
   await m.send("✅ Forwarded to "+num);
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"lyrics",type:"user"},async m=>{
  if(!m.args)return m.send("Use +lyrics Asake Lonely At The Top");
  try{const d=await helpers.getJson("https://lrclib.net/api/search?q="+encodeURIComponent(m.args));
   const hit=(d||[]).find(x=>x.plainLyrics);
   if(!hit)return m.send("❌ Lyrics no found");
   await m.send("🎤 *"+hit.trackName+"* — "+hit.artistName+"\n\n"+hit.plainLyrics.slice(0,3500));
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"match",type:"user"},async m=>{
  const t=helpers.target(m);
  const a=m.pushName,b=t?"@"+t.split("@")[0]:(m.args||"somebody");
  const pct=Math.floor(Math.random()*101);
  await m.sock.sendMessage(m.chat,{text:"💘 *Match*\n"+a+" ❤️ "+b+"\n"+pct+"% "+"█".repeat(Math.round(pct/10))+"░".repeat(10-Math.round(pct/10)),mentions:t?[t]:[]},{quoted:m.msg})});
};
