'use strict'
const { makeFeature, rp, randInt } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'bonwarteg',
  command: ['bonwarteg'],
  subcat: 'studio',
  emoji: '🍛',
  desc: 'Cetak gambar Nota / Bon Warteg klasik dengan pesanan custom!',
  usage: '.bonwarteg NamaPembeli|Menu1:Harga,Menu2:Harga',
  async handler(ctx, fmt) {
    const [buyer, raw] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    const items = (raw || 'Nasi Putih:4000,Orek Tempe:4000,Telur Dadar:6000,Es Teh Manis:3000').split(',').map((p) => {
      const [n, pr] = p.split(':')
      return [String(n || 'Menu').trim(), rp(Number(pr) || 5000)]
    })
    const sum = (raw || 'Nasi Putih:4000,Orek Tempe:4000,Telur Dadar:6000,Es Teh Manis:3000').split(',').reduce((a, p) => a + (Number(p.split(':')[1]) || 5000), 0)
    return sendVisualCard(ctx, fmt, {
      w: 820, h: 580, light: true, bg1: '#fefce8', bg2: '#fef9c3', accent: '#15803d',
      header: 'WARTEG BAHARI JAYA • NOTA KONTAN',
      badge: `NO #${randInt(100, 999)}`,
      title: `PELANGGAN: ${(buyer || 'ANAK KOST').toUpperCase()}`,
      titleSize: 32,
      subtitle: `TOTAL BAYAR: ${rp(sum)} (LUNAS — NO BON!)`,
      rows: items.slice(0, 6),
      footer: 'TERIMA KASIH • JANGAN LUPA BAYAR PARKIR'
    })
  }
})
