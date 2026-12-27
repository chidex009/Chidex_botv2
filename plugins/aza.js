const fs = require("fs");
const path = require("path");
const file = path.join(__dirname, "..", "aza.json");
const load = () => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; } };
const save = d => fs.writeFileSync(file, JSON.stringify(d, null, 2));

module.exports = (chidex, helpers) => {
  chidex({ cmd: "aza", type: "plugin", desc: "Saved account details" }, async (m, text) => {
    let raw = (text || m.text || m.body || "").trim();
    raw = raw.replace(/^[.!/]?aza\b/i, "").trim();
    const lower = raw.toLowerCase();
    const fromMe = m.fromMe ?? m.key?.fromMe;

    if (lower === "clear" || lower === "reset") {
      if (fromMe === false) return m.reply("Only owner fit clear am.");
      save(null);
      return m.reply("Account details cleared.");
    }

    if (lower.startsWith("set")) {
      if (fromMe === false) return m.reply("Only owner fit set am.");
      if (m.isGroup) return m.reply("Do this for DM, no be group.");
      const args = raw.replace(/^set/i, "").trim();
      const bank = args.match(/bank:\s*([^\n]+?)(?=\s+no:|\s+acc:|$)/i)?.[1]?.trim();
      const no = args.match(/no:\s*([^\n]+?)(?=\s+acc:|$)/i)?.[1]?.trim();
      const acc = args.match(/acc:\s*([^\n]+)/i)?.[1]?.trim();
      if (!bank || !no || !acc)
        return m.reply("Use:\n`.aza set bank: Opay no: 1234567890 acc: Your Name`");
      save({ bank, no, acc });
      return m.reply("Account details saved.");
    }

    const ac = load();
    if (!ac) return m.reply("No account saved.\nUse `.aza set bank: ... no: ... acc: ...`");

    if (lower === "fancy")
      return m.reply(`┌───────────────\n│  *Account Details..*\n├───────────────\n│ Bank: ${ac.bank}\n│ Number: ${ac.no}\n│ Name: ${ac.acc}\n└───────────────`);

    return m.reply(`*Bank:* ${ac.bank}\n*Account No:* ${ac.no}\n*Account Name:* ${ac.acc}`);
  });
};
