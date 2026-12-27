module.exports = (chidex, helpers) => {
    chidex({ cmd: "ping", type: "plugin" }, async (m) => {
        const start = Date.now();
        const sent = await m.reply("_々 Pong! ..._");
        const latency = Date.now() - start;
        
        await m.sock.sendMessage(m.chat, {
            text: `_々 Pong! ${latency}ms_`,
            edit: sent.key
        });
    });
};