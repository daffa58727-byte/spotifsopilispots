// download/Xhs — satu file: metadata + kode fitur (gabungan dari engine7/plugins/download/Xhs.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "xhs",
  "command": [
    "xhs"
  ],
  "category": "downloader",
  "desc": "Downloader XHS/RedNote untuk video atau gambar.",
  "usage": ".xhs <url>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/download").split('\\').join('/')
module.exports = __vx.plugin("download/Xhs", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/Xhs.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: The Daxx Life\nFitur SC Bot The Daxx Life 👑";
  
  
  const axios = __vxDef(require("axios"));
  
  async function redNote(url) {
      try {
          const { data } = await axios.get(url);
  
          const extractMeta = (pattern) => (data.match(pattern) || [])[1]?.trim() || "";
  
          const noteId = extractMeta(/<meta\s+name="og:url"\s+content="(.*?)"/i).split('/').pop();
          const nickname = extractMeta(/<meta\s+name="og:title"\s+content="(.*?)"/i).split(" - ")[0];
          const title = extractMeta(/<title>(.*?)<\/title>/i);
          const description = extractMeta(/<meta\s+name="description"\s+content="(.*?)"/i);
          const keywords = extractMeta(/<meta\s+name="keywords"\s+content="(.*?)"/i);
          const duration = extractMeta(/<meta\s+name="og:videotime"\s+content="(.*?)"/i);
          const videoUrl = extractMeta(/<meta\s+name="og:video"\s+content="(.*?)"/i);
          const likes = extractMeta(/<meta\s+name="og:xhs:note_like"\s+content="(.*?)"/i);
          const comments = extractMeta(/<meta\s+name="og:xhs:note_comment"\s+content="(.*?)"/i);
          const collects = extractMeta(/<meta\s+name="og:xhs:note_collect"\s+content="(.*?)"/i);
  
          const images = [...data.matchAll(/<meta\s+name="og:image"\s+content="(.*?)"/gi)].map((match) => match[1]?.trim());
  
          return {
              metadata: {
                  noteId,
                  nickname,
                  title,
                  description,
                  keywords,
                  duration,
                  likes,
                  comments,
                  collects,
              },
              media: {
                  videoUrl,
                  images,
              },
          };
      } catch (err) {
          console.error("Failed to fetch data:", err.message);
          return null;
      }
  }
  
  let handler = async (m, { text, sock }) => {
      if (!text) return m.reply("Mana Url Nyah!");
  
      const result = await redNote(text);
      if (!result) return m.reply("Terkadi Kesalahan Pastikan URL valid!");
  
      let { media } = result;
  
      await sock.sendMessage(m.chat, {
          sticker: { url: "https://files.catbox.moe/0ksa1n.webp" }
      }, { quoted: m });
  
      if (media.videoUrl) {
          await sock.sendMessage(m.chat, {
              video: { url: media.videoUrl }
          });
      } else if (media.images.length > 0) {
          for (let img of media.images) {
              await sock.sendMessage(m.chat, {
                  image: { url: img }
              });
          }
      } else {
          m.reply("Terjadi Error");
      }
  };
  
  
  const __vxDefault = handler;
  const pluginConfig = {
    name: 'xhs',
    alias: [],
    category: 'download',
    description: 'Downloader XHS/RedNote untuk video atau gambar.',
    usage: '.xhs <url>',
    example: '.xhs <url>',
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true,
  };
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
