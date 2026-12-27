const fs = require('fs');
const path = require('path');

module.exports = (chidex, helpers) => {
    chidex({ cmd: "fixss", type: "plugin" }, async (m) => {
        const { reply } = m;
        try {
            const indexPath = path.join(__dirname, '../index.js');
            
            if (!fs.existsSync(indexPath)) {
                return reply("❌ ../index.js not found!");
            }

            const content = fs.readFileSync(indexPath, 'utf8');
            const backupPath = path.join(__dirname, '../index.js.bak');
            
            fs.writeFileSync(backupPath, content, 'utf8');

            const targetStr = 'https://image.thum.io/get/width/1200/';
            const replacementStr = 'https://image.thum.io/get/width/1200/wait/12/noanimate/';

            if (!content.includes(targetStr)) {
                return reply("⚠️ Target URL pattern not found in index.js");
            }

            const newContent = content.replaceAll(targetStr, replacementStr);
            
            fs.writeFileSync(indexPath, newContent, 'utf8');

            await reply("✅ ss fixed, restart");
        } catch (error) {
            await reply(`❌ Error: ${error.message}`);
        }
    });
};