'use strict'
const { makeFeature, rp } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'patungankost',
  command: ['patungankost'],
  subcat: 'harian',
  emoji: '🏠',
  desc: 'Hitung patungan bulanan anak kost (listrik, Wi-Fi, air, galon) per orang',
  usage: '.patungankost <jml_orang> <listrik> <wifi> [air_dll]',
  async handler(ctx, fmt) {
    const [org, listrik, wifi, air] = [Number(ctx.args[0]), Number(ctx.args[1] || 0), Number(ctx.args[2] || 0), Number(ctx.args[3] || 0)]
    if (!org || org < 1) throw new Error('Contoh: .patungankost 4 200000 300000 60000')
    const total = listrik + wifi + air
    return ctx.reply(fmt.card({
      icon: '🏠',
      title: 'PATUNGAN BULANAN KOST',
      rows: [
        ['Listrik + Wi-Fi + Lainnya', `${rp(listrik)} + ${rp(wifi)} + ${rp(air)}`, '⚡'],
        ['Total Tagihan', rp(total), '💰'],
        ['Iuran Per Penghuni', `*${rp(total / org)}* (${org} orang)`, '✅']
      ]
    }))
  }
})
