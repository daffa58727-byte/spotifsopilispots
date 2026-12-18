// media/music — satu file: metadata + kode fitur (gabungan dari engine3/plugins/media/music.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "music",
  "command": [
    "music"
  ],
  "category": "audio",
  "desc": "Koleksi musik 1-65",
  "usage": ".music1 sampai .music65",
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
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/media").split('\\').join('/')
module.exports = __vx.plugin("media/music", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/music.js'
  const __vxExports = {};
  const MUSIC_LIST = []
  for (let i = 1; i <= 52; i++) {
      MUSIC_LIST.push(`music${i}`)
  }
  
  const pluginConfig = {
      name: 'music',
      alias: MUSIC_LIST,
      category: 'media',
      description: 'Koleksi musik 1-65',
      usage: '.music1 sampai .music65',
      example: '.music1',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m, { sock, command }) {
      const musicNum = m?.command.replace('music', '')
      const num = parseInt(musicNum)
      
      if (isNaN(num) || num < 1 || num > 65) {
          return m.reply(`🎵 *ᴍᴜsɪᴄ ᴄᴏʟʟᴇᴄᴛɪᴏɴ*\n\n> Tersedia: .music1 - .music65`)
      }
      
      m.react('🕕')
      
      const musicUrl = `https://raw.githubusercontent.com/Rez4-3yz/Music-rd/master/music/music${num}.mp3`
      try {
          await sock.sendMedia(m.chat, musicUrl, null, m, {
              type: 'audio',
              mimetype: 'audio/mpeg',
              ptt: false
          })
          
          m.react('✅')
          
      } catch (err) {
          m.react('❌')
          m.reply(`❌ *ᴇʀʀᴏʀ*\n\n> Musik tidak ditemukan atau gagal diambil.`)
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
