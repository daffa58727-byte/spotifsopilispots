// cek/cekbucin — satu file: metadata + kode fitur (gabungan dari engine3/plugins/cek/cekbucin.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "cekbucin",
  "command": [
    "bucin"
  ],
  "category": "cek",
  "desc": "Cek seberapa bucin kamu",
  "usage": ".cekbucin <nama>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/cek").split('\\').join('/')
module.exports = __vx.plugin("cek/cekbucin", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekbucin.js'
  const __vxExports = {};
  const pluginConfig = {
      name: 'cekbucin',
      alias: ['bucin'],
      category: 'cek',
      description: 'Cek seberapa bucin kamu',
      usage: '.cekbucin <nama>',
      example: '.cekbucin Budi',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m) {
          const percent = Math.floor(Math.random() * 101)
      const mentioned = m.mentionedJid[0] || m.sender
                      
      let desc = ''
      if (percent >= 90) {
          desc = 'BUCIN AKUT! Udah gabisa diselamatkan 😭💔'
      } else if (percent >= 70) {
          desc = 'Bucin parah nih~ 🥺'
      } else if (percent >= 50) {
          desc = 'Lumayan bucin 💕'
      } else if (percent >= 30) {
          desc = 'Sedikit bucin 😊'
      } else {
          desc = 'Santai aja, gak bucin 😎'
      }
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
      
  Tingkat kebucinan kamu *${percent}%*
  \`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kebucinan @${mentioned.split('@')[0]} yak? 
      
  Tingkat kebucinan dia sebesar *${percent}%*
  \`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
