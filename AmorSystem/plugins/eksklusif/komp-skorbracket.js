'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_bracket', { groups: {} })

module.exports = makeFeature({
  name: 'skorbracket',
  command: ['skorbracket'],
  subcat: 'kompetisi',
  emoji: '⚔️',
  desc: 'Input pemenang match turnamen & majukan otomatis ke babak berikutnya!',
  usage: '.skorbracket <nomor_match> <A atau B>',
  groupOnly: true,
  async handler(ctx, fmt) {
    const t = store.data.groups[ctx.from]
    if (!t?.matches?.length) throw new Error('Bagan turnamen belum siap! Cek .lihatbracket')
    const id = parseInt(ctx.args[0], 10)
    const pickSide = String(ctx.args[1] || '').toUpperCase()
    const match = t.matches.find((m) => m.id === id)
    if (!match || !['A', 'B'].includes(pickSide)) throw new Error('Contoh: .skorbracket 1 A')
    match.winner = pickSide === 'A' ? match.a : match.b

    // Cek apakah ronde saat ini sudah tuntas semua
    const curRound = match.round
    const roundMatches = t.matches.filter((m) => m.round === curRound)
    if (roundMatches.every((m) => m.winner)) {
      if (roundMatches.length === 1) {
        t.champion = match.winner
      } else {
        const winners = roundMatches.map((m) => m.winner)
        const nextIdStart = t.matches.length + 1
        for (let i = 0; i < winners.length; i += 2) {
          t.matches.push({ id: nextIdStart + i / 2, round: curRound + 1, a: winners[i], b: winners[i + 1], winner: '' })
        }
      }
    }
    store.flush()
    return ctx.reply(
      t.champion
        ? `🏆🎉 *JUARA ${t.title.toUpperCase()}: ${t.champion}!*`
        : `✅ Match #${id} dimenangkan oleh *${match.winner}*! Cek bagan terbaru: *.lihatbracket*`
    )
  }
})
