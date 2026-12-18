// cek/ceksetia — satu file: metadata + kode fitur (gabungan dari engine3/plugins/cek/ceksetia.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "ceksetia",
  "command": [
    "setia",
    "loyal"
  ],
  "category": "cek",
  "desc": "Cek tingkat kesetiaan kamu",
  "usage": ".ceksetia <nama>",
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
module.exports = __vx.plugin("cek/ceksetia", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/ceksetia.js'
  const __vxExports = {};
  const pluginConfig = {
      name: 'ceksetia',
      alias: ['setia', 'loyal'],
      category: 'cek',
      description: 'Cek tingkat kesetiaan kamu',
      usage: '.ceksetia <nama>',
      example: '.ceksetia Budi',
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
      if (percent >= 90) desc = 'Setia sampai mati! 💍💕'
      else if (percent >= 70) desc = 'Sangat setia dan tulus! ❤️'
      else if (percent >= 50) desc = 'Cukup setia~ 😊'
      else if (percent >= 30) desc = 'Hmm... kadang goyah 😅'
      else desc = 'Playboy/Playgirl mode? 😏'
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
      
  Tingkat kesetiaan kamu *${percent}%*
  \`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kesetiaan @${mentioned.split('@')[0]} yak? 
      
  Tingkat kesetiaan dia sebesar *${percent}%*
  \`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
