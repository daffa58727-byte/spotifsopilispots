'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { vStore, COFFEE_MENU, getCafe, getCoins, addCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'racikkopi',
  command: ['racikkopi'],
  subcat: 'virtual',
  emoji: '🧋',
  desc: 'Racik minuman kopi & matcha untuk dijual ke pelanggan kafemu!',
  usage: '.racikkopi [kopsu | espresso | matcha | caramel | v60]',
  async handler(ctx, fmt) {
    const k = String(ctx.args[0] || '').toLowerCase()
    if (!COFFEE_MENU[k]) {
      const lines = Object.entries(COFFEE_MENU).map(([id, m]) => `☕ *${id}* (${m.name}) — Modal 30 Koin ➔ Jual ${m.price} Koin`)
      return ctx.reply(fmt.card({ icon: '🧋', title: 'RESEP BARISTA KAFE', sections: [{ head: 'Pilih Minuman', lines }], tip: 'Contoh: .racikkopi matcha' }))
    }
    if (getCoins(ctx.sender) < 30) throw new Error('Butuh 30 Koin modal bahan kopi!')
    addCoins(ctx.sender, -30)
    const c = getCafe(ctx.sender, senderName(ctx))
    c.stock[k] = (c.stock[k] || 0) + 2
    vStore.flush()
    return ctx.reply(`🧋 Berhasil meracik *2 cup ${COFFEE_MENU[k].name}*! Layani pembeli dengan *.layanipelanggan*!`)
  }
})
