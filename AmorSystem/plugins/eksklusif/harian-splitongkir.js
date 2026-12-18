'use strict'
const { makeFeature, rp } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'splitongkir',
  command: ['splitongkir'],
  subcat: 'harian',
  emoji: '🛵',
  desc: 'Bagi ongkir & diskon GoFood/GrabFood adil sesuai harga pesanan tiap orang!',
  usage: '.splitongkir <ongkir> <diskon> | Nama1:Harga,Nama2:Harga',
  async handler(ctx, fmt) {
    const [head, body] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!head || !body) throw new Error('Contoh: .splitongkir 12000 15000 | Andi:25000,Budi:40000,Siti:35000')
    const [ongkir, diskon] = head.split(/\s+/).map(Number)
    const orders = body.split(',').map((pair) => {
      const [n, p] = pair.split(':').map((s) => (s || '').trim())
      return { name: n || 'Teman', price: Number(p) || 0 }
    }).filter((x) => x.price > 0)
    const sumFood = orders.reduce((a, b) => a + b.price, 0)
    if (!sumFood) throw new Error('Harga pesanan harus lebih dari 0.')
    const netExtra = (ongkir || 0) - (diskon || 0)
    const lines = orders.map((o) => {
      const share = o.price / sumFood
      const finalPay = Math.max(0, o.price + netExtra * share)
      return `▸ *${o.name}* (Pesanan ${rp(o.price)}) ➔ Bayar *${rp(finalPay)}*`
    })
    return ctx.reply(fmt.card({
      icon: '🛵',
      title: 'PEMBAGIAN ORDER FOOD ONLINE',
      rows: [['Total Makanan', rp(sumFood), '🍽️'], ['Ongkir / Diskon', `+${rp(ongkir)} / -${rp(diskon)}`, '🎟️'], ['Total Bayar Akhir', `*${rp(sumFood + netExtra)}*`, '💰']],
      sections: [{ head: 'Bayar Per Orang (Proporsional)', lines }]
    }))
  }
})
