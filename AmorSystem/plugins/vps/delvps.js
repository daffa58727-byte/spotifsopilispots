// vps/delvps — satu file: metadata + kode fitur (gabungan dari engine8/plugins/vps/delvps.js)
const __vx = require("../../lib/adapter/e8.js")
const __meta = {
  "name": "delvps",
  "command": [
    "delvps",
    "deldroplet",
    "deletevps"
  ],
  "category": "vps",
  "desc": "Hapus VPS DigitalOcean",
  "usage": ".delvps <id>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/vps").split('\\').join('/')
module.exports = __vx.plugin("vps/delvps", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/delvps.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const config = __vxDef(require("../../lib/ext/config.e8.js"));
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.e8.js"));
  const pluginConfig = {
      name: ['delvps', 'deldroplet', 'deletevps'],
      alias: [],
      category: 'vps',
      description: 'Hapus VPS DigitalOcean',
      usage: '.delvps <id>',
      example: '.delvps 123456789',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 0,
      isEnabled: true
  }
  
  function hasAccess(sender, isOwner) {
      if (isOwner) return true
      const cleanSender = sender?.split('@')[0]
      if (!cleanSender) return false
      const doConfig = config.digitalocean || {}
      return (doConfig.sellers || []).includes(cleanSender) || 
             (doConfig.ownerPanels || []).includes(cleanSender)
  }
  
  async function handler(m, { sock }) {
      const token = config.digitalocean?.token
      
      if (!token) {
          return m.reply(`⚠️ *ᴅɪɢɪᴛᴀʟᴏᴄᴇᴀɴ ʙᴇʟᴜᴍ ᴅɪsᴇᴛᴜᴘ*`)
      }
      
      if (!hasAccess(m.sender, m.isOwner)) {
          return m.reply(`❌ *ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ*`)
      }
      
      const dropletId = m.text?.trim()
      if (!dropletId) {
          return m.reply(`⚠️ *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n\n> \`${m.prefix}delvps <droplet_id>\`\n\n> Gunakan \`${m.prefix}listvps\` untuk melihat ID`)
      }
      
      await m.reply(`🗑️ *ᴍᴇɴɢʜᴀᴘᴜs ᴠᴘs...*\n\n> ID: \`${dropletId}\``)
      
      try {
          await axios.delete(`https://api.digitalocean.com/v2/droplets/${dropletId}`, {
              headers: { 'Authorization': `Bearer ${token}` }
          })
          
          m.react('✅')
          await m.reply(`✅ *ᴠᴘs ʙᴇʀʜᴀsɪʟ ᴅɪʜᴀᴘᴜs*\n\n> ID: \`${dropletId}\``)
          
      } catch (err) {
          return m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
