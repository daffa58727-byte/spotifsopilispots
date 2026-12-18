'use strict'
const crypto = require('crypto')
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'raporsekolah',
  command: ['raporsekolah'],
  subcat: 'studio',
  emoji: '📜',
  desc: 'Cetak gambar Kartu Rapor Kocak lengkap nilai Rebahan, Fast-Respon & Bucin!',
  usage: '.raporsekolah [nama]',
  async handler(ctx, fmt) {
    const name = String(ctx.text || senderName(ctx)).trim()
    const h = crypto.createHash('sha256').update('RAPOR-PNG-' + name.toLowerCase()).digest()
    const sc = (i) => 55 + (h[i] % 45)
    return sendVisualCard(ctx, fmt, {
      w: 920, h: 580, light: true, bg1: '#ffffff', bg2: '#f3f4f6', accent: '#b91c1c',
      header: 'RAPOR HASIL BELAJAR • SEMESTER GENAP',
      badge: 'RESMI',
      title: name.toUpperCase(),
      subtitle: 'STATUS: NAIK KELAS DENGAN PENUH DRAMA',
      twoCol: true,
      rows: [
        ['Ilmu Rebahan', `${sc(0)} / 100 (A+)`,],
        ['Kecepatan Balas Chat', `${sc(1)} / 100`],
        ['Ketahanan Begadang', `${sc(2)} / 100`],
        ['Manajemen Saldo Akhir Bulan', `${sc(3)} / 100`],
        ['Tingkat Kejulidan', `${sc(4)} / 100`],
        ['Kehadiran di Tongkrongan', `${sc(5)} / 100`]
      ],
      footer: 'WALI KELAS: THE DAXX LIFE ACADEMY'
    }, `📜 *Kartu Rapor untuk ${name}!*`)
  }
})
