// CHIDEX BOT — membertag.js
// .membertag [text] / .mtag [text] — set bot member tag in group
const DEFAULT_LABEL = 'CHIDEX';

module.exports = (chidex, helpers) => {
  const handler = async (m) => {
    try {
      if (!m.isGroup) return m.reply('Use this in a group.');
      const text = Array.isArray(m.args) ? m.args.join(' ') : String(m.args || '');
      const label = text.trim() || DEFAULT_LABEL;
      if (label.length > 30) return m.reply('_Keep the tag to 30 characters or fewer._');

      let admin = false;
      try {
        const meta = await m.sock.groupMetadata(m.chat);
        const botId = (m.sock.user?.id || '').split(':')[0] + '@s.whatsapp.net';
        const botLid = m.sock.user?.lid;
        admin = meta.participants.some(p =>
          (p.id === botId || p.id === botLid) && (p.admin === 'admin' || p.admin === 'superadmin'));
      } catch {}

      await m.sock.relayMessage(
        m.chat,
        {
          protocolMessage: {
            type: 30,
            memberLabel: {
              label,
              labelTimestamp: Math.floor(Date.now() / 1000),
              showAdminBadge: Boolean(admin)
            }
          }
        },
        { additionalNodes: [{ tag: 'meta', attrs: { tag_reason: 'user_update', appdata: 'member_tag' } }] }
      );

      await m.reply(`_Member tag set to *${label}*${admin ? '' : " (no admin badge: I'm not an admin here)"}_`);
    } catch (e) {
      await m.reply('❌ membertag error: ' + e.message);
    }
  };

  chidex({ cmd: 'membertag', type: 'plugin', desc: "Set bot's member tag in this group", owner: true }, handler);
  chidex({ cmd: 'mtag', type: 'plugin', desc: "Set bot's member tag in this group", owner: true }, handler);
};