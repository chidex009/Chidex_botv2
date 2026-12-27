const fs=require("fs");let s=fs.readFileSync("index.js","utf8");
const m=s.match(/ if\(fs\.existsSync\("menu\.jpg"\)\)[\s\S]*?\[category\]"\)\}\);/);
if(!m){console.log("NOT FOUND");process.exit(1)}
const neu=` if(fs.existsSync("menu.jpg")&&!wanted){const seen=new Set();let c="\\\`\\\`\\\`┌────═━┈ chidex ┈━═────┐\\n ✇ Owner: Merlin\\n ✇ User: "+(m.pushName||"User")+"\\n ✇ Plugins: "+commands.length+"\\n ✇ Uptime: "+uptime()+"\\n└───────═━┈┈━═──────┘\\\`\\\`\\\`";for(const[type,list]of Object.entries(types)){const names=[...new Set(list.map(x=>String(x.cmd).split("|")[0]))].filter(n=>!seen.has(n)&&seen.add(n));if(names.length)c+="\\n*"+type.toUpperCase()+":* +"+names.join(" +")}console.log("caption length",c.length);await m.sock.sendMessage(m.chat,{image:fs.readFileSync("menu.jpg"),caption:c.slice(0,1024)},{quoted:m.msg})}else await m.send(t+"\\n\\nTip: Use +menu [category]")});`;
fs.writeFileSync("index.js",s.replace(m[0],neu));console.log("patched");
