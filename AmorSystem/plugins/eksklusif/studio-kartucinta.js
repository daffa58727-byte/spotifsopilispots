'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'kartucinta',
  command: ['kartucinta'],
  subcat: 'studio',
  emoji: '💌',
  desc: 'Cetak gambar Kartu Ucapan Romantis / Crush Card berdesain elegan!',
  usage: '.kartucinta UntukSiapa|Pesan Manis',
  async handler(ctx, fmt) {
    const [to, msg] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!to) throw new Error('Contoh: .kartucinta Kamu|Terima kasih sudah selalu bikin hariku lebih berwarna!')
    return sendVisualCard(ctx, fmt, {
      w: 900, h: 520, bg1: '#230612', bg2: '#4c0519', accent: '#f43f5e',
      header: '♥  SPECIAL LOVE NOTE  ♥',
      badge: 'FOR YOU',
      title: `UNTUK: ${to.toUpperCase()}`,
      subtitle: `DARI: ${senderName(ctx).toUpperCase()}`,
      body: `"${msg || 'Semoga harimu selalu penuh senyuman, kebahagiaan, dan hal-hal indah.'}"`,
      footer: 'SENT WITH AFFECTION • THE DAXX LIFE STUDIO'
    })
  }
})
