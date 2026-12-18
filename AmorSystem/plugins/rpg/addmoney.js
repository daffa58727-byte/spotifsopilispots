// rpg/addmoney — satu file: metadata + kode fitur (gabungan dari engine7/plugins/rpg/addmoney.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "addrpg",
  "command": [
    "addrpg"
  ],
  "category": "rpg",
  "desc": "Imported from The Daxx Life V4.6",
  "usage": "",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/rpg").split('\\').join('/')
module.exports = __vx.plugin("rpg/addmoney", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/addmoney.js'
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: The Daxx Life\nFitur SC Bot The Daxx Life 👑";
  
  
  const pluginConfig = {
    name: "addrpg",
    alias: [],
    category: "rpg",
    description: "Imported from The Daxx Life V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { sock, args }) {
      const conn = sock;
      let who = m.mentionedJid?.[0]
  
      if (!who && args[1]) {
          let num = args[1].replace(/\D/g, '')
          if (num) who = num + '@s.whatsapp.net'
      }
  
      if (!who) {
          return m.reply(`
  Contoh penggunaan:
  
  .addrpg money @tag 10000
  .addrpg exp @tag 5000
  .addrpg limit @tag 50
  
  ⚔️ Equipment
  .addrpg armor @tag 1
  .addrpg sword @tag 1
  .addrpg pickaxe @tag 1
  .addrpg fishingrod @tag 1
  
  🐾 Pet
  .addrpg horse @tag 1
  .addrpg horseexp @tag 100
  .addrpg cat @tag 1
  .addrpg catexp @tag 100
  .addrpg fox @tag 1
  .addrpg foxexp @tag 100
  .addrpg dragon @tag 1
  .addrpg dragonexp @tag 500
  
  🍎 Item
  .addrpg apel @tag 50
  .addrpg mangga @tag 20
  .addrpg jeruk @tag 20
  .addrpg pisang @tag 20
  .addrpg anggur @tag 20
  
  🌱 Bibit
  .addrpg bibitapel @tag 5
  .addrpg bibitmangga @tag 5
  .addrpg bibitjeruk @tag 5
  .addrpg bibitpisang @tag 5
  .addrpg bibitanggur @tag 5
  
  💡 Semua field numerik yang ada di database user dapat ditambahkan menggunakan command ini.
  `.trim())
      }
  
      let user = global.db.data.users[who]
  
      if (!user) {
          let alt = Object.keys(global.db.data.users).find(
              jid => jid.startsWith(who.split('@')[0])
          )
  
          if (alt) {
              who = alt
              user = global.db.data.users[alt]
          }
      }
  
      if (!user) return m.reply('User tidak ditemukan di database.')
  
      let type = (args[0] || '').toLowerCase()
      let amount = Number(args[2])
  
      if (!type) {
          return m.reply('Masukkan field yang ingin ditambahkan.')
      }
  
      if (isNaN(amount)) {
          return m.reply('Jumlah harus berupa angka.')
      }
  
      if (!(type in user)) {
          return m.reply(`Field *${type}* tidak ditemukan dalam database user.`)
      }
  
      if (typeof user[type] !== 'number') {
          return m.reply(`Field *${type}* bukan tipe angka.`)
      }
  
      user[type] += amount
  
      conn.reply(
          m.chat,
          `✅ Berhasil menambahkan *${amount.toLocaleString('id-ID')}* ke *${type}*
  
  👤 @${who.split('@')[0]}
  📦 ${type}: *${user[type].toLocaleString('id-ID')}*`,
          m,
          {
              mentions: [who]
          }
      )
  }
  
  handler.rowner = true
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
