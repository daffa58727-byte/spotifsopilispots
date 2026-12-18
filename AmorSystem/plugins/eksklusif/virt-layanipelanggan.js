'use strict'
const { makeFeature, pick, randInt, senderName } = require('../../lib/eksklusif/core')
const { vStore, COFFEE_MENU, getCafe } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'layanipelanggan',
  command: ['layanipelanggan'],
  subcat: 'virtual',
  emoji: '🛎️',
  desc: 'Layani pelanggan yang datang ke kafemu untuk dapat omzet, tip & reputasi!',
  usage: '.layanipelanggan',
  async handler(ctx, fmt) {
    const c = getCafe(ctx.sender, senderName(ctx))
    const avail = Object.entries(c.stock || {}).filter(([, v]) => v > 0)
    if (!avail.length) throw new Error('Stok minuman habis! Racik dulu dengan .racikkopi kopsu')
    const [drinkKey] = pick(avail)
    const info = COFFEE_MENU[drinkKey]
    c.stock[drinkKey] -= 1
    const tip = randInt(10, 35) * c.level
    const earn = info.price + tip
    c.dailySales += earn
    c.served += 1
    c.rep += info.rep
    vStore.flush()
    const guests = ['Mahasiswa Nugas', 'Freelancer WFC', 'Food Vlogger', 'Pekerja Kantoran', 'Pasangan Nongkrong']
    return ctx.reply(fmt.card({
      icon: '🛎️',
      title: 'PELANGGAN PUAS! ⭐⭐⭐⭐⭐',
      rows: [
        ['Pelanggan', pick(guests), '👤'],
        ['Pesanan', info.name, '☕'],
        ['Bayar + Tip', `+${earn} Koin (Tip ${tip})`, '💰'],
        ['Kas Kafe', `${c.dailySales} Koin`, '🏦']
      ]
    }))
  }
})
