// CHIDEX BOT — stickers.js
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');

let ffmpegPath = 'ffmpeg';
try { ffmpegPath = require('ffmpeg-static') || 'ffmpeg'; } catch {}

const run = (cmd, args) => new Promise((res, rej) =>
  execFile(cmd, args, { timeout: 60000 }, (e) => e ? rej(e) : res()));

function escapeXml(s) {
  return String(s).replace(/[<>&'"]/g, c => ({ '<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;' }[c]));
}
function wrapLines(text, max) {
  const lines = []; let cur = '';
  for (const w of text.split(/\s+/)) {
    if ((cur + ' ' + w).trim().length > max) { if (cur) lines.push(cur.trim()); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur.trim());
  return lines.length ? lines : [''];
}
function buildExif(pack, author) {
  const json = Buffer.from(JSON.stringify({
    'sticker-pack-id': 'chidex-bot', 'sticker-pack-name': pack,
    'sticker-pack-publisher': author, emojis: ['✨']
  }));
  const head = Buffer.from([0x49,0x49,0x2a,0,8,0,0,0,1,0,0x41,0x57,7,0,0,0,0,0,0x16,0,0,0]);
  const exif = Buffer.concat([head, json]);
  exif.writeUIntLE(json.length, 14, 4);
  return exif;
}
async function brand(webp) {
  try {
    const webpmux = require('node-webpmux');
    const img = new webpmux.Image();
    await img.load(webp);
    img.exif = buildExif('CHIDEX BOT', 'Chidex');
    return await img.save(null);
  } catch { return webp; }
}
function quotedOf(m) {
  return m.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage || null;
}
async function download(m, type) {
  const q = quotedOf(m);
  const node = q?.[type + 'Message'] || m.msg?.message?.[type + 'Message'];
  if (!node) return null;
  const ctx = m.msg?.message?.extendedTextMessage?.contextInfo;
  const fake = {
    key: { remoteJid: m.chat, id: ctx?.stanzaId || m.msg.key.id, participant: ctx?.participant },
    message: q || m.msg.message
  };
  return downloadMediaMessage(fake, 'buffer', {});
}
const argText = m => (Array.isArray(m.args) ? m.args.join(' ') : String(m.args || '')).trim();

module.exports = (chidex, helpers) => {
  chidex({ cmd: 'sticker', type: 'plugin', desc: 'Image to sticker' }, async (m) => {
    try {
      const buf = await download(m, 'image');
      if (!buf) return m.reply('Send an image with caption .sticker, or reply to an image with .sticker');
      const sharp = require('sharp');
      const webp = await sharp(buf)
        .resize(512, 512, { fit: 'contain', background: { r:0,g:0,b:0,alpha:0 } })
        .webp({ quality: 80 }).toBuffer();
      await m.sock.sendMessage(m.chat, { sticker: await brand(webp) }, { quoted: m.msg });
    } catch (e) { await m.reply('❌ Could not make that sticker: ' + e.message); }
  });

  chidex({ cmd: 'toimg', type: 'plugin', desc: 'Sticker to image' }, async (m) => {
    try {
      const buf = await download(m, 'sticker');
      if (!buf) return m.reply('Reply to a sticker with .toimg');
      const sharp = require('sharp');
      const png = await sharp(buf).png().toBuffer();
      await m.sock.sendMessage(m.chat, { image: png, caption: '📷' }, { quoted: m.msg });
    } catch (e) { await m.reply('❌ Could not convert that sticker: ' + e.message); }
  });

  chidex({ cmd: 'ttp', type: 'plugin', desc: 'Text to sticker' }, async (m) => {
    try {
      const text = argText(m).slice(0, 120);
      if (!text) return m.reply('Give me text: .ttp Hello world');
      const lines = wrapLines(text, 14).slice(0, 6);
      const size = lines.length > 3 ? 42 : 60;
      const lh = size * 1.2;
      const startY = 256 - ((lines.length - 1) * lh) / 2 + size / 3;
      const tspans = lines.map((l, i) =>
        `<tspan x="256" y="${startY + i * lh}">${escapeXml(l)}</tspan>`).join('');
      const svg = `<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><text text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="${size}" fill="#ffffff" stroke="#000000" stroke-width="3" paint-order="stroke">${tspans}</text></svg>`;
      const sharp = require('sharp');
      const webp = await sharp(Buffer.from(svg)).resize(512, 512).webp({ quality: 90 }).toBuffer();
      await m.sock.sendMessage(m.chat, { sticker: await brand(webp) }, { quoted: m.msg });
    } catch (e) { await m.reply('❌ Could not make that sticker: ' + e.message); }
  });

  chidex({ cmd: 'audiosticker', type: 'plugin', desc: 'Video to audio sticker' }, async (m) => {
    const id = crypto.randomBytes(8).toString('hex');
    const input = path.join(os.tmpdir(), `in_${id}.mp4`);
    const webpPath = path.join(os.tmpdir(), `st_${id}.webp`);
    const audioPath = path.join(os.tmpdir(), `au_${id}.ogg`);
    try {
      const buf = await download(m, 'video');
      if (!buf) return m.reply('Send a video with caption .audiosticker, or reply to a video with .audiosticker');
      await m.reply('⏳ Processing audio sticker...');
      fs.writeFileSync(input, buf);
      await run(ffmpegPath, ['-y','-i',input,'-vf',
        'scale=384:384:force_original_aspect_ratio=decrease,fps=8,pad=384:384:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
        '-t','30','-loop','0','-an','-vcodec','libwebp','-lossless','0','-q:v','35','-preset','default', webpPath]);
      let audio = null;
      try {
        await run(ffmpegPath, ['-y','-i',input,'-vn','-c:a','libopus','-b:a','32k','-ac','1','-t','30', audioPath]);
        if (fs.existsSync(audioPath) && fs.statSync(audioPath).size > 0) audio = fs.readFileSync(audioPath);
      } catch {}
      const webp = await brand(fs.readFileSync(webpPath));
      await m.sock.sendMessage(m.chat,
        { sticker: webp, ...(audio ? { sound: audio } : {}) }, { quoted: m.msg });
    } catch (e) { await m.reply('❌ Could not create audio sticker: ' + e.message); }
    finally { [input, webpPath, audioPath].forEach(f => { try { fs.unlinkSync(f); } catch {} }); }
  });
};