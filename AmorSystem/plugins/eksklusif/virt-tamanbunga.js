'use strict'
const { makeFeature, bar } = require('../../lib/eksklusif/core')
const { getGarden, getCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'tamanbunga',
  command: ['tamanbunga'],
  subcat: 'virtual',
  emoji: '🌸',
  desc: 'Lihat Taman Bunga virtualmu, progres mekar & stok buket bungamu!',
  usage: '.tamanbunga',
  async handler(ctx, fmt) {
    const g = getGarden(ctx.sender)
    const plots = g.plots.length
      ? g.plots.map((p, i) => `${i + 1}. ${p.emoji} *${p.name}* — [${bar(p.growth, 5)}] ${p.growth}% ${p.growth >= 100 ? '✨ SIAP PANEN!' : ''}`)
      : ['_Pot masih kosong! Tanam bunga: .tanambunga mawar_']
    const bq = Object.entries(g.bouquets || {}).filter(([, v]) => v > 0).map(([k, v]) => `💐 ${k}: ${v}`).join(', ') || '_Belum ada_'
    return ctx.reply(fmt.card({
      icon: '🌸',
      title: 'TAMAN BUNGA VIRTUAL',
      rows: [['Koin Virtual', `${getCoins(ctx.sender)} Koin`, '🪙'], ['Stok Buket', bq, '💐']],
      sections: [{ head: `Pot Bunga (${g.plots.length}/6)`, lines: plots }],
      tip: 'Perintah: .tanambunga | .sirambunga | .panenbunga | .kirimbuket @teman | .tokobunga | .koleksibunga'
    }))
  }
})
