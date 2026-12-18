'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')
const { MENU_MAKAN } = require('../../lib/eksklusif/partydata')

module.exports = makeFeature({
  name: 'menumakan',
  command: ['menumakan'],
  subcat: 'harian',
  emoji: '🍽️',
  desc: 'Spinner solusi bingung mau makan apa (sarapan, siang, malam, cemilan, hemat)',
  usage: '.menumakan [sarapan | siang | malam | cemilan | hemat]',
  async handler(ctx, fmt) {
    const k = String(ctx.args[0] || '').toLowerCase()
    const pool = MENU_MAKAN[k] || Object.values(MENU_MAKAN).flat()
    return ctx.reply(fmt.card({ icon: '🍽️', title: `REKOMENDASI MAKAN ${(k || 'HARI INI').toUpperCase()}`, text: `🎯 Pilihan takdir untukmu: *${pick(pool)}*!`, tip: 'Masih ragu? Ketik ulang untuk spin lagi!' }))
  }
})
