// game/game-caklontong — satu file: metadata + kode fitur (gabungan dari engine2/plugins/game/game-caklontong.js)
const __vx = require("../../lib/adapter/e2.js")
const __meta = {
  "command": [
    "caklontong"
  ],
  "category": "game",
  "owner": false,
  "group": false,
  "admin": false,
  "botAdmin": false,
  "desc": "Fitur caklontong (The Daxx Life)"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/game").split('\\').join('/')
module.exports = __vx.plugin("game/game-caklontong", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/game-caklontong.js'
  const __vxExports = {};
  let timeout = 60000
  let poin = 4999
  let handler = async (m, { conn, usedPrefix }) => {
      conn.caklontong = conn.caklontong ? conn.caklontong : {}
      let id = m.chat
      if (id in conn.caklontong) return conn.reply(m.chat, 'Masih ada soal belum terjawab di chat ini', conn.caklontong[id][0])
      let res = await fetch('https://raw.githubusercontent.com/BochilTeam/database/master/games/caklontong.json')
      if (!res.ok) throw 'Gagal mengambil soal caklontong'
      let data = await res.json()
      let json = data[Math.floor(Math.random() * data.length)]
      let caption = `
  ${json.soal}
  Timeout *${(timeout / 1000).toFixed(2)} detik*
  Ketik ${usedPrefix}calo untuk bantuan
  Bonus: ${poin} XP
  `.trim()
      conn.caklontong[id] = [
          await m.reply(caption),
          json, poin,
          setTimeout(async () => {
              if (conn.caklontong[id]) await conn.reply(m.chat, `Waktu habis!\nJawabannya adalah *${json.jawaban}*\n${json.deskripsi}`, conn.caklontong[id][0])
              delete conn.caklontong[id]
          }, timeout)
      ]
  }
  handler.help = ['caklontong']
  handler.tags = ['game']
  handler.command = /^caklontong/i
  handler.register = true
  
  const __vxDefault = handler
  
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
