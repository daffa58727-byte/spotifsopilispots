'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'platkendaraan',
  command: ['platkendaraan'],
  subcat: 'studio',
  emoji: '🚘',
  desc: 'Cetak gambar Plat Nomor Kendaraan custom (Putih / Hitam)!',
  usage: '.platkendaraan B 2026 DXX | 11.30',
  async handler(ctx, fmt) {
    const [plate, exp] = String(ctx.text || 'B 2026 DXX|11.30').split('|').map((s) => (s || '').trim())
    return sendVisualCard(ctx, fmt, {
      w: 880, h: 380, light: true, bg1: '#ffffff', bg2: '#f1f5f9', accent: '#0f172a',
      header: 'REPUBLIK INDONESIA • TNKB CUSTOM',
      badge: exp || '11 • 30',
      title: `    ${plate.toUpperCase()}`,
      titleSize: 78,
      subtitle: `MASA BERLAKU: ${exp || '11 • 30'}`,
      footer: 'KREASI HIBURAN • THE DAXX LIFE STUDIO'
    })
  }
})
