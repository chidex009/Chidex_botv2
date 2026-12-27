module.exports = (chidex, helpers) => {
    chidex({ cmd: "addhandler", type: "plugin" }, async (m) => {
        const fs = require("fs");
        const path = require("path");

        try {
            const indexPath = path.join(__dirname, "../index.js");
            const backupPath = path.join(__dirname, "../index.js.bak");

            if (!fs.existsSync(indexPath)) {
                return m.reply("❌ Error: ../index.js not found.");
            }

            const fileContent = fs.readFileSync(indexPath, "utf8");
            fs.writeFileSync(backupPath, fileContent, "utf8");

            const lines = fileContent.split(/\r?\n/);
            let deleted = false;

            const newLines = lines.map((line, index) => {
                const targetLineNumber = 41; // 0-indexed for line 42
                const isTargetArea = index >= targetLineNumber - 5 && index <= targetLineNumber + 5;
                
                if (isTargetArea && line.trim().startsWith('chidex({cmd:"ping",type:"bot"}')) {
                    deleted = true;
                    return null;
                }
                return line;
            }).filter(line => line !== null);

            if (!deleted) {
                for (let i = 0; i < lines.length; i++) {
                    if (lines[i].trim().startsWith('chidex({cmd:"ping",type:"bot"}')) {
                        lines.splice(i, 1);
                        deleted = true;
                        break;
                    }
                }
            }

            if (!deleted) {
                return m.reply("⚠️ Could not find the ping command line to delete.");
            }

            fs.writeFileSync(indexPath, newLines.join("\n"), "utf8");
            await m.send("✅ Old ping deleted from index.js line 42, restart");
        } catch (error) {
            await m.reply(`❌ Failed: ${error.message}`);
        }
    });
};