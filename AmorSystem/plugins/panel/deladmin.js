// panel/deladmin — satu file: metadata + kode fitur (gabungan dari engine8/plugins/panel/deladmin.js)
const __vx = require("../../lib/adapter/e8.js")
const __meta = {
  "name": "deladminv1",
  "command": [
    "deladminv1",
    "deladminv2",
    "deladminv3",
    "deladminv4",
    "deladminv5",
    "hapusadminv1",
    "hapusadminv2",
    "hapusadminv3",
    "hapusadminv4",
    "hapusadminv5"
  ],
  "category": "panel",
  "desc": "Hapus admin panel (v1-v5)",
  "usage": ".deladminv1 userid",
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
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/panel").split('\\').join('/')
module.exports = __vx.plugin("panel/deladmin", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/deladmin.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const config = __vxDef(require("../../lib/ext/config.e8.js"));
  const { hasFullAccess, getUserRole, VALID_SERVERS } = require("../../lib/ext/src/lib/vanxone-roles-cpanel.e8.js");
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.e8.js"));
  const allCommands = VALID_SERVERS.map(v => `deladmin${v}`)
  const allAliases = VALID_SERVERS.map(v => `hapusadmin${v}`)
  
  const pluginConfig = {
      name: allCommands,
      alias: allAliases,
      category: 'panel',
      description: 'Hapus admin panel (v1-v5)',
      usage: '.deladminv1 userid',
      example: '.deladminv2 5',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 10,
      energi: 0,
      isEnabled: true
  }
  
  function parseServerVersion(cmd) {
      const match = cmd.match(/v([1-5])$/i)
      if (!match) return { server: 'v1', serverKey: 's1' }
      return { server: 'v' + match[1], serverKey: 's' + match[1] }
  }
  
  function getServerConfig(pteroConfig, serverKey) {
      const serverConfigs = {
          's1': pteroConfig.server1,
          's2': pteroConfig.server2,
          's3': pteroConfig.server3,
          's4': pteroConfig.server4,
          's5': pteroConfig.server5
      }
      return serverConfigs[serverKey] || null
  }
  
  function validateConfig(serverConfig) {
      const missing = []
      if (!serverConfig?.domain) missing.push('domain')
      if (!serverConfig?.apikey) missing.push('apikey (PTLA)')
      return missing
  }
  
  function getAvailableServers(pteroConfig) {
      const available = []
      for (let i = 1; i <= 5; i++) {
          const cfg = pteroConfig[`server${i}`]
          if (cfg?.domain && cfg?.apikey) available.push(`v${i}`)
      }
      return available
  }
  
  async function handler(m, { sock }) {
      const pteroConfig = config.pterodactyl
      
      const { server: serverVersion, serverKey } = parseServerVersion(m.command)
      const serverLabel = serverVersion.toUpperCase()
      
      if (!hasFullAccess(m.sender, serverVersion, m.isOwner)) {
          const userRole = getUserRole(m.sender, serverVersion)
          return m.reply(
              `❌ *ᴀᴋsᴇs ᴅɪᴛᴏʟᴀᴋ*\n\n` +
              `> Kamu tidak punya akses ke *${serverLabel}*\n` +
              `> Role kamu: *${userRole || 'Tidak ada'}*`
          )
      }
      
      const serverConfig = getServerConfig(pteroConfig, serverKey)
      const missingConfig = validateConfig(serverConfig)
      
      if (missingConfig.length > 0) {
          const available = getAvailableServers(pteroConfig)
          let txt = `⚠️ *sᴇʀᴠᴇʀ ${serverLabel} ʙᴇʟᴜᴍ ᴋᴏɴꜰɪɢ*\n\n`
          if (available.length > 0) {
              txt += `> Server tersedia: *${available.join(', ')}*`
          } else {
              txt += `> Isi di \`config.js\` bagian \`pterodactyl.server1\``
          }
          return m.reply(txt)
      }
      
      const userId = m.text?.trim()
      
      if (!userId || isNaN(userId)) {
          return m.reply(
              `⚠️ *ᴄᴀʀᴀ ᴘᴀᴋᴀɪ*\n\n` +
              `> \`${m.prefix}${m.command} userid\`\n\n` +
              `> Lihat user ID dengan \`${m.prefix}listadmin${serverVersion}\``
          )
      }
      
      try {
          const userRes = await axios.get(`${serverConfig.domain}/api/application/users/${userId}`, {
              headers: {
                  'Authorization': `Bearer ${serverConfig.apikey}`,
                  'Content-Type': 'application/json',
                  'Accept': 'Application/vnd.pterodactyl.v1+json'
              }
          })
          
          const user = userRes.data.attributes
          
          await axios.delete(`${serverConfig.domain}/api/application/users/${userId}`, {
              headers: {
                  'Authorization': `Bearer ${serverConfig.apikey}`,
                  'Content-Type': 'application/json',
                  'Accept': 'Application/vnd.pterodactyl.v1+json'
              }
          })
          
          return m.reply(
              `✅ *ᴀᴅᴍɪɴ ᴅɪʜᴀᴘᴜs [${serverLabel}]*\n\n` +
              `> User ID: \`${userId}\`\n` +
              `> Username: \`${user.username}\`\n` +
              `> Email: \`${user.email}\``
          )
          
      } catch (err) {
          return m.reply(te(m.prefix, m.command, m.pushName))
      }
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
