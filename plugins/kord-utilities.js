const fs=require("fs");
const {execFile}=require("child_process");
const {downloadMediaMessage}=require("@whiskeysockets/baileys");
module.exports=(chidex,helpers)=>{
 const quoted=m=>m.msg.message?.extendedTextMessage?.contextInfo;
 const qText=m=>{const q=quoted(m)?.quotedMessage;
  return q?.conversation||q?.extendedTextMessage?.text||q?.imageMessage?.caption||q?.videoMessage?.caption||""};
 async function qImage(m){
  const c=quoted(m);let raw=c?.quotedMessage,id=c?.stanzaId,part=c?.participant;
  if(!raw?.imageMessage){raw=m.msg.message;id=m.msg.key.id;part=m.msg.key.participant}
  if(!raw?.imageMessage)return null;
  return downloadMediaMessage({key:{remoteJid:m.chat,id,participant:part},message:raw},"buffer",{},
   {reuploadRequest:m.sock.updateMediaMessage})}
 chidex({cmd:"tts",type:"utilities"},async m=>{
  const text=(m.args||qText(m)).trim();
  if(!text)return m.send("Use +tts hello everybody");
  try{const u="https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en&q="+encodeURIComponent(text.slice(0,200));
   const r=await fetch(u,{headers:{"user-agent":"Mozilla/5.0"}});
   if(!r.ok)throw new Error("HTTP "+r.status);
   const mp3=Buffer.from(await r.arrayBuffer());
   const buf=await new Promise((res,rej)=>{
    const p=execFile("ffmpeg",["-i","pipe:0","-c:a","libopus","-b:a","32k","-f","ogg","pipe:1"],
     {maxBuffer:10485760,encoding:"buffer"},(e,o)=>e?rej(e):res(o));
    p.stdin.end(mp3)});
   await m.sock.sendMessage(m.chat,{audio:buf,mimetype:"audio/ogg; codecs=opus",ptt:true},{quoted:m.msg});
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"trt",type:"utilities"},async m=>{
  let lang="en",text=m.args.trim();
  const mm=text.match(/^([a-z]{2,3})\s+([\s\S]+)$/i);
  if(mm&&mm[1].length<=3){lang=mm[1].toLowerCase();text=mm[2]}
  if(!text)text=qText(m);
  if(!text)return m.send("Use +trt fr good morning\nOr reply text with +trt es");
  try{const d=await helpers.getJson("https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl="+lang+"&dt=t&q="+encodeURIComponent(text));
   await m.send("🌍 *"+(d[2]||"auto")+" → "+lang+"*\n"+d[0].map(x=>x[0]).join(""));
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"qr",type:"utilities"},async m=>{
  const text=(m.args||qText(m)).trim();
  if(!text)return m.send("Use +qr https://example.com");
  try{const r=await fetch("https://api.qrserver.com/v1/create-qr-code/?size=512x512&data="+encodeURIComponent(text));
   const buf=Buffer.from(await r.arrayBuffer());
   await m.sock.sendMessage(m.chat,{image:buf,caption:"🔳 "+text.slice(0,100)},{quoted:m.msg});
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"ocr",type:"utilities"},async m=>{
  try{const buf=await qImage(m);
   if(!buf)return m.send("Reply an image with +ocr");
   await m.send("🔍 Reading text...");
   const body=new URLSearchParams({apikey:"helloworld",OCREngine:"2",
    base64Image:"data:image/jpeg;base64,"+buf.toString("base64")});
   const r=await fetch("https://api.ocr.space/parse/image",{method:"POST",body});
   const d=await r.json();
   const text=d.ParsedResults?.[0]?.ParsedText?.trim();
   await m.send(text?"📝 *OCR*\n"+text:"❌ No text found"+(d.ErrorMessage?"\n"+d.ErrorMessage:""));
  }catch(e){await m.send("❌ "+e.message)}});
 const NF="notes.json";
 const nload=()=>{try{return JSON.parse(fs.readFileSync(NF))}catch{return{}}};
 const nsave=s=>fs.writeFileSync(NF,JSON.stringify(s,null,2));
 chidex({cmd:"addnote",type:"utilities"},async m=>{
  const i=m.args.indexOf("=");
  if(i<1)return m.send("Use +addnote title=content");
  const s=nload();s[m.chat]=s[m.chat]||{};
  s[m.chat][m.args.slice(0,i).trim().toLowerCase()]=m.args.slice(i+1).trim();nsave(s);
  await m.send("🗒️ Note saved: "+m.args.slice(0,i).trim())});
 chidex({cmd:"getnote",type:"utilities"},async m=>{
  const s=nload()[m.chat]||{},k=m.args.trim().toLowerCase();
  await m.send(s[k]?"🗒️ *"+k+"*\n"+s[k]:"❌ Note no dey. +allnotes")});
 chidex({cmd:"allnotes",type:"utilities"},async m=>{
  const s=nload()[m.chat]||{},ks=Object.keys(s);
  await m.send(ks.length?"🗒️ *Notes*\n"+ks.map((k,i)=>(i+1)+". "+k).join("\n"):"No notes yet. +addnote title=content")});
 chidex({cmd:"delnote",type:"utilities"},async m=>{
  const s=nload(),k=m.args.trim().toLowerCase();
  if(s[m.chat]?.[k]){delete s[m.chat][k];nsave(s);return m.send("🗑️ Deleted: "+k)}
  await m.send("❌ Note no dey")});
 chidex({cmd:"delallnotes",type:"utilities"},async m=>{
  const s=nload();delete s[m.chat];nsave(s);await m.send("🗑️ All notes cleared")});
 chidex({cmd:"getdevice",type:"utilities"},async m=>{
  const id=quoted(m)?.stanzaId||m.msg.key.id||"";
  const dev=/^3EB0/.test(id)?"Android":/^[0-9A-F]{32}$/.test(id)?"iPhone":/^3A/.test(id)?"iPhone":"WhatsApp Web / unknown";
  await m.send("📱 Device: *"+dev+"*\nMessage ID: "+id)});
 chidex({cmd:"pdf",type:"utilities"},async m=>{
  const text=(m.args||qText(m)).trim();
  if(!text)return m.send("Use +pdf your text here");
  const lines=[];let line="";
  for(const w of text.replace(/[^\x20-\x7E\n]/g,"").split(/\s+/)){
   if((line+" "+w).length>90){lines.push(line);line=w}else line=line?line+" "+w:w}
  if(line)lines.push(line);
  const esc=s=>s.replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)");
  const stream="BT /F1 12 Tf 50 800 Td 14 TL "+lines.slice(0,50).map(l=>"("+esc(l)+") Tj T*").join(" ")+" ET";
  const objs=["<< /Type /Catalog /Pages 2 0 R >>","<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
   "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
   "<< /Length "+stream.length+" >>\nstream\n"+stream+"\nendstream","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"];
  let pdf="%PDF-1.4\n";const off=[];
  objs.forEach((o,i)=>{off.push(pdf.length);pdf+=(i+1)+" 0 obj\n"+o+"\nendobj\n"});
  const xref=pdf.length;
  pdf+="xref\n0 6\n0000000000 65535 f \n"+off.map(o=>String(o).padStart(10,"0")+" 00000 n ").join("\n")+
   "\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF";
  await m.sock.sendMessage(m.chat,{document:Buffer.from(pdf),mimetype:"application/pdf",fileName:"merlin.pdf"},{quoted:m.msg})});
};
