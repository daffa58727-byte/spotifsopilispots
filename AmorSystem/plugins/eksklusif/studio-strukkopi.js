'use strict'
const { makeFeature, senderName, rp } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'strukkopi',
  command: ['strukkopi'],
  subcat: 'studio',
  emoji: '☕',
  desc: 'Cetak gambar Struk Coffee Shop aesthetic dengan nama & pesanan custom!',
  usage: '.strukkopi Nama|Menu Kopi|Catatan Gelas',
  async handler(ctx, fmt) {
    const [name, drink, note] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    return sendVisualCard(ctx, fmt, {
      w: 820, h: 540, light: true, bg1: '#faf5ef', bg2: '#f3e8d8', accent: '#78350f',
      header: 'DAXX COFFEE ROASTERY • ORDER RECEIPT',
      badge: 'ICED / HOT',
      title: (drink || 'ICED CARAMEL MACCHIATO').toUpperCase(),
      titleSize: 34,
      subtitle: `FOR: ${(name || senderName(ctx)).toUpperCase()}`,
      rows: [
        ['Ukuran', 'Large • Less Sugar • Extra Shot'],
        ['Catatan Barista', note || 'Semangat menjalani hari ini!'],
        ['Harga', rp(28000)],
        ['Wi-Fi Pass', 'kopienak2026']
      ],
      footer: 'BREWED WITH LOVE • DAXX COFFEE STUDIO'
    })
  }
})
