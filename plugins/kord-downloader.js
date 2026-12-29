module.exports=(chidex,helpers)=>{
 const url=m=>(m.args||"").trim().split(/\s+/).find(x=>/^https?:\/\//i.test(x));
 const dl=(cmd,audio,ex)=>chidex({cmd,type:"downloader"},async m=>{
  const u=url(m);if(!u)return m.send("Use +"+cmd+" "+ex);
  await helpers.downloadMedia(m,u,audio)});
 dl("ytv",false,"https://youtube.com/watch?v=...");
 dl("yt",false,"https://youtube.com/watch?v=...");
 dl("yta",true,"https://youtube.com/watch?v=...");
 dl("tt",false,"https://vt.tiktok.com/...");
 dl("tiktok",false,"https://vt.tiktok.com/...");
 dl("insta",false,"https://instagram.com/reel/...");
 dl("ig",false,"https://instagram.com/reel/...");
 dl("fb",false,"https://facebook.com/.../videos/...");
 dl("facebook",false,"https://facebook.com/.../videos/...");
 dl("twitter",false,"https://x.com/.../status/...");
 dl("pint",false,"https://pinterest.com/pin/...");
 dl("pinterest",false,"https://pinterest.com/pin/...");
 dl("mediafire",false,"https://mediafire.com/file/...");
 chidex({cmd:"play",type:"downloader"},async m=>{
  if(!m.args)return m.send("Use +play Asake Lonely At The Top");
  await helpers.downloadMedia(m,url(m)||m.args,true)});
 chidex({cmd:"song",type:"downloader"},async m=>{
  if(!m.args)return m.send("Use +song Asake Lonely At The Top");
  await helpers.downloadMedia(m,url(m)||m.args,true)});
 chidex({cmd:"video",type:"downloader"},async m=>{
  if(!m.args)return m.send("Use +video funny cat compilation");
  await helpers.downloadMedia(m,url(m)||("ytsearch1:"+m.args),false)});
 chidex({cmd:"fetch",type:"downloader"},async m=>{
  const u=url(m);if(!u)return m.send("Use +fetch https://example.com/file.pdf");
  try{await m.send("⏳ Fetching...");
   const r=await fetch(u,{headers:{"user-agent":"Mozilla/5.0"}});
   if(!r.ok)throw new Error("HTTP "+r.status);
   const buf=Buffer.from(await r.arrayBuffer());
   if(buf.length>90*1048576)return m.send("❌ File too big (90MB max)");
   const name=decodeURIComponent(u.split("/").pop().split("?")[0])||"file";
   const type=r.headers.get("content-type")||"application/octet-stream";
   await m.sock.sendMessage(m.chat,{document:buf,mimetype:type,fileName:name.includes(".")?name:name+".bin"},{quoted:m.msg});
  }catch(e){await m.send("❌ "+e.message)}});
 chidex({cmd:"gitclone",type:"downloader"},async m=>{
  const g=(m.args||"").match(/github\.com\/([\w.-]+)\/([\w.-]+)/);
  if(!g)return m.send("Use +gitclone https://github.com/user/repo");
  const repo=g[2].replace(/\.git$/,"");
  try{await m.send("⏳ Cloning "+g[1]+"/"+repo+"...");
   for(const branch of["main","master"]){
    const r=await fetch("https://codeload.github.com/"+g[1]+"/"+repo+"/zip/refs/heads/"+branch);
    if(!r.ok)continue;
    const buf=Buffer.from(await r.arrayBuffer());
    if(buf.length>90*1048576)return m.send("❌ Repo too big (90MB max)");
    return m.sock.sendMessage(m.chat,{document:buf,mimetype:"application/zip",fileName:repo+".zip"},{quoted:m.msg})}
   await m.send("❌ Repo/branch no found (private?)");
  }catch(e){await m.send("❌ "+e.message)}});
};
