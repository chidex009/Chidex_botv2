const{downloadMediaMessage}=require("@whiskeysockets/baileys");
const{execFileSync}=require("child_process");const fs=require("fs");
function quoted(m){const q=m.msg.message?.extendedTextMessage?.contextInfo;if(!q?.quotedMessage)return null;const inner=q.quotedMessage.viewOnceMessageV2?.message||q.quotedMessage.viewOnceMessage?.message||q.quotedMessage.documentWithCaptionMessage?.message||q.quotedMessage;return{key:{remoteJid:m.chat,id:q.stanzaId,participant:q.participant},message:inner,inner}}
function mediaInfo(x){const i=x?.imageMessage,v=x?.videoMessage,a=x?.audioMessage,d=x?.documentMessage,s=x?.stickerMessage;if(d)return{kind:"document",mime:d.mimetype||"application/octet-stream",name:d.fileName||"file"};if(i)return{kind:"image",mime:i.mimetype||"image/jpeg",name:"image.jpg"};if(v)return{kind:"video",mime:v.mimetype||"video/mp4",name:"video.mp4"};if(a)return{kind:"audio",mime:a.mimetype||"audio/ogg",name:"audio.ogg"};if(s)return{kind:"sticker",mime:"image/webp",name:"sticker.webp"};return null}
module.exports=(chidex)=>{
chidex({cmd:"export",type:"utilities",desc:"Export link or replied media as document"},async m=>{
 const url=(m.args||"").trim().match(/https?:\/\/\S+/)?.[0];
 if(url){let dl=url,name=decodeURIComponent(url.split("/").pop().split("?")[0])||"download";const gh=url.match(/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?(?:\/blob\/([^/]+)\/(.+?))?(?:[?#].*)?$/i);if(gh&&gh[3]){dl="https://raw.githubusercontent.com/"+gh[1]+"/"+gh[2]+"/"+gh[3]+"/"+gh[4];name=gh[4].split("/").pop()}else if(gh){dl="https://codeload.github.com/"+gh[1]+"/"+gh[2]+"/zip/HEAD";name=gh[2]+".zip"}
  await m.send("📤 Downloading "+name+" ...");const r=await fetch(dl,{headers:{"user-agent":"Mozilla/5.0"}});if(!r.ok)return m.send("❌ Download error "+r.status+" (private or link wrong?)");const buf=Buffer.from(await r.arrayBuffer());if(buf.length>62914560)return m.send("❌ Too big: "+(buf.length/1048576).toFixed(1)+" MB");const mime=(r.headers.get("content-type")||"application/octet-stream").split(";")[0];if(!/\.[a-z0-9]{2,5}$/i.test(name))name+="."+((mime.split("/")[1]||"bin").replace("jpeg","jpg").replace("plain","txt"));await m.sock.sendMessage(m.chat,{document:buf,fileName:name,mimetype:mime,caption:"📤 "+name+" ("+(buf.length/1048576).toFixed(2)+" MB)"},{quoted:m.msg});return}
 const q=quoted(m),info=q&&mediaInfo(q.inner);if(!info)return m.send("Usage:\n*+export <link>*\nOr reply image/video/document with *+export*");
 const buf=await downloadMediaMessage(q,"buffer",{}).catch(()=>null);if(!buf)return m.send("❌ Could not download that media.");await m.sock.sendMessage(m.chat,{document:buf,fileName:info.name,mimetype:info.mime,caption:"📤 Exported "+info.kind+": "+info.name},{quoted:m.msg})});
chidex({cmd:"read",type:"utilities",desc:"Paste replied document content into chat"},async m=>{
 const q=quoted(m),d=q?.inner?.documentMessage;if(!d)return m.send("Reply a document with *+read*");
 const buf=await downloadMediaMessage(q,"buffer",{}).catch(()=>null);if(!buf)return m.send("❌ Could not download document.");const name=d.fileName||"document",ext=(name.split(".").pop()||"").toLowerCase();let text="";
 if(/^(txt|js|json|md|html|css|csv|xml|log|yml|yaml|ini|sh|py|java|c|cpp|ts)$/.test(ext)||(d.mimetype||"").startsWith("text/"))text=buf.toString("utf8");
 else if(ext==="docx"){const tmp="/tmp/read-"+Date.now()+".docx";fs.writeFileSync(tmp,buf);try{text=execFileSync("unzip",["-p",tmp,"word/document.xml"],{maxBuffer:20971520}).toString().replace(/<\/w:p>/g,"\n").replace(/<[^>]+>/g,"")}catch(e){return m.send("❌ No fit read docx for panel (unzip missing?).")}finally{fs.unlink(tmp,()=>{})}}
 else if(ext==="pdf"){try{text=(await require("pdf-parse")(buf)).text}catch(e){return m.send("❌ PDF read fail: "+e.message)}}
 else return m.send("❌ I no fit paste *."+ext+"* as text yet. Supported: txt, js, json, md, html, css, csv, docx, pdf.");
 text=text.replace(/\0/g,"").trim();if(!text)return m.send("📄 *"+name+"* empty / no text inside.");
 const chunks=[];for(let i=0;i<text.length;i+=3500)chunks.push(text.slice(i,i+3500));
 for(let i=0;i<chunks.length;i++)await m.send("📄 *"+name+"* ("+(i+1)+"/"+chunks.length+")\n\n"+chunks[i])});
};
