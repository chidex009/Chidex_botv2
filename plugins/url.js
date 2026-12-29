// CHIDEX BOT — url.js
// .url — reply to image/video/audio/document, get permanent link
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

const TYPES = ['image', 'video', 'audio', 'document', 'sticker'];
const EXT = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif',
  'video/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg; codecs=opus': 'ogg',
  'audio/ogg': 'ogg', 'application/pdf': 'pdf'
};

module.exports = (chidex, helpers) => {
  chidex({ cmd: 'url', type: 'plugin', desc: 'Reply media, get upload link' }, async (m) => {
    try {
      const ctx = m.msg?.message?.extendedTextMessage?.contextInfo;
      const quoted = ctx?.quotedMessage;
      const msg = quoted || m.msg?.message;
      const type = TYPES.find(t => msg?.[t + 'Message']);
      if (!type) return m.reply('Reply to an image, video, audio or document with .url');

      const node = msg[type + 'Message'];
      await m.reply('⏳ Uploading...');

      const fake = {
        key: { remoteJid: m.chat, id: ctx?.stanzaId || m.msg.key.id, participant: ctx?.participant },
        message: msg
      };
      const buffer = await downloadMediaMessage(fake, 'buffer', {});
      if (!buffer?.length) return m.reply('❌ Could not download that media.');
      if (buffer.length > 200 * 1024 * 1024) return m.reply('❌ File too big, max 200MB.');

      const mime = node.mimetype || 'application/octet-stream';
      const ext = EXT[mime] || (node.fileName?.split('.').pop()) || 'bin';
      const name = node.fileName || `chidex_${Date.now()}.${ext}`;

      const form = new FormData();
      
      form.append('file', new Blob([buffer], { type: mime }), name);

      
      const res = await fetch('https://tmpfiles.org/api/v1/upload', { method: 'POST', body: form });
      const j=await res.json().catch(()=>null);const link=(j?.data?.url||'').replace('tmpfiles.org/','tmpfiles.org/dl/');
      if (!link.startsWith('http')) return m.reply('❌ Upload failed: ' + link.slice(0, 200));

      await m.reply(`✅ *Uploaded*\n\n${link}\n\n📦 ${(buffer.length / 1024).toFixed(1)} KB`);
    } catch (e) {
      await m.reply('❌ url error: ' + e.message);
    }
  });
};