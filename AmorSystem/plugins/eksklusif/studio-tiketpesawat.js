'use strict'
const { makeFeature, senderName, randInt } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'tiketpesawat',
  command: ['tiketpesawat'],
  subcat: 'studio',
  emoji: '✈️',
  desc: 'Cetak gambar Boarding Pass Pesawat Kelas Bisnis (CGK ➔ Tujuan bebas!)',
  usage: '.tiketpesawat Nama|Asal|Tujuan',
  async handler(ctx, fmt) {
    const [pass, orig, dest] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    const fromC = (orig || 'JAKARTA (CGK)').toUpperCase()
    const toC = (dest || 'TOKYO (HND)').toUpperCase()
    return sendVisualCard(ctx, fmt, {
      w: 940, h: 480, light: true, bg1: '#f8fafc', bg2: '#e2e8f0', accent: '#0284c7',
      header: 'DAXX AIRLINES  •  BUSINESS CLASS BOARDING PASS',
      badge: `FLIGHT DX-${randInt(101, 999)}`,
      title: `${fromC}  ➔  ${toC}`,
      titleSize: 36,
      subtitle: `PASSENGER: ${(pass || senderName(ctx)).toUpperCase()}`,
      twoCol: true,
      barcode: true,
      rows: [
        ['Seat', `${randInt(1, 12)}A (Window)`],
        ['Boarding Gate', `GATE B${randInt(1, 18)}`],
        ['Class', 'FIRST / BUSINESS'],
        ['Status', 'CONFIRMED • ON TIME']
      ],
      footer: 'HAVE A PLEASANT FLIGHT • DAXX AIRLINES'
    })
  }
})
