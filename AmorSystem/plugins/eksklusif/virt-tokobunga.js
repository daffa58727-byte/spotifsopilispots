'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { FLOWER_CATALOG, getCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'tokobunga',
  command: ['tokobunga'],
  subcat: 'virtual',
  emoji: '🏪',
  desc: 'Lihat katalog bibit bunga langka & harga panen di Toko Bunga',
  usage: '.tokobunga',
  async handler(ctx, fmt) {
    const lines = Object.entries(FLOWER_CATALOG).map(([k, f]) => `${f.emoji} *${k}* (${f.name}) — Bibit ${f.price} Koin ➔ Panen ${f.value} Koin`)
    return ctx.reply(fmt.card({ icon: '🏪', title: 'TOKO BIBIT BUNGA', rows: [['Koin Kamu', `${getCoins(ctx.sender)} Koin`, '🪙']], sections: [{ head: 'Katalog Bibit', lines }], tip: 'Tanam: .tanambunga <nama>' }))
  }
})
