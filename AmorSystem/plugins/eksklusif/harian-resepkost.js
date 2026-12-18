'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')
const { RESEP_KOST } = require('../../lib/eksklusif/partydata')

module.exports = makeFeature({
  name: 'resepkost',
  command: ['resepkost'],
  subcat: 'harian',
  emoji: '🍳',
  desc: 'Ide resep masakan anak kost hemat & praktis berdasarkan bahan di kulkas!',
  usage: '.resepkost [telur | mie | tahu | tempe | ayam | sarden]',
  async handler(ctx, fmt) {
    const key = String(ctx.args[0] || '').toLowerCase()
    const pool = RESEP_KOST[key] || Object.values(RESEP_KOST).flat()
    const r = pick(pool)
    return ctx.reply(fmt.card({
      icon: '🍳',
      status: 'Resep Praktis 10 Menit',
      title: r.name,
      rows: [['Bahan', r.bahan, '🥬'], ['Cara Masak', r.cara, '🔥']],
      tip: `Coba bahan lain: ${Object.keys(RESEP_KOST).join(', ')}`
    }))
  }
})
