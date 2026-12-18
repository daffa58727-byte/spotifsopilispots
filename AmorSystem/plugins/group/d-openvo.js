// group/openvo — satu file: metadata + kode fitur (gabungan dari engine3/plugins/group/openvo.js)
const __vx = require("../../lib/adapter/e3.js")
const __meta = {
  "name": "openvo",
  "command": [
    "openvo"
  ],
  "category": "group",
  "desc": "Membuka pesan 1x lihat yang di-reply",
  "usage": ".rvo (reply pesan 1x lihat)",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 5,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __vx.plugin("group/openvo", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/openvo.js'
  const __vxExports = {};
  const { downloadContentFromMessage } = require("../../lib/ext/src/lib/baileys.js");
  const pluginConfig = {
      name: 'rvo',
      alias: [],
      category: 'group',
      description: 'Membuka pesan 1x lihat yang di-reply',
      usage: '.rvo (reply pesan 1x lihat)',
      example: '.rvo',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 1,
      isEnabled: true
  }
  
  async function handler(m, { sock }) {
      const quoted = m.quoted
  
      if (!quoted) {
          await m.reply(
              `❌ *ɢᴀɢᴀʟ*\n\n` +
              `> Balas pesan 1x lihat dengan perintah ini!\n` +
              `> Gunakan: \`${m.prefix}openvo\` (reply pesan 1x lihat)`
          )
          return
      }
  
      const quotedMsg = quoted.message
      if (!quotedMsg) {
          await m.reply(
              `❌ *ᴘᴇsᴀɴ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ*\n\n` +
              `> Tidak dapat membaca pesan yang di-reply.`
          )
          return
      }
  
      const type = Object.keys(quotedMsg)[0]
      const content = quotedMsg[type]
  
      if (!content) {
          await m.reply(
              `❌ *ᴋᴏɴᴛᴇɴ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ*\n\n` +
              `> Konten pesan tidak dapat dibaca.`
          )
          return
      }
  
      if (!content.viewOnce) {
          await m.reply(
              `❌ *ʙᴜᴋᴀɴ ᴠɪᴇᴡᴏɴᴄᴇ*\n\n` +
              `> Pesan yang di-reply bukan pesan 1x lihat!\n` +
              `> Balas pesan dengan ikon 1x lihat (👁️).`
          )
          return
      }
  
      await m.react('🕕')
  
      try {
          let mediaType = null
          if (type.includes('image')) {
              mediaType = 'image'
          } else if (type.includes('video')) {
              mediaType = 'video'
          } else if (type.includes('audio')) {
              mediaType = 'audio'
          }
  
          if (!mediaType) {
              await m.reply(
                  `Tipenya gak didukung, hanya support image, video, audio`
              )
              return
          }
  
          const stream = await downloadContentFromMessage(content, mediaType)
          
          let buffer = Buffer.from([])
          for await (const chunk of stream) {
              buffer = Buffer.concat([buffer, chunk])
          }
  
          if (!buffer || buffer.length < 100) {
              await m.reply(
                  `❌ *ɢᴀɢᴀʟ ᴍᴇɴɢᴜɴᴅᴜʜ*\n\n` +
                  `> Tidak dapat mengunduh media.\n` +
                  `> Media mungkin sudah kadaluarsa.`
              )
              return
          }
          const quoted = m.quoted ? m.quoted : m
  
          if (mediaType === 'image') {
              await sock.sendMedia(m.chat, buffer, null, quoted, {
                  type: 'image'
              })
          } else if (mediaType === 'video') {
              await sock.sendMedia(m.chat, buffer, null, quoted, {
                  type: 'video'
              })
          } else if (mediaType === 'audio') {
              await sock.sendMedia(m.chat, buffer, null, quoted, {
                  type: 'audio',
                  mimetype: 'audio/mpeg',
                  ptt: true
              })
          }
  
      } catch (error) {
          await m.reply(
              `❌ *ᴇʀʀᴏʀ*\n\n` +
              `> Gagal membuka pesan 1x lihat.\n` +
              `> _${error.message}_`
          )
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
