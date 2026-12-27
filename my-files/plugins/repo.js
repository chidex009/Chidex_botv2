module.exports = (chidex, helpers) => {
    const handler = async (m) => {
        await m.reply("*々 Chidex Bot Repo*\n\nhttps://github.com/chidex009/Chidex_botv2");
    };
    chidex({ cmd: "repo", type: "plugin" }, handler);
    chidex({ cmd: "script", type: "plugin" }, handler);
    chidex({ cmd: "github", type: "plugin" }, handler);
};
