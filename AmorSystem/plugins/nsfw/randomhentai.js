// nsfw/randomhentai — satu file: metadata + kode fitur (gabungan dari engine1/plugins/nsfw/randomhentai.js)
const __vx = require("../../lib/adapter/e1.js")
const __meta = {
  "name": "randomhentai",
  "command": [
    "randomhentai",
    "rhentai",
    "hentairandom"
  ],
  "category": "nsfw",
  "desc": "Random Hentai Video/Image from Vreden API",
  "usage": ".randomhentai",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "cooldown": 10,
  "energi": 2,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/nsfw").split('\\').join('/')
module.exports = __vx.plugin("nsfw/randomhentai", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/randomhentai.js'
  const module = { exports: {} }; const exports = module.exports;
  const axios = require('axios')
  const config = require("../../lib/ext/config.js")
  
  const pluginConfig = {
      name: 'randomhentai',
      alias: ['rhentai', 'hentairandom'],
      category: 'nsfw',
      description: 'Random Hentai Video/Image from Vreden API',
      usage: '.randomhentai',
      example: '.randomhentai',
      isOwner: false,
      isPremium: true,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 2,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      m.react('🕕')
      try {
          const { data } = await axios.get('https://api.vreden.my.id/api/v1/random/hentai')
          if (!data.status || !data.result || data.result.length === 0) {
              m.react('❌')
              return m.reply('❌ Konten tidak ditemukan atau API sedang down.')
          }
          const randomContent = data.result[Math.floor(Math.random() * data.result.length)]
          const caption = `🔞 *RANDOM HENTAI*\n\n` +
              `🏷️ *Title:* ${randomContent.title}\n` +
              `📂 *Category:* ${randomContent.category}\n` +
              `👁️ *Views:* ${randomContent.views_count}\n` +
              `🔗 *Source:* ${randomContent.link}`
          if (randomContent.type === 'video/mp4' || randomContent.video_1.endsWith('.mp4')) {
              await sock.sendMessage(m.chat, {
                  video: { url: randomContent.video_1 },
                  caption: caption,
                  mimetype: 'video/mp4'
              }, { quoted: m })
          } else {
              const imageUrl = randomContent.video_1 || randomContent.video_2
              await sock.sendMessage(m.chat, {
                  image: { url: imageUrl },
                  caption: caption,
                  mimetype: 'image/jpeg'
              }, { quoted: m })
          }
          m.react('✅')
      } catch (error) {
          console.error('[RandomHentai] Error:', error)
          m.react('❌')
          m.reply(`❌ Terjadi kesalahan: ${error.message}`)
      }
  }
  
  module.exports = {
      config: pluginConfig,
      handler
  }
  
  return module.exports
})
