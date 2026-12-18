// cek/cekgabut — satu file: metadata + kode fitur (gabungan dari engine3/plugins/cek/cekgabut.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "cekgabut",
  "command": [
    "cekgabut",
    "gabut",
    "bored"
  ],
  "category": "cek",
  "desc": "Cek tingkat keGabutan kamu",
  "usage": ".cekgabut <nama>",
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
module.exports = __vx.plugin("cek/cekgabut", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cekgabut.js'
  const __vxExports = {};
  const pluginConfig = {
      name: 'cekgabut',
      alias: ['gabut', 'bored'],
      category: 'cek',
      description: 'Cek tingkat keGabutan kamu',
      usage: '.cekgabut <nama>',
      example: '.cekgabut Budi',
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
      if (percent >= 90) desc = 'GABUT LEVEL MAX! Main bot aja~ 🥱'
      else if (percent >= 70) desc = 'Gabut parah nih! 😴'
      else if (percent >= 50) desc = 'Lumayan gabut 😅'
      else if (percent >= 30) desc = 'Agak sibuk dikit 📝'
      else desc = 'Sibuk banget! Produktif! 💼'
      
      let txt = mentioned === m.sender ? `Hai @${mentioned.split('@')[0]}
      
  Tingkat kegabutan kamu *${percent}%*
  \`\`\`${desc}\`\`\`` : `Kamu ingin ngecek tingkat kegabutan @${mentioned.split('@')[0]} yak? 
      
  Tingkat kegabutan dia sebesar *${percent}%*
  \`\`\`${desc}\`\`\``
      
      await m.reply(txt, { mentions: [mentioned] })
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
