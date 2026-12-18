'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, FLOWER_CATALOG, getGarden, getCoins, addCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'tanambunga',
  command: ['tanambunga'],
  subcat: 'virtual',
  emoji: '🌱',
  desc: 'Tanam bibit bunga indah (Mawar, Tulip, Matahari, Sakura, Anggrek)',
  usage: '.tanambunga [mawar | tulip | matahari | sakura | anggrek]',
  async handler(ctx) {
    const k = String(ctx.args[0] || '').toLowerCase()
    const f = FLOWER_CATALOG[k]
    if (!f) throw new Error(`Pilih bibit: ${Object.keys(FLOWER_CATALOG).join(', ')}. Contoh: .tanambunga sakura`)
    const g = getGarden(ctx.sender)
    if (g.plots.length >= 6) throw new Error('Semua 6 pot penuh! Panen dulu dengan .panenbunga')
    if (getCoins(ctx.sender) < f.price) throw new Error(`Koin kurang! Harga bibit ${f.name}: ${f.price} Koin.`)
    addCoins(ctx.sender, -f.price)
    g.plots.push({ id: k, name: f.name, emoji: f.emoji, growth: 25, value: f.value })
    vStore.flush()
    return ctx.reply(`🌱 Bibit ${f.emoji} *${f.name}* ditanam! Siram pakai *.sirambunga* biar cepat mekar 100%!`)
  }
})
