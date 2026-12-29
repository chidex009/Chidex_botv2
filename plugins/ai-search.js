module.exports=(chidex,helpers)=>{
 const ai=(cmd,pre)=>chidex({cmd,type:"ai"},async m=>{
  if(!m.args)return m.send("Ask something: +"+cmd+" your question");
  await helpers.askAI(m,pre+"\n"+m.args)});
 ai("aisearch","Search-style answer: give direct answer first, then key facts, mention if unsure.");
 ai("mistral","Answer concise and technical.");
 ai("reasoning","Think step by step, show short reasoning, end with final answer.");
 ai("coder","You are expert coder. Give working code with brief explanation.");
 ai("bidara","Answer friendly and simple, Nigerian Pidgin mix.");
 chidex({cmd:"q",type:"misc",desc:"Quote replied message"},async m=>{
  const ctx=m.msg.message?.extendedTextMessage?.contextInfo;
  const q=ctx?.quotedMessage;
  const text=q?.conversation||q?.extendedTextMessage?.text||q?.imageMessage?.caption||q?.videoMessage?.caption;
  if(!text)return m.send("Reply a text message with +q");
  await m.send("💬 \""+text+"\"\n— "+String(ctx.participant||"").split("@")[0])});
 chidex({cmd:"websearch",type:"search"},async m=>{
  if(!m.args)return m.send("Use +websearch query");
  try{
   const r=await fetch("https://lite.duckduckgo.com/lite/?q="+encodeURIComponent(m.args),{headers:{"user-agent":"Mozilla/5.0"}});
   const h=await r.text();
   const res=[...h.matchAll(/<a[^>]+href="([^"]+)"[^>]*class='result-link'[^>]*>([^<]+)<\/a>/g)].slice(0,5);
   if(!res.length)return m.send("No result for "+m.args);
   await m.send("🔎 *"+m.args+"*\n\n"+res.map((x,i)=>(i+1)+". "+x[2].trim()+"\n"+decodeURIComponent(x[1].replace(/^\/\/duckduckgo\.com\/l\/\?uddg=/,"").split("&")[0])).join("\n\n"));
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"img",type:"search"},async m=>{
  if(!m.args)return m.send("Use +img lion");
  try{
   let url=null,title=m.args;
   const d=await helpers.getJson("https://api.openverse.org/v1/images/?q="+encodeURIComponent(m.args)+"&page_size=10");
   const hit=(d.results||[]).find(x=>x.url);
   if(hit){url=hit.url;title=hit.title||m.args}
   if(!url){
    const w=await helpers.getJson("https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=filetype:bitmap%20"+encodeURIComponent(m.args)+"&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json");
    const pages=Object.values(w.query?.pages||{});
    url=pages[0]?.imageinfo?.[0]?.thumburl||pages[0]?.imageinfo?.[0]?.url;
   }
   if(!url)return m.send("No image found for "+m.args);
   const r=await fetch(url,{headers:{"user-agent":"Mozilla/5.0"}});
   if(!r.ok)throw new Error("download fail "+r.status);
   await m.sock.sendMessage(m.chat,{image:Buffer.from(await r.arrayBuffer()),caption:"🖼️ "+title},{quoted:m.msg});
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"npm",type:"search"},async m=>{
  if(!m.args)return m.send("Use +npm baileys");
  try{
   const d=await helpers.getJson("https://registry.npmjs.org/"+encodeURIComponent(m.args.trim()));
   const v=d["dist-tags"]?.latest;
   await m.send("📦 *"+d.name+"* v"+v+"\n"+(d.description||"")+"\n⬇️ npm i "+d.name+"\n🔗 https://npmjs.com/package/"+d.name);
  }catch(e){await m.send("❌ Package no found: "+m.args)}});
 chidex({cmd:"apksearch",type:"search"},async m=>{
  if(!m.args)return m.send("Use +apksearch whatsapp");
  await m.send("📱 *"+m.args+" APK*\nAPKPure: https://apkpure.com/search?q="+encodeURIComponent(m.args)+"\nAPKMirror: https://www.apkmirror.com/?post_type=app_release&searchtype=apk&s="+encodeURIComponent(m.args))});
 chidex({cmd:"subtitlesearch",type:"search"},async m=>{
  if(!m.args)return m.send("Use +subtitlesearch movie name");
  await m.send("🎬 Subtitles for *"+m.args+"*\nhttps://www.opensubtitles.org/en/search2/moviename-"+encodeURIComponent(m.args)+"\nhttps://subscene.com/subtitles/searchbytitle?query="+encodeURIComponent(m.args))});
};
