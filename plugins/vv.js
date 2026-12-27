const { downloadMediaMessage } = require("@whiskeysockets/baileys");
module.exports = (chidex, helpers) => {
  chidex({ cmd: "vv", type: "plugin", desc: "Open view-once" }, async (m) => {
    try {
      const ctx = m.msg.message?.extendedTextMessage?.contextInfo;
      if (!ctx?.quotedMessage) return m.send("*_Reply To A Viewonce Message_*");
      let raw = ctx.quotedMessage;
      let key = { remoteJid: m.chat, id: ctx.stanzaId, participant: ctx.participant, fromMe: false };
      try {
        const stored = await global.store?.loadMessage(m.chat, ctx.stanzaId);
        if (stored?.message) { raw = stored.message; key = stored.key; }
      } catch {}
      const inner = raw.viewOnceMessage?.message || raw.viewOnceMessageV2?.message || raw.viewOnceMessageV2Extension?.message || raw;
      const type = inner.imageMessage ? "image" : inner.videoMessage ? "video" : inner.audioMessage ? "audio" : null;
      if (!type) return m.send("*_Reply To A Viewonce Message_*");
      const buffer = await downloadMediaMessage({ key, message: inner }, "buffer", {}, { reuploadRequest: m.sock.updateMediaMessage });
      const arg = String(m.args || "").trim().toLowerCase();
      let targetJid = m.chat;
      if (arg === "chat") targetJid = m.sender;
      else if (/^\d{5,16}$/.test(arg)) targetJid = arg + "@s.whatsapp.net";
      const caption = (inner.imageMessage || inner.videoMessage)?.caption || "";
      const payload = type === "audio" ? { audio: buffer, ptt: false } : { [type]: buffer, caption };
      await m.sock.sendMessage(targetJid, payload, { quoted: m.msg });
    } catch (err) {
      console.error("vv plugin", err);
      return m.send("_*Couldn't fetch that viewonce: " + (err.message || err) + "*_");
    }
  });
};
