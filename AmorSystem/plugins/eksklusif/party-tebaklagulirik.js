'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')
const { LIRIK_HITS } = require('../../lib/eksklusif/partydata')

const sessions = new Map()

module.exports = makeFeature({
  name: 'tebaklagulirik',
  command: ['tebaklagulirik'],
  subcat: 'party',
  emoji: '🎵',
  desc: 'Tebak judul lagu hits Indonesia dari potongan liriknya!',
  usage: '.tebaklagulirik [jawaban | menyerah]',
  async handler(ctx, fmt) {
    const inp = String(ctx.text || '').trim()
    const cur = sessions.get(ctx.from)
    if (inp.toLowerCase() === 'menyerah' && cur) {
      sessions.delete(ctx.from)
      return ctx.reply(`🏳️ Lagu: *${cur[1]}* — ${cur[2]}`)
    }
    if (inp && cur) {
      if (inp.toLowerCase() === cur[1].toLowerCase() || (cur[1].toLowerCase().includes(inp.toLowerCase()) && inp.length >= 4)) {
        sessions.delete(ctx.from)
        return ctx.reply(`🎉 *BENAR!* Judulnya *${cur[1]}* oleh *${cur[2]}*! 🎶`)
      }
      return ctx.reply(`❌ Salah! Lirik: _"${cur[0]}"_`)
    }
    const item = pick(LIRIK_HITS)
    sessions.set(ctx.from, item)
    return ctx.reply(fmt.card({ icon: '🎵', title: 'TEBAK JUDUL LAGU', text: `🎶 _"${item[0]}"_`, tip: 'Jawab: .tebaklagulirik <judul lagu>' }))
  }
})
