// tools/tools-barcode — satu file: metadata + kode fitur (gabungan dari engine2/plugins/tools/tools-barcode.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "barcode"
  ],
  "category": "tools",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur barcode (The Daxx Life)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tools").split('\\').join('/')
module.exports = __vx.plugin("tools/tools-barcode", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/tools-barcode.js'
  const __vxExports = {};
  let handler = async (m, { conn, text, usedPrefix, command }) => {
    if (!text) return m.reply(`Contoh:\n${usedPrefix + command} 8991234567890`)
  
    try {
      const url = `https://barcodeapi.org/api/128/${encodeURIComponent(text)}`
  
      await conn.sendFile(
        m.chat,
        url,
        'barcode.png',
        `📦 Barcode:\n${text}`,
        m
      )
    } catch (e) {
      m.reply('Gagal membuat barcode.')
    }
  }
  
  handler.help = ['barcode <teks>']
  handler.tags = ['tools']
  handler.command = /^barcode$/i
  handler.limit = true
  
  const __vxDefault = handler
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
