// plugins/startup.js

setTimeout(async () => {
    try {
        if (global.__startupSent) return;
        
        const sock = global.sock || global.conn || global.client;
        if (!sock) return;

        // Extract owner digits from global.owner (handles string, array of strings, or array of arrays)
        let ownerNumber = '';
        if (Array.isArray(global.owner)) {
            const firstOwner = global.owner[0];
            ownerNumber = Array.isArray(firstOwner) ? firstOwner[0] : firstOwner;
        } else if (typeof global.owner === 'string' || typeof global.owner === 'number') {
            ownerNumber = global.owner;
        }

        if (!ownerNumber) return;

        // Format owner JID
        const ownerJid = String(ownerNumber).replace(/[^0-9]/g, '') + '@s.whatsapp.net';

        const startupMessage = 
`⚡ CHIDEX BOT ONLINE
Prefix: > +
Mode: private
Timezone: Africa/Lagos
Type +menu`;

        await sock.sendMessage(ownerJid, { text: startupMessage });
        global.__startupSent = true;
    } catch (error) {
        console.error('Failed to send startup message:', error);
    }
}, 8000);