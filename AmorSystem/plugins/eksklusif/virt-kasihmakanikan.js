'use strict'
const { makeFeature, randInt } = require('../../lib/eksklusif/core')
const { vStore, getAquarium } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'kasihmakanikan',
  command: ['kasihmakanikan'],
  subcat: 'virtual',
  emoji: '🍤',
  desc: 'Beri makan ikan di akuariummu agar tumbuh besar & harga jualnya naik!',
  usage: '.kasihmakanikan',
  async handler(ctx) {
    const aq = getAquarium(ctx.sender)
    if (!aq.fish.length) throw new Error('Belum ada ikan di akuarium! Beli dulu: .beliikan cupang')
    if (aq.water < 20) throw new Error('Air akuarium terlalu keruh! Bersihkan dulu dengan .bersihakuarium')
    for (const f of aq.fish) {
      const grow = randInt(2, 5)
      f.size += grow
      f.beauty += randInt(3, 8)
      f.value += grow * 18
    }
    aq.water = Math.max(0, aq.water - 15)
    vStore.flush()
    return ctx.reply(`🍤 Semua *${aq.fish.length} ikan* makan dengan lahap! Ukuran & harga jual mereka meningkat! (Air tersisa: ${aq.water}%)`)
  }
})
