const { execSync } = require('child_process');

module.exports = (chidex, helpers) => {
  chidex({ cmd: "backupbot", type: "plugin" }, async (m) => {
    try {
      if (!m.isOwner) return m.send("Owner only command!");

      execSync("rm -rf /tmp/pub");
      execSync("mkdir /tmp/pub");
      execSync("cp index.js package.json /tmp/pub");
      execSync("cp -r plugins /tmp/pub");

      execSync("rm -f /tmp/pub/plugins/backupbot.js /tmp/pub/plugins/*.bak");

      execSync("find /tmp/pub -type f -exec sed -i -E 's/ghp_[A-Za-z0-9]+/YOUR_TOKEN/g' {} +");
      execSync("find /tmp/pub -type f -exec sed -i -E 's/AIza[0-9A-Za-z_-]+/YOUR_API_KEY/g' {} +");
      execSync("find /tmp/pub -type f -exec sed -i -E 's/sk-[A-Za-z0-9_-]+/YOUR_API_KEY/g' {} +");
      execSync("find /tmp/pub -type f -exec sed -i -E 's/gsk_[A-Za-z0-9]+/YOUR_API_KEY/g' {} +");
      execSync("find /tmp/pub -type f -exec sed -i -E 's/2347073456177/234XXXXXXXXXX/g' {} +");
      execSync("sed -i '137s/.*/  \"YOUR_API_KEY\",/' /tmp/pub/index.js");

      let grepResult = "";
      try {
        grepResult = execSync("grep -R -E 'ghp_|AIza' /tmp/pub", { encoding: 'utf8' });
      } catch (e) {
        grepResult = "";
      }

      if (grepResult.trim() !== "") {
        let lines = grepResult.split('\n');
        let files = new Set();
        for (let line of lines) {
          if (line.includes(':')) {
            files.add(line.split(':')[0]);
          }
        }
        for (let file of files) {
          if (file) m.send("secret still dey " + file);
        }
        return;
      }

      execSync("cd /tmp/pub && git init -b main && git config user.name chidex009 && git config user.email chidex009@users.noreply.github.com && git add . && git commit -m backup && git push -f https://"+process.env.GITHUB_TOKEN+"@github.com/chidex009/Chidex_bot.git main");

      m.send("https://github.com/chidex009/Chidex_bot");
    } catch (err) {
      let errMsg = err.message || String(err);
      errMsg = errMsg.replace(/ghp_[A-Za-z0-9]+/g, 'ghp_xxxxxx');
      m.send(errMsg);
    }
  });
};