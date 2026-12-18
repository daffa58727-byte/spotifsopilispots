'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, getGarden, addCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'panenbunga',
  command: ['panenbunga'],
  subcat: 'virtual',
  emoji: '💐',
  desc: 'Panen bunga yang sudah mekar 100% jadi Buket + Koin!',
  usage: '.panenbunga',
  async handler(ctx) {
    const g = getGarden(ctx.sender)
    const ready = g.plots.filter((p) => p.growth >= 100)
    if (!ready.length) throw new Error('Belum ada bunga yang mekar 100%! Siram dulu pakai .sirambunga')
    let coins = 0
    for (const p of ready) {
      g.bouquets[p.id] = (g.bouquets[p.id] || 0) + 1
      if (!g.collected.includes(p.id)) g.collected.push(p.id)
      coins += p.value
    }
    g.plots = g.plots.filter((p) => p.growth < 100)
    const bal = addCoins(ctx.sender, coins)
    vStore.flush()
    return ctx.reply(`💐 Panen *${ready.length} buket bunga* berhasil! Bonus +${coins} Koin (Saldo: ${bal}). Kirim buket ke teman pakai *.kirimbuket @teman*!`)
  }
})
