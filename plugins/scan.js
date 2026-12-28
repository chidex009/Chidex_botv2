module.exports = (chidex, helpers) => {
    chidex({ cmd: "scan", type: "plugin" }, async (m) => {
        const targetMsg = m.msg.message?.extendedTextMessage?.contextInfo?.quotedMessage || m.msg.message;
        
        if (!targetMsg) {
            return m.send("No message found to scan.");
        }

        const msgType = Object.keys(targetMsg).find(key => key.endsWith('Message')) || Object.keys(targetMsg)[0] || "unknown";
        const content = targetMsg[msgType] || {};

        let text = "";
        if (msgType === "conversation") text = targetMsg.conversation || "";
        else if (msgType === "extendedTextMessage") text = content.text || "";
        else if (content.caption) text = content.caption;

        const wordCount = text ? text.trim().split(/\s+/).length : 0;
        const length = text ? text.length : 0;

        const info = [
            `🔍 *Message Scan Result*`,
            `-------------------`,
            `• *Sender:* ${m.sender}`,
            `• *Chat:* ${m.chat}`,
            `• *Message ID:* ${m.msg.key.id}`,
            `• *Timestamp:* ${m.msg.messageTimestamp}`,
            `• *Type:* ${msgType}`,
            `• *Mimetype:* ${content.mimetype || 'N/A'}`,
            `• *File Length:* ${content.fileLength || 'N/A'}`,
            `• *Width:* ${content.width || 'N/A'}`,
            `• *Height:* ${content.height || 'N/A'}`,
            `• *Seconds:* ${content.seconds || 'N/A'}`,
            `• *Is Animated:* ${content.isAnimated !== undefined ? content.isAnimated : 'N/A'}`,
            `• *Length:* ${length}`,
            `• *Word Count:* ${wordCount}`,
            text ? `• *Text:* ${text}` : null
        ].filter(Boolean).join('\n');

        await m.send(info);
    });
};