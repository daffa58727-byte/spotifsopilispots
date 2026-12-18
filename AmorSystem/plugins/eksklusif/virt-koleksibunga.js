'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { FLOWER_CATALOG, getGarden } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'koleksibunga',
  command: ['koleksibunga'],
  subcat: 'virtual',
  emoji: '📖',
  desc: 'Lihat album koleksi seluruh jenis bunga langka yang pernah kamu panen',
  usage: '.koleksibunga',
  async handler(ctx, fmt) {
    const g = getGarden(ctx.sender)
    const all = Object.entries(FLOWER_CATALOG)
    const lines = all.map(([k, f]) => `${g.collected.includes(k) ? f.emoji + ' ✅' : '❓ ⬜'} *${f.name}*`)
    return ctx.reply(fmt.card({ icon: '📖', title: `ALBUM BUNGA (${g.collected.length}/${all.length})`, sections: [{ head: 'Ensiklopedia Tamanmu', lines }] }))
  }
})
