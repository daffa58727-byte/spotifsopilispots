'use strict'
const { makeFeature, senderName, randInt } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'tiketkonser',
  command: ['tiketkonser'],
  subcat: 'studio',
  emoji: '🎫',
  desc: 'Cetak gambar Tiket Konser VIP lengkap artis, kursi, gate & barcode!',
  usage: '.tiketkonser Artis|NamaPenonton|Kota',
  async handler(ctx, fmt) {
    const [artist, viewer, city] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!artist) throw new Error('Contoh: .tiketkonser Tulus World Tour|Daxx|Jakarta GBK')
    return sendVisualCard(ctx, fmt, {
      w: 940, h: 480, bg1: '#0c0612', bg2: '#230b1c', accent: '#db2777',
      header: 'VIP CONCERT PASS • ADMIT ONE',
      badge: 'FRONT ROW',
      title: artist.toUpperCase(),
      subtitle: `LIVE IN ${(city || 'JAKARTA STADIUM').toUpperCase()}`,
      twoCol: true,
      barcode: true,
      rows: [
        ['Pemegang Tiket', viewer || senderName(ctx)],
        ['Gate / Zona', `GATE ${['A','B','C'][randInt(0,2)]} • VVIP`],
        ['Nomor Kursi', `ROW 01 - SEAT ${randInt(1, 30)}`],
        ['Kode Tiket', `DX-${randInt(100000, 999999)}`]
      ],
      footer: 'OFFICIAL E-TICKET • SCAN AT ENTRANCE'
    })
  }
})
