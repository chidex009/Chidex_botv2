const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const rname=()=>{try{return String(JSON.parse(fs.readFileSync(path.join(ROOT,'vars.json'),'utf8')).respond_name||'Merlin').trim()||'Merlin'}catch{return'Merlin'}};
const nameRe=()=>new RegExp('^(?:merlin|'+rname().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')\\b','i');
let pending=null;
const digits=s=>String(s||'').replace(/\D/g,'');
const safe=p=>{const f=path.resolve(ROOT,p);return f.startsWith(ROOT)?f:null};
module.exports={handle:async(m,{sock})=>{
 try{
  const body=m.message?.conversation||m.message?.extendedTextMessage?.text||'';
  if(!nameRe().test(body.trim()))return;
  const sender=digits(m.key.participant||m.key.remoteJid);
  if(!m.key.fromMe&&sender!=='2347073456177')return;
  const send=t=>sock.sendMessage(m.key.remoteJid,{text:String(t).slice(0,3500)},{quoted:m});
  const q=body.trim().replace(nameRe(),'').replace(/^[\s,:-]+/,'').trim();
  const low=q.toLowerCase();
  if(low==='approve'){if(!pending)return send('Nothing pending.');const p=pending;pending=null;p();return send('✅ Approved and done.')}
  if(low==='cancel'){pending=null;return send('❌ Cancelled.')}
  let mt;
  if(mt=q.match(/^(?:list|ls)(?:\s+(.+))?$/i)){const d=safe(mt[1]||'.');return send(fs.readdirSync(d).join('\n'))}
  if(mt=q.match(/^(?:show|read|open)\s+(\S+)$/i)){const f=safe(mt[1]);if(!f||!fs.existsSync(f))return send('File no exist: '+mt[1]);return send(fs.readFileSync(f,'utf8'))}
  if(mt=q.match(/^(?:find|search)\s+(.+?)\s+in\s+(\S+)$/i)){const f=safe(mt[2]);const lines=fs.readFileSync(f,'utf8').split('\n');const hits=lines.map((l,i)=>l.toLowerCase().includes(mt[1].toLowerCase())?(i+1)+': '+l.trim():'').filter(Boolean);return send(hits.slice(0,40).join('\n')||'No match.')}
  if(mt=q.match(/^(?:delete|remove)\s+(\S+)$/i)){const f=safe(mt[1]);pending=()=>fs.unlinkSync(f);return send('⚠️ Delete '+mt[1]+'? Reply: Merlin approve / Merlin cancel')}
  const words=low.replace(/[^a-z0-9 ]/g,'').split(/\s+/).filter(w=>w.length>3&&!['which','where','what','does','file','code','merlin'].includes(w));
  let hits=[];
  const walk=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){if(e.name==='node_modules'||e.name==='tmp')continue;const f=path.join(d,e.name);if(e.isDirectory())walk(f);else if(e.name.endsWith('.js')){fs.readFileSync(f,'utf8').split('\n').forEach((l,i)=>{if(words.some(w=>l.toLowerCase().includes(w)))hits.push(path.relative(ROOT,f)+':'+(i+1)+' '+l.trim().slice(0,120))})}}};
  walk(ROOT);
  return send(hits.length?'🔎 Command search result:\n'+hits.slice(0,30).join('\n'):'No code match for that question. Try: Merlin list plugins');
 }catch(e){try{await sock.sendMessage(m.key.remoteJid,{text:'merlincmd error: '+e.message},{quoted:m})}catch{}}
}};