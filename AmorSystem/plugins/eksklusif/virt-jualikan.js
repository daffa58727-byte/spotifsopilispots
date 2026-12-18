'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, getAquarium, addCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'jualikan',
  command: ['jualikan'],
  subcat: 'virtual',
  emoji: '🪙',
  desc: 'Jual ikan dewasa dari akuarium untuk panen Koin Virtual!',
  usage: '.jualikan <nomor_ikan | semua>',
  async handler(ctx) {
    const aq = getAquarium(ctx.sender)
    if (!aq.fish.length) throw new Error('Tidak ada ikan untuk dijual!')
    const arg = String(ctx.args[0] || '').toLowerCase()
    if (arg === 'semua') {
      const total = aq.fish.reduce((a, b) => a + b.value, 0)
      aq.fish = []
      const bal = addCoins(ctx.sender, total)
      return ctx.reply(`🪙 Semua ikan terjual seharga *+${total} Koin*! Total Koin: *${bal}*.`)
    }
    const idx = parseInt(arg, 10) - 1
    if (isNaN(idx) || !aq.fish[idx]) throw new Error('Contoh: .jualikan 1 atau .jualikan semua')
    const [sold] = aq.fish.splice(idx, 1)
    const bal = addCoins(ctx.sender, sold.value)
    vStore.flush()
    return ctx.reply(`🪙 ${sold.emoji} *${sold.name}* (${sold.size}cm) terjual *+${sold.value} Koin*! Saldo: *${bal} Koin*.`)
  }
})
