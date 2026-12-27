module.exports = (chidex, helpers) => {
    chidex({ cmd: "uptime", type: "plugin" }, async (m) => {
        const { reply } = m;
        const uptimeSeconds = process.uptime();
        
        const days = Math.floor(uptimeSeconds / (3600 * 24));
        const hours = Math.floor((uptimeSeconds % (3600 * 24)) / 3600);
        const minutes = Math.floor((uptimeSeconds % 3600) / 60);
        const seconds = Math.floor(uptimeSeconds % 60);
        
        const timeFormatted = [
            days ? `${days} day${days > 1 ? 's' : ''}` : '',
            hours ? `${hours} hour${hours > 1 ? 's' : ''}` : '',
            minutes ? `${minutes} minute${minutes > 1 ? 's' : ''}` : '',
            `${seconds} second${seconds > 1 ? 's' : ''}`
        ].filter(Boolean).join(' ');
        
        await reply(`Bot is running for: ${timeFormatted}`);
    });
};