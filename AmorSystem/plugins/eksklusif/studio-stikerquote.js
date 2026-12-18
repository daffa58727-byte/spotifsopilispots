'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'stikerquote',
  command: ['stikerquote'],
  subcat: 'studio',
  emoji: '✨',
  desc: 'Cetak gambar Kartu Quote Estetik siap pasang di Story WA / IG!',
  usage: '.stikerquote Isi Quote|Nama Penulis',
  async handler(ctx, fmt) {
    const [q, author] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!q) throw new Error('Contoh: .stikerquote Pelan-pelan asal tetap maju, hasil besar butuh proses.|Daxx')
    return sendVisualCard(ctx, fmt, {
      w: 840, h: 840, bg1: '#09090b', bg2: '#1f0b11', accent: '#dc2626',
      header: 'DAILY QUOTE • AESTHETIC EDITION',
      badge: 'STORY READY',
      title: `"${q}"`,
      titleSize: 40,
      subtitle: `— ${(author || senderName(ctx)).toUpperCase()}`,
      footer: 'THE DAXX LIFE • QUOTE STUDIO'
    })
  }
})
