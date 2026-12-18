'use strict'
const { makeFeature, senderName, randInt } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'kartupelajar',
  command: ['kartupelajar'],
  subcat: 'studio',
  emoji: '🎒',
  desc: 'Cetak gambar Kartu Pelajar / Mahasiswa modern bergaya Crimson!',
  usage: '.kartupelajar Nama|Sekolah/Kampus|Kelas/Jurusan',
  async handler(ctx, fmt) {
    const [name, school, cls] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    return sendVisualCard(ctx, fmt, {
      w: 900, h: 520, bg1: '#0a0812', bg2: '#1d0c14', accent: '#dc2626',
      header: 'KARTU TANDA PELAJAR / MAHASISWA',
      badge: 'AKTIF 2026/2027',
      title: (name || senderName(ctx)).toUpperCase(),
      subtitle: (school || 'SMA / UNIVERSITAS NUSANTARA').toUpperCase(),
      twoCol: true,
      barcode: true,
      rows: [
        ['NIS / NIM', `2026${randInt(10000, 99999)}`],
        ['Kelas / Prodi', cls || 'XII IPA / Informatika'],
        ['Status', 'PELAJAR TELADAN'],
        ['Berlaku Hingga', 'LULUS DENGAN PRESTASI']
      ]
    })
  }
})
