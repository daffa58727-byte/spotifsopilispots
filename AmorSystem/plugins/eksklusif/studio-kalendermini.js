'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'kalendermini',
  command: ['kalendermini'],
  subcat: 'studio',
  emoji: '📅',
  desc: 'Cetak gambar Kartu Tanggal Spesial / Save The Date untuk acara penting!',
  usage: '.kalendermini Tanggal|Nama Acara|Lokasi',
  async handler(ctx, fmt) {
    const [dt, ev, loc] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!dt || !ev) throw new Error('Contoh: .kalendermini 12 DESEMBER 2026|REUNI AKBAR ANGKATAN|Bandung')
    return sendVisualCard(ctx, fmt, {
      w: 900, h: 520, light: true, bg1: '#ffffff', bg2: '#fef2f2', accent: '#dc2626',
      header: 'SAVE THE DATE • SPECIAL CALENDAR',
      badge: 'REMINDER',
      title: dt.toUpperCase(),
      titleSize: 50,
      subtitle: ev.toUpperCase(),
      rows: [['Lokasi', loc || 'Akan diumumkan di grup'], ['Status', 'TANDAI KALENDER KAMU!']],
      footer: 'EVENT CARD • THE DAXX LIFE STUDIO'
    })
  }
})
