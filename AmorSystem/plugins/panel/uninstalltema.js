// panel/uninstalltema — satu file: metadata + kode fitur (gabungan dari engine8/plugins/panel/uninstalltema.js)
const __vx = require("../../lib/adapter/e8.js")
const __meta = {
  "name": "uinstalltema",
  "command": [
    "uinstalltema",
    "uninstalltema",
    "removetema",
    "hapustema"
  ],
  "category": "panel",
  "desc": "Uninstall tema Pterodactyl via SSH",
  "usage": ".uinstalltema <ip>|<password>",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 60,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/panel").split('\\').join('/')
module.exports = __vx.plugin("panel/uninstalltema", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/uninstalltema.js'
  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const { "ssh2Client": Client } = require("../../lib/ext/src/lib/vanxone-lazy.js");
  const te = __vxDef(require("../../lib/ext/src/lib/vanxone-error.e8.js"));
  const pluginConfig = {
      name: ['uinstalltema', 'uninstalltema', 'removetema', 'hapustema'],
      alias: [],
      category: 'panel',
      description: 'Uninstall tema Pterodactyl via SSH',
      usage: '.uinstalltema <ip>|<password>',
      example: '.uinstalltema 192.168.1.1|secretpass',
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 60,
      energi: 0,
      isEnabled: true
  }
  
  async function handler(m) {
      const text = m.text?.trim()
      
      if (!text) {
          return m.reply(
              `╭┈┈⬡「 🗑️ *ᴜɴɪɴsᴛᴀʟʟ ᴛᴇᴍᴀ* 」
  ┃ ㊗ ᴜsᴀɢᴇ: \`${m.prefix}uinstalltema <ip>|<password>\`
  ╰┈┈⬡
  
  > \`Contoh: ${m.prefix}uinstalltema 192.168.1.1|secretpass\``
          )
      }
      
      const parts = text.split('|')
      if (parts.length < 2) {
          return m.reply(`❌ Format salah! Gunakan: \`ip|password\``)
      }
      
      const ipvps = parts[0].trim()
      const passwd = parts[1].trim()
      
      global.installtema = { vps: ipvps, pwvps: passwd }
      
      const connSettings = {
          host: ipvps,
          port: 22,
          username: 'root',
          password: passwd
      }
      
      const command = `bash <(curl -s https://raw.githubusercontent.com/veryLinh/Theme-Autoinstaller/main/install.sh)`
      const ress = new Client()
      
      m.react('🕕')
      await m.reply(`🕕 *ᴍᴇᴍᴘʀᴏsᴇs ᴜɴɪɴsᴛᴀʟʟ ᴛᴇᴍᴀ...*\n\n> Tunggu 1-10 menit hingga proses selesai`)
      
      ress.on('ready', () => {
          ress.exec(command, (err, stream) => {
              if (err) {
                  m.react('☢')
                  return m.reply(te(m.prefix, m.command, m.pushName))
              }
              
              stream.on('close', async () => {
                  m.react('✅')
                  await m.reply(
                      `╭┈┈⬡「 ✅ *ᴜɴɪɴsᴛᴀʟʟ ᴛᴇᴍᴀ* 」
  ┃ ㊗ sᴛᴀᴛᴜs: *Berhasil*
  ┃ ㊗ ɪᴘ: ${ipvps}
  ╰┈┈⬡
  
  > _Tema berhasil diuninstall!_`
                  )
                  ress.end()
              }).on('data', (data) => {
                  console.log('[UninstallTema]', data.toString())
                  stream.write('skyzodev\n')
                  stream.write('2\n')
                  stream.write('y\n')
                  stream.write('x\n')
              }).stderr.on('data', (data) => {
                  console.log('[UninstallTema STDERR]', data.toString())
              })
          })
      }).on('error', (err) => {
          console.log('[SSH Error]', err)
          m.react('❌')
          m.reply(`❌ Koneksi gagal!\n\n> IP atau Password tidak valid.`)
      }).connect(connSettings)
  }
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
