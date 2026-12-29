module.exports=(chidex,helpers)=>{
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const targetName=m=>{
  const ctx=m.msg.message?.extendedTextMessage?.contextInfo;
  const t=ctx?.mentionedJid?.[0]||ctx?.participant;
  return t?"@"+String(t).split("@")[0]:(m.args||"somebody")};
 const mentions=m=>{
  const ctx=m.msg.message?.extendedTextMessage?.contextInfo;
  return ctx?.mentionedJid?.length?ctx.mentionedJid:(ctx?.participant?[ctx.participant]:[])};
 async function gif(m,url,caption){
  const r=await fetch(url,{headers:{"user-agent":"Mozilla/5.0"}});
  const buf=Buffer.from(await r.arrayBuffer());
  await m.sock.sendMessage(m.chat,{video:buf,gifPlayback:true,caption,mentions:mentions(m)},{quoted:m.msg});
 }
 // FUN reactions via waifu.pics
 for(const [cmd,verb] of [["slap","slapped"],["hug","hugged"],["kiss","kissed"],["pat","patted"],["tickle","tickled"],["feed","fed"],["smug","is smug at"]]){
  chidex({cmd,type:"fun"},async m=>{
   try{const d=await helpers.getJson("https://api.waifu.pics/sfw/"+cmd);
    await gif(m,d.url,"✨ "+m.pushName+" "+verb+" "+targetName(m));
   }catch(e){await m.send("❌ "+e.message)}});
 }
 const animals={meow:"https://cataas.com/cat",woof:"https://dog.ceo/api/breeds/image/random",goose:"https://api.waifu.pics/sfw/happy",lizard:"https://nekos.life/api/v2/img/lizard",foxgirl:"https://nekos.life/api/v2/img/fox_girl",wallpaper:"https://api.waifu.pics/sfw/waifu",ngif:"https://api.waifu.pics/sfw/dance"};
 for(const [cmd,url] of Object.entries(animals)){
  chidex({cmd,type:"fun"},async m=>{
   try{
    let img=url;
    if(cmd==="woof")img=(await helpers.getJson(url)).message;
    else if(["lizard","foxgirl"].includes(cmd))img=(await helpers.getJson(url)).url;
    else if(["goose","wallpaper","ngif"].includes(cmd))img=(await helpers.getJson(url)).url;
    if(cmd==="ngif")return gif(m,img,"🎶 "+m.pushName+" dey dance");
    const r=await fetch(img,{headers:{"user-agent":"Mozilla/5.0"}});
    await m.sock.sendMessage(m.chat,{image:Buffer.from(await r.arrayBuffer()),caption:"✨ "+cmd},{quoted:m.msg});
   }catch(e){await m.send("❌ "+e.message)}});
 }
 const pickup=["Are you WiFi? Because I dey feel connection.","Your smile fit charge my phone, no cable needed.","Na map I need? Because I don lost for your eyes.","Are you garri? Because you dey swell my heart.","If beauty na crime, you don collect life sentence."];
 const breakup=["I no dey break up, I dey upgrade.","Na you, no be me. Actually na both of us.","We fit still be friends... for another planet.","My village people say make I focus.","This relationship don expire, check date."];
 const insult=["Your brain dey on airplane mode.","Even Google no fit find your sense.","You be like software update: nobody want you, but you still show.","Your IQ na room temperature... for freezer.","If stupidity na Olympic sport, you don win gold."];
 chidex({cmd:"pickupl",type:"fun"},async m=>m.send("💘 "+pick(pickup)));
 chidex({cmd:"breakupl",type:"fun"},async m=>m.send("💔 "+pick(breakup)));
 chidex({cmd:"insult",type:"fun"},async m=>{
  await m.sock.sendMessage(m.chat,{text:"🔥 "+targetName(m)+" "+pick(insult),mentions:mentions(m)},{quoted:m.msg})});
 chidex({cmd:"emojimix",type:"fun"},async m=>{
  const e=[...(m.args||"")].filter(c=>/\p{Extended_Pictographic}/u.test(c));
  if(e.length<2)return m.send("Use +emojimix 😀+🔥");
  const cp=c=>c.codePointAt(0).toString(16);
  const url="https://www.gstatic.com/android/keyboard/emojikitchen/20201001/u"+cp(e[0])+"/u"+cp(e[0])+"_u"+cp(e[1])+".png";
  try{const r=await fetch(url);if(!r.ok)throw new Error("mix no exist, try another pair");
   await m.sock.sendMessage(m.chat,{image:Buffer.from(await r.arrayBuffer()),caption:e[0]+"+"+e[1]},{quoted:m.msg});
  }catch(err){await m.send("❌ "+err.message)}});
 // ANIME via Jikan (MyAnimeList)
 const jikan=async path=>helpers.getJson("https://api.jikan.moe/v4"+path);
 const fmt=a=>"🎌 *"+(a.title_english||a.title)+"*\n⭐ Score: "+(a.score||"-")+" | Episodes: "+(a.episodes||"?")+"\n📅 "+(a.aired?.string||a.published?.string||"-")+"\n🎭 "+(a.genres||[]).map(g=>g.name).join(", ")+"\n\n"+(a.synopsis||"").slice(0,500)+"\n🔗 "+a.url;
 async function animeCard(m,a){
  if(a.images?.jpg?.image_url){
   const r=await fetch(a.images.jpg.image_url);
   return m.sock.sendMessage(m.chat,{image:Buffer.from(await r.arrayBuffer()),caption:fmt(a)},{quoted:m.msg});
  }return m.send(fmt(a));
 }
 chidex({cmd:"anime",type:"anime"},async m=>{
  if(!m.args)return m.send("Use +anime naruto");
  try{const d=await jikan("/anime?q="+encodeURIComponent(m.args)+"&limit=1");
   if(!d.data?.length)return m.send("No anime found.");
   await animeCard(m,d.data[0]);}catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"manga",type:"anime"},async m=>{
  if(!m.args)return m.send("Use +manga berserk");
  try{const d=await jikan("/manga?q="+encodeURIComponent(m.args)+"&limit=1");
   if(!d.data?.length)return m.send("No manga found.");
   await animeCard(m,d.data[0]);}catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"animesearch",type:"anime"},async m=>{
  if(!m.args)return m.send("Use +animesearch demon");
  try{const d=await jikan("/anime?q="+encodeURIComponent(m.args)+"&limit=10");
   await m.send("🔎 *"+m.args+"*\n\n"+d.data.map((a,i)=>(i+1)+". "+(a.title_english||a.title)+" ⭐"+(a.score||"-")).join("\n"));
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"character",type:"anime"},async m=>{
  if(!m.args)return m.send("Use +character luffy");
  try{const d=await jikan("/characters?q="+encodeURIComponent(m.args)+"&limit=1");
   const c=d.data?.[0];if(!c)return m.send("No character found.");
   const r=await fetch(c.images.jpg.image_url);
   await m.sock.sendMessage(m.chat,{image:Buffer.from(await r.arrayBuffer()),caption:"👤 *"+c.name+"*\n❤️ Favorites: "+c.favorites+"\n\n"+(c.about||"").slice(0,600)},{quoted:m.msg});
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"season",type:"anime"},async m=>{
  try{const d=await jikan("/seasons/now?limit=10");
   await m.send("🌸 *This Season Anime*\n\n"+d.data.map((a,i)=>(i+1)+". "+(a.title_english||a.title)+" ⭐"+(a.score||"-")).join("\n"));
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"airing",type:"anime"},async m=>{
  const day=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"][new Date().getDay()];
  try{const d=await jikan("/schedules?filter="+day+"&limit=10");
   await m.send("📺 *Airing Today ("+day+")*\n\n"+d.data.map((a,i)=>(i+1)+". "+(a.title_english||a.title)).join("\n"));
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"animerec",type:"anime"},async m=>{
  try{const d=await jikan("/random/anime");await animeCard(m,d.data);
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"animenews",type:"anime"},async m=>{
  try{const d=await jikan("/seasons/now?limit=5");
   await m.send("📰 *Trending Anime Now*\n\n"+d.data.map(a=>"• "+(a.title_english||a.title)+" ⭐"+(a.score||"-")+"\n"+a.url).join("\n\n"));
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"animewatch",type:"anime"},async m=>{
  if(!m.args)return m.send("Use +animewatch naruto");
  await m.send("▶️ Watch *"+m.args+"*\nCrunchyroll: https://www.crunchyroll.com/search?q="+encodeURIComponent(m.args)+"\nAniList: https://anilist.co/search/anime?search="+encodeURIComponent(m.args))});
 chidex({cmd:"animegif",type:"anime"},async m=>{
  const cat=["happy","dance","wave","wink","smile"].includes(m.args.trim())?m.args.trim():"happy";
  try{const d=await helpers.getJson("https://api.waifu.pics/sfw/"+cat);
   await gif(m,d.url,"🎌 "+cat);}catch(e){await m.send("❌ "+e.message)}});
};
