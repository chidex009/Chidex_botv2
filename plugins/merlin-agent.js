const fs=require("fs"),path=require("path"),{execFile}=require("child_process");
const ROOT=path.join(__dirname,"..");
const rname=()=>{try{return String(JSON.parse(fs.readFileSync(path.join(ROOT,"vars.json"),"utf8")).respond_name||"Merlin").trim()||"Merlin"}catch{return"Merlin"}};
const LOGS=[];
if(!global.__merlinLogWrap){global.__merlinLogWrap=1;for(const k of["log","error","warn"]){const o=console[k].bind(console);console[k]=(...a)=>{try{LOGS.push(new Date().toISOString().slice(11,19)+" "+a.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" ").slice(0,300));if(LOGS.length>200)LOGS.shift()}catch{}o(...a)}}}
let pending=null,busy=false,stopFlag=false;
const BLOCK=/^(session|node_modules|tmp)(\/|$)|(^|\/)(\.env|\.github_token|vars\.json)$|\.bak$/;
function safe(f){const clean=String(f||"").replace(/\\/g,"/").replace(/^\/+/,"");if(!clean||clean.includes("..")||BLOCK.test(clean))throw new Error("blocked path: "+clean);const full=path.resolve(ROOT,clean);if(!full.startsWith(ROOT))throw new Error("outside root");return{clean,full}}
const run=(cmd,args)=>new Promise(res=>execFile(cmd,args,{cwd:ROOT,timeout:20000,maxBuffer:1048576},(e,o,err)=>res(((o||"")+(err||"")).slice(0,6000)||(e?e.message:"(empty)"))));
function walk(dir,base,out){for(const e of fs.readdirSync(dir,{withFileTypes:true})){if(["session","node_modules","tmp",".git","my-files"].includes(e.name))continue;const rel=base?base+"/"+e.name:e.name;if(e.isDirectory())walk(path.join(dir,e.name),rel,out);else if(/\.(js|json|md|txt|html)$/.test(e.name)&&!e.name.endsWith(".bak")&&!["vars.json","sudo.json","bot-sent.json","mode.json","package-lock.json"].includes(e.name))out.push(rel)}return out}
const TOOLS={
 list:async()=>walk(ROOT,"",[]).join("\n"),
 grep:async a=>{const q=String(a.pattern||"").toLowerCase();if(!q)return"empty pattern";const hits=[];for(const f of walk(ROOT,"",[])){try{fs.readFileSync(path.join(ROOT,f),"utf8").split("\n").forEach((l,i)=>{if(l.toLowerCase().includes(q)&&hits.length<40)hits.push(f+":"+(i+1)+" "+l.trim().slice(0,160))})}catch{}}return hits.join("\n")||"no match"},
 read:async a=>{const{clean,full}=safe(a.file);const lines=fs.readFileSync(full,"utf8").split("\n");const s=Math.max(1,a.start||1),e=Math.min(lines.length,a.end||s+80,s+119);return clean+" lines "+s+"-"+e+" of "+lines.length+"\n"+lines.slice(s-1,e).map((l,i)=>(s+i)+": "+l.slice(0,300)).join("\n")},
 git:async a=>{const ok={status:["status","--short"],log:["log","--oneline","-8"],diff:["diff","--stat"]};if(!ok[a.cmd])return"use status|log|diff";return run("git",ok[a.cmd])},
 check:async a=>{const{clean}=safe(a.file);const r=await run(process.execPath,["--check",clean]);return r==="(empty)"?clean+" syntax OK":r},
 logs:async()=>LOGS.slice(-60).join("\n")||"no logs captured yet (capture starts at boot)",
 fetch:async a=>{if(!/^https?:\/\//.test(a.url||""))return"bad url";const r=await fetch(a.url,{headers:{"user-agent":"Mozilla/5.0"}});return("HTTP "+r.status+"\n"+(await r.text()).slice(0,6000))}};
function parseJSON(t){t=String(t).replace(/```(?:json)?/g,"").trim();const i=t.indexOf("{"),j=t.lastIndexOf("}");if(i<0||j<i)throw new Error("AI no return JSON");return JSON.parse(t.slice(i,j+1))}
module.exports=(chidex,helpers)=>{
 const aiText=helpers.aiText;
 const SYS=`You are ${rname()}, autonomous agent inside Chidex WhatsApp bot (Node.js, Baileys, CommonJS). Owner Chidex gave you a task. Investigate with tools, then either answer or propose a patch. Reply ONLY one JSON object, no markdown:
{"action":"tool","tool":"list|grep|read|git|check|logs|fetch","args":{...}}
{"action":"ask","text":"ONE clarifying question to owner, Pidgin"}
{"action":"answer","text":"final answer to owner, Nigerian Pidgin, short"}
{"action":"propose","summary":"issue, cause, fix in Pidgin","patches":[{"file":"plugins/x.js","find":"exact existing text, unique in file","replace":"new text"}]}
Rules: REASON FIRST silently: wetin owner really want, wetin missing? If task ambiguous, or symptom/file/command/expected result no clear, reply ask with ONE question BEFORE any tool or patch. No assume, no save anything on guess. Only investigate when task clear. grep before read. read line ranges, never whole big files. find must be copied EXACTLY from read/grep output and unique. Smallest patch possible. Never touch session/, vars.json, tokens, owner number. If task is a question, investigate then answer, no patch. One tool per reply. Investigate max 8 tools then MUST propose or answer. Never repeat same tool+args. If evidence enough, conclude immediately, no perfect certainty needed.`;
 async function refine(task,transcript,prop){
  try{const p=SYS+"\nTASK: "+task+"\nINVESTIGATION:\n"+transcript.slice(-9000)+"\nA weaker model proposed: "+JSON.stringify(prop).slice(0,6000)+"\nReview it. Reply ONLY JSON: same propose format, corrected if needed, or answer if patch unnecessary/wrong.";
   const r=await Promise.race([aiText(p,"gemini-3.5-flash"),new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),70000))]);
   const j=parseJSON(r);if(j.action==="propose"||j.action==="answer")return j}catch(e){console.log("MERLIN refine skip:",e.message)}
  return prop}
 async function runAgent(m,task){
  if(busy)return m.send("🧙 "+rname()+" busy with another task. +stop to kill am.");
  busy=true;stopFlag=false;
  try{
   const status=await m.send("🧙 "+rname()+" dey reason: "+task.slice(0,200));const upd=async t=>{await m.send(String(t).slice(0,3800))};
   const low=task.toLowerCase();
   if(/list files/.test(low))return m.send("📁 Files:\n"+(await TOOLS.list()).slice(0,3500));
   if(/git status/.test(low))return m.send("🧙 Git:\n"+await TOOLS.git({cmd:"status"}));
   if(/^agent\s+logs|\blogs\b/.test(low)&&low.length<30)return m.send("🧙 Logs:\n"+(await TOOLS.logs()).slice(0,3500));
   const cm=task.match(/check\s+([\w./-]+\.js)/i);if(cm)return m.send("🧙 "+await TOOLS.check({file:cm[1]}));
   let transcript="";const seenTools=new Set();
   for(let round=1;round<=20;round++){
    if(stopFlag)return m.send("🛑 "+rname()+" stopped.");
    const raw=await aiText(SYS+"\nTASK: "+task+(round>=15?"\nFINAL ROUNDS: tools forbidden now. Reply ONLY propose or answer based on evidence below.":"")+"\nSO FAR:\n"+(transcript.slice(-12000)||"(nothing yet)"));
    let act;try{act=parseJSON(raw)}catch{transcript+="\n[system] your last reply was not valid JSON, reply ONLY JSON";continue}
    if(act.action==="ask")return upd("🧙 Boss, before I do anything:\n\n"+String(act.text||"").slice(0,1000));
    if(act.action==="answer")return upd("🧙 "+String(act.text||"").slice(0,3500));
    if(act.action==="propose"){
     await upd("🧙 I find am. Strong model dey review patch...");
     act=await refine(task,transcript,act);
     if(act.action==="answer")return m.send("🧙 "+String(act.text||"").slice(0,3500));
     const patches=(act.patches||[]).slice(0,5);
     for(const p of patches){const{full}=safe(p.file);const s=fs.readFileSync(full,"utf8");const n=s.split(p.find).length-1;if(n!==1)throw new Error("patch target for "+p.file+" found "+n+" times, need exactly 1. Nothing applied.")}
     pending={patches,summary:act.summary||"",task};
     let t="🧙 *"+rname()+" diagnosis*\n"+pending.summary+"\n\n*Patch:*";
     for(const p of patches)t+="\n📄 "+p.file+"\n- "+String(p.find).slice(0,300)+"\n+ "+String(p.replace).slice(0,300);
     return upd(t.slice(0,3400)+"\n\nReply *+approve* make I apply, or *+cancel*. Nothing don save yet.")}
    if(act.action==="tool"&&TOOLS[act.tool]){const key=act.tool+JSON.stringify(act.args||{});if(round>=15||seenTools.has(key)){transcript+="\n[system] tool blocked: repeat or final rounds. Conclude now with propose or answer.";continue}seenTools.add(key);
     const out=await TOOLS[act.tool](act.args||{}).catch(e=>"tool error: "+e.message);
     transcript+="\n[tool "+act.tool+" "+JSON.stringify(act.args||{}).slice(0,200)+"]\n"+String(out).slice(0,5000);
     await upd("🧙 "+rname()+" dey work... round "+round+"\nTask: "+task.slice(0,150));
     continue}
    transcript+="\n[system] unknown action, use tool/answer/propose"}
   return m.send("🧙 I scan 20 rounds, never conclude. Tell me exact symptom, e.g. +merlin fix addsudo no dey save sudo user")}
  catch(e){return m.send("❌ "+rname()+" agent error: "+e.message)}
  finally{busy=false}}
 async function applyPending(m){
  if(!pending)return m.send("Nothing pending approval.");
  const job=pending;pending=null;busy=true;stopFlag=false;
  try{
   let patches=job.patches;
   for(let attempt=1;attempt<=3;attempt++){
    if(stopFlag)return m.send("🛑 Stopped before attempt "+attempt);
    const backups={};
    try{
     for(const p of patches){const{clean,full}=safe(p.file);const s=fs.readFileSync(full,"utf8");if(!(clean in backups)){backups[clean]=s;fs.writeFileSync(full+".bak",s)}if(s.split(p.find).length-1!==1)throw new Error("target no longer unique in "+clean);fs.writeFileSync(full,s.replace(p.find,p.replace))}
     for(const f of Object.keys(backups))if(f.endsWith(".js")){const r=await run(process.execPath,["--check",f]);if(r!=="(empty)")throw new Error("syntax: "+r.slice(0,500))}
     await run("git",["add","--",...Object.keys(backups)]);
     const c=await run("git",["commit","-m","Merlin fix: "+job.task.slice(0,60)]);
     return m.send("✅ Patch applied, syntax OK"+(/^\[|create mode|insertions/.test(c)?", committed locally":" (commit skip: "+c.slice(0,120)+")")+".\nType *+restart* make e load, then test am. Backup dey .bak if wahala.")}
    catch(e){
     for(const[f,s]of Object.entries(backups))fs.writeFileSync(path.join(ROOT,f),s);
     if(attempt===3)return m.send("❌ 3 attempts fail, I rollback everything. Last error: "+e.message.slice(0,500));
     await m.send("⚠️ Attempt "+attempt+" fail ("+e.message.slice(0,200)+"), rollback done. Merlin dey retry...");
     const raw=await aiText(SYS+"\nTASK: "+job.task+"\nYour patch failed: "+e.message.slice(0,800)+"\nFailed patches: "+JSON.stringify(patches).slice(0,5000)+"\nReply ONLY propose JSON with corrected patches, same files only: "+[...new Set(patches.map(p=>p.file))].join(","));
     const act=parseJSON(raw);if(act.action!=="propose")return m.send("❌ Merlin no fit produce corrected patch. Rolled back.");
     patches=act.patches.slice(0,5)}}}
  catch(e){return m.send("❌ Approve error: "+e.message)}
  finally{busy=false}}

 let pendingUpload=null;
 const git2=(args,ms=120000)=>new Promise(res=>execFile("git",args,{cwd:ROOT,timeout:ms,maxBuffer:1048576,env:{...process.env,GIT_TERMINAL_PROMPT:"0"}},(e,o,err)=>res({code:e?(e.code||1):0,out:String((o||"")+(err||"")).replace(/x-access-token:[^@\s]+@/g,"x-access-token:***@").slice(0,1500)})));
 function ghToken(){try{const m=fs.readFileSync(path.join(ROOT,".env"),"utf8").match(/^GITHUB_TOKEN=(.+)$/m);return m?m[1].trim().replace(/^["']|["']$/g,""):""}catch{return""}}
 async function uploadFiles(){const r=await git2(["status","--porcelain"],20000);return r.out.split("\n").map(l=>l.slice(3).trim()).filter(Boolean).map(f=>f.includes(" -> ")?f.split(" -> ")[1]:f).filter(f=>!BLOCK.test(f)&&!f.endsWith(".preagent")&&!["react.json","react.webp"].includes(f))}
 async function prepareUpload(m,note){if(busy)return m.send("🧙 "+rname()+" busy.");const files=await uploadFiles();pendingUpload={files,note:note||""};return m.send("🧙 *"+rname()+" upload*\nFiles:\n"+(files.length?files.map(f=>"📄 "+f).join("\n"):"(no new file changes, only push existing commits)")+"\n\n🆕 *New changes:*\n"+(note||files.map(f=>"Updated "+f).join(", ")||"Code update")+"\n\nRepos:\n👑 Admin: Chidex_bot\n👤 User: Chidex_botv2\n\nReply *+approve* make I upload to both, or *+decline* cancel.")}
 async function doUpload(m){const job=pendingUpload;pendingUpload=null;busy=true;try{const tok=ghToken();if(!tok)return m.send("❌ GITHUB_TOKEN no dey .env");let files=await uploadFiles();try{const uf=path.join(ROOT,"UPDATES.md");const old=fs.existsSync(uf)?fs.readFileSync(uf,"utf8"):"";const entry="## "+new Date().toISOString().slice(0,10)+"\n- "+(job.note||files.map(f=>"Updated "+f).join(", ")||"Code update")+"\n\n";if(!old.startsWith(entry))fs.writeFileSync(uf,"# 🆕 Chidex Bot Updates\n\n"+entry+old.replace(/^# .*\n\n/,""))}catch{} files=await uploadFiles();if(files.length){let r=await git2(["add","--",...files],30000);if(r.code)return m.send("❌ git add fail: "+r.out)}let d=await git2(["diff","--cached","--quiet"],20000);if(d.code===1){let r=await git2(["-c","user.name=Chidex","-c","user.email=chidex009@users.noreply.github.com","commit","-m","Merlin upload: "+new Date().toISOString().slice(0,16).replace("T"," ")],30000);if(r.code)return m.send("❌ Commit fail: "+r.out)}let msg="🧙 *Upload result*";for(const[name,repo]of[["👑 Admin Chidex_bot","Chidex_bot"],["👤 User Chidex_botv2","Chidex_botv2"]]){const r=await git2(["push","https://x-access-token:"+tok+"@github.com/chidex009/"+repo+".git","HEAD:main"]);msg+="\n"+name+": "+(r.code?"❌ "+r.out.slice(0,400):"✅ uploaded")}return m.send(msg)}catch(e){return m.send("❌ Upload error: "+e.message)}finally{busy=false}}
 global.__merlinAgent=runAgent;
 chidex({cmd:"agent",type:"ai",owner:true},async m=>{if(!m.isOwner)return;if(!m.args)return m.send("Example: *+agent why vv no dey work*");return runAgent(m,m.args)});
 chidex({cmd:"approve",type:"ai",owner:true},async m=>{if(!m.isOwner)return;if(pendingUpload)return doUpload(m);return applyPending(m)});
 chidex({cmd:"cancel",type:"ai",owner:true},async m=>{if(!m.isOwner)return;pending=null;pendingUpload=null;return m.send("❌ Pending cancelled, nothing upload.")});
 chidex({cmd:"decline",type:"ai",owner:true},async m=>{if(!m.isOwner)return;pending=null;pendingUpload=null;return m.send("❌ Declined, nothing upload.")});
 async function fixErrors(m,detail){await m.send("🧙 "+rname()+" dey scan code + errors...");const bad=[];for(const f of walk(ROOT,"",[]).filter(x=>x.endsWith(".js"))){const r=await run(process.execPath,["--check",f]);if(r!=="(empty)")bad.push(f+": "+r.slice(0,500))}const errs=LOGS.filter(x=>/error|fail|exception|❌/i.test(x)).slice(-30);if(!detail&&!bad.length&&!errs.length)return m.send("✅ No syntax error, no recent error log. If command dey misbehave, use: *+merlin fix vv no dey work*");return runAgent(m,"Fix this bot code/error. Owner report: "+(detail||"scan and fix errors found")+"\nSyntax errors:\n"+(bad.join("\n")||"none")+"\nRecent error logs:\n"+(errs.join("\n")||"none")+"\nFind root cause with tools, propose minimal correct patch. No guess: read the exact code first.")}
 chidex({cmd:"merlin",type:"ai",owner:true},async m=>{if(!m.isOwner)return;const um=(m.args||"").match(/^upload\b\s*(.*)$/i);if(um)return prepareUpload(m,um[1]);const fm=(m.args||"").match(/^fix\b\s*(.*)$/i);if(fm)return fixErrors(m,fm[1]);return m.send("Use:\n*+merlin fix* scan errors\n*+merlin fix vv no dey work*\n*+merlin upload note*")});
 chidex({cmd:"stop",type:"ai",owner:true},async m=>{if(!m.isOwner)return;stopFlag=true;return m.send("🛑 Stop signal sent.")});
};
