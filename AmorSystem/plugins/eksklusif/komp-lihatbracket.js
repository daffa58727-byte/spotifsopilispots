'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_bracket', { groups: {} })

module.exports = makeFeature({
  name: 'lihatbracket',
  command: ['lihatbracket'],
  subcat: 'kompetisi',
  emoji: '📊',
  desc: 'Tampilkan bagan pertandingan turnamen grup & status juara',
  usage: '.lihatbracket',
  groupOnly: true,
  async handler(ctx, fmt) {
    const t = store.data.groups[ctx.from]
    if (!t) throw new Error('Belum ada turnamen aktif! Buat: .bracket NamaTurnamen|4')
    if (!t.matches.length) {
      return ctx.reply(fmt.card({ icon: '🏆', title: `${t.title} (${t.teams.length}/${t.size})`, text: t.teams.length ? t.teams.map((x, i) => `${i + 1}. ${x}`).join('\n') : 'Belum ada pendaftar.', tip: 'Daftar: .joinbracket <NamaTim>' }))
    }
    const lines = t.matches.map((m) => `Match #${m.id} [R${m.round}]: *${m.a}* vs *${m.b}* ➔ ${m.winner ? `🏆 *${m.winner}*` : '⏳ Belum main'}`)
    return ctx.reply(fmt.card({
      icon: '🏆',
      status: t.champion ? `JUARA: ${t.champion}` : 'Sedang Berlangsung',
      title: t.title,
      sections: [{ head: 'Bagan Pertandingan', lines }],
      tip: 'Input hasil: .skorbracket <no_match> <A|B>'
    }))
  }
})
