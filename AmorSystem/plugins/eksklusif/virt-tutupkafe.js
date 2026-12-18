'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { vStore, getCafe, addCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'tutupkafe',
  command: ['tutupkafe'],
  subcat: 'virtual',
  emoji: '💵',
  desc: 'Tutup shift kafe dan cairkan seluruh kas omzet kafe ke dompet Koinmu!',
  usage: '.tutupkafe',
  async handler(ctx) {
    const c = getCafe(ctx.sender, senderName(ctx))
    if (!c.dailySales) return ctx.reply('💵 Belum ada omzet di kas kafe. Layani pelanggan dulu pakai *.layanipelanggan*!')
    const amt = c.dailySales
    c.dailySales = 0
    const bal = addCoins(ctx.sender, amt)
    vStore.flush()
    return ctx.reply(`💵 Shift kafe selesai! Omzet *+${amt} Koin* masuk dompet! Total saldo: *${bal} Koin*.`)
  }
})
