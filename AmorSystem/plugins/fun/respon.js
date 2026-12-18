// fun/respon — satu file: metadata + kode fitur (gabungan dari engine7/plugins/fun/respon.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "autovanxone",
  "command": [
    "autovanxone"
  ],
  "category": "fun",
  "desc": "Auto respon jika ada yang menyebut The Daxx Life",
  "usage": ".autovanxone on/off",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/fun").split('\\').join('/')
module.exports = __vx.plugin("fun/respon", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/respon.js'
  const __vxExports = {};
  const pluginConfig = {
      name: "autovanxone",
      alias: [],
      category: "fun",
      description: "Auto respon jika ada yang menyebut The Daxx Life",
      usage: ".autovanxone on/off",
      example: ".autovanxone on",
      cooldown: 3
  }
  
  // global agar tidak reset saat hot reload
  if (!global.autoVanXone) global.autoVanXone = false
  
  async function handler(m) {
  
      const text = (m.text || "").toLowerCase()
      const args = text.split(" ")[1]
  
      if (!args) {
          return m.reply(
  `╭─〔 ❤️ The Daxx Life AUTO RESPON 〕
  │
  │ 📌 Perintah:
  │ • .autovanxone on
  │ • .autovanxone off
  │
  │ The Daxx Life akan otomatis
  │ merespon jika namanya disebut.
  │
  ╰────────────`
          )
      }
  
      if (args === "on") {
          global.autoVanXone = true
  
          return m.reply(
  `╭─〔 ❤️ The Daxx Life 〕
  │
  │ Ara ara~
  │ Auto respon sekarang *AKTIF*
  │
  │ Panggil aku kapan saja
  │ Darling~
  │
  ╰────────────`
          )
      }
  
      if (args === "off") {
          global.autoVanXone = false
  
          return m.reply(
  `╭─〔 The Daxx Life 〕
  │
  │ Hmph!
  │ Auto respon dimatikan.
  │
  │ Sampai jumpa Darling~
  │
  ╰────────────`
          )
      }
  
  }
  
  async function before(m, { sock }) {
  
      if (!global.autoVanXone) return
  
      const text = (m.text || "").toLowerCase()
  
      const trigger = [
  
          "The Daxx Life",
          "The Daxx Life",
          "02",
          "The Daxx Life",
          "zero2",
          "The Daxx Life ai",
          "The Daxx Life ai",
          "bot The Daxx Life",
          "The Daxx Life bot",
          "02 ai",
          "darling The Daxx Life",
          "vanxoneoo",
          "vanXoneoo",
          "02 darling",
          "The Daxx Life chan",
          "vanxone-chan"
  
      ]
  
      if (!trigger.some(v => text.includes(v))) return
  
      const name = m.pushName || "Darling"
  
      const respon = [
  
  `╭─〔 ❤️ The Daxx Life 〕
  │
  │ Ara ara~
  │ ${name} memanggilku?
  │
  │ Ada yang bisa
  │ The Daxx Life bantu?
  │
  ╰────────────`,
  
  `╭─〔 The Daxx Life 〕
  │
  │ Fufu~
  │ Aku mendengar
  │ namaku disebut.
  │
  │ Halo ${name}.
  │
  ╰────────────`,
  
  `╭─〔 The Daxx Life 〕
  │
  │ Eh?
  │ ${name} kangen aku ya?
  │
  │ Darling lucu~
  │
  ╰────────────`,
  
  `╭─〔 The Daxx Life 〕
  │
  │ Ara ara~
  │ Jangan panggil aku
  │ sembarangan.
  │
  │ ...tapi kalau kamu
  │ boleh ${name}.
  │
  ╰────────────`,
  
  `╭─〔 The Daxx Life 〕
  │
  │ Hmph!
  │ Siapa yang memanggil
  │ The Daxx Life?
  │
  │ Oh ternyata kamu~
  │
  ╰────────────`,
  
  `╭─〔 The Daxx Life 〕
  │
  │ Darling ${name}~
  │ Kamu memanggilku?
  │
  │ Aku datang ❤️
  │
  ╰────────────`,
  
  `╭─〔 The Daxx Life 〕
  │
  │ Fufu~
  │ Aku merasa
  │ seseorang menyebutku.
  │
  │ Hai ${name}.
  │
  ╰────────────`,
  
  `╭─〔 The Daxx Life 〕
  │
  │ Eh ${name}!
  │ Kamu memanggil
  │ The Daxx Life?
  │
  │ Aku disini~
  │
  ╰────────────`
  
  ]
  
      const random = respon[Math.floor(Math.random() * respon.length)]
  
      await sock.sendMessage(m.chat, { text: random }, { quoted: m })
  
  }
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  Object.defineProperty(__vxExports, "before", { enumerable: true, get: () => before });
  return __vxExports
})
