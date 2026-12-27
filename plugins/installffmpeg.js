const { execSync } = require('child_process');

module.exports = (chidex, helpers) => {
  chidex({ cmd: "installffmpeg", type: "plugin" }, async (m) => {
    try {
      await m.send("Installing ffmpeg-static...");
      execSync("npm install ffmpeg-static", { stdio: "inherit" });
      await m.send("Done, restart");
    } catch (err) {
      await m.send("am");
    }
  });
};