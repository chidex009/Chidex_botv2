"use strict";
const {default:makeWASocket,useMultiFileAuthState,DisconnectReason,downloadMediaMessage,fetchLatestBaileysVersion,Browsers,getAggregateVotesInPollMessage}=require("@whiskeysockets/baileys");
const pino=require("pino"),fs=require("fs"),path=require("path"),{execFile}=require("child_process");
try{if(!process.env.GITHUB_TOKEN)process.env.GITHUB_TOKEN=fs.readFileSync(path.join(__dirname,'.github_token'),'utf8').trim()}catch{}
const CONFIG={OWNER_NAME:"Merlin",BOT_NUMBER:process.env.BOT_NUMBER||"2347073456177",OWNER_NUMBER:process.env.OWNER_NUMBER||"2347073456177",VERSION:"v2.0.0",REACT:"⚡"};
const START=Date.now();
const load=(f,d)=>{try{return JSON.parse(fs.readFileSync(path.join(__dirname,f),"utf8"))}catch{return d}};
const save=(f,v)=>fs.writeFileSync(path.join(__dirname,f),JSON.stringify(v,null,2));
let MODE=load("mode.json",{mode:"public"}).mode||"public";
let SETTINGS=load("settings.json",{}),ECON=load("economy.json",{}),SUDO=load("sudo.json",[]);
const saveSudo=()=>save("sudo.json",SUDO),msgStore=new Map();
const setMode=m=>{MODE=m;save("mode.json",{mode:m})};
const MODE_POLLS=new Map();
const __thumbCache=new Map();
async function __thumb(url){if(!url)return undefined;if(__thumbCache.has(url))return __thumbCache.get(url);
 try{const r=await fetch(url,{signal:AbortSignal.timeout(4000)});if(!r.ok)return undefined;const b=Buffer.from(await r.arrayBuffer());__thumbCache.set(url,b);return b}catch{return undefined}}
async function uiPoll(sock,chat,quoted,title,options,action,ownerOnly=true){
 const sent=await sock.sendMessage(chat,{poll:{name:title,values:options,selectableCount:1}},{quoted});
 MODE_POLLS.set(sent.key.id,{message:sent.message,chat,action,ownerOnly});return sent}
async function handleModeVote(sock,pollId,pollUpdates){
 const p=MODE_POLLS.get(pollId);if(!p)return;
 try{const agg=getAggregateVotesInPollMessage({message:p.message,pollUpdates});
  const win=agg.find(o=>o.voters?.length);if(!win)return;
  const voter=win.voters[0];
  const ok=p.ownerOnly===false||pollUpdates.some(u=>u.pollUpdateMessageKey?.fromMe)||num(voter)===num(CONFIG.OWNER_NUMBER)||SUDO.includes(num(voter));
  if(!ok)return;
  MODE_POLLS.delete(pollId);
  if(p.action)return await p.action(win.name,voter);
  setMode(win.name.toLowerCase());
  await sock.sendMessage(p.chat,{text:"⚙️ Mode: *"+MODE.toUpperCase()+"*"});
 }catch(e){console.log("MODE POLL ERR",e.message)}}
const groupSet=j=>(SETTINGS[j]||={});
let VARS=load("vars.json",{prefix:"+"});
let USERNAMES=load("usernames.json",{});
const respondName=()=>String(VARS.respond_name||"Merlin").trim()||"Merlin";
const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const nameRe=()=>new RegExp("^(?:merlin|"+escRe(respondName())+")\\b","i");
const nameStripRe=()=>new RegExp("^(?:merlin|"+escRe(respondName())+")[\\s,:-]*","i");
const prefixes=()=>{const v=String(VARS.prefix??"+").trim();if(["null","none","off",""].includes(v.toLowerCase()))return[""];if(v.startsWith("[")&&v.endsWith("]"))return[...new Set(v.slice(1,-1).replace(/[\s,]/g,"").split(""))].filter(Boolean);return[v]};
const primaryPrefix=()=>prefixes()[0]??"+";
const commands=[];
function chidex(info,handler){commands.push({...info,handler})}
const findCommand=n=>[...commands].reverse().find(c=>String(c.cmd).toLowerCase().split("|").includes(n));
chidex({cmd:"setvar",type:"config",owner:true},async m=>{const i=m.args.indexOf("=");if(i<1)return m.send("Example:\n+setvar prefix=(\n+setvar prefix=[+.!]\n+setvar menu_image=https://example.com/pic.jpg\n+setvar respond_name=Jarvis\nCurrent respond_name: "+respondName()+"\nCurrent prefix: "+prefixes().join(" "));const k=m.args.slice(0,i).trim().toLowerCase(),v=m.args.slice(i+1).trim();if(!v)return m.send("Value empty.");if(k==="respond_name"&&!/^[A-Za-z][A-Za-z0-9 ]{0,19}$/.test(v))return m.send("respond_name must be name only, e.g. +setvar respond_name=Jarvis");if(k==="menu_image"&&!/^https?:\/\//i.test(v)&&v!=="off")return m.send("menu_image must be picture URL:\n+setvar menu_image=https://example.com/pic.jpg\nOr +setvar menu_image=off");if(k==="menu_image"&&v==="off"){delete VARS[k];save("vars.json",VARS);return m.send("🖼️ Menu image removed.")}VARS[k]=v;save("vars.json",VARS);await m.send("*Config set successfully!*\n"+k+" = "+(/key|token|secret/.test(k)?v.slice(0,4)+"****"+v.slice(-4):v)+(k==="prefix"?"\nActive prefixes: "+(prefixes().join(" ")||"(none)"):""))});
chidex({cmd:"getvar",type:"config",owner:true},async m=>{const k=m.args.trim().toLowerCase();await m.send(k?k+" = "+(VARS[k]??"(not set)"):"Vars:\n"+Object.entries(VARS).map(([a,b])=>a+"="+b).join("\n"))});
const num=v=>String(v||"").split("@")[0].split(":")[0].replace(/\D/g,"");
const pick=a=>a[Math.floor(Math.random()*a.length)];
const uptime=()=>{let s=Math.floor((Date.now()-START)/1000),d=Math.floor(s/86400);s%=86400;let h=Math.floor(s/3600);s%=3600;let m=Math.floor(s/60);return d+" day "+h+" hours "+m+" minutes "+(s%60)+" seconds"};
async function getJson(u){const r=await fetch(u,{headers:{"user-agent":"ChidexBot/1.0 (+https://github.com/chidex009/Chidex_bot)"}});if(!r.ok)throw new Error("API error "+r.status);return r.json()}
function target(m){const q=m.msg.message?.extendedTextMessage?.contextInfo;if(q?.mentionedJid?.[0])return q.mentionedJid[0];if(q?.participant)return q.participant;const n=num(m.args);return n?n+"@s.whatsapp.net":null}
const TMP=path.join(__dirname,"tmp");if(!fs.existsSync(TMP))fs.mkdirSync(TMP);
async function abzYT(m,url,audio){
 if(url.startsWith("ytsearch")){const q=url.replace(/^ytsearch[0-9]*:/,"");const html=await (await fetch("https://www.youtube.com/results?search_query="+encodeURIComponent(q),{headers:{"user-agent":"Mozilla/5.0"}})).text();const id=html.match(/"videoId":"([A-Za-z0-9_-]{11})"/)?.[1];if(!id)throw new Error("no youtube result");url="https://youtube.com/watch?v="+id}
 const d=await getJson("https://api-abztech.apps.mistral.run/download/"+(audio?"ytmp3":"ytdl")+"?url="+encodeURIComponent(url));
 const link=d.downloadUrl||d.url;if(!link)throw new Error("abztech no return link");
 const r=await fetch(link);if(!r.ok)throw new Error("abztech file "+r.status);
 let buffer=Buffer.from(await r.arrayBuffer());
 if(buffer.length>90*1024*1024)throw new Error("File too big");
 if(!audio&&buffer.length>15*1024*1024){const inp="/tmp/abz-"+Date.now()+".mp4",outp=inp.replace(".mp4","-c.mp4");fs.writeFileSync(inp,buffer);await new Promise((res,rej)=>execFile("ffmpeg",["-y","-i",inp,"-vf","scale='min(854,iw)':-2","-c:v","libx264","-crf","28","-preset","veryfast","-c:a","aac","-b:a","96k","-movflags","+faststart",outp],{timeout:300000},e=>e?rej(e):res()));buffer=fs.readFileSync(outp);fs.unlink(inp,()=>{});fs.unlink(outp,()=>{});console.log("compressed to",(buffer.length/1048576).toFixed(1)+"MB")}
 await m.sock.sendMessage(m.chat,audio?{audio:buffer,mimetype:"audio/mpeg",fileName:(d.title||"chidex")+".mp3"}:{video:buffer,mimetype:"video/mp4",caption:"❦ *VIDEO DETAILS* ❦\n\n➳ *VIDEO URL:* "+url+"\n➳ *TITLE:* "+(d.title||"n/a")+"\n➳ *DURATION:* "+(d.duration||"n/a")+"\n➳ *VIEWS:* "+(d.views||"n/a")+"\n➳ *DATE UPLOADED:* "+(d.uploadDate||d.date||"n/a")+"\n\nDownloaded by *chidex*"},{quoted:m.msg})}
async function downloadMedia(m,url,audio=false){
 if(!url)return m.send(audio?"Example: *,play Asake Lonely At The Top*":"Send link join am.");
 if(!/^https?:\/\//i.test(url)&&!/^(ytsearch|scsearch)/.test(url)){if(!audio)return m.send("Send link join am.");url="ytsearch1:"+url}
 await m.send(audio?"🎵 Downloading audio...":"⏳ Downloading...");
 if(/youtube\.com|youtu\.be|ytsearch/.test(url)){try{await abzYT(m,url,audio);return}catch(e){console.log("abztech failed:",e.message)}}
 if(/tiktok\.com/.test(url)){try{const d=await getJson("https://api-abztech.apps.mistral.run/download/ttdnl?url="+encodeURIComponent(url));const link=audio?d.audio:d.video;if(!link)throw new Error("ttdnl no return link");const r=await fetch(link);if(!r.ok)throw new Error("tt file "+r.status);const buffer=Buffer.from(await r.arrayBuffer());if(buffer.length>90*1024*1024)throw new Error("File too big");await m.sock.sendMessage(m.chat,audio?{audio:buffer,mimetype:"audio/mpeg",fileName:"chidex.mp3"}:{video:buffer,caption:"✅ "+(d.title||"Downloaded by *chidex*")},{quoted:m.msg});return}catch(e){console.log("ttdnl failed:",e.message);await m.send("❌ TikTok download failed.\n"+e.message);return}}
 const id=Date.now()+Math.floor(Math.random()*9999),out=path.join(TMP,id+".%(ext)s");
 const args=audio?["-i","--max-downloads","1","-x","--audio-format","mp3","-o",out,url]:["-f","best[ext=mp4]/best","--no-playlist","--max-filesize","90M","-o",out,url];
 if(fs.existsSync("cookies.txt"))args.splice(args.length-1,0,"--cookies","cookies.txt");
 try{await new Promise((res,rej)=>execFile("./yt-dlp",args,{maxBuffer:20971520,timeout:180000},(e,o,err)=>fs.readdirSync(TMP).some(x=>x.startsWith(id+"."))?res(o):e?rej(new Error((err||e.message||"").slice(-400))):res(o)));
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
 const cap=t+"\n\nTip: +list for all commands, +menu [category]";const img=/^https?:\/\//i.test(VARS.menu_image||"")?{url:VARS.menu_image}:fs.existsSync("menu.jpg")?fs.readFileSync("menu.jpg"):null;if(img){try{await m.sock.sendMessage(m.chat,{image:img,caption:cap.slice(0,1000)},{quoted:m.msg});if(cap.length>1000)await m.send(cap.slice(1000));return}catch{}}await m.send(cap)});
chidex({cmd:"list",type:"help"},async m=>{const types={};for(const c of commands)(types[c.type||"misc"]||=[]).push(c);const seen=new Set();let t="```┌────═━┈ chidex ┈━═────┐\n ✇ ▸ Owner: Merlin\n ✇ ▸ User: "+(m.pushName||"User")+"\n ✇ ▸ Plugins: "+commands.length+"\n ✇ ▸ Uptime: "+uptime()+"\n ✇ ▸ Memory: "+(process.memoryUsage().rss/1048576).toFixed(1)+" MB\n ✇ ▸ Version: v2.0.0\n ✇ ▸ Platform: "+(process.env.P_SERVER_UUID?"pterodactyl(panel)":process.platform)+"\n└───────═━┈┈━═──────┘```";for(const[type,list]of Object.entries(types)){const names=[...new Set(list.map(c=>String(c.cmd).split("|")[0]))].filter(n=>!seen.has(n)&&seen.add(n));if(names.length)t+="\n\n ┏ "+type.toUpperCase()+" ┓\n┍   ─┉─ • ─┉─    ┑\n"+names.map(n=>"│ +"+n).join("\n")+"\n┕    ─┉─ • ─┉─   ┙"}await m.send(t+"\n\nTip: Use +menu [category]")});
chidex({cmd:"alive|bot",type:"bot"},async m=>m.card("✅ CHIDEX IS ALIVE","✅ *chidex is alive!*\nMode: *"+MODE+"*\nUptime: "+uptime(),"https://github.com/chidex009/Chidex_botv2","https://github.com/chidex009.png"));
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
chidex({cmd:"owner",type:"bot"},async m=>m.card("👑 OWNER — MERLIN","👑 Owner: *Merlin*\nTap card to chat 👇","https://wa.me/"+CONFIG.OWNER_NUMBER,"https://github.com/chidex009.png"));
chidex({cmd:"id|jid",type:"user"},async m=>m.send("👤 Sender: "+m.sender+"\n💬 Chat: "+m.chat));
chidex({cmd:"merlinreply|autoblock",type:"config",owner:true},async m=>{const k=m.body.trim().replace(/^[+.!/]/,"").split(/\s/)[0].toLowerCase();const v=m.args.toLowerCase();if(v!=="on"&&v!=="off")return m.send("Use *+"+k+" on* or *+"+k+" off* (current: "+(VARS[k]||(k==="merlinreply"?"on":"off"))+")");VARS[k]=v;save("vars.json",VARS);await m.send((k==="merlinreply"?"🧙 MerlinReply":"🚫 AutoBlock")+": *"+v.toUpperCase()+"*")});
chidex({cmd:"private",type:"config",owner:true},async m=>{setMode("private");await m.send("🔒 PRIVATE mode.")});
chidex({cmd:"public",type:"config",owner:true},async m=>{setMode("public");await m.send("🌍 PUBLIC mode.")});
chidex({cmd:"mode",type:"config",owner:true},async m=>{const v=m.args.toLowerCase();if(v==="private"||v==="public"){setMode(v);return m.send("⚙️ Mode: *"+v.toUpperCase()+"*")}const sent=await m.sock.sendMessage(m.chat,{poll:{name:"Toggle private/public mode",values:["private","public"],selectableCount:1}});MODE_POLLS.set(sent.key.id,{chat:m.chat,message:sent.message})});
chidex({cmd:"setsudo|addsudo|sudo",type:"config",owner:true},async m=>{const q=m.msg.message?.extendedTextMessage?.contextInfo||{};const pick=q.mentionedJidAlt?.[0]||q.participantAlt||q.mentionedJid?.[0]||q.participant;const ids=pick?[num(pick)].filter(x=>x.length>=10):[];const n=num(m.args);if(n.length>=10&&!q.mentionedJid?.length)ids.push(n);if(!ids.length)return m.send("Tag person or number: *+addsudo @user* or *+addsudo 2348012345678*");for(const id of ids)if(!SUDO.includes(id))SUDO.push(id);saveSudo();await m.send("✅ Sudo added: "+ids.map(x=>"@"+x).join(", ")+"\nMake dem test owner command like *+mode*")});
chidex({cmd:"delsudo|removesudo|unsudo",type:"config",owner:true},async m=>{const q=m.msg.message?.extendedTextMessage?.contextInfo||{};const ids=[q.mentionedJidAlt?.[0],q.mentionedJid?.[0],q.participantAlt,q.participant].filter(Boolean).map(num);const n=num(m.args);if(n)ids.push(n);if(!ids.length)return m.send("Tag person: *+delsudo @user*");SUDO=SUDO.filter(x=>!ids.includes(x));saveSudo();await m.send("🗑️ Sudo removed: "+ids.join(", "))});
chidex({cmd:"getsudo|listsudo",type:"config",owner:true},async m=>{if(!SUDO.length)return m.send("No sudo yet.");let changed=false;const out=[];for(const x of SUDO){let show=x;try{const pn=await m.sock.signalRepository?.lidMapping?.getPNForLID(x+"@lid");if(pn&&num(pn)!==x){show=num(pn);SUDO[SUDO.indexOf(x)]=show;changed=true}}catch{}out.push("• wa.me/"+show)}if(changed)saveSudo();await m.send("👑 Sudo:\n"+out.join("\n"))});
chidex({cmd:"antidelete",type:"config",owner:true},async m=>{const s=groupSet(m.chat);s.antidelete=m.args.toLowerCase()!=="off";save("settings.json",SETTINGS);await m.send("🕵️ Anti-delete: *"+(s.antidelete?"ON":"OFF")+"*")});
chidex({cmd:"username|setname|myname",type:"user",desc:"Set name bot go call you"},async m=>{const id=m.userId||num(m.sender);const v=(m.args||"").trim().replace(/\s+/g," ");const p=(prefixes()[0]||"+");if(!v)return m.send("👤 Bot dey call you: *"+m.pushName+"*\nChange am: *"+p+"username YourName*\nReset: *"+p+"username off*");if(/^(off|reset|clear)$/i.test(v)){delete USERNAMES[id];save("usernames.json",USERNAMES);return m.send("✅ Username reset. Bot go use your WhatsApp name now.")}if(v.length>25||/[@\n]/.test(v))return m.send("Name too long or invalid. Max 25 characters, no @.");USERNAMES[id]=v;save("usernames.json",USERNAMES);await m.send("✅ Done! Bot go dey call you *"+v+"* now.")});
async function askAI(m,prompt){
 if(!prompt)return m.send("Ask question join am.");
 const sent=await m.send("🤖 Thinking...");
 try{
  const answer=(await aiText("You are "+respondName()+", AI assistant inside Chidex WhatsApp bot. The bot owner/creator is Chidex (also called Merlin). If asked who owns/created you or the bot, answer Chidex. Never claim Google, OpenAI, or Meta created/owns this bot. Reply naturally, Nigerian Pidgin if user uses it. Address this user as "+(m.pushName||"User")+". Never call the user Chidex unless their name above is Chidex; Chidex is only the owner.\nUser: "+prompt)).slice(0,4000);
  await m.sock.sendMessage(m.chat,{text:answer,edit:sent.key});
 }catch(e){
  await m.sock.sendMessage(m.chat,{text:"❌ "+e.message,edit:sent.key}).catch(()=>m.send("❌ "+e.message))}}
for(const n of["openai","gpt","gemini","deepseek","llama"])chidex({cmd:n,type:"ai"},async m=>askAI(m,m.args));
async function gifVideo(url){const r=await fetch(url);if(!r.ok)throw new Error("gif "+r.status);const gif="/tmp/fun-"+Date.now()+".gif",mp4=gif.replace(".gif",".mp4");fs.writeFileSync(gif,Buffer.from(await r.arrayBuffer()));await new Promise((res,rej)=>execFile("ffmpeg",["-y","-i",gif,"-movflags","faststart","-pix_fmt","yuv420p","-vf","scale=trunc(iw/2)*2:trunc(ih/2)*2",mp4],e=>e?rej(e):res()));const buf=fs.readFileSync(mp4);fs.unlink(gif,()=>{});fs.unlink(mp4,()=>{});return buf}
async function waifuPic(m,k){const d=await getJson("https://nekos.best/api/v2/"+k);await m.sock.sendMessage(m.chat,{image:{url:d.results[0].url},caption:"✨ "+k},{quoted:m.msg})}
chidex({cmd:"img|image",type:"search"},async m=>{if(!m.args)return m.send("Use *+img anime girl*");let sent=false;try{const d=await getJson("https://api-abztech.apps.mistral.run/search/googleimage?q="+encodeURIComponent(m.args));for(const r of (d.results||[]).slice(0,12)){try{const res=await fetch(r.image||r.thumbnail,{headers:{"user-agent":"Mozilla/5.0","referer":"https://www.google.com/"},signal:AbortSignal.timeout(15000)});if(!res.ok)continue;const buf=Buffer.from(await res.arrayBuffer());if(buf.length<8000||buf.length>10*1024*1024)continue;const inp="/tmp/img-"+Date.now(),outp=inp+".jpg";fs.writeFileSync(inp,buf);await new Promise((res2,rej)=>execFile("ffmpeg",["-y","-i",inp,"-vf","scale='min(1280,iw)':-2","-q:v","3",outp],{timeout:60000},e=>e?rej(e):res2()));const jpg=fs.readFileSync(outp);fs.unlink(inp,()=>{});fs.unlink(outp,()=>{});await m.sock.sendMessage(m.chat,{image:jpg,caption:"🖼️ "+m.args},{quoted:m.msg});sent=true;break}catch(e){console.log("IMG try fail",e.message)}}}catch(e){console.log("IMG search fail",e.message)}if(!sent){const res=await fetch("https://image.pollinations.ai/prompt/"+encodeURIComponent(m.args)+"?width=1024&height=1024&nologo=true",{signal:AbortSignal.timeout(90000)});await m.sock.sendMessage(m.chat,{image:Buffer.from(await res.arrayBuffer()),caption:"🎨 "+m.args},{quoted:m.msg})}});
chidex({cmd:"imagine|draw",type:"ai"},async m=>{if(!m.args)return m.send("Use *+imagine a robot in Lagos*");await m.send("🎨 Generating...");await m.sock.sendMessage(m.chat,{image:{url:"https://image.pollinations.ai/prompt/"+encodeURIComponent(m.args)+"?width=1024&height=1024&nologo=true&seed="+Date.now()},caption:"🎨 "+m.args},{quoted:m.msg})});
chidex({cmd:"meme",type:"fun"},async m=>{try{const d=await getJson("https://api-abztech.apps.mistral.run/fun/meme");await m.sock.sendMessage(m.chat,{image:{url:d.result.image},caption:"😂 "+d.result.title},{quoted:m.msg})}catch(e){await m.send("❌ Meme fail: "+e.message)}});
chidex({cmd:"wallpaper|wallp",type:"search"},async m=>{const q=m.args||"nature";const d=await getJson("https://api-abztech.apps.mistral.run/search/wallp?q="+encodeURIComponent(q));const r=d.results?.[Math.floor(Math.random()*Math.min(10,d.results.length))];await m.sock.sendMessage(m.chat,{image:{url:r.image},caption:"🖼️ "+q+" "+(r.resolution||"")},{quoted:m.msg})});
chidex({cmd:"img|image",type:"search"},async m=>{if(!m.args)return m.send("Use *+img anime girl*");try{const d=await getJson("https://api-abztech.apps.mistral.run/search/googleimage?q="+encodeURIComponent(m.args));const r=d.results?.[Math.floor(Math.random()*Math.min(10,d.results.length))];if(!r?.image)throw new Error("no image");await m.sock.sendMessage(m.chat,{image:{url:r.image},caption:"🖼️ "+m.args},{quoted:m.msg})}catch(e){console.log("IMG main fail",e.message);await m.sock.sendMessage(m.chat,{image:{url:"https://image.pollinations.ai/prompt/"+encodeURIComponent(m.args)+"?width=1024&height=1024&nologo=true"},caption:"🎨 "+m.args},{quoted:m.msg})}});
chidex({cmd:"imagine|draw",type:"ai"},async m=>{if(!m.args)return m.send("Use *+imagine a robot in Lagos*");await m.send("🎨 Generating...");await m.sock.sendMessage(m.chat,{image:{url:"https://image.pollinations.ai/prompt/"+encodeURIComponent(m.args)+"?width=1024&height=1024&nologo=true&seed="+Date.now()},caption:"🎨 "+m.args},{quoted:m.msg})});
chidex({cmd:"meme",type:"fun"},async m=>{try{const d=await getJson("https://api-abztech.apps.mistral.run/fun/meme");await m.sock.sendMessage(m.chat,{image:{url:d.result.image},caption:"😂 "+d.result.title},{quoted:m.msg})}catch(e){await m.send("❌ Meme fail: "+e.message)}});
chidex({cmd:"wallpaper|wallp",type:"search"},async m=>{const q=m.args||"nature";const d=await getJson("https://api-abztech.apps.mistral.run/search/wallp?q="+encodeURIComponent(q));const r=d.results?.[Math.floor(Math.random()*Math.min(10,d.results.length))];await m.sock.sendMessage(m.chat,{image:{url:r.image},caption:"🖼️ "+q+" "+(r.resolution||"")},{quoted:m.msg})});
chidex({cmd:"img|image",type:"search"},async m=>{if(!m.args)return m.send("Use *+img anime girl*");try{const d=await getJson("https://api-abztech.apps.mistral.run/search/googleimage?q="+encodeURIComponent(m.args));const r=d.results?.[Math.floor(Math.random()*Math.min(10,d.results.length))];if(!r?.image)throw new Error("no image");await m.sock.sendMessage(m.chat,{image:{url:r.image},caption:"🖼️ "+m.args},{quoted:m.msg})}catch(e){console.log("IMG main fail",e.message);await m.sock.sendMessage(m.chat,{image:{url:"https://image.pollinations.ai/prompt/"+encodeURIComponent(m.args)+"?width=1024&height=1024&nologo=true"},caption:"🎨 "+m.args},{quoted:m.msg})}});
chidex({cmd:"imagine|draw",type:"ai"},async m=>{if(!m.args)return m.send("Use *+imagine a robot in Lagos*");await m.send("🎨 Generating...");await m.sock.sendMessage(m.chat,{image:{url:"https://image.pollinations.ai/prompt/"+encodeURIComponent(m.args)+"?width=1024&height=1024&nologo=true&seed="+Date.now()},caption:"🎨 "+m.args},{quoted:m.msg})});
chidex({cmd:"meme",type:"fun"},async m=>{try{const d=await getJson("https://api-abztech.apps.mistral.run/fun/meme");await m.sock.sendMessage(m.chat,{image:{url:d.result.image},caption:"😂 "+d.result.title},{quoted:m.msg})}catch(e){await m.send("❌ Meme fail: "+e.message)}});
chidex({cmd:"wallpaper|wallp",type:"search"},async m=>{const q=m.args||"nature";const d=await getJson("https://api-abztech.apps.mistral.run/search/wallp?q="+encodeURIComponent(q));const r=d.results?.[Math.floor(Math.random()*Math.min(10,d.results.length))];await m.sock.sendMessage(m.chat,{image:{url:r.image},caption:"🖼️ "+q+" "+(r.resolution||"")},{quoted:m.msg})});
chidex({cmd:"waifu",type:"anime"},async m=>waifuPic(m,"waifu"));
chidex({cmd:"neko",type:"fun"},async m=>waifuPic(m,"neko"));
chidex({cmd:"animequote",type:"anime"},async m=>{const d=await getJson("https://animechan.io/api/v1/quotes/random");await m.send("“"+d.data.content+"”\n\n— "+d.data.character.name+" ("+d.data.anime.name+")")});
const ACT={slap:"slapped",hug:"hugged",kiss:"kissed",pat:"patted",cuddle:"cuddled",tickle:"tickled",feed:"fed",bonk:"bonked",bite:"bit",kicl:"kicked",poke:"poked",wave:"waved at",highfive:"high-fived",handhold:"held hands with",glomp:"glomped",lick:"licked",bully:"bullied",yeet:"yeeted",smug:"smugged at",cry:"cried for",blush:"blushed at",smile:"smiled at",happy:"is happy with",wink:"winked at",dance:"danced with",cringe:"cringed at",awoo:"awooed at",nom:"nommed",kill:"killed",spank:"spanked"};
for(const act of Object.keys(ACT))chidex({cmd:act,type:"fun"},async m=>{
 const t=target(m);const MAP={kicl:"kick",bonk:"punch",bully:"baka",glomp:"cuddle",lick:"nom",handhold:"handshake",cringe:"facepalm",awoo:"lurk",kill:"shoot"};
 let url=null;if(act==="spank"){try{url=(await getJson("https://nekos.life/api/v2/img/spank")).url}catch{}}else try{const d=await getJson("https://nekos.best/api/v2/"+(MAP[act]||act));url=d.results?.[0]?.url}catch{}
 if(!url)try{const d=await getJson("https://api.otakugifs.xyz/gif?reaction="+(MAP[act]||act));url=d.url}catch{}
 const text=t?"@"+num(m.sender)+" "+ACT[act]+" @"+num(t)+" 😂":m.pushName+" dey "+act+" everybody 😂";
 const opt={quoted:m.msg};
 if(url){try{await m.sock.sendMessage(m.chat,{video:await gifVideo(url),gifPlayback:true,mimetype:"video/mp4",caption:text,mentions:[m.sender,t].filter(x=>x&&x.endsWith("@s.whatsapp.net"))},opt)}catch(e){console.log("FUN GIF ERR",act,e.message);await m.sock.sendMessage(m.chat,{image:{url},caption:text,mentions:[m.sender,t].filter(x=>x&&x.endsWith("@s.whatsapp.net"))},opt).catch(e=>console.log("FUN IMG ERR",e.message))}}else await m.send(text)});
const JOKES=[
"Why NEPA no dey ever surprise Lagos people?\n\nBecause dem don already buy generator before dem move enter house 😂",
"Danfo conductor shout: 'Oshodi! Oshodi! Enter with your change o!'\n\nPassenger enter with 1000 naira. Conductor look am: 'You wan buy the bus?' 😂",
"My guy say e dey do fasting.\n\nBy 12pm e don chop meat pie, egg roll, and still dey ask if suya don ready 😂",
"Why garri na king for hostel?\n\nBecause whether you get money or not, garri go still dey loyal 😂",
"Lagos traffic teach me patience pass church.\n\nYou fit leave house 6am, reach office, na still morning devotion you miss 😂",
"Generator mechanic be like doctor.\n\nE go listen small, shake head, come say: 'Na the carburetor, bring 15k' 😂",
"Why Nigerian mum no need CCTV?\n\nShe fit hear biscuit wrapper from 3 rooms away 😂",
"POS agent for area don turn bank manager.\n\n'No network' na im own way to say bank don close 😂",
"My friend buy iPhone 15, but na 2k power bank e dey use charge am.\n\nBalance for life 😂",
"Why suya man no dey fear competition?\n\nBecause nobody fit copy that pepper mix 😂",
"Rain fall for Lagos small, road don turn swimming pool.\n\nDanfo driver still dey shout: 'Enter, na shortcut!' 😂",
"Nigerian wedding rice different.\n\nEven if you don chop for house, party jollof go still call your name 😂",
"Why tailor dey always say 'come tomorrow'?\n\nBecause tomorrow na im own calendar, no be your own 😂",
"Area boys hail you: 'Chairman!'\n\nJust know say your pocket don enter meeting 😂",
"Why exam hall quiet pass library?\n\nNa there everybody dey pray make wetin dem read show 😂",
"Fuel station attendant ask: 'How much?'\n\nI say 2k. E look meter, look me, shake head like say na condolence 😂",
"My neighbour generator loud sotey NEPA bring light, we no notice.\n\nNa when fuel finish we know 😂",
"Why Nigerian parents dey keep nylon bag inside nylon bag?\n\nNa national reserve be that 😂",
"Okada man say: 'Hold me well o.'\n\nNext thing, una don dey fly like action film 😂",
"Why indomie na emergency food?\n\n2 minutes for pack, but hunger go make am be like 2 hours 😂"];
chidex({cmd:"joke",type:"fun"},async m=>{await m.send("😂 *Nigerian Joke*\n\n"+JOKES[Math.floor(Math.random()*JOKES.length)])});
chidex({cmd:"wyr",type:"fun"},async m=>m.send(pick(["Would you rather get ₦10m now or ₦100m in 5 years?","Would you rather fly or become invisible?"])));
for(const[cmd,audio]of[["tiktok|tt",0],["instagram|insta|ig",0],["youtube|yt|ytv",0],["ytmp3|yta|play|mp3",1],["facebook|fb",0],["twitter|x",0],["download|dl|autodl",0]])
 chidex({cmd,type:"downloader"},async m=>downloadMedia(m,m.args,!!audio));
chidex({cmd:"calc",type:"utilities"},async m=>{if(!/^[\d+\-*/().\s%]+$/.test(m.args))return m.send("Example: *+calc 25*4*");await m.send("🧮 "+m.args+" = "+Function('"use strict";return('+m.args+")")())});
chidex({cmd:"define",type:"utilities"},async m=>{const d=await getJson("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(m.args));await m.send("📖 *"+d[0].word+"*\n"+d[0].meanings[0].definitions[0].definition)});
chidex({cmd:"wiki",type:"utilities"},async m=>{const d=await getJson("https://en.wikipedia.org/api/rest_v1/page/summary/"+encodeURIComponent(m.args.replace(/ /g,"_")));await m.card("📚 "+d.title,"📚 *"+d.title+"*\n"+d.extract,d.content_urls?.desktop?.page,d.thumbnail?.source)});
chidex({cmd:"weather",type:"utilities"},async m=>{
 const g=await getJson("https://geocoding-api.open-meteo.com/v1/search?name="+encodeURIComponent(m.args||"Abuja")+"&count=1");
 if(!g.results?.[0])return m.send("City no show.");const p=g.results[0];
 const w=await getJson("https://api.open-meteo.com/v1/forecast?latitude="+p.latitude+"&longitude="+p.longitude+"&current=temperature_2m,relative_humidity_2m,wind_speed_10m");
 await m.card("🌦️ "+p.name+", "+p.country,"🌦️ *"+p.name+", "+p.country+"*\n🌡️ Temp: "+w.current.temperature_2m+"°C\n💧 Humidity: "+w.current.relative_humidity_2m+"%\n💨 Wind: "+w.current.wind_speed_10m+" km/h","https://open-meteo.com")});
chidex({cmd:"bible",type:"utilities"},async m=>{const d=await getJson("https://bible-api.com/"+encodeURIComponent(m.args||"john 3:16"));await m.card("✝️ "+d.reference,"✝️ *"+d.reference+"*\n"+d.text.trim(),"https://bible-api.com")});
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
chidex({cmd:"vv",type:"utilities"},async m=>{
 const q=quotedMsg(m);if(!q)return m.send("Reply view-once with *+vv*");
 const inner=q.message.viewOnceMessageV2?.message||q.message.viewOnceMessage?.message||q.message;
 const type=inner.imageMessage?"image":inner.videoMessage?"video":null;
 if(!type)return m.send("No be view-once image/video.");
 const buffer=await downloadMediaMessage({key:q.key,message:inner},"buffer",{});
 await m.sock.sendMessage(m.chat,{[type]:buffer,caption:"👀 View once opened by chidex"},{quoted:m.msg})});

let REACTSTICKER={on:false};try{REACTSTICKER=JSON.parse(fs.readFileSync("react.json","utf8"))}catch{}
const saveReact=()=>save("react.json",REACTSTICKER);
chidex({cmd:"setreact",type:"config",owner:true},async m=>{const q=quotedMsg(m);if(!q?.message.stickerMessage)return m.send("Reply a sticker with *+setreact*");const b=await downloadMediaMessage(q,"buffer",{});fs.writeFileSync("react.webp",b);REACTSTICKER.on=true;saveReact();await m.send("✅ React sticker set. Stickerreact ON.")});
chidex({cmd:"allreact",type:"config",owner:true},async m=>{if(!fs.existsSync("react.webp"))return m.send("No react sticker set. Reply sticker with *+setreact*");await m.sock.sendMessage(m.chat,{sticker:fs.readFileSync("react.webp")},{quoted:m.msg});await m.send("🎭 Stickerreact: *"+(REACTSTICKER.on?"ON":"OFF")+"*")});
chidex({cmd:"delreact",type:"config",owner:true},async m=>{try{fs.unlinkSync("react.webp")}catch{}REACTSTICKER.on=false;saveReact();await m.send("🗑️ React sticker deleted.")});
chidex({cmd:"stickerreact",type:"config",owner:true},async m=>{const a=m.args.toLowerCase();REACTSTICKER.on=a==="on"?true:a==="off"?false:!REACTSTICKER.on;if(REACTSTICKER.on&&!fs.existsSync("react.webp")){REACTSTICKER.on=false;return m.send("No sticker yet. Reply sticker with *+setreact* first.")}saveReact();await m.send("🎭 Stickerreact *"+(REACTSTICKER.on?"ON":"OFF")+"*")});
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
async function aiText(prompt,model){
 if(!/Output ONLY|Reply ONLY|propose JSON|TASK:|SYS|Return ONLY/i.test(prompt))prompt="Answer naturally like a knowledgeable human. No mention of AI, API or model. Use Nigerian Pidgin if the user uses Pidgin, otherwise clear simple English. Be direct and helpful.\n\n"+prompt;
 const K=n=>VARS[n]||process.env[n.toUpperCase()]||"";
 const providers={
  abztech:{key:"free"},
  gemini:{key:K("gemini_api_key")||K("google_api_key")},
  openai:{key:K("openai_api_key"),url:"https://api.openai.com/v1/chat/completions",model:VARS.openai_model||"gpt-4o-mini"},
  deepseek:{key:K("deepseek_api_key"),url:"https://api.deepseek.com/chat/completions",model:VARS.deepseek_model||"deepseek-chat"},
  groq:{key:K("groq_api_key"),url:"https://api.groq.com/openai/v1/chat/completions",model:VARS.groq_model||"llama-3.3-70b-versatile"},
  openrouter:{key:K("openrouter_api_key"),url:"https://openrouter.ai/api/v1/chat/completions",model:VARS.openrouter_model||"meta-llama/llama-3.3-70b-instruct"}};
 const order=[String(VARS.ai_provider||"").toLowerCase(),...Object.keys(providers)].filter((x,i,a)=>providers[x]?.key&&a.indexOf(x)===i);
 if(!order.length)throw new Error("No AI key set. Use setvar gemini_api_key=... or openai_api_key=...");
 let lastErr;
 for(const name of order){const pr=providers[name];try{
  if(name==="abztech"){const q=prompt.length>7000?prompt.slice(0,3500)+"\n...[trimmed]...\n"+prompt.slice(-3500):prompt;const r=await fetch("https://api-abztech.apps.mistral.run/ai/chatgpt?q="+encodeURIComponent(q),{headers:{"user-agent":"Mozilla/5.0"}});const d=await r.json().catch(()=>({}));const text=String(d.response||d.result||d.answer||"").trim();if(r.ok&&text)return text;throw new Error("abztech error "+r.status+": "+(d.message||"empty"))}
  if(name==="gemini"){const models=[...new Set([model||VARS.gemini_model||"gemini-3.5-flash-lite","gemini-2.5-flash","gemini-2.5-flash-lite","gemini-2.0-flash"])];let gErr;for(const gm of models){try{const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+gm+":generateContent",{method:"POST",headers:{"content-type":"application/json","x-goog-api-key":pr.key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}]})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error("Gemini "+gm+" error "+r.status+": "+(d.error?.message||"unknown"));const text=d.candidates?.[0]?.content?.parts?.map(x=>x.text||"").join("").trim();if(text)return text;throw new Error("Gemini "+gm+" return empty answer.")}catch(e){gErr=e;console.log("Gemini model failed:",gm,e.message);if(!/503|429|500|empty/.test(e.message))throw e;await new Promise(r=>setTimeout(r,2000))}}throw gErr}
  const models=name==="openrouter"?[...new Set([pr.model,"z-ai/glm-5.3:free","nvidia/nemotron-3.5-lightning:free","google/gemma-4-31b-it:free","prime-intellect/intellect-4:free","recursive/flint-v1.1:free"])]:[pr.model];let mErr;for(const mdl of models){try{const r=await fetch(pr.url,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+pr.key},body:JSON.stringify({model:mdl,messages:[{role:"user",content:prompt}]})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(name+" "+mdl+" error "+r.status+": "+(d.error?.message||"unknown"));const text=d.choices?.[0]?.message?.content?.trim();if(text)return text;throw new Error(name+" "+mdl+" empty")}catch(e){mErr=e;console.log("model failed:",e.message)}}throw mErr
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
 if(content.length<20)return m.send("❌ Result too short. Nothing saved.");
 fs.mkdirSync(path.dirname(full),{recursive:true});
 if(fs.existsSync(full))fs.writeFileSync(full+".bak",old);
 fs.writeFileSync(full,content);
 if(clean.endsWith(".js")){
  try{await new Promise((res,rej)=>execFile(process.execPath,["--check",full],e=>e?rej(e):res()))}
  catch(e){
   if(old)fs.writeFileSync(full,old);else fs.mkdirSync("songs",{recursive:true});fs.copyFileSync(full,"songs/"+f);fs.unlinkSync(full);
   return m.send("❌ Syntax error, I rollback am.\n"+e.message.slice(0,500))}}
 return m.send("✅ "+respondName()+" don save *"+clean+"* ("+content.length+" chars). Backup: "+clean+".bak\nType *+restart* make e load.")}
async function handleMerlin(m,prompt){if(global.__merlinAgent)return global.__merlinAgent(m,prompt);if(/^(hi|hello|hey|yo)[!. ]*$/i.test(prompt.trim()))return m.send("🧙 Yo, na "+respondName()+", I dey. Wetin we dey build?");
 const low=prompt.toLowerCase();
 if(/^(list|show) files?$/.test(low))
  return m.send("📁 Panel files:\n"+listFiles().map(f=>"• "+f).join("\n").slice(0,3500));
 let match;
 match=prompt.match(/^(?:open\s+(?:and\s+)?)?(export|send|download|open)(\s+file)?\s+(https?:\/\/\S+)$/i);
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
  const ct=(r.headers.get("content-type")||"").split(";")[0].trim();const ext=name.split(".").pop().toLowerCase();const mime=ct&&ct!=="application/octet-stream"?ct:({jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",gif:"image/gif",mp4:"video/mp4",mp3:"audio/mpeg",ogg:"audio/ogg"}[ext]||"application/octet-stream");const cap="📤 "+name+" ("+(buf.length/1048576).toFixed(2)+" MB)";const payload=mime.startsWith("image/")?{image:buf,caption:cap}:mime.startsWith("video/")?{video:buf,caption:cap,mimetype:mime}:mime.startsWith("audio/")?{audio:buf,mimetype:mime}:{document:buf,fileName:name,mimetype:mime,caption:cap};await m.sock.sendMessage(m.chat,payload,{quoted:m.msg});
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
 match=prompt.match(/^(?:read|show|open|cat|display|send me|give me)(?:\s+me)?(?:\s+the)?(?:\s+file)?\s+(\S+\.(?:js|json|txt|md|html|css))(?:\s+(?:part\s+)?(\d+))?$/i)||prompt.match(/^read\s+(\S+)(?:\s+(\d+))?$/i);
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
  const content=await aiText("Reimplement behavior of '"+name+"' WhatsApp command from source. Do not copy verbatim; write fresh code. Output ONLY CommonJS plugin:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\""+name+"\",type:\"plugin\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName. helpers: num,pick,getJson,target,downloadMedia,askAI.\nExtra: "+(match[3]||"none")+"\nSOURCE:\n"+source);
  const{clean,full}=safePath("plugins/"+name+".js");
  return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
 match=prompt.match(/^make\s+command\s+(\S+)\s*[:\-]\s*([\s\S]+)$/i);
 if(match){
  const name=match[1].toLowerCase().replace(/[^\w-]/g,"");
  await m.send("🧙 Building *+"+name+"*...");
  const content=await aiText("Write ONLY CommonJS WhatsApp plugin:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\""+name+"\",type:\"plugin\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName. helpers: num,pick,getJson,target,downloadMedia,askAI.\nCommand should: "+match[2]);
  const{clean,full}=safePath("plugins/"+name+".js");
  return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
 match=prompt.match(/^scan\s+(\S+)$/i);
 if(match){
  await m.send("🧙 "+respondName()+" dey scan...");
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
  const content=await aiText("Reimplement WhatsApp commands from source with fresh code, do not copy verbatim. Output ONLY one CommonJS plugin registering every command possible:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\"name\",type:\"plugin\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName. helpers: num,pick,getJson,target,downloadMedia,askAI. If API/package unavailable, reply clear message instead of crashing. Extra: "+(match[2]||"none")+"\nSOURCE:\n"+source);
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
  const sent=await m.send("🧙 "+respondName()+" dey do am...");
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
 {const lm=prompt.match(/lock\s+(?:the\s+)?group\s+for\s+(\d+)\s*(s|sec|seconds|m|min|minutes)?/i);
  if(lm&&m.isGroup){const secs=parseInt(lm[1])*((lm[2]||"s").startsWith("m")?60:1);
   await sock.groupSettingUpdate(chat,"announcement");
   await m.send("🔒 Group locked for "+secs+" seconds, boss.");
   setTimeout(async()=>{await sock.groupSettingUpdate(chat,"not_announcement").catch(()=>{});
    await sock.sendMessage(chat,{text:"🔓 Group unlocked."}).catch(()=>{})},secs*1000);
   return}}
 if(prompt.includes("[TAGGED")&&!/\b(create|make|build|add|edit|fix|replicate|plugin|command)\b/i.test(prompt.split("[TAGGED")[0]))return askAI(m,prompt);
 if(/^(who|what|why|how|when|where|which|is|are|do|does|can|could|tell|explain)\b/i.test(prompt.trim())||!/\b(make|create|build|add|fix|edit|change|update|remove|delete|replicate|generate|write|implement)\b/i.test(prompt))return askAI(m,prompt);
 await m.send("🧙 Command received, preparing am for approval...");
 const slug=prompt.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,30)||"task";
 const{clean,full}=safePath("plugins/merlin-"+slug+".js");
 const content=await aiText("Owner instruction is a COMMAND to implement, never a question to discuss. Output ONLY a complete CommonJS plugin, no markdown/explanation:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\"name\",type:\"plugin\",desc:\"...\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName,isOwner. helpers: num,pick,getJson,target,downloadMedia,askAI. Choose a short cmd name from instruction. If instruction asks for information, make the command reply with that information/action. Do not use external packages.\nINSTRUCTION: "+prompt);
 return queueEdit(m,clean,full,content,fs.existsSync(full)?fs.readFileSync(full,"utf8"):"")}
chidex({cmd:"restart",type:"config",owner:true},async m=>{await m.send("♻️ Restarting...");setTimeout(()=>process.exit(0),1000)});
try{
 const pdir=path.join(__dirname,"plugins");
 if(fs.existsSync(pdir))for(const f of fs.readdirSync(pdir).filter(x=>x.endsWith(".js"))){
  try{require(path.join(pdir,f))(chidex,{num,pick,getJson,target,downloadMedia,askAI,aiText,uiPoll});console.log("Plugin loaded:",f)}
  catch(e){console.log("Plugin error:",f,e.message)}}
}catch(e){console.log(e)}
const botSent=new Set(fs.existsSync("bot-sent.json")?JSON.parse(fs.readFileSync("bot-sent.json","utf8")):[]);
function quotedInfo(msg){
 const q=msg.message?.extendedTextMessage?.contextInfo;
 if(!q?.quotedMessage)return null;
 const x=q.quotedMessage.viewOnceMessageV2?.message||q.quotedMessage.viewOnceMessage?.message||q.quotedMessage;
 const text=x.conversation||x.extendedTextMessage?.text||x.imageMessage?.caption||x.videoMessage?.caption||x.documentMessage?.caption||"";
 return{text,type:Object.keys(x)[0]||"message",sender:q.participant||"",id:q.stanzaId||"",raw:x}}

const MSGSTORE=new Map();
global.store={loadMessage:async(chat,id)=>MSGSTORE.get(chat+":"+id)||null};
const cacheMsg=m=>{try{if(m?.key?.remoteJid&&m?.key?.id&&m.message){MSGSTORE.set(m.key.remoteJid+":"+m.key.id,m);if(MSGSTORE.size>1000)MSGSTORE.delete(MSGSTORE.keys().next().value)}}catch{}};
async function startBot(){
 const{state,saveCreds}=await useMultiFileAuthState(process.env.SESSION_DIR||"session");
 const{version}=await fetchLatestBaileysVersion();
 const sock=makeWASocket({version,auth:state,logger:pino({level:"silent"}),printQRInTerminal:false,browser:state.creds.registered?["Ubuntu","Android","13"]:["Ubuntu","Chrome","20.0.04"]});const _send=sock.sendMessage.bind(sock);sock.sendMessage=async(...a)=>{const r=await _send(...a);if(r?.key?.id){botSent.add(r.key.id);fs.writeFileSync("bot-sent.json",JSON.stringify([...botSent].slice(-500)))}return r};
 sock.ev.on("creds.update",saveCreds);
 let pairTried=global.__pairTried||false;
 sock.ev.on("connection.update",async({connection,lastDisconnect,qr})=>{
  if (qr&&!sock.authState.creds.registered&&!pairTried){pairTried=true;global.__pairTried=true;try{console.log("\n🔑 PAIRING CODE:",await sock.requestPairingCode(num(CONFIG.BOT_NUMBER)),"\n")}catch(e){console.log("⚠️ Pairing code failed:",e.message,e.data,e.output?.statusCode)}}
  if(connection==="open"){sock.sendMessage(num(CONFIG.OWNER_NUMBER)+"@s.whatsapp.net",{text:"✅ *chidex connected!*\nPlugins: "+commands.length+"\nMode: "+MODE+"\nPrefix: "+prefixes().join(" ")+"\nSudo: "+SUDO.length}).catch(()=>{});console.log("✅ chidex connected! Plugins:",commands.length,"Mode:",MODE,"Sudo:",SUDO.length)}
  if(connection==="close"){const code=lastDisconnect?.error?.output?.statusCode;console.log("Connection closed:",code);if(code!==DisconnectReason.loggedOut&&code!==401&&code!==403)setTimeout(startBot,code===515?2000:10000);else console.log("Logged out. Delete session and pair again.")}});
 sock.ev.on("group-participants.update",async({id,participants,action,author})=>{
  if(global.__groupEvents)global.__groupEvents(sock,id,participants,action,author).catch(()=>{});
});
 sock.ev.on("messages.update",async updates=>{
  for(const{key,update}of updates){if(update?.pollUpdates?.length)await handleModeVote(sock,key.id,update.pollUpdates);
   if(update?.messageStubType!==1&&update?.message!==null)continue;
   const s=msgStore.get(key.id);if(!s||!SETTINGS[s.chat]?.antidelete)continue;
   await sock.sendMessage(s.chat,{text:"🕵️ *Anti-delete*\n@"+num(s.sender)+" deleted:\n\n"+s.body}).catch(()=>{})}});
 sock.ev.on("messages.upsert",async({messages,type})=>{messages.forEach(cacheMsg);
  if(type!=="notify")return;const msg=messages[0];if(!msg?.message)return;
  const chat=msg.key.remoteJid;if(!chat||chat==="status@broadcast")return;
  if(msg.message.pollUpdateMessage){const pu=msg.message.pollUpdateMessage;await handleModeVote(sock,pu.pollCreationMessageKey?.id,[{pollUpdateMessageKey:msg.key,vote:pu.vote,senderTimestampMs:Number(msg.messageTimestamp||0)*1000}]);return}
  const sender=msg.key.participantAlt||msg.key.remoteJidAlt||msg.key.participant||chat;
  if(String(VARS.autoblock||"off").toLowerCase()==="on"&&!chat.endsWith("@g.us")&&!msg.key.fromMe&&num(sender)!==num(CONFIG.OWNER_NUMBER)&&![sender,msg.key.remoteJid,msg.key.remoteJidAlt].some(x=>x&&SUDO.includes(num(x)))){
   const target=msg.key.remoteJidAlt||chat,senderNumber=num(sender),ownerChat=num(CONFIG.OWNER_NUMBER)+"@s.whatsapp.net";
   global.__dmGuard=global.__dmGuard||new Set();global.__reportCounts=global.__reportCounts||{};
   if(!global.__dmGuard.has(target)){global.__dmGuard.add(target);
    const preview=(msg.message.conversation||msg.message.extendedTextMessage?.text||msg.message.imageMessage?.caption||msg.message.videoMessage?.caption||"[media]").slice(0,120);
    uiPoll(sock,ownerChat,undefined,"🚨 Stranger DM: "+senderNumber+"\n💬 "+preview+"\n📊 Total Reports: "+(global.__reportCounts[senderNumber]||0)+"\n\nWetin make I do?",["Ignore","Block only","Report x1 + Block","Report x3 + Block","Report x5 + Block","Report x10 + Block"],async c=>{
     global.__dmGuard.delete(target);
     if(c==="Ignore")return sock.sendMessage(ownerChat,{text:"👍 Ignored "+senderNumber});
     const times=parseInt((c.match(/x(\d+)/)||[])[1]||"0");
     let done=0;
     for(let i=0;i<times;i++){try{await sock.query({tag:"iq",attrs:{to:"s.whatsapp.net",type:"set",xmlns:"spam"},content:[{tag:"spam_list",attrs:{reportee:chat,spam_flow:"account_info_report",is_known_chat:"false"}}]});done++}catch(e){global.__lastReportErr=e.message;console.log("Report err",e.message);break}await new Promise(r=>setTimeout(r,800))}
     global.__reportCounts[senderNumber]=(global.__reportCounts[senderNumber]||0)+done;
     await sock.updateBlockStatus(target,"block").catch(e=>console.log("Autoblock err",e.message));
     await sock.sendMessage(ownerChat,{text:"🚫 Blocked "+senderNumber+(times?"\n📨 Reported "+done+"/"+times+" time(s)\n📊 Total Reports: "+global.__reportCounts[senderNumber]+(done<times?"\n⚠️ Error: "+(global.__lastReportErr||"unknown"):""):"")});
    }).catch(e=>{global.__dmGuard.delete(target);console.log("DM guard poll err",e.message)})}
   return}
  if(global.__autoVV)global.__autoVV(sock,msg,chat,sender).catch(e=>console.log("AutoVV err",e.message));
  const _b=msg.message.conversation||msg.message.extendedTextMessage?.text||msg.message.imageMessage?.caption||msg.message.videoMessage?.caption||"";if(global.__chatbot)global.__chatbot(sock,msg,chat,sender,_b).catch(e=>console.log("Chatbot err",e.message));if(global.__groupGuard)global.__groupGuard(sock,msg,chat,sender,_b).catch(e=>console.log("Guard err",e.message));
  const body=msg.message.conversation||msg.message.extendedTextMessage?.text||msg.message.imageMessage?.caption||msg.message.videoMessage?.caption||"";
  if(!body)return;
  const isOwner=msg.key.fromMe||num(sender)===num(CONFIG.OWNER_NUMBER)||[sender,msg.key.participant,msg.key.participantAlt,msg.key.remoteJid,msg.key.remoteJidAlt].some(x=>x&&SUDO.includes(num(x)));
  const m={sock,msg,chat,sender,body,isOwner,userId:([msg.key.participantAlt,msg.key.remoteJidAlt,sender].map(x=>num(x||"")).find(x=>x.length>=10)||num(sender)),pushName:USERNAMES[([msg.key.participantAlt,msg.key.remoteJidAlt,sender].map(x=>num(x||"")).find(x=>x.length>=10)||num(sender))]||msg.pushName||"User",isGroup:chat.endsWith("@g.us"),args:"",
   send:t=>sock.sendMessage(chat,{text:String(t)},{quoted:msg}),
   reply:t=>sock.sendMessage(chat,{text:String(t)},{quoted:msg}),
   react:e=>sock.sendMessage(chat,{react:{text:e,key:msg.key}}),
   poll:(title,options,action,ownerOnly=true)=>uiPoll(sock,chat,msg,title,options,action,ownerOnly),
   card:async(title,body,url,thumb)=>{console.log("CARD start",title);const tb=await __thumb(thumb);console.log("CARD thumb",tb?tb.length:0);try{return await sock.sendMessage(chat,{text:body,contextInfo:{externalAdReply:{title,body:"CHIDEX • tap to open",mediaType:1,renderLargerThumbnail:true,showAdAttribution:false,sourceUrl:url||"https://github.com/chidex009/Chidex_botv2",thumbnail:tb}}},{quoted:msg}).then(r=>{console.log("CARD sent");return r})}catch(e){console.log("CARD ERR",e.message);return sock.sendMessage(chat,{text:body},{quoted:msg})}},
   progress:async t=>{const sent=await sock.sendMessage(chat,{text:t},{quoted:msg});return{key:sent.key,edit:x=>sock.sendMessage(chat,{text:x,edit:sent.key}).catch(()=>sock.sendMessage(chat,{text:x},{quoted:msg}))}}};
  if(botSent.has(msg.key.id))return;msgStore.set(msg.key.id,{chat,sender,body});
  if(msgStore.size>500)msgStore.delete(msgStore.keys().next().value);
  if(REACTSTICKER.on&&(msg.key.fromMe||num(sender)===num(CONFIG.OWNER_NUMBER))&&!/^[+.!/]/.test(body.trim())&&!nameRe().test(body.trim())&&fs.existsSync("react.webp"))await sock.sendMessage(chat,{sticker:fs.readFileSync("react.webp"),association:{type:"STICKER_ANNOTATION",parent:msg.key}}).catch(async e=>{console.log("STICKERREACT ERR",e.message);await sock.sendMessage(chat,{sticker:fs.readFileSync("react.webp")}).catch(()=>{})});
  const q0=quotedInfo(msg);const botIds=[CONFIG.BOT_NUMBER,sock.user?.id,sock.user?.lid].map(num);const replyMerlin=String(VARS.merlinreply||"on").toLowerCase()!=="off"&&q0&&botSent.has(q0.id)&&!/^[+.!/]/.test(body.trim());if(isOwner&&(nameRe().test(body.trim())||replyMerlin)){
   let prompt=body.trim().replace(nameStripRe(),"").trim();
   const q=quotedInfo(msg);
   if(!prompt&&!q)return m.send("Yes boss? Ask me anything. 🧙");
   if(q&&/^scan this$/i.test(prompt))
    prompt="Analyze this tagged "+q.type+" message from "+num(q.sender)+". Explain wetin e mean/do, list commands/features/risk if na code:\n\n"+q.text;
   else if(q&&/^replicate this$/i.test(prompt)){
    try{
     await m.send("🧙 Replicating tagged code...");
     const content=await aiText("Reimplement WhatsApp commands from tagged code with fresh code, do not copy verbatim. Output ONLY CommonJS plugin:\nmodule.exports=(chidex,helpers)=>{chidex({cmd:\"name\",type:\"plugin\"},async(m)=>{})};\nm: args,chat,sender,sock,msg,send,reply,react,isGroup,pushName. helpers: num,pick,getJson,target,downloadMedia,askAI.\nCODE:\n"+q.text.slice(0,12000));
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
const rawBody=body.trim();const usedPrefix=prefixes().sort((a,b)=>b.length-a.length).find(x=>rawBody.startsWith(x));if(usedPrefix===undefined)return;const cmdBody=usedPrefix?rawBody.slice(usedPrefix.length).trimStart():rawBody;const match=cmdBody.match(/^([a-zA-Z][\w-]*)(?:\s+([\s\S]*))?$/);if(!match)return;m.prefix=usedPrefix||"";
  const command=findCommand(match[1].toLowerCase());if(!command)return;
  m.args=(match[2]||"").trim();
  if(MODE==="private"&&!isOwner)return;
  try{
   if(command.owner&&!isOwner)return m.send("⛔ Owner only.");
   if(command.group&&!m.isGroup)return m.send("👥 Group only.");
   if(command.admin&&m.isGroup&&!isOwner){const meta=await sock.groupMetadata(chat),me=meta.participants.find(p=>num(p.id)===num(sender));if(!me?.admin)return m.send("⛔ Admin only.")}
   if(match[1].toLowerCase()!=="ping")await m.react(CONFIG.REACT).catch(()=>{});
   const TOGGLES={merlinreply:"🧙 MerlinReply",autoblock:"🚫 AutoBlock",antidelete:"🗑️ AntiDelete",autovv:"👁️ AutoVV",chatbot:"🤖 Chatbot",stickerreact:"🎭 StickerReact"};
   const tn=match[1].toLowerCase();
   if(TOGGLES[tn]&&!m.args)return m.poll(TOGGLES[tn]+" — choose:",["ON","OFF"],async c=>{m.args=c.toLowerCase();await command.handler(m,m.args)},!!command.owner);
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
chidex({cmd:"vidtest",type:"fun"},async m=>{try{await m.sock.sendMessage(m.chat,{video:fs.readFileSync("/tmp/k.mp4"),mimetype:"video/mp4",caption:"vidtest"},{quoted:m.msg});console.log("VIDTEST OK")}catch(e){console.log("VIDTEST ERR",e.message);await m.send("vidtest err: "+e.message)}});
