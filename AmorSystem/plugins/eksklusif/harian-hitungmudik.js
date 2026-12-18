'use strict'
const { makeFeature, rp } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'hitungmudik',
  command: ['hitungmudik'],
  subcat: 'harian',
  emoji: '🚗',
  desc: 'Kalkulator estimasi biaya perjalanan/mudik (BBM + Tol + Waktu Tempuh)',
  usage: '.hitungmudik <jarak_km> <km_per_liter> [tarif_tol]',
  async handler(ctx, fmt) {
    const [km, kml, tol] = [Number(ctx.args[0]), Number(ctx.args[1] || 12), Number(ctx.args[2] || 0)]
    if (!km) throw new Error('Contoh: .hitungmudik 450 14 350000')
    const liters = km / kml
    const bbm = liters * 13000
    const hrs = (km / 65).toFixed(1)
    return ctx.reply(fmt.card({
      icon: '🚗',
      title: `ESTIMASI PERJALANAN ${km} KM`,
      rows: [
        ['Kebutuhan BBM', `${liters.toFixed(1)} Liter (~${rp(bbm)})`, '⛽'],
        ['Tarif Tol', rp(tol), '🛣️'],
        ['Total Estimasi Biaya', `*${rp(bbm + tol)}*`, '💰'],
        ['Estimasi Waktu (65 km/j)', `±${hrs} jam (belum termasuk istirahat)`, '⏱️']
      ]
    }))
  }
})
