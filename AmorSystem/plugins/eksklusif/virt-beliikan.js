'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, FISH_CATALOG, getAquarium, getCoins, addCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'beliikan',
  command: ['beliikan'],
  subcat: 'virtual',
  emoji: '🐟',
  desc: 'Beli ikan hias (Cupang, Koi, Arwana, Hiu Mini, Paus) untuk akuariummu',
  usage: '.beliikan [cupang | koi | arwana | hiu | paus]',
  async handler(ctx, fmt) {
    const k = String(ctx.args[0] || '').toLowerCase()
    if (!FISH_CATALOG[k]) {
      const lines = Object.entries(FISH_CATALOG).map(([id, f]) => `${f.emoji} *${id}* (${f.name}) — ${f.price} Koin (Jual dasar: ${f.sell})`)
      return ctx.reply(fmt.card({ icon: '🐟', title: 'TOKO IKAN HIAS', rows: [['Koin Kamu', `${getCoins(ctx.sender)} Koin`, '🪙']], sections: [{ head: 'Katalog Ikan', lines }], tip: 'Contoh: .beliikan cupang' }))
    }
    const aq = getAquarium(ctx.sender)
    if (aq.fish.length >= 10) throw new Error('Akuarium penuh (maks 10 ikan)! Jual dulu dengan .jualikan')
    const f = FISH_CATALOG[k]
    if (getCoins(ctx.sender) < f.price) throw new Error(`Koin kurang! Harga ${f.name}: ${f.price} Koin (Saldo: ${getCoins(ctx.sender)}).`)
    addCoins(ctx.sender, -f.price)
    aq.fish.push({ id: k, name: f.name, emoji: f.emoji, size: 5, beauty: f.beauty, value: f.sell })
    vStore.flush()
    return ctx.reply(`🎉 ${f.emoji} *${f.name}* berhasil masuk ke akuariummu! Rawat dengan *.kasihmakanikan* biar makin besar & mahal!`)
  }
})
