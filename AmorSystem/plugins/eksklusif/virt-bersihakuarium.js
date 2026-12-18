'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, getAquarium } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'bersihakuarium',
  command: ['bersihakuarium'],
  subcat: 'virtual',
  emoji: '🫧',
  desc: 'Kuras & jernihkan air akuarium kembali ke 100% agar ikan sehat',
  usage: '.bersihakuarium',
  async handler(ctx) {
    const aq = getAquarium(ctx.sender)
    aq.water = 100
    vStore.flush()
    return ctx.reply('🫧 Air akuariummu sekarang jernih berkilau *100%*! Ikan-ikan berenang gembira!')
  }
})
