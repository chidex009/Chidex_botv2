module.exports=(chidex,helpers)=>{
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const target=m=>{const c=m.msg.message?.extendedTextMessage?.contextInfo;
  const t=c?.mentionedJid?.[0]||c?.participant;
  return {name:t?"@"+String(t).split("@")[0]:(m.args||"somebody"),mentions:t?[t]:[]}};
 async function gif(m,cat,verb){
  const d=await helpers.getJson("https://nekos.best/api/v2/"+cat);
  const url=d.results?.[0]?.url;if(!url)throw new Error("No gif found");
  const r=await fetch(url,{headers:{"user-agent":"Mozilla/5.0"}});
  const buf=Buffer.from(await r.arrayBuffer());const t=target(m);
  await m.sock.sendMessage(m.chat,{video:buf,gifPlayback:true,
   caption:"✨ "+m.pushName+" "+verb+" "+t.name,mentions:t.mentions},{quoted:m.msg})}
 chidex({cmd:"cuddle",type:"fun"},async m=>{try{await gif(m,"cuddle","cuddled")}catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"spank",type:"fun"},async m=>{try{await gif(m,"slap","spanked")}catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"meow",type:"fun"},async m=>{try{
  const r=await fetch("https://cataas.com/cat?"+Date.now());
  const buf=Buffer.from(await r.arrayBuffer());
  await m.sock.sendMessage(m.chat,{image:buf,caption:"🐱 Meow!"},{quoted:m.msg});
 }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"hack",type:"fun"},async m=>{
  const t=target(m),wait=ms=>new Promise(r=>setTimeout(r,ms));
  await m.send("💻 Hacking "+t.name+"...");
  for(const s of ["📡 Connecting to device...","🔓 Bypassing firewall...","📂 Downloading gallery... 47%","📂 Downloading chats... 89%","✅ Hack complete! Just kidding 😂 na joke o"])
   {await wait(1200);await m.send(s)}});
 const truths=["Wetin be your biggest fear?","Who be your secret crush?","Wetin be the most embarrassing thing wey don happen to you?","You don ever lie give your best friend? Wetin be the lie?","If you fit change one thing about yourself, wetin e go be?","Wetin be your worst habit?","Who you dey text pass for night?","You don ever chop person food without permission?"];
 const dares=["Send your last screenshot.","Type your name with your nose.","Send voice note dey sing your favourite song.","Change your DP to funny picture for 1 hour.","Text your crush 'hi' now now.","Do 20 push-ups, send proof.","Speak Pidgin only for next 10 messages.","Send the 5th picture for your gallery."];
 chidex({cmd:"truth",type:"fun"},async m=>m.send("🤔 *Truth*\n"+pick(truths)));
 chidex({cmd:"dare",type:"fun"},async m=>m.send("🔥 *Dare*\n"+pick(dares)));
 chidex({cmd:"truthordare",type:"fun"},async m=>{
  const t=Math.random()<0.5;
  await m.send(t?"🤔 *Truth*\n"+pick(truths):"🔥 *Dare*\n"+pick(dares))});
};
