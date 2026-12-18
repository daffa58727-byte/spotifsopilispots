'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'sertifikatbestie',
  command: ['sertifikatbestie'],
  subcat: 'studio',
  emoji: '🏅',
  desc: 'Cetak gambar Sertifikat Sahabat Sejati resmi untuk kamu & bestie-mu!',
  usage: '.sertifikatbestie NamaKamu|NamaBestie',
  async handler(ctx, fmt) {
    const [a, b] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!a || !b) throw new Error('Contoh: .sertifikatbestie Andi|Budi')
    return sendVisualCard(ctx, fmt, {
      w: 940, h: 560, bg1: '#140c06', bg2: '#27170b', accent: '#d97706',
      header: 'SERTIFIKAT SAHABAT SEJATI RESMI',
      badge: 'CERTIFIED BESTIE',
      title: `${a.toUpperCase()}  &  ${b.toUpperCase()}`,
      subtitle: 'DIANUGERAHKAN SEBAGAI DUO TERKOMPAK SEPANJANG MASA',
      body: 'Terbukti selalu ada saat senang maupun susah, selalu nyambung saat gibah sehat, dan pantang meninggalkan satu sama lain.',
      rows: [['Disahkan Pada', fmt.nowWib().slice(0, 11)], ['Saksi Resmi', senderName(ctx)]],
      footer: 'OFFICIAL FRIENDSHIP CERTIFICATE • THE DAXX LIFE'
    })
  }
})
