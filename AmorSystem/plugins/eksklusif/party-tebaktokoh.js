'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')
const { TOKOH_LIST } = require('../../lib/eksklusif/partydata')

const sessions = new Map()

module.exports = makeFeature({
  name: 'tebaktokoh',
  command: ['tebaktokoh'],
  subcat: 'party',
  emoji: '🎭',
  desc: 'Tebak tokoh terkenal Indonesia, anime & dunia dari 3 petunjuk bertahap!',
  usage: '.tebaktokoh [clue | jawaban | menyerah]',
  async handler(ctx, fmt) {
    const inp = String(ctx.text || '').trim()
    let st = sessions.get(ctx.from)
    if (!st || inp.toLowerCase() === 'baru') {
      const item = pick(TOKOH_LIST)
      st = { item, step: 0 }
      sessions.set(ctx.from, st)
      return ctx.reply(fmt.card({ icon: '🎭', title: 'TEBAK TOKOH (CLUE 1/3)', text: `💡 ${item.clues[0]}`, tip: 'Tebak: .tebaktokoh <nama> • Minta petunjuk: .tebaktokoh clue' }))
    }
    if (inp.toLowerCase() === 'menyerah') {
      sessions.delete(ctx.from)
      return ctx.reply(`🏳️ Tokohnya adalah: *${st.item.name}*!`)
    }
    if (inp.toLowerCase() === 'clue' || !inp) {
      st.step = Math.min(2, st.step + 1)
      return ctx.reply(fmt.card({ icon: '🎭', title: `CLUE ${st.step + 1}/3`, text: st.item.clues.slice(0, st.step + 1).map((c, i) => `${i + 1}. ${c}`).join('\n') }))
    }
    if (st.item.name.toLowerCase().includes(inp.toLowerCase()) && inp.length >= 4) {
      sessions.delete(ctx.from)
      return ctx.reply(`🎉 *TEPAT SEKALI!* Tokoh tersebut adalah *${st.item.name}*!`)
    }
    return ctx.reply('❌ Belum tepat! Ketik *.tebaktokoh clue* kalau butuh petunjuk tambahan.')
  }
})
