'use strict'
const { makeFeature, randInt } = require('../../lib/eksklusif/core')
const { getAquarium, addCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'lombaikan',
  command: ['lombaikan'],
  subcat: 'virtual',
  emoji: '🏆',
  desc: 'Ikutkan ikan terbaikmu ke Kontes Ikan Hias untuk hadiah Koin!',
  usage: '.lombaikan',
  async handler(ctx, fmt) {
    const aq = getAquarium(ctx.sender)
    if (!aq.fish.length) throw new Error('Kamu belum punya ikan! Beli dulu: .beliikan')
    const best = aq.fish.slice().sort((a, b) => b.beauty - a.beauty)[0]
    const myScore = best.beauty + best.size + randInt(10, 40)
    const oppScore = randInt(40, 140)
    const win = myScore >= oppScore
    const prize = win ? randInt(180, 420) : 30
    const bal = addCoins(ctx.sender, prize)
    return ctx.reply(fmt.card({
      icon: win ? '🏆' : '🥈',
      title: win ? 'JUARA 1 KONTES IKAN HIAS!' : 'JUARA HARAPAN!',
      rows: [
        ['Ikan Andalan', `${best.emoji} ${best.name} (${best.size}cm)`, '🐟'],
        ['Skor Juri', `${myScore} vs ${oppScore}`, '📊'],
        ['Hadiah', `+${prize} Koin (Saldo: ${bal})`, '🪙']
      ]
    }))
  }
})
