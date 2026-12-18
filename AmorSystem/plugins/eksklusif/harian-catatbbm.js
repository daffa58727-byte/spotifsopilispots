'use strict'
const { makeFeature, rp } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'catatbbm',
  command: ['catatbbm'],
  subcat: 'harian',
  emoji: '⛽',
  desc: 'Hitung irit/boros kendaraanmu (km/liter) & biaya BBM per kilometer',
  usage: '.catatbbm <jarak_km> <liter_bensin> [harga_per_liter]',
  async handler(ctx, fmt) {
    const [km, liter, price] = [Number(ctx.args[0]), Number(ctx.args[1]), Number(ctx.args[2] || 10000)]
    if (!km || !liter) throw new Error('Contoh: .catatbbm 160 4 10000')
    const kml = km / liter
    const costKm = (liter * price) / km
    return ctx.reply(fmt.card({
      icon: '⛽',
      title: 'EFISIENSI BBM KENDARAAN',
      rows: [['Konsumsi BBM', `*${kml.toFixed(1)} km / liter*`, '🏍️'], ['Total Biaya BBM', rp(liter * price), '💰'], ['Biaya per Km', `${rp(costKm)} / km`, '📏']]
    }))
  }
})
