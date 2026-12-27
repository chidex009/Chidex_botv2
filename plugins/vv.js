module.exports=(chidex,helpers)=>{chidex({cmd:"vv",type:"plugin"},async(m)=>{
  try {
    const ctx = m.msg.message?.extendedTextMessage?.contextInfo;
    const quotedId = ctx?.stanzaId;
    if (!quotedId) return await m.send("*_Reply To A Viewonce Message_*");

    const stored = await global.store.loadMessage(m.chat, quotedId);
    if (!stored) return await m.send("*_Reply To A Viewonce Message_*");

    const rawMsg = stored.message || {};
    
    // Unpack viewOnce wrappers if present
    const innerMsg = rawMsg.viewOnceMessage?.message || 
                     rawMsg.viewOnceMessageV2?.message || 
                     rawMsg.viewOnceMessageV2Extension?.message || 
                     rawMsg;

    const mediaType = innerMsg.imageMessage ? 'image' :
                      innerMsg.videoMessage ? 'video' :
                      innerMsg.audioMessage ? 'audio' : null;

    if (!mediaType) {
      const textContent = innerMsg.extendedTextMessage?.text || innerMsg.conversation;
      if (textContent) return await m.send(textContent);
      return await m.send("*_Reply To A Viewonce Message_*");
    }

    const mediaObj = innerMsg.imageMessage || innerMsg.videoMessage || innerMsg.audioMessage;
    const buffer = await helpers.downloadMedia({ key: stored.key, message: innerMsg }, "buffer", {});

    let payload;
    const caption = mediaObj.caption || "";

    if (mediaType === 'image') {
      payload = { image: buffer, caption };
    } else if (mediaType === 'video') {
      payload = { video: buffer, caption };
    } else if (mediaType === 'audio') {
      payload = { audio: buffer, ptt: false };
    } else {
      return await m.send("_*Unsupported media type*_%");
    }

    let targetJid = m.chat;
    const targetArg = (m.args && m.args[0]) ? m.args[0].trim() : "";

    if (targetArg === 'chat') {
      targetJid = m.sender;
    } else if (targetArg === 'owner') {
      targetJid = CONFIG.OWNER_NUMBER + "@s.whatsapp.net";
    } else if (/^\d{5,16}$/.test(targetArg)) {
      targetJid = `${targetArg}@s.whatsapp.net`;
    } else if (/^\d{5,16}@s\.whatsapp\.net$/.test(targetArg)) {
      targetJid = targetArg;
    }

    await m.sock.sendMessage(targetJid, payload, { quoted: m.msg });
  } catch (err) {
    console.error("vv plugin", err);
    if (/no downloadable media/i.test(err?.message || ""))
      return await m.send("_*𝌫 Viewonce not available on this device*_");
    return await m.send("_*𝌫 Couldn't fetch that viewonce*_");
  }
})};