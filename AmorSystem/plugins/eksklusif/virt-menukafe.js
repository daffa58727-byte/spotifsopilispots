'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { vStore, getCafe } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'menukafe',
  command: ['menukafe'],
  subcat: 'virtual',
  emoji: '🪧',
  desc: 'Ubah nama kedai kopimu agar makin keren & ikonik!',
  usage: '.menukafe <Nama Kafe Baru>',
  async handler(ctx) {
    const nm = String(ctx.text || '').trim()
    if (!nm) throw new Error('Contoh: .menukafe Kopi Senja Daxx')
    const c = getCafe(ctx.sender, senderName(ctx))
    c.name = nm.slice(0, 32)
    vStore.flush()
    return ctx.reply(`🪧 Nama kafemu sekarang: *${c.name}*!`)
  }
})
