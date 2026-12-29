const fs=require('fs');
const {downloadMediaMessage}=require('@whiskeysockets/baileys');
module.exports=(chidex)=>{chidex({cmd:'setmenuimg',type:'config',owner:true,desc:'Reply image to set menu image'},async(m)=>{
try{
const ctx=m.msg?.message?.extendedTextMessage?.contextInfo;
const msg=ctx?.quotedMessage||m.msg?.message;
if(!msg?.imageMessage)return m.reply('Reply to an image with +setmenuimg');
const buf=await downloadMediaMessage({key:{remoteJid:m.chat,id:ctx?.stanzaId||m.msg.key.id,participant:ctx?.participant},message:msg},'buffer',{});
fs.writeFileSync('menu.jpg',buf);
await m.reply('✅ Menu image saved ('+(buf.length/1024).toFixed(1)+' KB). Now send +setvar menu_image=off then +menu');
}catch(e){await m.reply('❌ '+e.message)}
})};
