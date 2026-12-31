const fs=require("fs"),path=require("path"),{spawn,execFile}=require("child_process");
const file="paired.json";let paired=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,"utf8")):[];
const procs={},connected=new Set(),stopping=new Set(),cooldown={};
function save(){fs.writeFileSync(file,JSON.stringify(paired))}
function start(num,notify){
 if(procs[num])return;
 const child=spawn("node",["index.js"],{cwd:process.cwd(),env:{...process.env,BOT_NUMBER:num,OWNER_NUMBER:num,SESSION_DIR:"sessions/"+num,CHILD:"1"}});
 procs[num]=child;let sent=false,failSent=false;
 child.stdout.on("data",d=>{const t=d.toString();console.log("["+num+"]",t.trim());
  const code=t.match(/PAIRING CODE:\s*([A-Z0-9-]{8,})/i);
  if(code&&notify&&!sent){sent=true;notify("🔑 *Pairing code for "+num+":*\n\n*"+code[1]+"*\n\nWhatsApp → Linked devices → Link a device → Link with phone number instead, enter code.")}
  if(/Pairing code failed/i.test(t)&&notify&&!failSent){failSent=true;const limited=/429/.test(t);cooldown[num]=Date.now()+(limited?1800e3:300e3);notify(limited?"❌ WhatsApp rate-limit (429) for "+num+". Wait 30 mins, no send pair again before then, e go extend am.":"❌ Pairing fail for "+num+". Wait 5 mins try again.");stopping.add(num);child.kill()} if(/connected!/i.test(t)){connected.add(num);if(notify&&!sent){sent=true;notify("✅ "+num+" don connect, bot dey active for you.")}}});
 child.stderr.on("data",d=>console.log("["+num+" err]",d.toString().trim()));
 child.on("exit",()=>{delete procs[num];connected.delete(num);if(stopping.delete(num))return;if(paired.includes(num))setTimeout(()=>start(num),30000)});
}
if(!process.env.CHILD){paired.forEach(n=>start(n));process.on("exit",()=>Object.values(procs).forEach(c=>c.kill()))}
module.exports=(chidex,helpers)=>{
 if(process.env.CHILD)return;
 chidex({cmd:"pair",type:"bot",desc:"Pair your own bot"},async m=>{
  const num=(m.args||"").replace(/\D/g,"");
  if(num.length<10)return m.send("Use: *pair 2348012345678*\nUse your full WhatsApp number with country code.");
  if(paired.includes(num)&&connected.has(num))return m.send("✅ "+num+" already paired/active.");
  if(cooldown[num]&&Date.now()<cooldown[num])return m.send("⏳ "+num+" dey cooldown, try again in "+Math.ceil((cooldown[num]-Date.now())/6e4)+" min. Sending pair now go extend the limit.");
  if(procs[num])return m.send("⏳ Pairing already dey process for "+num+", wait for code. No send pair again.");
  if(!paired.includes(num)){paired.push(num);save()}
  await m.send("⏳ Creating your bot session, code dey come...");
  start(num,t=>m.send(t));
 });
 chidex({cmd:"unpair",type:"bot",owner:true},async m=>{
  const num=(m.args||"").replace(/\D/g,"");paired=paired.filter(x=>x!==num);save();
  if(procs[num]){stopping.add(num);procs[num].kill()}fs.rmSync("sessions/"+num,{recursive:true,force:true});
  await m.send("🗑️ Unpaired "+num);
 });
 chidex({cmd:"updateall",type:"bot",owner:true,desc:"Pull latest code + restart all"},async m=>{
  const repo=process.env.UPDATE_REPO||"chidex009/Chidex_botv2";
  if(repo){
   await m.send("⬇️ Pulling latest code from "+repo+" ...");
   try{
    const headers={"user-agent":"Mozilla/5.0"};
    if(process.env.UPDATE_TOKEN)headers.authorization="Bearer "+process.env.UPDATE_TOKEN;
    const r=await fetch("https://codeload.github.com/"+repo+"/zip/HEAD",{headers});
    if(!r.ok)throw new Error("GitHub error "+r.status);
    fs.writeFileSync("/tmp/chidex-update.zip",Buffer.from(await r.arrayBuffer()));
    const py="import zipfile,os,shutil\nz=zipfile.ZipFile('/tmp/chidex-update.zip');z.extractall('/tmp/chidex-update')\nroot='/tmp/chidex-update/'+os.listdir('/tmp/chidex-update')[0]\nskip={'session','sessions','node_modules','tmp','songs','paired.json','vars.json','bot-sent.json','config.json','settings.json','sudo.json','.env','menu.jpg','.github_token','.git'}\nfor dp,dn,fn in os.walk(root):\n dn[:]=[d for d in dn if d not in skip]\n for f in fn:\n  if f in skip or f.endswith('.bak'):continue\n  src=os.path.join(dp,f);dst=os.path.join(os.getcwd(),os.path.relpath(src,root))\n  os.makedirs(os.path.dirname(dst),exist_ok=True);shutil.copy2(src,dst)\nprint('copied')";
    await new Promise((res,rej)=>execFile("python3",["-c",py],e=>e?rej(e):res()));
    try{const u=fs.readFileSync("UPDATES.md","utf8");const latest=u.split(/\n## /)[1];if(latest)await m.send("🆕 *New changes:*\n## "+latest.split(/\n## /)[0].trim().slice(0,3000))}catch{} await m.send("✅ Code updated. Restarting...");
   }catch(e){return m.send("❌ Update failed, old code still dey run.\n"+e.message)}
  }else await m.send("♻️ No UPDATE_REPO set, just restarting main + "+paired.length+" paired bot(s)...");
  Object.values(procs).forEach(c=>c.kill());
  setTimeout(()=>process.exit(0),1500);
 });
 chidex({cmd:"listpair",type:"bot",owner:true},async m=>m.send(paired.length?"🔗 Paired users:\n"+paired.map(x=>"• "+x).join("\n"):"No paired users yet."));
};
