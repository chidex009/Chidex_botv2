"use strict";
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,downloadMediaMessage,normalizeMessageContent}=require("@whiskeysockets/baileys");
const pino=require("pino"),fs=require("fs"),path=require("path"),{execFile}=require("child_process");
const CONFIG={OWNER_NAME:"Merlin",BOT_NUMBER:process.env.BOT_NUMBER||"2347073456177",OWNER_NUMBER:process.env.OWNER_NUMBER||"2347073456177",VERSION:"v2.0.0",REACT:"⚡"};
const START=Date.now();
let _androidApplied=false;
function androidId(){
 if(_androidApplied)return true;
 if(String(process.env.WA_IDENTITY||"").toLowerCase()==="web")return false;
 try{
  const main=require.resolve("@whiskeysockets/baileys");
  const mod=require(path.join(path.dirname(main),"Utils","validate-connection.js"));
  const {proto}=require("@whiskeysockets/baileys");
  const orig=mod.generateLoginNode;
  if(!orig)throw new Error("generateLoginNode no dey");
  mod.generateLoginNode=(...a)=>{
   const payload=proto.ClientPayload.decode(orig(...a));
   if(payload.userAgent)payload.userAgent.platform=proto.ClientPayload.UserAgent.Platform.ANDROID;
   payload.webInfo=null;
   return proto.ClientPayload.encode(payload).finish()};
  _androidApplied=true;
  console.log("identity: android login, ubuntu pairing");
  return true;
 }catch(e){console.log("android identity fail:",e.message);return false}}
androidId();
function loadStoredMsg(id){
 try{return revive(JSON.parse(fs.readFileSync("vv-store/"+id+".json","utf8")))}
 catch{try{return msgStore.get(id)?.raw||null}catch{return null}}}
global.store={
 loadMessage:async(chat,id)=>loadStoredMsg(id),
 findMsg:async(id)=>loadStoredMsg(id),
 getMessage:async(id)=>loadStoredMsg(id)?.message||null};


const load=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,f),"utf8"))}catch{return d}};
const save=(f,v)=>fs.writeFileSync(path.join(__dirname,f),JSON.stringify(v,null,2));
let MODE=load("mode.json",{mode:"public"}).mode||"public";
let SETTINGS=load("settings.json",{}),ECON=load("economy.json",{}),SUDO=load("sudo.json",[]);
const saveSudo=()=>save("sudo.json",SUDO),msgStore=new Map();
fs.mkdirSync("vv-store",{recursive:true});
const revive=o=>{if(!o||typeof o!=="object")return o;
 if(o.type==="Buffer"&&Array.isArray(o.data))return Buffer.from(o.data);
 for(const k in o)o[k]=revive(o[k]);return o};
const saveRaw=mm=>{try{fs.writeFileSync("vv-store/"+mm.key.id+".json",JSON.stringify(mm))}catch{}};
const loadRaw=id=>{try{return{raw:revive(JSON.parse(fs.readFileSync("vv-store/"+id+".json","utf8")))}}catch{return null}};
const setMode=m=>{MODE=m;save("mode.json",{mode:m})};
const groupSet=j=>(SETTINGS[j]||={});
let VARS=load("vars.json",{prefix:"+"});
const prefixes=()=>{const v=String(VARS.prefix||"+").trim();if(v.startsWith("[")&&v.endsWith("]"))return[...new Set(v.slice(1,-1).replace(/[\s,]/g,"").split(""))].filter(Boolean);return v?[v]:["+"]};
const primaryPrefix=()=>prefixes()[0]||"+";
const commands=[];
function chidex(info,handler){commands.push({...info,handler})}
const findCommand=n=>[...commands].reverse().find(c=>String(c.cmd).toLowerCase().split("|").includes(n));
chidex({cmd:"setvar",type:"config",owner:true},async m=>{const i=m.args.indexOf("=");if(i<1)return m.send("Example:\n+setvar prefix=(\n+setvar prefix=[+.!]\nCurrent prefix: "+prefixes().join(" "));const k=m.args.slice(0,i).trim().toLowerCase(),v=m.args.slice(i+1).trim();if(!v)return m.send("Value empty.");VARS[k]=v;save("vars.json",VARS);await m.send("*Config set successfully!*\n"+k+" = "+(/key|token|secret/.test(k)?v.slice(0,4)+"****"+v.slice(-4):v)+(k==="prefix"?"\nActive prefixes: "+prefixes().join(" "):""))});
chidex({cmd:"getvar",type:"config",owner:true},async m=>{const k=m.args.trim().toLowerCase();await m.send(k?k+" = "+(VARS[k]??"(not set)"):"Vars:\n"+Object.entries(VARS).map(([a,b])=>a+"="+b).join("\n"))});
const num=v=>String(v||"").split("@")[0].split(":")[0].replace(/\D/g,"");
const pick=a=>a[Math.floor(Math.random()*a.length)];
const uptime=()=>{let s=Math.floor((Date.now()-START)/1000),d=Math.floor(s/86400);s%=86400;let h=Math.floor(s/3600);s%=3600;let m=Math.floor(s/60);return d+" day "+h+" hours "+m+" minutes "+(s%60)+" seconds"};
async function getJson(u){const r=await fetch(u,{headers:{"user-agent":"Mozilla/5.0"}});if(!r.ok)throw new Error("API error "+r.status);return r.json()}
function target(m){const q=m.msg.message?.extendedTextMessage?.contextInfo;if(q?.mentionedJid?.[0])return q.mentionedJid[0];if(q?.participant)return q.participant;const n=num(m.args);return n?n+"@s.whatsapp.net":null}
const TMP=path.join(__dirname,"tmp");if(!fs.existsSync(TMP))fs.mkdirSync(TMP);
async function downloadMedia(m,url,audio=false){
 if(!url)return m.send(audio?"Example: *,play Asake Lonely At The Top*":"Send link join am.");
 if(!/^https?:\/\//i.test(url)){if(!audio)return m.send("Send link join am.");url="ytsearch1:"+url}
 await m.send(audio?"🎵 Downloading audio...":"⏳ Downloading...");
 if(audio){try{let vid=url;if(vid.startsWith("ytsearch1:")){vid=await new Promise((res,rej)=>execFile("./yt-dlp",["--flat-playlist","--print","%(id)s",url],(e,o)=>o.trim()?res(o.trim().split(/\s/)[0]):rej(new Error("Song no found"))));vid="https://www.youtube.com/watch?v="+vid}const j=await getJson("https://apis.davidcyriltech.my.id/download/ytmp3?url="+encodeURIComponent(vid));const dl=j.result&&j.result.download_url;if(!dl)throw new Error("API no give link, try again");const title=((j.result.title)||"chidex").replace(/[^\w -]/g,"").slice(0,60);const r=await fetch(dl);if(!r.ok)throw new Error("File download fail "+r.status);const buffer=Buffer.from(await r.arrayBuffer());if(buffer.length<10000)throw new Error("File too small, try again");fs.mkdirSync("songs",{recursive:true});fs.writeFileSync("songs/"+title+".mp3",buffer);await m.sock.sendMessage(m.chat,{audio:buffer,mimetype:"audio/mpeg",fileName:title+".mp3"},{quoted:m.msg});return}catch(e){return m.send("❌ Download failed.\n"+e.message)}}
 const id=Date.now()+Math.floor(Math.random()*9999),out=path.join(TMP,id+".%(ext)s");
 const args=audio?["-i","-x","--audio-format","mp3","--no-playlist","-o",out,url]:["-f","best[ext=mp4]/best","--no-playlist","--max-filesize","90M","-o",out,url];
 if(fs.existsSync("cookies.txt"))args.splice(args.length-1,0,"--cookies","cookies.txt");
 try{await new Promise((res,rej)=>execFile("./yt-dlp",args,{maxBuffer:20971520},(e,o,err)=>fs.readdirSync(TMP).some(x=>x.startsWith(id+"."))?res(o):e?rej(new Error((err||e.message||"").slice(-400))):res(o)));
 const f=fs.readdirSync(TMP).find(x=>x.startsWith(id+"."));if(!f)throw new Error("File no show.");
 const full=path.join(TMP,f),buffer=fs.readFileSync(full);
 await m.sock.sendMessage(m.chat,audio?{audio:buffer,mimetype:"audio/mpeg",fileName:"chidex.mp3"}:{video:buffer,caption:"✅ Downloaded by *chidex*"},{quoted:m.msg});
 fs.mkdirSync("songs",{recursive:true});fs.copyFileSync(full,"songs/"+f);fs.unlinkSync(full)}catch(e){await m.send(/ENOENT/.test(e.message)?"❌ yt-dlp never install yet.":"❌ Download failed.\n"+e.message)}}
chidex({cmd:"menu|help",type:"help"},async m=>{
 const wanted=m.args.toLowerCase(),types={};
 for(const c of commands)(types[c.type||"misc"]||=[]).push(c);
 let t="```┌────═━┈ chidex ┈━═────┐\n ✇ ▸ Owner: Merlin\n ✇ ▸ User: "+(m.pushName||"User")+"\n ✇ ▸ Plugins: "+commands.length+"\n ✇ ▸ Uptime: "+uptime()+"\n ✇ ▸ Memory: "+(process.memoryUsage().rss/1048576).toFixed(1)+" MB\n ✇ ▸ Version: v2.0.0\n ✇ ▸ Platform: "+(process.env.P_SERVER_UUID?"pterodactyl(panel)":process.platform)+"\n└───────═━┈┈━═──────┘```";
 const box=(type,list,seen)=>{const names=[...new Set(list.map(c=>String(c.cmd).split("|")[0]))].filter(n=>!seen.has(n)&&seen.add(n));return names.length?"\n\n ┏ "+type.toUpperCase()+" ┓\n┍   ─┉─ • ─┉─    ┑\n"+names.map(n=>"│ +"+n).join("\n")+"\n┕    ─┉─ • ─┉─   ┙":""};
 if(wanted){t+=types[wanted]?box(wanted,types[wanted],new Set()):"\n\nNo category: "+wanted}
 else{const seen=new Set();t+="\n\n ┏ CATEGORIES ┓\n┍   ─┉─ • ─┉─    ┑";for(const[type,list]of Object.entries(types)){const n=[...new Set(list.map(c=>String(c.cmd).split("|")[0]))].filter(x=>!seen.has(x)&&seen.add(x)).length;if(n)t+="\n│ +menu "+type+" ("+n+")"}t+="\n┕    ─┉─ • ─┉─   ┙"}
 await m.send(t+"\n\nTip: +list for all commands, +menu [category]")});
chidex({cmd:"list",type:"help"},async m=>{const types={};for(const c of commands)(types[c.type||"misc"]||=[]).push(c);const seen=new Set();let t="```┌────═━┈ chidex ┈━═────┐\n ✇ ▸ Owner: Merlin\n ✇ ▸ User: "+(m.pushName||"User")+"\n ✇ ▸ Plugins: "+commands.length+"\n ✇ ▸ Uptime: "+uptime()+"\n ✇ ▸ Memory: "+(process.memoryUsage().rss/1048576).toFixed(1)+" MB\n ✇ ▸ Version: v2.0.0\n ✇ ▸ Platform: "+(process.env.P_SERVER_UUID?"pterodactyl(panel)":process.platform)+"\n└───────═━┈┈━═──────┘```";for(const[type,list]of Object.entries(types)){const names=[...new Set(list.map(c=>String(c.cmd).split("|")[0]))].filter(n=>!seen.has(n)&&seen.add(n));if(names.length)t+="\n\n ┏ "+type.toUpperCase()+" ┓\n┍   ─┉─ • ─┉─    ┑\n"+names.map(n=>"│ +"+n).join("\n")+"\n┕    ─┉─ • ─┉─   ┙"}await m.send(t+"\n\nTip: Use +menu [category]")});
chidex({cmd:"alive|bot",type:"bot"},async m=>m.send("✅ *chidex is alive!*\nMode: *"+MODE+"*\nUptime: "+uptime()));
chidex({cmd:"uptime|runtime",type:"bot"},async m=>m.send(`\`\`\`╔════════════════════════╗
╠ 🤖 Chidex RUNTIME Status     ╣
╠════════════════════════╝
╠ ⏰ Uptime: ${uptime()}
╠ 💾 Memory: ${(process.memoryUsage().rss/1048576).toFixed(2)} MB
╠ 🔄 Process ID: ${process.pid}
╠ 📅 Time: ${new Date().toLocaleString()}
╠ 🚀 Node: ${process.version}
╠ 💻 Platform: ${process.platform}
╠ 🔗 Repo: https://github.com/chidex009/Chidex_botv2
╠
╠ ✨ Bot is running smoothly!
╚════════════════════════\`\`\``));
chidex({cmd:"owner",type:"bot"},async m=>m.send("👑 Owner: Merlin\nwa.me/"+CONFIG.OWNER_NUMBER));
chidex({cmd:"id|jid",type:"user"},async m=>m.send("👤 Sender: "+m.sender+"\n💬 Chat: "+m.chat));
chidex({cmd:"private",type:"config",owner:true},async m=>{setMode("private");await m.send("🔒 PRIVATE mode.")});
chidex({cmd:"public",type:"config",owner:true},async m=>{setMode("public");await m.send("🌍 PUBLIC mode.")});
chidex({cmd:"mode",type:"config",owner:true},async m=>{const v=m.args.toLowerCase();if(v==="private"||v==="public"){setMode(v);return m.send("⚙️ Mode: *"+v.toUpperCase()+"*")}await m.send("⚙️ Current mode: *"+MODE.toUpperCase()+"*")});
chidex({cmd:"setsudo",type:"config",owner:true},async m=>{const t=target(m);if(!t)return m.send("Tag person: *+setsudo @user*");if(!SUDO.includes(num(t)))SUDO.push(num(t));saveSudo();await m.send("✅ @"+num(t)+" don become sudo.")});
chidex({cmd:"delsudo",type:"config",owner:true},async m=>{const t=target(m);if(!t)return m.send("Tag person: *+delsudo @user*");SUDO=SUDO.filter(x=>x!==num(t));saveSudo();await m.send("🗑️ @"+num(t)+" sudo removed.")});
chidex({cmd:"getsudo|listsudo",type:"config",owner:true},async m=>m.send(SUDO.length?"👑 Sudo:\n"+SUDO.map(x=>"• wa.me/"+x).join("\n"):"No sudo yet."));
chidex({cmd:"antidelete",type:"config",owner:true},async m=>{const s=groupSet(m.chat);s.antidelete=m.args.toLowerCase()!=="off";save("settings.json",SETTINGS);await m.send("🕵️ Anti-delete: *"+(s.antidelete?"ON":"OFF")+"*")});
async function askAI(m,prompt){
 if(!prompt)return m.send("Ask question join am.");
 const sent=await m.send("🤖 Thinking...");
 try{
  const answer=(await aiText("You are Merlin, AI assistant inside Chidex WhatsApp bot. The bot owner/creator is Chidex (also called Merlin). If asked who owns/created you or the bot, answer Chidex. Never claim Google, OpenAI, or Meta created/owns this bot. Reply naturally, Nigerian Pidgin if user uses it.\nUser: "+prompt)).slice(0,4000);
  await m.sock.sendMessage(m.chat,{text:answer,edit:sent.key});
 }catch(e){
  await m.sock.sendMessage(m.chat,{text:"❌ "+e.message,edit:sent.key}).catch(()=>m.send("❌ "+e.message))}}
for(const n of["openai","gpt","gemini","deepseek","llama","chatbot"])chidex({cmd:n,type:"ai"},async m=>askAI(m,m.args));
async function waifuPic(m,k){const d=await getJson("https://api.waifu.pics/sfw/"+k);await m.sock.sendMessage(m.chat,{image:{url:d.url},caption:"✨ "+k},{quoted:m.msg})}
chidex({cmd:"waifu",type:"anime"},async m=>waifuPic(m,"waifu"));
chidex({cmd:"neko",type:"fun"},async m=>waifuPic(m,"neko"));
chidex({cmd:"animequote",type:"anime"},async m=>{const d=await getJson("https://animechan.io/api/v1/quotes/random");await m.send("“"+d.data.content+"”\n\n— "+d.data.character.name+" ("+d.data.anime.name+")")});
for(const act of["slap","hug","kiss","pat","cuddle","tickle","smug","feed"])chidex({cmd:act,type:"fun"},async m=>{
 const t=target(m),d=await getJson("https://api.waifu.pics/sfw/"+act).catch(()=>null);
 const text=t?"@"+num(m.sender)+" "+act+" @"+num(t):m.pushName+" dey "+act+" everybody";
 if(d?.url)await m.sock.sendMessage(m.chat,{image:{url:d.url},caption:text,mentions:[m.sender,t].filter(Boolean)},{quoted:m.msg});else await m.send(text)});
chidex({cmd:"joke",type:"fun"},async m=>{const d=await getJson("https://official-joke-api.appspot.com/random_joke");await m.send(d.setup+"\n\n"+d.punchline)});
chidex({cmd:"wyr",type:"fun"},async m=>m.send(pick(["Would you rather get ₦10m now or ₦100m in 5 years?","Would you rather fly or become invisible?"])));
for(const[cmd,audio]of[["tiktok|tt",0],["instagram|insta|ig",0],["youtube|yt|ytv",0],["ytmp3|yta|play|mp3",1],["facebook|fb",0],["twitter|x",0],["download|dl|autodl",0]])
 chidex({cmd,type:"downloader"},async m=>downloadMedia(m,m.args,!!audio));
chidex({cmd:"calc",type:"utilities"},async m=>{if(!/^[\d+\-*/().\s%]+$/.test(m.args))return m.send("Example: *+calc 25*4*");await m.send("🧮 "+m.args+" = "+Function('"use strict";return('+m.args+")")())});
chidex({cmd:"define",type:"utilities"},async m=>{const d=await getJson("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(m.args));await m.send("📖 *"+d[0].word+"*\n"+d[0].meanings[0].definitions[0].definition)});
chidex({cmd:"wiki",type:"utilities"},async m=>{const d=await getJson("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(m.args.replace(/ /g,"_")));await m.send("📚 *"+d.title+"*\n"+d.extract)});
chidex({cmd:"weather",type:"utilities"},async m=>{
 const g=await getJson("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(m.args||"Abuja")+"&count=1");
 if(!g.results?.[0])return m.send("City no show.");const p=g.results[0];
 const w=await getJson("https://api.open-meteo.com/v1/forecast?latitude="+p.latitude+"&longitude="+p.longitude+"&current=temperature_2m,relative_humidity_2m,wind_speed_10m");
 await m.send("🌦️ *"+p.name+", "+p.country+"*\nTemp: "+w.current.temperature_2m+"°C\nHumidity: "+w.current.relative_humidity_2m+"%\nWind: "+w.current.wind_speed_10m+" km/h")});
chidex({cmd:"bible",type:"utilities"},async m=>{const d=await getJson("https://bible-api.com/"+encodeURIComponent(m.args||"john 3:16"));await m.send("✝️ *"+d.reference+"*\n"+d.text.trim())});
chidex({cmd:"ip",type:"utilities"},async m=>{const d=await getJson("http://ip-api.com/json/"+encodeURIComponent(m.args));await m.send("🌐 "+d.query+"\n"+d.city+", "+d.country+"\nISP: "+d.isp)});
chidex({cmd:"tinyurl",type:"utilities"},async m=>{const r=await fetch("https://tinyurl.com/api-create.php?url="+encodeURIComponent(m.args));await m.send("🔗 "+await r.text())});
chidex({cmd:"readmore",type:"utilities"},async m=>{const[a,b]=m.args.split("|");await m.send((a||"")+"\u200e".repeat(4001)+(b||""))});
chidex({cmd:"ss",type:"utilities"},async m=>{if(!/^https?:\/\//.test(m.args))return m.send("Example: *+ss https://google.com*");await m.sock.sendMessage(m.chat,{image:{url:"https://image.thum.io/get/width/1200/wait/12/noanimate/"+m.args},caption:"📸 "+m.args},{quoted:m.msg})});
const wallet=m=>(ECON[num(m.sender)]||={bal:1000,bank:0,lastDaily:0}),saveEcon=()=>save("economy.json",ECON);
chidex({cmd:"bal|balance",type:"economy"},async m=>{const w=wallet(m);await m.send("💰 Wallet: ₦"+w.bal+"\n🏦 Bank: ₦"+w.bank)});
chidex({cmd:"daily",type:"economy"},async m=>{const w=wallet(m);if(Date.now()-w.lastDaily<86400000)return m.send("⏳ Come back tomorrow.");w.lastDaily=Date.now();w.bal+=5000;saveEcon();await m.send("🎁 Daily: ₦5,000")});
chidex({cmd:"work",type:"economy"},async m=>{const w=wallet(m),e=500+Math.floor(Math.random()*4500);w.bal+=e;saveEcon();await m.send("💼 You earn ₦"+e)});
chidex({cmd:"dep|deposit",type:"economy"},async m=>{const w=wallet(m),a=m.args==="all"?w.bal:parseInt(m.args);if(!a||a>w.bal)return m.send("Amount no correct.");w.bal-=a;w.bank+=a;saveEcon();await m.send("🏦 Deposited ₦"+a)});
chidex({cmd:"with|withdraw",type:"economy"},async m=>{const w=wallet(m),a=m.args==="all"?w.bank:parseInt(m.args);if(!a||a>w.bank)return m.send("Amount no correct.");w.bank-=a;w.bal+=a;saveEcon();await m.send("💸 Withdrawn ₦"+a)});
chidex({cmd:"rob",type:"economy"},async m=>{const t=target(m);if(!t)return m.send("Tag person: *+rob @user*");const me=wallet(m),v=(ECON[num(t)]||={bal:1000,bank:0,lastDaily:0});
 if(Math.random()<0.5&&v.bal>100){const a=Math.floor(v.bal*Math.random()*0.4);v.bal-=a;me.bal+=a;saveEcon();await m.send("🦹 You rob ₦"+a)}
 else{const f=Math.min(me.bal,1000);me.bal-=f;saveEcon();await m.send("🚔 Police catch you! Fine ₦"+f)}});
chidex({cmd:"coinflip|flip",type:"economy"},async m=>m.send("🪙 "+pick(["Heads","Tails"])));
chidex({cmd:"dice",type:"economy"},async m=>m.send("🎲 "+(1+Math.floor(Math.random()*6))));
chidex({cmd:"rps",type:"economy"},async m=>m.send("You: "+(m.args||"?")+"\nBot: "+pick(["rock","paper","scissors"])));
chidex({cmd:"quote",type:"misc"},async m=>{const d=await getJson("https://dummyjson.com/quotes/random");await m.send("“"+d.quote+"”\n— "+d.author)});
chidex({cmd:"fact",type:"misc"},async m=>{const d=await getJson("https://uselessfacts.jsph.pl/api/v2/facts/random?language=en");await m.send("💡 "+d.text)});
chidex({cmd:"ebinary",type:"misc"},async m=>m.send([...m.args].map(c=>c.charCodeAt(0).toString(2).padStart(8,"0")).join(" ")));
chidex({cmd:"dbinary",type:"misc"},async m=>m.send(m.args.split(" ").map(b=>String.fromCharCode(parseInt(b,2))).join("")));
function quotedMsg(m){const q=m.msg.message?.extendedTextMessage?.contextInfo;if(!q?.quotedMessage)return null;return{key:{remoteJid:m.chat,id:q.stanzaId,participant:q.participant},message:q.quotedMessage}}
chidex({cmd:"vvold",type:"utilities"},async m=>{
 const q=quotedMsg(m);if(!q)return m.send("Reply view-once with *+vv*");
 const inner=q.message.viewOnceMessageV2?.message||q.message.viewOnceMessage?.message||q.message;
 const type=inner.imageMessage?"image":inner.videoMessage?"video":null;
 if(!type)return m.send("No be view-once image/video.");
 const buffer=await downloadMediaMessage({key:q.key,message:inner},"buffer",{});
 await m.sock.sendMessage(m.chat,{[type]:buffer,caption:"👀 View once opened by chidex"},{quoted:m.msg})});
chidex({cmd:"photo|toimg",type:"converter"},async m=>{const q=quotedMsg(m);if(!q?.message.stickerMessage)return m.send("Reply sticker with *+photo*");const b=await downloadMediaMessage(q,"buffer",{});await m.sock.sendMessage(m.chat,{image:b},{quoted:m.msg})});
chidex({cmd:"tomp3",type:"converter"},async m=>{const q=quotedMsg(m);if(!q?.message.videoMessage)return m.send("Reply video with *+tomp3*");const b=await downloadMediaMessage(q,"buffer",{});await m.sock.sendMessage(m.chat,{audio:b,mimetype:"audio/mpeg"},{quoted:m.msg})});
const groupCmd=(cmd,fn)=>chidex({cmd,type:"group",group:true,admin:true},fn);
groupCmd("tagall|all",async m=>{const meta=await m.sock.groupMetadata(m.chat),j=meta.participants.map(p=>p.id);await m.sock.sendMessage(m.chat,{text:(m.args||"📢 Attention!")+"\n\n"+j.map(x=>"@"+num(x)).join(" "),mentions:j},{quoted:m.msg})});
groupCmd("mute|lock",async m=>{await m.sock.groupSettingUpdate(m.chat,"announcement");await m.send("🔒 Locked.")});
groupCmd("unmute|unlock",async m=>{await m.sock.groupSettingUpdate(m.chat,"not_announcement");await m.send("🔓 Unlocked.")});
groupCmd("invite",async m=>m.send("🔗 https://chat.whatsapp.com/"+await m.sock.groupInviteCode(m.chat)));
groupCmd("revoke|reset",async m=>{await m.sock.groupRevokeInvite(m.chat);await m.send("♻️ Link reset.")});
groupCmd("gname",async m=>{await m.sock.groupUpdateSubject(m.chat,m.args);await m.send("✅ Name changed.")});
groupCmd("gdesc",async m=>{await m.sock.groupUpdateDescription(m.chat,m.args);await m.send("✅ Description changed.")});
for(const[cmd,action,label]of[["add","add","added"],["kick","remove","removed"],["promote","promote","promoted"],["demote","demote","demoted"]])
 groupCmd(cmd,async m=>{const t=target(m);if(!t)return m.send("Tag/reply person.");await m.sock.groupParticipantsUpdate(m.chat,[t],action);await m.send("✅ @"+num(t)+" "+label+".")});
groupCmd("antilink",async m=>{const s=groupSet(m.chat);s.antilink=m.args.toLowerCase()!=="off";save("settings.json",SETTINGS);await m.send("🛡️ Antilink: *"+(s.antilink?"ON":"OFF")+"*")});
groupCmd("events|welcome",async m=>{const s=groupSet(m.chat);s.welcome=m.args.toLowerCase()!=="off";save("settings.json",SETTINGS);await m.send("👋 Welcome: *"+(s.welcome?"ON":"OFF")+"*")});
groupCmd("warn",async m=>{const t=target(m);if(!t)return m.send("Tag person.");const s=groupSet(m.chat);s.warns||={};s.warns[num(t)]=(s.warns[num(t)]||0)+1;save("settings.json",SETTINGS);await m.send("⚠️ @"+num(t)+" warning "+s.warns[num(t)]+"/3");if(s.warns[num(t)]>=3)await m.sock.groupParticipantsUpdate(m.chat,[t],"remove")});
chidex({cmd:"ginfo",type:"group",group:true},async m=>{const meta=await m.sock.groupMetadata(m.chat);await m.send("👥 *"+meta.subject+"*\nMembers: "+meta.participants.length)});
chidex({cmd:"join",type:"group",owner:true},async m=>{if(!(m.msg.key.fromMe||num(m.sender)===num(CONFIG.OWNER_NUMBER)))return m.send("⛔ Owner alone fit use this command, sudo no reach.");await m.sock.groupAcceptInvite(m.args.split("/").pop());await m.send("✅ Joined.")});
chidex({cmd:"leave",type:"group",group:true,owner:true},async m=>{if(!(m.msg.key.fromMe||num(m.sender)===num(CONFIG.OWNER_NUMBER)))return m.send("⛔ Owner alone fit use this command, sudo no reach.");await m.send("👋 Bye.");await m.sock.groupLeave(m.chat)});
chidex({cmd:"delete|del",type:"group",group:true,admin:true},async m=>{const q=m.msg.message?.extendedTextMessage?.contextInfo;if(!q?.stanzaId)return m.send("Reply message with *+delete*");await m.sock.sendMessage(m.chat,{delete:{remoteJid:m.chat,fromMe:false,id:q.stanzaId,participant:q.participant}})});
function safePath(name){
 const clean=String(name||"").replace(/\\/g,"/").replace(/^\/+/,"");
 if(!clean||clean.includes("..")||clean.startsWith("session/")||clean===".env")throw new Error("That file no allowed.");
 const full=path.resolve(__dirname,clean);
 if(!full.startsWith(path.resolve(__dirname)))throw new Error("Outside panel folder no allowed.");
 return{clean,full}}
async function aiText(prompt){
 const K=n=>VARS[n]||process.env[n.toUpperCase()]||"";
 const providers={
  gemini:{key:K("gemini_api_key")||K("google_api_key")},
  openai:{key:K("openai_api_key"),url:"https://api.openai.com/v1/chat/completions",model:VARS.openai_model||"gpt-4o-mini"},
  deepseek:{key:K("deepseek_api_key"),url:"https://api.deepseek.com/chat/completions",model:VARS.deepseek_model||"deepseek-chat"},
  groq:{key:K("groq_api_key"),url:"https://api.groq.com/openai/v1/chat/completions",model:VARS.groq_model||"llama-3.3-70b-versatile"},
  openrouter:{key:K("openrouter_api_key"),url:"https://openrouter.ai/api/v1/chat/completions",model:VARS.openrouter_model||"meta-llama/llama-3.3-70b-instruct"}};
 const order=[String(VARS.ai_provider||"").toLowerCase(),...Object.keys(providers)].filter((x,i,a)=>providers[x]?.key&&a.indexOf(x)===i);
 if(!order.length)throw new Error("No AI key set. Use setvar gemini_api_key=... or openai_api_key=...");
 let lastErr;
 for(const name of order){const pr=providers[name];try{
  if(name==="gemini"){const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+(VARS.gemini_model||"gemini-3.5-flash-lite")+":generateContent",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":pr.key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error("Gemini error "+r.status+": "+(d.error?.message||"unknown"));const text=d.candidates?.[0]?.content?.parts?.map(x=>x.text||"").join("").trim();if(text)return text;throw new Error("Gemini return empty answer.")}
  const r=await fetch(pr.url,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+pr.key},body:JSON.stringify({model:pr.model,messages:[{role:"user",content:prompt}]})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(name+" error "+r.status+": "+(d.error?.message||"unknown"));const text=d.choices?.[0]?.message?.content?.trim();if(text)return text;throw new Error(name+" return empty answer.")
 }catch(e){lastErr=e;console.log("AI provider failed:",name,e.message)}}
 throw lastErr}
function listFiles(dir=__dirname,base="",depth=0,out=[]){
 if(depth>2)return out;
 for(const f of fs.readdirSync(dir)){
  if(["session","node_modules","tmp"].includes(f))continue;
  const rel=base?base+"/"+f:f,full=path.join(dir,f);
  if(fs.statSync(full).isDirectory())listFiles(full,rel,depth+1,out);
  else out.push(rel)}
 return out}
async function getSource(src){
 if(/^https?:\/\//i.test(src)){
  const gh=src.match(/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?(?:\/(blob|tree)\/([^/]+)\/(.+?))?(?:[?#].*)?$/i);
  if(gh&&gh[3]==="blob")src="https://raw.githubusercontent.com/"+gh[1]+"/"+gh[2]+"/"+gh[4]+"/"+gh[5];
  else if(gh){
   const api="https://api.github.com/repos/"+gh[1]+"/"+gh[2]+"/git/trees/HEAD?recursive=1";
   const r=await fetch(api,{headers:{"user-agent":"Mozilla/5.0",accept:"application/vnd.github+json"}});
   if(!r.ok)throw new Error("GitHub error "+r.status+" (repo private or no exist?)");
   const tree=(await r.json()).tree||[];
   const files=tree.filter(x=>x.type==="blob");
   const score=f=>/package\.json$/i.test(f)?0:/readme/i.test(f)?1:/(^|\/)(index|main|bot|app)\.js$/i.test(f)?2:/\.js$/i.test(f)?3:/\.(json|md|txt)$/i.test(f)?4:9;
   const pick=files.filter(x=>score(x.path)<9&&(x.size||0)<200000&&!/node_modules|package-lock/i.test(x.path)).sort((a,b)=>score(a.path)-score(b.path)).slice(0,12);
   let out="REPO: "+gh[1]+"/"+gh[2]+"\nFILES ("+files.length+"):\n"+files.slice(0,200).map(x=>x.path).join("\n")+"\n";
   for(const f of pick){
    try{const rr=await fetch("https://raw.githubusercontent.com/"+gh[1]+"/"+gh[2]+"/HEAD/"+f.path.split("/").map(encodeURIComponent).join("/"));
    if(rr.ok)out+="\n\n===== FILE: "+f.path+" =====\n"+(await rr.text()).slice(0,8000)}catch{}}
   return out.slice(0,70000)}
  const gl=src.match(/gitlab\.com\/(.+?)\/-\/blob\/(.+)$/i);
  if(gl)src="https://gitlab.com/"+gl[1]+"/-/raw/"+gl[2];
  const r=await fetch(src,{headers:{"user-agent":"Mozilla/5.0"}});
  if(!r.ok)throw new Error("Link error "+r.status);
  return await r.text()}
 return fs.readFileSync(safePath(src).full,"utf8")}
async function queueEdit(m,clean,full,content,old=""){
 content=String(content);
 const block=content.match(/```(?:js|javascript|html)?\n([\s\S]*?)```/i);
 if(block)content=block[1];
 content=content.trim();
 if(content.length<20)return m.send("❌ Result too short. Nothing staged.");
 if(clean.endsWith(".js")){
  fs.writeFileSync(".pending-check.js",content);
  try{await new Promise((res,rej)=>execFile(process.execPath,["--check",".pending-check.js"],e=>e?rej(e):res()))}
  catch(e){fs.unlinkSync(".pending-check.js");return m.send("❌ Syntax error, nothing staged.\n"+e.message.slice(0,500))}
  fs.unlinkSync(".pending-check.js")}
 fs.writeFileSync("pending-edit.content",content);
 fs.writeFileSync("pending-edit.json",JSON.stringify({clean,full,old,at:Date.now()}));
 const oldLines=old?old.split("\n").length:0,newLines=content.split("\n").length;
 return m.send("🧙 *Pending edit, never save yet*\n📄 File: "+clean+"\n📏 "+old.length+" → "+content.length+" chars, "+oldLines+" → "+newLines+" lines\n\nReply *Merlin approve* make I save + upload am, or *Merlin cancel* make I throway am.")}
async function approvePending(m){
 if(!fs.existsSync("pending-edit.json"))return m.send("No pending edit dey.");
 const{clean,full,old}=JSON.parse(fs.readFileSync("pending-edit.json","utf8"));
 const content=fs.readFileSync("pending-edit.content","utf8");
 fs.mkdirSync(path.dirname(full),{recursive:true});
 if(fs.existsSync(full))fs.writeFileSync(full+".bak",old);
 fs.writeFileSync(full,content);
 if(clean.endsWith(".js")){
  try{await new Promise((res,rej)=>execFile(process.execPath,["--check",full],e=>e?rej(e):res()))}
  catch(e){if(old)fs.writeFileSync(full,old);return m.send("❌ Syntax error, I rollback am.\n"+e.message.slice(0,500))}}
 fs.unlinkSync("pending-edit.json");fs.unlinkSync("pending-edit.content");
 await m.send("✅ Approved, saved *"+clean+"*. Uploading...");
 try{
  const out=await new Promise((res,rej)=>execFile("sh",["-c","git add -- "+JSON.stringify(clean)+" && (git diff --cached --quiet && echo NOCHANGE || (git commit -m "+JSON.stringify("merlin: update "+clean)+" && git push))"],{timeout:120000},(e,o,err)=>e?rej(new Error((err||o||e.message).slice(-400))):res(o)));
  await m.send("🚀 Uploaded.\n"+String(out).slice(-300)+"\nType *,restart* make e load.")}
 catch(e){await m.send("⚠️ Saved but upload fail: "+e.message)}}
async function cancelPending(m){
 if(!fs.existsSync("pending-edit.json"))return m.send("No pending edit dey.");
 const{clean}=JSON.parse(fs.readFileSync("pending-edit.json","utf8"));
 fs.unlinkSync("pending-edit.json");fs.unlinkSync("pending-edit.content");
 return m.send("🗑️ Cancelled. *"+clean+"* no change, nothing upload.")}
async function handleMerlin(m,prompt){if(/^(hi|hello|hey|yo)[!. ]*$/i.test(prompt.trim()))return m.send("🧙 Yo Merlin, I dey. Wetin we dey build?");
 const low=prompt.toLowerCase();
 if(/^(approve|yes approve|confirm)$/.test(low.trim()))return approvePending(m);
 if(/^(cancel|no cancel|reject)$/.test(low.trim()))return cancelPending(m);
 let fixMatch=prompt.match(/^(?:scan yourself|check yourself|scan for bugs|fix yourself|fix bugs?|fix errors?)\b[:\-]?\s*([\s\S]*)$/i)||prompt.match(/^fix(?: this| it)?\b[:\-]?\s*([\s\S]*)$/i);
 if(fixMatch&&!/^[\w./-]+\.(js|json|txt|md|html)\b/i.test((fixMatch[1]||"").trim()))return selfFix(m,(fixMatch[1]||"").trim());
 if(/^(list|show) files?$/.test(low))
  return m.send("📁 Panel files:\n"+listFiles().map(f=>"• "+f).join("\n").slice(0,3500));
 let match;
 match=prompt.match(/^(export|send|download)(\s+file)?\s+(https?:\/\/\S+)$/i);
 if(match){
  const url=match[3];
  const gh=url.match(/github\.com\/([^/]+)\/([^/#?]+?)(?:\.git)?(?:\/blob\/([^/]+)\/(.+?))?(?:[?#].*)?$/i);
  let dl=url,name=url.split("/").pop().split("?")[0]||"download";
  if(gh&&gh[3]){dl="https://raw.githubusercontent.com/"+gh[1]+"/"+gh[2]+"/"+gh[3]+"/"+gh[4];name=gh[4].split("/").pop()}
  else if(gh){dl="https://codeload.github.com/"+gh[1]+"/"+gh[2]+"/zip/HEAD";name=gh[2]+".zip"}
  await m.send("🧙 Downloading from GitHub: "+name+" ...");
  const r=await fetch(dl,{headers:{"user-agent":"Mozilla/5.0"}});
  if(!r.ok)return m.send("❌ GitHub error "+r.status+" (repo private or link wrong?)");
  const buf=Buffer.from(await r.arrayBuffer());
  if(buf.length>52428800)return m.send("❌ Too big: "+(buf.length/1048576).toFixed(1)+" MB");
  await m.sock.sendMessage(m.chat,{document:buf,fileName:name,mimetype:"application/octet-stream",caption:"📤 From GitHub: "+name+" ("+(buf.length/1048576).toFixed(2)+" MB)"},{quoted:m.msg});
  return}
 match=prompt.match(/^(export|send|download)(\s+file)?\s+(\S+)$/i);
 if(match&&!/^(all|bot|plugins?)$/i.test(match[3])){
  const{clean,full}=safePath(match[3]);
  if(!fs.existsSync(full)||fs.statSync(full).isDirectory())return m.send("❌ File no dey: "+clean);
  const buf=fs.readFileSync(full);
  if(buf.length>10485760)return m.send("❌ "+clean+" too big: "+(buf.length/1048576).toFixed(1)+" MB");
  await m.sock.sendMessage(m.chat,{document:buf,fileName:path.basename(clean),mimetype:"application/octet-stream",caption:"📤 Export: "+clean+" ("+buf.length+" chars)"},{quoted:m.msg});
  return}
 match=prompt.match(/^export\s+(all|bot|plugins?)$/i);
 if(match){
  await m.send("🧙 Packing export...");
  const out="/tmp/chidex-export.tar.gz";
  const args=match[1]==="plugins"||match[1]==="plugin"?["-czf",out,"plugins"]:["-czf",out,"--exclude=session","--exclude=node_modules","--exclude=tmp","--exclude=songs","--exclude=*.bak","--exclude=bot-sent.json","."];
  await new Promise((res,rej)=>execFile("tar",args,{cwd:__dirname},e=>e?rej(e):res()));
  const buf=fs.readFileSync(out);
  await m.sock.sendMessage(m.chat,{document:buf,fileName:"chidex-export.tar.gz",mimetype:"application/gzip",caption:"📤 Export ready ("+(buf.length/1048576).toFixed(2)+" MB). Session no inside."},{quoted:m.msg});
  return}
 match=prompt.match(/^read\s+(\S+)(?:\s+(\d+))?$/i);
 if(match){
  const{clean,full}=safePath(match[1]),content=fs.readFileSync(full,"utf8");
  const part=Math.max(1,parseInt(match[2]||"1")),start=(part-1)*3000;
  return m.send("📄 *"+clean+"* part "+part+"/"+Math.ceil(content.length/3000)+"\n\n"+content.slice(start,start+3000))}
 match=prompt.match(/^search\s+(.+)$/i);
 if(match){
  const q=match[1].toLowerCase(),hits=[];
  for(const f of listFiles()){
   if(!/\.(js|json|txt|md)$/i.test(f))continue;
   fs.readFileSync(path.join(__dirname,f),"utf8").split("\n").forEach((line,i)=>{
    if(line.toLowerCase().includes(q)&&hits.length<20)hits.push(f+":"+(i+1)+" "+line.trim().slice(0,100))})}
  return m.send(hits.length?"🔎 Results:\n"+hits.join("\n"):"No result.")}
 match=prompt.match(/^clone\s+(https?:\/\/\S+)\s+(?:to|as)\s+(\S+)$/i);
 if(match){
  await m.send("🧙 Downloading...");
  const content=await getSource(match[1]),{clean,full}=safePath(match[2]);
  return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
 match=prompt.match(/^replicate\s+command\s+(\S+)\s+from\s+(\S+)(?:\s*[:\-]\s*([\s\S]+))?$/i);
 if(match){
  const name=match[1].toLowerCase().replace(/[^\w-]/g,"");
  await m.send("🧙 Rebuilding *+"+name+"* for chidex...");
  const source=(await getSource(match[2])).slice(0,12000);
  const content=await aiText("Reimplement behavior of '"+name+"' WhatsApp command from source. Do not copy verbatim; write fresh code. Output ONLY CommonJS plugin:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\""+name+"\",type:\"plugin\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName. helpers: num,pick,getJson,target,downloadMedia,askAI. CONVERT other frameworks to chidex: kord/cmd registration -> chidex({cmd,type},async m=>{}); m.client -> m.sock; m.ownerJid -> CONFIG.OWNER_NUMBER+\"@s.whatsapp.net\"; global.store.loadMessage(chat,id)/findMsg(id) -> global.store.loadMessage(m.chat,id) (already provided, returns raw message or null, message may be missing for view-once envelope); m.quoted -> const ctx=m.msg.message?.extendedTextMessage?.contextInfo; const quotedId=ctx?.stanzaId; const stored=quotedId?await global.store.loadMessage(m.chat,quotedId):null; m.client.dlandsave(mediaObj) -> downloadMediaMessage({key:stored.key,message:inner},\"buffer\",{}) using helpers if available else require(\"@whiskeysockets/baileys\").downloadMediaMessage; never use m.quoted, m.client, dlandsave, wtype, or global.store internals from source.\nExtra: "+(match[3]||"none")+"\nSOURCE:\n"+source);
  const{clean,full}=safePath("plugins/"+name+".js");
  return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
 match=prompt.match(/^make\s+command\s+(\S+)\s*[:\-]\s*([\s\S]+)$/i);
 if(match){
  const name=match[1].toLowerCase().replace(/[^\w-]/g,"");
  await m.send("🧙 Building *+"+name+"*...");
  const content=await aiText("Write ONLY CommonJS WhatsApp plugin:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\""+name+"\",type:\"plugin\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName. helpers: num,pick,getJson,target,downloadMedia,askAI. CONVERT other frameworks to chidex: kord/cmd registration -> chidex({cmd,type},async m=>{}); m.client -> m.sock; m.ownerJid -> CONFIG.OWNER_NUMBER+\"@s.whatsapp.net\"; global.store.loadMessage(chat,id)/findMsg(id) -> global.store.loadMessage(m.chat,id) (already provided, returns raw message or null, message may be missing for view-once envelope); m.quoted -> const ctx=m.msg.message?.extendedTextMessage?.contextInfo; const quotedId=ctx?.stanzaId; const stored=quotedId?await global.store.loadMessage(m.chat,quotedId):null; m.client.dlandsave(mediaObj) -> downloadMediaMessage({key:stored.key,message:inner},\"buffer\",{}) using helpers if available else require(\"@whiskeysockets/baileys\").downloadMediaMessage; never use m.quoted, m.client, dlandsave, wtype, or global.store internals from source.\nCommand should: "+match[2]);
  const{clean,full}=safePath("plugins/"+name+".js");
  return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
 match=prompt.match(/^scan\s+(\S+)$/i);
 if(match){
  await m.send("🧙 Merlin dey scan...");
  const src=await getSource(match[1]);
  const cmds=[...src.matchAll(/(?:cmd|command|pattern)\s*[:=]\s*["'`]([^"'`]+)["'`]|case\s+["'`]([^"'`]+)["'`]/gi)].map(x=>(x[1]||x[2]||"").split("|")[0]).filter(Boolean);
  const imports=[...src.matchAll(/require\(["'`]([^"'`]+)["'`]\)|from\s+["'`]([^"'`]+)["'`]/g)].map(x=>x[1]||x[2]).filter(Boolean);
  const funcs=[...src.matchAll(/(?:async\s+)?function\s+(\w+)|const\s+(\w+)\s*=\s*(?:async\s*)?\(/g)].map(x=>x[1]||x[2]).filter(Boolean);
  let summary="";try{summary=await aiText("Summarize what this file/link does in 5 short bullets, main features and risky code. No code.\n\n"+src.slice(0,8000))}catch{}
  return m.send("🔎 *Scan:* "+match[1]+"\nSize: "+src.length+" chars, "+src.split("\n").length+" lines\n\n📦 Imports: "+([...new Set(imports)].join(", ")||"none")+"\n\n⌨️ Commands ("+new Set(cmds).size+"): "+([...new Set(cmds)].slice(0,60).join(", ")||"none")+"\n\n🧩 Functions: "+([...new Set(funcs)].slice(0,30).join(", ")||"none")+"\n\n"+(summary?"📝 "+summary.slice(0,1500):""))}
 match=prompt.match(/^replicate\s+all\s+commands\s+from\s+(\S+)(?:\s*[:\-]\s*([\s\S]+))?$/i);
 if(match){
  await m.send("🧙 Replicating all commands...");
  const source=(await getSource(match[1])).slice(0,12000);
  const content=await aiText("Reimplement WhatsApp commands from source with fresh code, do not copy verbatim. Output ONLY one CommonJS plugin registering every command possible:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\"name\",type:\"plugin\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName. helpers: num,pick,getJson,target,downloadMedia,askAI. CONVERT other frameworks to chidex: kord/cmd registration -> chidex({cmd,type},async m=>{}); m.client -> m.sock; m.ownerJid -> CONFIG.OWNER_NUMBER+\"@s.whatsapp.net\"; global.store.loadMessage(chat,id)/findMsg(id) -> global.store.loadMessage(m.chat,id) (already provided, returns raw message or null, message may be missing for view-once envelope); m.quoted -> const ctx=m.msg.message?.extendedTextMessage?.contextInfo; const quotedId=ctx?.stanzaId; const stored=quotedId?await global.store.loadMessage(m.chat,quotedId):null; m.client.dlandsave(mediaObj) -> downloadMediaMessage({key:stored.key,message:inner},\"buffer\",{}) using helpers if available else require(\"@whiskeysockets/baileys\").downloadMediaMessage; never use m.quoted, m.client, dlandsave, wtype, or global.store internals from source. If API/package unavailable, reply clear message instead of crashing. Extra: "+(match[2]||"none")+"\nSOURCE:\n"+source);
  const{clean,full}=safePath("plugins/replicated.js");
  return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
 match=prompt.match(/^replicate\s+site\s+(https?:\/\/\S+)(?:\s+(?:to|as)\s+(\S+))?$/i);
 if(match){
  await m.send("🧙 Scanning site, rebuilding...");
  const html=(await getSource(match[1])).slice(0,12000);
  const content=await aiText("Recreate similar single-file HTML page, fresh code, inline CSS/JS only. Keep layout/colors/text structure. Output ONLY HTML.\nSOURCE:\n"+html);
  const{clean,full}=safePath(match[2]||"site.html");
  return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
 match=prompt.match(/^replicate\s+(https?:\/\/\S+|\S+\.\w+)(?:\s+(?:to|as)\s+(\S+))?$/i);
 if(match){
  await m.send("🧙 Replicating file...");
  const source=await getSource(match[1]);
  const dest=match[2]||match[1].split("/").pop().split("?")[0]||"replicated.txt";
  const{clean,full}=safePath(dest);
  return queueEdit(m,clean,full,source,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
 match=prompt.match(/^(edit|create|update|change)\s+(\S+)\s*[:\-]\s*([\s\S]+)$/i);
 if(match){
  const{clean,full}=safePath(match[2]);
  const old=fs.existsSync(full)?fs.readFileSync(full,"utf8"):"";
  if(old.length>12000)return m.send("⚠️ "+clean+" too big ("+old.length+" chars).");
  await m.send("🧙 Preparing change for *"+clean+"*...");
  const content=await aiText("Edit file "+clean+". Instruction: "+match[3]+"\nReturn ONLY complete file, no markdown. Keep working code.\nCURRENT:\n"+old);
  return queueEdit(m,clean,full,content,old)}
 
// Added by plugin
if (m.body && /delete (the )?old ping/i.test(m.body)) {
  await m.send("🗑️ Deleting old ping files...");
  // Add your delete file logic here
}

const fileMatch=prompt.match(/([\w./-]+\.(?:js|json|txt|md|html))\b/i);
 if(fileMatch&&/\b(add|remove|replace|change|fix|update|put|insert|delete|edit|make)\b/i.test(prompt)){
  const{clean,full}=safePath(fileMatch[1]);
  const old=fs.existsSync(full)?fs.readFileSync(full,"utf8"):"";
  if(old.length>12000)return m.send("⚠️ "+clean+" too big ("+old.length+" chars), tell me plugin file instead.");
  const sent=await m.send("🧙 Merlin dey do am...");
  const content=await aiText("Edit this file exactly as owner instructed. Return ONLY complete updated file, no markdown/explanation. Keep existing working code unless instruction says remove/replace.\nFILE: "+clean+"\nINSTRUCTION: "+prompt+"\nCURRENT:\n"+old);
  await m.sock.sendMessage(m.chat,{text:"🧙 Done, saving...",edit:sent.key}).catch(()=>{});
  return queueEdit(m,clean,full,content,old)}
 const nl=prompt.trim().toLowerCase().replace(/^please\s+/,"").replace(/\s+please$/,"");
 const intents=[
  [/^(lock|mute|close)(\s+(the|this))?(\s+group)?(\s+now)?$/,"lock",""],
  [/^(unlock|unmute|open)(\s+(the|this))?(\s+group)?(\s+now)?$/,"unlock",""],
  [/^tag\s+(everyone|everybody|all)(\s+.*)?$/,"tagall",""],
  [/^(ping|menu|alive|uptime|owner|list|help)$/,"$1",""],
  [/^(kick|remove|promote|demote|add)\s+(.+)$/,"$1","$2"],
  [/^(run|do|execute)\s+\+?(\S+)(?:\s+([\s\S]+))?$/,"$2","$3"]];
 for(const[re,name,arg]of intents){
  const mm=nl.match(re);if(!mm)continue;
  const cmdName=name.replace("$1",mm[1]||"").replace("$2",mm[2]||"");
  const cmd=findCommand(cmdName);if(!cmd)continue;
  if(["lock","unlock","tagall","kick","promote","demote","add"].includes(cmdName)&&!m.isGroup)return m.send("👥 That one na group work boss, run am inside group.");
  m.args=(arg.replace("$2",mm[2]||"").replace("$3",mm[3]||"")).trim();
  await m.send("🧙 On it boss: +"+cmdName+(m.args?" "+m.args:""));
  return cmd.handler(m,m.args)}
 const first=prompt.trim().split(/\s+/)[0].toLowerCase(),existing=findCommand(first);
 if(existing){m.args=prompt.trim().slice(first.length).trim();return existing.handler(m,m.args)}
 if(prompt.includes("[TAGGED")&&!/\b(create|make|build|add|edit|fix|replicate|plugin|command)\b/i.test(prompt.split("[TAGGED")[0]))return askAI(m,prompt);
 if(/^(who|what|why|how|when|where|which|is|are|do|does|can|could|tell|explain)\b/i.test(prompt.trim())||!/\b(make|create|build|add|fix|edit|change|update|remove|delete|replicate|generate|write|implement)\b/i.test(prompt))return askAI(m,prompt);
 await m.send("🧙 Command received, preparing am for approval...");
 const slug=prompt.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,30)||"task";
 const{clean,full}=safePath("plugins/merlin-"+slug+".js");
 const content=await aiText("Owner instruction is a COMMAND to implement, never a question to discuss. Output ONLY a complete CommonJS plugin, no markdown/explanation:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\"name\",type:\"plugin\",desc:\"...\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName,isOwner. helpers: num,pick,getJson,target,downloadMedia,askAI. CONVERT other frameworks to chidex: kord/cmd registration -> chidex({cmd,type},async m=>{}); m.client -> m.sock; m.ownerJid -> CONFIG.OWNER_NUMBER+\"@s.whatsapp.net\"; global.store.loadMessage(chat,id)/findMsg(id) -> global.store.loadMessage(m.chat,id) (already provided, returns raw message or null, message may be missing for view-once envelope); m.quoted -> const ctx=m.msg.message?.extendedTextMessage?.contextInfo; const quotedId=ctx?.stanzaId; const stored=quotedId?await global.store.loadMessage(m.chat,quotedId):null; m.client.dlandsave(mediaObj) -> downloadMediaMessage({key:stored.key,message:inner},\"buffer\",{}) using helpers if available else require(\"@whiskeysockets/baileys\").downloadMediaMessage; never use m.quoted, m.client, dlandsave, wtype, or global.store internals from source. Choose a short cmd name from instruction. If instruction asks for information, make the command reply with that information/action. Do not use external packages.\nINSTRUCTION: "+prompt);
 return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
chidex({cmd:"restart",type:"config",owner:true},async m=>{await m.send("♻️ Restarting...");setTimeout(()=>process.exit(0),1000)});
try{
 const pdir=path.join(__dirname,"plugins");
 if(fs.existsSync(pdir))for(const f of fs.readdirSync(pdir).filter(x=>x.endsWith(".js"))){
  try{require(path.join(pdir,f))(chidex,{num,pick,getJson,target,downloadMedia,askAI});console.log("Plugin loaded:",f)}
  catch(e){console.log("Plugin error:",f,e.message)}}
}catch(e){console.log(e)}
const botSent=new Set(fs.existsSync("bot-sent.json")?JSON.parse(fs.readFileSync("bot-sent.json","utf8")):[]);
function quotedInfo(msg){
 const q=msg.message?.extendedTextMessage?.contextInfo;
 if(!q?.quotedMessage)return null;
 const x=q.quotedMessage.viewOnceMessageV2?.message||q.quotedMessage.viewOnceMessage?.message||q.quotedMessage;
 const text=x.conversation||x.extendedTextMessage?.text||x.imageMessage?.caption||x.videoMessage?.caption||x.documentMessage?.caption||"";
 return{text,type:Object.keys(x)[0]||"message",sender:q.participant||"",id:q.stanzaId||"",raw:x}}
async function startBot(){
 const{state,saveCreds}=await useMultiFileAuthState(process.env.SESSION_DIR||"session");
 const sock=makeWASocket({auth:state,logger:pino({level:"silent"}),printQRInTerminal:false,browser:["Ubuntu","Chrome","22.04.4"],getMessage:async k=>msgStore.get(k.id)?.raw?.message});const _send=sock.sendMessage.bind(sock);sock.sendMessage=async(...a)=>{const r=await _send(...a);if(r?.key?.id){botSent.add(r.key.id);fs.writeFileSync("bot-sent.json",JSON.stringify([...botSent].slice(-500)))}return r};
 sock.ev.on("creds.update",saveCreds);
 if(!sock.authState.creds.registered){for(let i=1;;i++){try{await new Promise(r=>setTimeout(r,3000));console.log("\n🔑 PAIRING CODE:",await sock.requestPairingCode(num(CONFIG.BOT_NUMBER)),"\n");break}catch(e){console.log("⚠️ Pairing code failed ("+(e.data||e.message)+"), retry in 60s... no restart panel");await new Promise(r=>setTimeout(r,60000))}}}
 sock.ev.on("connection.update",({connection,lastDisconnect})=>{
  if(connection==="open"){sock.sendMessage(num(CONFIG.OWNER_NUMBER)+"@s.whatsapp.net",{text:"✅ *chidex connected!*\nPlugins: "+commands.length+"\nMode: "+MODE+"\nPrefix: "+prefixes().join(" ")+"\nSudo: "+SUDO.length}).catch(()=>{});console.log("✅ chidex connected! Plugins:",commands.length,"Mode:",MODE,"Sudo:",SUDO.length)}
  if(connection==="close"){const code=lastDisconnect?.error?.output?.statusCode;if(code!==DisconnectReason.loggedOut)setTimeout(startBot,3000);else console.log("Logged out. Delete session and pair again.")}});
 sock.ev.on("group-participants.update",async({id,participants,action})=>{
  if(!SETTINGS[id]?.welcome)return;
  for(const p of participants)await sock.sendMessage(id,{text:action==="add"?"👋 Welcome @"+num(p):"👋 @"+num(p)+" don leave.",mentions:[p]}).catch(()=>{})});
 sock.ev.on("messages.update",async updates=>{
  for(const{key,update}of updates){
   if(update?.messageStubType!==1&&update?.message!==null)continue;
   const s=msgStore.get(key.id);if(!s||!SETTINGS[s.chat]?.antidelete)continue;
   await sock.sendMessage(s.chat,{text:"🕵️ *Anti-delete*\n@"+num(s.sender)+" deleted:\n\n"+s.body}).catch(()=>{})}});
 sock.ev.on("messages.upsert",async({messages,type})=>{
  console.log("UPSERT",type,messages.map(mm=>mm.key?.id+":"+Object.keys(mm.message||{}).join(",")));for(const mm of messages){if(mm?.message&&mm.key?.remoteJid&&mm.key.remoteJid!=="status@broadcast")msgStore.set(mm.key.id,{chat:mm.key.remoteJid,sender:mm.key.participant||mm.key.remoteJid,body:"",raw:mm});saveRaw(mm)}
  while(msgStore.size>500)msgStore.delete(msgStore.keys().next().value);
  if(type!=="notify")return;const msg=messages[0];if(!msg?.message)return;
  const chat=msg.key.remoteJid;if(!chat||chat==="status@broadcast")return;
  const sender=msg.key.participant||chat;
  msgStore.set(msg.key.id,{chat,sender,body:"",raw:msg});
  if(msgStore.size>500)msgStore.delete(msgStore.keys().next().value);
  const body=msg.message.conversation||msg.message.extendedTextMessage?.text||msg.message.imageMessage?.caption||msg.message.videoMessage?.caption||"";
  if(!body)return;
  const isOwner=msg.key.fromMe||num(sender)===num(CONFIG.OWNER_NUMBER)||SUDO.includes(num(sender));
  const m={sock,msg,chat,sender,body,isOwner,pushName:msg.pushName||"User",isGroup:chat.endsWith("@g.us"),args:"",
   send:t=>sock.sendMessage(chat,{text:String(t)},{quoted:msg}),
   reply:t=>sock.sendMessage(chat,{text:String(t)},{quoted:msg}),
   react:e=>sock.sendMessage(chat,{react:{text:e,key:msg.key}})};
  if(botSent.has(msg.key.id))return;msgStore.set(msg.key.id,{chat,sender,body,raw:msg});
  if(msgStore.size>500)msgStore.delete(msgStore.keys().next().value);
  const q0=quotedInfo(msg);const botIds=[CONFIG.BOT_NUMBER,sock.user?.id,sock.user?.lid].map(num);const replyMerlin=q0&&botSent.has(q0.id)&&!/^[+.!/]/.test(body.trim());if(isOwner&&(/^merlin\b/i.test(body.trim())||replyMerlin)){
   let prompt=body.trim().replace(/^merlin[\s,:-]*/i,"").trim();
   const q=quotedInfo(msg);
   if(!prompt&&!q)return m.send("Yes boss? Ask me anything. 🧙");
   if(q&&/^scan this$/i.test(prompt))
    prompt="Analyze this tagged "+q.type+" message from "+num(q.sender)+". Explain wetin e mean/do, list commands/features/risk if na code:\n\n"+q.text;
   else if(q&&/^replicate this$/i.test(prompt)){
    try{
     await m.send("🧙 Replicating tagged code...");
     const content=await aiText("Reimplement WhatsApp commands from tagged code with fresh code, do not copy verbatim. Output ONLY CommonJS plugin:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\"name\",type:\"plugin\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName. helpers: num,pick,getJson,target,downloadMedia,askAI. CONVERT other frameworks to chidex: kord/cmd registration -> chidex({cmd,type},async m=>{}); m.client -> m.sock; m.ownerJid -> CONFIG.OWNER_NUMBER+\"@s.whatsapp.net\"; global.store.loadMessage(chat,id)/findMsg(id) -> global.store.loadMessage(m.chat,id) (already provided, returns raw message or null, message may be missing for view-once envelope); m.quoted -> const ctx=m.msg.message?.extendedTextMessage?.contextInfo; const quotedId=ctx?.stanzaId; const stored=quotedId?await global.store.loadMessage(m.chat,quotedId):null; m.client.dlandsave(mediaObj) -> downloadMediaMessage({key:stored.key,message:inner},\"buffer\",{}) using helpers if available else require(\"@whiskeysockets/baileys\").downloadMediaMessage; never use m.quoted, m.client, dlandsave, wtype, or global.store internals from source.\nCODE:\n"+q.text.slice(0,12000));
     const{clean,full}=safePath("plugins/replicated.js");
     await queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"");
    }catch(e){await m.send("❌ "+e.message)}
    return}
   else if(q&&/^search$/i.test(prompt)){try{await identifySong(m)}catch(e){await m.send("❌ "+e.message)}return}
   else if(q)
    prompt=(prompt||"Respond to this tagged message")+"\n\n[TAGGED "+q.type+" from "+num(q.sender)+"]\n"+(q.text||"(no text/caption)");
   try{const raw=q?.raw||msg.message;if(/menu/i.test(prompt)&&/(image|picture|photo|use this|set this)/i.test(prompt)&&raw?.imageMessage){const buf=await downloadMediaMessage({key:{remoteJid:chat,id:q?.id||msg.key.id,participant:q?.sender||sender},message:raw},"buffer",{});fs.writeFileSync("menu.jpg",buf);await m.send("✅ Menu image saved. Send *menu* test am.");return}await handleMerlin(m,prompt)}catch(e){await m.send("❌ "+e.message)}return}
  if(m.isGroup&&SETTINGS[chat]?.antilink&&!isOwner&&/(https?:\/\/|chat\.whatsapp\.com|wa\.me\/)/i.test(body)){
   const meta=await sock.groupMetadata(chat).catch(()=>null),me=meta?.participants.find(p=>num(p.id)===num(sender));
   if(!me?.admin){await sock.sendMessage(chat,{delete:msg.key}).catch(()=>{});await m.send("🛡️ @"+num(sender)+" links no allowed.");return}}
  if(m.isOwner&&body.trim().toLowerCase()==="chidex!"){for(const r of["💫","🥏","🚀","🪐",""]){await m.react(r).catch(()=>{});await new Promise(res=>setTimeout(res,300))}await m.send("_Active And Listening!_");return}
const rawBody=body.trim();const usedPrefix=prefixes().sort((a,b)=>b.length-a.length).find(x=>rawBody.startsWith(x));if(!usedPrefix)return;const cmdBody=usedPrefix?rawBody.slice(usedPrefix.length).trimStart():rawBody;const match=cmdBody.match(/^([a-zA-Z][\w-]*)(?:\s+([\s\S]*))?$/);if(!match)return;m.prefix=usedPrefix||"";
  const command=findCommand(match[1].toLowerCase());if(!command)return;
  m.args=(match[2]||"").trim();
  if(MODE==="private"&&!isOwner)return;
  try{
   if(command.owner&&!isOwner)return m.send("⛔ Owner only.");
   if(command.group&&!m.isGroup)return m.send("👥 Group only.");
   if(command.admin&&m.isGroup&&!isOwner){const meta=await sock.groupMetadata(chat),me=meta.participants.find(p=>num(p.id)===num(sender));if(!me?.admin)return m.send("⛔ Admin only.")}
   if(match[1].toLowerCase()!=="ping")await m.react(CONFIG.REACT).catch(()=>{});
   await command.handler(m,m.args);
  }catch(e){console.error(e);await m.send("❌ Error: "+(e.message||e))}})}
startBot().catch(console.error);chidex({cmd:"vo|viewonce",type:"utilities"},async m=>{const q=quotedMsg(m);const inner=q?.message?.viewOnceMessageV2?.message||q?.message?.viewOnceMessage?.message||q?.message;const isImg=!!inner?.imageMessage,isVid=!!inner?.videoMessage;if(!q||(!isImg&&!isVid))return m.send("Reply an image/video with *+vo*");const b=await downloadMediaMessage({...q,message:inner},"buffer",{}).catch(()=>null);if(!b)return m.send("❌ Could not download media.");await m.sock.sendMessage(m.chat,isImg?{image:b,viewOnce:true,caption:m.args||""}:{video:b,viewOnce:true,caption:m.args||""},{quoted:m.msg})});
chidex({cmd:"allvar|allvars",type:"config",owner:true},async m=>{const e=Object.entries(VARS);await m.send(e.length?"⚙️ *All Vars*\n"+e.map(([k,v])=>"• "+k+" = "+(/key|token|secret/.test(k)?String(v).slice(0,4)+"****"+String(v).slice(-4):v)).join("\n"):"No vars set.")});chidex({cmd:"delvar",type:"config",owner:true},async m=>{const k=m.args.trim().toLowerCase();if(!k)return m.send("Example: *+delvar gemini_api_key*");if(!(k in VARS))return m.send("❌ "+k+" no dey vars.");delete VARS[k];save("vars.json",VARS);await m.send("🗑️ Deleted var: "+k)});

async function identifySong(m){
 const q=quotedMsg(m);const inner=q?.message?.viewOnceMessageV2?.message||q?.message?.viewOnceMessage?.message||q?.message;
 if(!q||(!inner?.audioMessage&&!inner?.videoMessage))return m.send("Reply to an audio or video with *Merlin search* or *,search* 🎧");
 await m.send("🔍 Listening... make I track the song");
 let buf=await downloadMediaMessage({...q,message:inner},"buffer",{});
 const id=Date.now(),inp=path.join(TMP,id+".in"),out=path.join(TMP,id+".mp3");fs.writeFileSync(inp,buf);
 try{await new Promise((res,rej)=>execFile("ffmpeg",["-y","-i",inp,"-t","25","-vn","-ac","1","-ar","44100",out],e=>e?rej(e):res()));buf=fs.readFileSync(out)}catch(e){}
 fs.unlink(inp,()=>{});fs.unlink(out,()=>{});
 const fd=new FormData();fd.append("file",new Blob([buf],{type:"audio/mpeg"}),"song.mp3");fd.append("api_token",process.env.AUDD_TOKEN||"test");fd.append("return","apple_music,spotify");
 const r=await fetch("https://api.audd.io/",{method:"POST",body:fd});const j=await r.json();const x=j.result;
 if(!x)return m.send("❌ I no fit recognize that sound. Try clearer/longer part.");
 let t="🎵 *"+x.title+"*\n👤 Artist: "+x.artist+(x.album?"\n💿 Album: "+x.album:"")+(x.release_date?"\n📅 Released: "+x.release_date:"")+(x.timecode?"\n⏱️ Match at: "+x.timecode:"");
 const sp=x.spotify?.external_urls?.spotify,ap=x.apple_music?.url;
 if(sp)t+="\n🟢 Spotify: "+sp;if(ap)t+="\n🍎 Apple Music: "+ap;if(!sp&&!ap&&x.song_link)t+="\n🔗 "+x.song_link;
 t+="\n\nDownload am: *,play "+x.title+" "+x.artist+"*";
 await m.send(t)}
chidex({cmd:"search|shazam|identify",type:"downloader"},async m=>identifySong(m));
global.recentErrors=global.recentErrors||[];
const _cerr=console.error.bind(console);
console.error=(...a)=>{try{global.recentErrors.push(new Date().toISOString()+" "+a.map(x=>x&&x.stack||String(x)).join(" ").slice(0,800));if(global.recentErrors.length>20)global.recentErrors.shift()}catch{}_cerr(...a)};
process.on("unhandledRejection",e=>{try{global.recentErrors.push(new Date().toISOString()+" unhandledRejection: "+(e&&e.stack||e))}catch{}});
async function selfFix(m,issue){
 const{full}=safePath("index.js");
 const old=fs.readFileSync(full,"utf8");
 const lines=old.split("\n");
 await m.send("🧙 Scanning myself...");
 let syntax="OK";
 try{await new Promise((res,rej)=>
  execFile(process.execPath,["--check",full],
  e=>e?rej(e):res()))}
 catch(e){syntax=e.message.slice(0,500)}
 if(!issue)issue=(global.recentErrors||[])
  .slice(-5).join("\n---\n");
 if(!issue&&syntax==="OK"){
  return m.send("🔎 *Self scan*\nSyntax: ✅ OK\n"+
  "Recent errors: none since restart.\n\n"+
  "Reply any error with *Merlin fix this*, or "+
  "*Merlin fix: <wetin dey happen>*")}
 const stop=new Set(["error","failed","command",
 "merlin","this","that","with","from","undefined",
 "function","object","cannot","read","properties"]);
 const words=[...new Set((issue.match(
  /[A-Za-z_$][\w$]{3,}/g)||[])
  .filter(w=>!stop.has(w.toLowerCase())))]
  .slice(0,25);
 const picked=new Set();
 lines.forEach((l,i)=>{
  if(words.some(w=>l.includes(w)))
   for(let j=Math.max(0,i-3);
    j<=Math.min(lines.length-1,i+3);j++)
    picked.add(j)});
 let context=[...picked].sort((a,b)=>a-b)
  .map(i=>(i+1)+": "+lines[i])
  .join("\n").slice(0,9000);
 if(!context)context=lines.slice(-80)
  .map((l,i)=>(lines.length-79+i)+": "+l)
  .join("\n");
 if(/^(apply|yes|approve)$/i.test(issue.trim())){
  const p=global.pendingFix;
  if(!p)return m.send("No pending fix dey.");
  if(!old.includes(p.find))
   return m.send("⚠️ Code don change, scan again.");
  fs.copyFileSync(full,full+".bak");
  fs.writeFileSync(full,old.replace(p.find,p.replace));
  global.pendingFix=null;
  return m.send("✅ Patch applied. Backup: index.js.bak\n"+
   "Restart me make e take effect.")}
 const prompt="You fix bugs in a Node WhatsApp bot.\n"+
 "Reply ONLY JSON, no markdown:\n"+
 '{"explanation":"short","find":"exact old code",'+
 '"replace":"exact new code"}\n'+
 "find must match file exactly and be unique.\n"+
 "Issue:\n"+issue+"\nSyntax:\n"+syntax+
 "\nCode context:\n"+context;
 const raw=await aiText(prompt);
 let p;
 try{p=JSON.parse(String(raw)
  .match(/\{[\s\S]*\}/)[0])}
 catch{return m.send("⚠️ AI no return valid patch:\n"+
  String(raw).slice(0,1000))}
 if(!p.find||!old.includes(p.find))
  return m.send("⚠️ Patch no match code. Scan again.\n"+
   (p.explanation||""));
 if(old.split(p.find).length>2)
  return m.send("⚠️ Patch match many places, I no go risk am.");
 global.pendingFix=p;
 return m.send("🛠️ *Proposed fix*\n"+
  (p.explanation||"")+"\n\n*Remove:*\n"+
  p.find.slice(0,700)+"\n\n*Replace with:*\n"+
  p.replace.slice(0,700)+
  "\n\nReply *Merlin fix apply* to apply, "+
  "or ignore am to cancel.");
}
const MIME={jpg:"image/jpeg",jpeg:"image/jpeg",
png:"image/png",gif:"image/gif",webp:"image/webp",
mp4:"video/mp4",mov:"video/quicktime",webm:"video/webm",
mp3:"audio/mpeg",ogg:"audio/ogg",wav:"audio/wav",
pdf:"application/pdf",zip:"application/zip",
html:"text/html",txt:"text/plain",js:"text/javascript",
json:"application/json",md:"text/markdown"};
const extOf=n=>(String(n).split("?")[0]
 .split(".").pop()||"").toLowerCase();
async function showBuf(m,buf,name,forceDoc){
 const e=extOf(name),mime=MIME[e]||
  "application/octet-stream";
 if(buf.length>52428800)
  return m.send("❌ Too big: "+
   (buf.length/1048576).toFixed(1)+" MB");
 if(!forceDoc&&mime.startsWith("image/"))
  return m.sock.sendMessage(m.chat,
   {image:buf,caption:"🖼️ "+name},{quoted:m.msg});
 if(!forceDoc&&mime.startsWith("video/"))
  return m.sock.sendMessage(m.chat,
   {video:buf,caption:"🎬 "+name},{quoted:m.msg});
 if(!forceDoc&&mime.startsWith("audio/"))
  return m.sock.sendMessage(m.chat,
   {audio:buf,mimetype:mime,fileName:name},
   {quoted:m.msg});
 if(!forceDoc&&/^(txt|md|js|json|html|css|csv|xml)$/
   .test(e)){
  let t=buf.toString("utf8");
  if(e==="html")t=t.replace(/<script[\s\S]*?<\/script>/gi," ")
   .replace(/<style[\s\S]*?<\/style>/gi," ")
   .replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
  await m.send("📄 *"+name+"*\n\n"+
   t.slice(0,3500)+(t.length>3500?
   "\n\n…truncated, use *+export "+name+"*":""));
  if(e!=="html")return}
 return m.sock.sendMessage(m.chat,
  {document:buf,fileName:name,mimetype:mime,
  caption:"📤 "+name+" ("+
  (buf.length/1048576).toFixed(2)+" MB)"},
  {quoted:m.msg})}
async function fetchBuf(m,arg){
 if(/^https?:\/\//i.test(arg)){
  const r=await fetch(arg,
   {headers:{"user-agent":"Mozilla/5.0"}});
  if(!r.ok)throw new Error("Web error "+r.status);
  let name=decodeURIComponent(arg.split("/").pop()
   .split("?")[0])||"download";
  const ct=r.headers.get("content-type")||"";
  if(!name.includes(".")&&ct.includes("html"))
   name+=".html";
  if(!name.includes(".")&&ct.includes("image"))
   name+=".jpg";
  if(!name.includes(".")&&ct.includes("video"))
   name+=".mp4";
  return{buf:Buffer.from(await r.arrayBuffer()),name}}
 const{clean,full}=safePath(arg);
 if(!fs.existsSync(full)||fs.statSync(full).isDirectory())
  throw new Error("File no dey: "+clean);
 return{buf:fs.readFileSync(full),name:path.basename(clean)}}
async function openQuoted(m){
 let q=quotedMsg(m);
 const stored=q&&(msgStore.get(q.key.id)||loadRaw(q.key.id));
 if(stored?.raw)q=stored.raw;
 let inner=normalizeMessageContent(q?.message)||q?.message;
 if(!inner||!Object.keys(inner).length){
  const files=fs.readdirSync("vv-store").filter(f=>f.endsWith(".json"))
   .map(f=>[f,fs.statSync("vv-store/"+f).mtimeMs]).sort((a,b)=>b[1]-a[1]);
  for(const [f] of files.slice(0,100)){
   try{const cand=revive(JSON.parse(fs.readFileSync("vv-store/"+f,"utf8")));
    if(cand.key?.remoteJid!==m.chat)continue;
    const ci=normalizeMessageContent(cand.message)||{};
    const ck=["image","video","audio"].find(k=>ci[k+"Message"]?.viewOnce&&ci[k+"Message"]?.mediaKey?.length);
    if(ck){q=cand;inner=ci;break}}catch{}}
 }
 if(!inner)return false;
 const kind=["image","video","audio","document",
  "sticker"].find(k=>inner[k+"Message"]);
 if(!kind)return false;
 const mk=inner?.[kind+"Message"]?.mediaKey;
 if(!mk||!mk.length){await m.send("DEBUG no mediaKey id:"+q.key.id+" isViewOnce:"+!!q.key.isViewOnce+" keys:"+Object.keys(inner||{}).join(","));return false}
 let buf;
 try{buf=await downloadMediaMessage(
  {...q,message:inner},"buffer",{})}
 catch(e){await m.send("DEBUG id:"+q.key.id+" stored:"+msgStore.has(q.key.id)+" size:"+msgStore.size+" keys: "+
  Object.keys(q?.message||{}).join(",")+
  " | inner: "+Object.keys(inner||{}).join(",")+
  " | "+JSON.stringify(inner?.[kind+"Message"]||{})
  .slice(0,500));throw e}
 const cap=inner[kind+"Message"].caption||"";
 const name=inner.documentMessage?.fileName||
  ("opened."+(kind==="image"?"jpg":
  kind==="video"?"mp4":kind==="audio"?"mp3":"bin"));
 if(kind==="sticker")
  await m.sock.sendMessage(m.chat,{image:buf},
   {quoted:m.msg});
 else if(kind==="document")
  await showBuf(m,buf,name,false);
 else await m.sock.sendMessage(m.chat,
  {[kind]:buf,caption:"👀 Opened"+(cap?": "+cap:"")},
  {quoted:m.msg});
 return true}
chidex({cmd:"open|show|readfile",type:"files",
 owner:true},async m=>{
 try{
  if(!m.args.trim()){
   if(await openQuoted(m))return;
   return m.send("Example:\n*+open index.js*\n"+
    "*+open photo.jpg*\n*+open https://site.com*\n"+
    "Or reply view-once/file with *+open*")}
  const{buf,name}=await fetchBuf(m,m.args.trim());
  await showBuf(m,buf,name,false);
  if(extOf(name)==="html"&&/^https?:/.test(m.args))
   await m.sock.sendMessage(m.chat,
    {image:{url:"https://image.thum.io/get/width/1200/"+
    m.args.trim()},caption:"🌐 "+m.args.trim()},
    {quoted:m.msg});
 }catch(e){await m.send("❌ "+e.message)}});
chidex({cmd:"export|sendfile|getfile",type:"files",
 owner:true},async m=>{
 try{
  const a=m.args.trim();
  if(!a){
   const q=quotedMsg(m);
   if(q&&await openQuoted(m))return;
   return m.send("Example:\n*+export index.js*\n"+
    "*+export https://site.com/file.zip*\n"+
    "*+export all*  |  *+export plugins*")}
  if(/^(all|bot|plugins?)$/i.test(a)){
   const out="/tmp/chidex-export.tar.gz";
   const args=/plugin/i.test(a)?
    ["-czf",out,"plugins"]:
    ["-czf",out,"--exclude=session",
    "--exclude=node_modules","--exclude=tmp",
    "--exclude=songs","--exclude=*.bak","."];
   await new Promise((res,rej)=>execFile("tar",
    args,{cwd:__dirname},e=>e?rej(e):res()));
   return showBuf(m,fs.readFileSync(out),
    "chidex-export.tar.gz",true)}
  const{buf,name}=await fetchBuf(m,a);
  await showBuf(m,buf,name,true);
 }catch(e){await m.send("❌ "+e.message)}});
chidex({cmd:"vv|open|yolo|openonce|viewonceopen",type:"files"},
 async m=>{
  if(!await openQuoted(m).catch(async e=>{await m.send("ERR "+e.message);return false}))
   await m.send("Reply view-once image/video with *+vv*")});
