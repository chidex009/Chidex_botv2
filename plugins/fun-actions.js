const fs=require("fs"),{execFile}=require("child_process");
async function gifVideo(url){const r=await fetch(url,{headers:{"user-agent":"Mozilla/5.0"}});if(!r.ok)throw new Error("gif "+r.status);
 const gif="/tmp/fun-"+Date.now()+".gif",mp4=gif.replace(".gif",".mp4");
 fs.writeFileSync(gif,Buffer.from(await r.arrayBuffer()));
 await new Promise((res,rej)=>execFile("ffmpeg",["-y","-i",gif,"-movflags","faststart","-pix_fmt","yuv420p","-vf","scale=trunc(iw/2)*2:trunc(ih/2)*2",mp4],e=>e?rej(e):res()));
 const buf=fs.readFileSync(mp4);fs.unlink(gif,()=>{});fs.unlink(mp4,()=>{});return buf}
module.exports=(chidex,helpers)=>{
 const ACTIONS=[
  ["kicl","kick","kicked 🦶"],["punch","punch","punched 👊"],["bonk","punch","bonked 🔨"],
  ["bite","bite","bit 😬"],["poke","poke","poked 👉"],["yeet","yeet","yeeted 🚀"],
  ["highfive","highfive","high-fived ✋"],["handshake","handshake","shook hands with 🤝"],
  ["wave","wave","waved at 👋"],["dance","dance","danced with 💃"],["cry","cry","cried at 😭"],
  ["laugh","laugh","laughed at 😂"],["wink","wink","winked at 😉"],["blush","blush","blushed at 😳"],
  ["sleep","sleep","slept on 😴"],["stare","stare","stared at 👀"],["shrug","shrug","shrugged at 🤷"],
  ["facepalm","facepalm","facepalmed at 🤦"],["baka","baka","called baka 😤"],["nom","nom","nommed 🍽️"],
  ["pout","pout","pouted at 🥺"],["happy","happy","is happy with 😊"],["smile","smile","smiled at 🙂"],
  ["thumbsup","thumbsup","gave thumbs up to 👍"],["nod","nod","nodded at 🙂‍↕️"],["yawn","yawn","yawned at 🥱"],
  ["think","think","is thinking about 🤔"],["lurk","lurk","is lurking at 🫣"]
 ];
 const target=m=>{const c=m.msg.message?.extendedTextMessage?.contextInfo||{};
  const alt=c.mentionedJidAlt?.[0]||c.participantAlt;
  const t=c.mentionedJid?.[0]||c.participant;
  const show=alt||t;
  return {name:show?"@"+String(show).split("@")[0].split(":")[0]:(m.args||"somebody"),
          mentions:[alt,t].filter(x=>x&&x.endsWith("@s.whatsapp.net"))}};
 for(const [cmd,cat,verb] of ACTIONS){
  chidex({cmd,type:"fun",desc:verb+" person"},async m=>{
   const t=target(m),cap="✨ "+m.pushName+" "+verb+" "+t.name;
   try{const d=await helpers.getJson("https://nekos.best/api/v2/"+cat);
    const url=d.results?.[0]?.url;if(!url)throw new Error("no gif");
    await m.sock.sendMessage(m.chat,{video:await gifVideo(url),gifPlayback:true,mimetype:"video/mp4",caption:cap,mentions:t.mentions},{quoted:m.msg});
   }catch(e){console.log("FUN-ACTIONS ERR",cmd,e);await m.send("❌ "+cmd+": "+e.message)}});
 }
 chidex({cmd:"funmenu|fun",type:"fun",desc:"Fun actions menu"},async m=>{
  const all=["slap","hug","pat","tickle","feed","smug","cuddle","spank",...ACTIONS.map(a=>a[0])];
  await m.send("🎭 *FUN MENU*\nTag/reply person, e.g. *+kicl @person*\n\n"+all.map(c=>"│ +"+c).join("\n")+"\n\n🎲 Others: +truth +dare +hack +insult +meow");
 });
};
