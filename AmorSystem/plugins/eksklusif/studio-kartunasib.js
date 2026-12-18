'use strict'
const { makeFeature, pick, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

const CARDS = [
  ['THE CRIMSON SUN', 'Keberuntungan Besar', 'Pintu peluang terbuka lebar hari ini. Percaya diri dan ambil langkah pertamamu!'],
  ['THE SILVER MOON', 'Intuisi Tajam', 'Dengarkan kata hatimu hari ini. Keputusan tenang akan membawamu ke hasil terbaik.'],
  ['THE GOLDEN CROWN', 'Puncak Prestasi', 'Kerja kerasmu mulai terlihat hasilnya. Siapkan diri menerima kabar baik!'],
  ['THE SWIFT WIND', 'Perubahan Positif', 'Sesuatu yang baru dan menyenangkan akan segera datang menghampirimu.'],
  ['THE CRYSTAL STAR', 'Harmoni & Kedamaian', 'Hubungan dengan orang sekitar terasa hangat dan penuh dukungan hari ini.']
]

module.exports = makeFeature({
  name: 'kartunasib',
  command: ['kartunasib'],
  subcat: 'studio',
  emoji: '🔮',
  desc: 'Tarik & cetak gambar Kartu Ramalan Nasib Harian bergambar visual!',
  usage: '.kartunasib',
  async handler(ctx, fmt) {
    const [title, sub, body] = pick(CARDS)
    return sendVisualCard(ctx, fmt, {
      w: 760, h: 620, bg1: '#0c0617', bg2: '#240b36', accent: '#a855f7',
      header: 'MYSTIC FORTUNE CARD • DAILY DRAW',
      badge: 'ARCANA',
      title,
      subtitle: `${sub.toUpperCase()} • UNTUK ${senderName(ctx).toUpperCase()}`,
      body,
      footer: 'HIBURAN HARIAN • THE DAXX LIFE ORACLE'
    })
  }
})
