'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'pialajuara',
  command: ['pialajuara'],
  subcat: 'studio',
  emoji: '🏆',
  desc: 'Cetak gambar Kartu Juara #1 / Tropi Kemenangan untuk pemenang turnamen!',
  usage: '.pialajuara NamaJuara|NamaLomba',
  async handler(ctx, fmt) {
    const [winner, event] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    return sendVisualCard(ctx, fmt, {
      w: 920, h: 520, bg1: '#141004', bg2: '#2d1e05', accent: '#f59e0b',
      header: '🏆  CHAMPION TROPHY • JUARA #1  🏆',
      badge: 'WINNER',
      title: (winner || senderName(ctx)).toUpperCase(),
      titleSize: 48,
      subtitle: (event || 'TURNAMEN KOMUNITAS THE DAXX LIFE').toUpperCase(),
      body: 'Dinyatakan sebagai Juara Pertama dengan performa luar biasa dan sportivitas tinggi!',
      rows: [['Tanggal Kemenangan', fmt.nowWib().slice(0, 11)], ['Peringkat', '🥇 JUARA 1 (GOLD)']],
      footer: 'OFFICIAL CHAMPION BANNER • THE DAXX LIFE'
    })
  }
})
