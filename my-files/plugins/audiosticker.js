const { downloadMediaMessage } = require("@whiskeysockets/baileys");
const fs = require("fs");
const path = require("path");
const os = require("os");
const { spawn } = require("child_process");
const ffmpegPath = require("ffmpeg-static");

module.exports = (chidex, helpers) => {
  chidex({ cmd: "audiosticker", type: "plugin" }, async (m) => {
    try {
      const quoted = m.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const mediaMsg = quoted?.videoMessage || m.msg?.message?.videoMessage;

      if (!mediaMsg) {
        return m.send("Please reply to a video or send a video with caption .audiosticker");
      }

      const mime = mediaMsg.mimetype || "";
      if (!mime.includes("video")) {
        return m.send("The target must be a video!");
      }

      const duration = mediaMsg.seconds || 0;
      if (duration > 25) {
        return m.send("Maximum video duration is 25 seconds!");
      }

      const tempId = Date.now();
      const inputPath = path.join(os.tmpdir, `input_${tempId}.mp4`);
      const outputPath = path.join(os.tmpdir, `output_${tempId}.webp`);

      const fakeMsg = {
        key: {
          remoteJid: m.chat,
          id: m.msg.message.extendedTextMessage?.contextInfo?.stanzaId || m.msg.key.id,
          participant: m.msg.message.extendedTextMessage?.contextInfo?.participant
        },
        message: quoted || m.msg.message
      };

      const buffer = await downloadMediaMessage(fakeMsg, "buffer", {}, {
        logger: { level: "silent", child: () => {} },
        reconnect: () => {}
      });

      fs.writeFileSync(inputPath, buffer);

      await new Promise((resolve, reject) => {
        const args = [
          "-y",
          "-i", inputPath,
          "-t", "25",
          "-vf", "scale=512:512:force_original_aspect_ratio=decrease,fps=10,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=transparent",
          "-vcodec", "libwebp",
          "-lossless", "0",
          "-qscale:v", "60",
          "-loop", "0",
          "-preset", "default",
          "-an",
          outputPath
        ];

        const ffmpeg = spawn(ffmpegPath, args);
        ffmpeg.on("close", (code) => {
          if (code === 0) resolve();
          else reject(new Error(`FFmpeg video process exited with code ${code}`));
        });
        ffmpeg.on("error", reject);
      });

      const audioOutputPath = path.join(os.tmpdir, `audio_${tempId}.ogg`);
      await new Promise((resolve, reject) => {
        const audioArgs = [
          "-y",
          "-i", inputPath,
          "-t", "25",
          "-vn",
          "-acodec", "libopus",
          "-b:a", "64k",
          audioOutputPath
        ];

        const ffmpegAudio = spawn(ffmpegPath, audioArgs);
        ffmpegAudio.on("close", (code) => {
          if (code === 0) resolve();
          else reject(new Error(`FFmpeg audio process exited with code ${code}`));
        });
        ffmpegAudio.on("error", reject);
      });

      const webpWithAudioPath = path.join(os.tmpdir, `final_${tempId}.webp`);
      const webpBuffer = fs.readFileSync(outputPath);
      const audioBuffer = fs.readFileSync(audioOutputPath);

      const exifAttr = Buffer.from([
        0x49, 0x53, 0x43, 0x49, 0x00, 0x00, 0x00, 0x00,
        0x48, 0x65, 0x61, 0x72, 0x74, 0x68, 0x62, 0x65,
        0x61, 0x74, 0x53, 0x74, 0x69, 0x63, 0x6b, 0x65,
        0x72, 0x73
      ]);

      const jsonExif = Buffer.from(JSON.of ? JSON.stringify({
        "sticker-pack-id": "chidex-audiosticker",
        "sticker-pack-name": "Audio Sticker",
        "sticker-pack-publisher": "Chidex",
        "android-app-store-link": "",
        "ios-app-store-link": "",
        "emojis": ["🎵"]
      }) : JSON.stringify({
        "sticker-pack-id": "chidex-audiosticker",
        "sticker-pack-name": "Audio Sticker",
        "sticker-pack-publisher": "Chidex"
      }), "utf-8");

      const exifLen = jsonExif.length;
      const exifHeader = Buffer.from([
        exifLen & 0xff, (exifLen >> 8) & 0xff, (exifLen >> 16) & 0xff, (exifLen >> 24) & 0xff
      ]);

      const totalExifLength = 8 + exifLen;
      const fullExif = Buffer.concat([
        Buffer.from([0x45, 0x58, 0x49, 0x46, 0x00, 0x00, 0x00, 0x00]),
        exifHeader,
        jsonExif
      ]);

      const audioMetadata = {
        audio: audioBuffer,
        audio_duration: duration
      };

      const finalAudioExif = Buffer.from(JSON.stringify(audioMetadata), "utf-8");
      const finalAudioExifLen = finalAudioExif.length;
      const finalAudioHeader = Buffer.from([
        finalAudioExifLen & 0xff, (finalAudioExifLen >> 8) & 0xff, (finalAudioExifLen >> 16) & 0xff, (finalAudioExifLen >> 24) & 0xff
      ]);

      const combinedBuffer = Buffer.concat([
        webpBuffer,
        Buffer.from("exif"),
        Buffer.from([0x00, 0x00, 0x00, 0x00]),
        fullExif,
        finalAudioHeader,
        finalAudioExif
      ]);

      fs.writeFileSync(webpWithAudioPath, combinedBuffer);

      await m.send({ sticker: { url: webpWithAudioPath } });

      try {
        fs.unlinkSync(inputPath);
        fs.unlinkSync(outputPath);
        fs.unlinkSync(audioOutputPath);
        fs.unlinkSync(webpWithAudioPath);
      } catch (e) {}

    } catch (error) {
      return m.send(`Error: ${error.message || error}`);
    }
  });
};