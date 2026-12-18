// vps/vpskontrol — satu file: metadata + kode fitur (gabungan dari engine8/plugins/vps/vpskontrol.js)
const __vx = require("../../lib/adapter/e8.js")
const __meta = {
  "name": "turnon",
  "command": [
    "turnon",
    "turnoff",
    "restartvps",
    "rebootvps"
  ],
  "category": "vps",
  "desc": "Kontrol VPS (on/off/restart)",
  "usage": ".turnon <id>",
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
module.exports = __vx.plugin("vps/vpskontrol", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/vpskontrol.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const config = __vxDef(require("../../lib/ext/config.e8.js"));
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.e8.js"));
  const pluginConfig = {
      name: ['turnon', 'turnoff', 'restartvps', 'rebootvps'],
      alias: [],
      category: 'vps',
      description: 'Kontrol VPS (on/off/restart)',
      usage: '.turnon <id>',
      example: '.turnon 123456789',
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
          return m.reply(`⚠️ *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n\n> \`${m.prefix}${m.command} <droplet_id>\``)
      }
      
      const actions = {
          'turnon': { type: 'power_on', emoji: '🟢', text: 'menghidupkan' },
          'turnoff': { type: 'power_off', emoji: '🔴', text: 'mematikan' },
          'restartvps': { type: 'reboot', emoji: '🔄', text: 'merestart' },
          'rebootvps': { type: 'reboot', emoji: '🔄', text: 'merestart' }
      }
      
      const action = actions[m.command]
      if (!action) {
          return m.reply(`❌ Aksi tidak dikenali.`)
      }
      
      await m.reply(`${action.emoji} *sᴇᴅᴀɴɢ ${action.text.toUpperCase()} ᴠᴘs...*\n\n> ID: \`${dropletId}\``)
      
      try {
          const response = await axios.post(
              `https://api.digitalocean.com/v2/droplets/${dropletId}/actions`,
              { type: action.type },
              {
                  headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${token}`
                  }
              }
          )
          
          const actionResult = response.data.action
          
          m.react('✅')
          await m.reply(`✅ *ᴀᴋsɪ ʙᴇʀʜᴀsɪʟ*\n\n> ${action.emoji} VPS sedang di-${action.text}\n> Status: ${actionResult.status}`)
          
      } catch (err) {
          return m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
