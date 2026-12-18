'use strict'
const { makeFeature, rp, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_lelang', { groups: {} })

module.exports = makeFeature({
  name: 'infolelang',
  command: ['infolelang'],
  subcat: 'kompetisi',
  emoji: '📢',
  desc: 'Lihat status & penawar tertinggi pada lelang grup saat ini',
  usage: '.infolelang',
  groupOnly: true,
  async handler(ctx, fmt) {
    const auc = store.data.groups[ctx.from]
    if (!auc) return ctx.reply('🔨 Tidak ada lelang aktif di grup ini. Buka dengan *.lelang Barang|HargaAwal|Kelipatan*')
    return ctx.reply(fmt.card({
      icon: '📢',
      title: `LELANG: ${auc.item.toUpperCase()}`,
      rows: [
        ['Bid Tertinggi', `*${rp(auc.bid)}*`, '💰'],
        ['Penawar Teratas', auc.leaderName, '👑'],
        ['Total Bid Masuk', `${auc.count}x`, '📊'],
        ['Min. Bid Berikutnya', rp(auc.count ? auc.bid + auc.step : auc.bid), '📈']
      ]
    }))
  }
})
