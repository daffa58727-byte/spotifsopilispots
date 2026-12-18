// anime/anime-loli — satu file: metadata + kode fitur (gabungan dari engine6/plugins/anime/anime-loli.js)
const __vx = require("../../lib/adapter/e6.js")
const __meta = {
  "name": "loli",
  "command": [
    "loli"
  ],
  "category": "anime",
  "desc": "Perintah loli",
  "usage": "loli",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "premium": false
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/anime").split('\\').join('/')
module.exports = __vx.plugin("anime/anime-loli", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/anime-loli.js'
  const module = { exports: {} }; const exports = module.exports;
  module.exports = async function (__vanxone_imp, __vanxone_meta) {
  
  
  
  let handler = async (m, { conn, text }) => {
    let res = await fetch('https://raw.githubusercontent.com/ShirokamiRyzen/WAbot-DB/main/fitur_db/anime_loli.json')
    if (!res.ok) throw await `${res.status} ${res.statusText}`;
    let json = await res.json();
    let url = json[Math.floor(Math.random() * json.length)]
    await conn.sendFile(m.chat, url, null, 'Nih Kak', '', m)
  }
  
  handler.command = /^(loli)$/i
  handler.tags = ['anime']
  handler.help = ['loli']
  
  handler.register = true
  
  const __vanxone_default = handler;
  ;return { default: __vanxone_default };
  }
  
  return module.exports
})
