'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'kartululus',
  command: ['kartululus'],
  subcat: 'studio',
  emoji: '🎓',
  desc: 'Cetak gambar Kartu Ucapan Kelulusan / Wisuda elegan untuk teman!',
  usage: '.kartululus NamaWisudawan|Gelar/Sekolah|Ucapan',
  async handler(ctx, fmt) {
    const [name, deg, msg] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!name) throw new Error('Contoh: .kartululus Budi Santoso, S.Kom|Universitas Indonesia|Selamat atas gelarnya, sukses selalu!')
    return sendVisualCard(ctx, fmt, {
      w: 940, h: 540, bg1: '#0c1222', bg2: '#1e1b4b', accent: '#eab308',
      header: '🎓  HAPPY GRADUATION • CONGRATULATIONS  🎓',
      badge: 'CLASS OF 2026',
      title: name.toUpperCase(),
      subtitle: (deg || 'SELAMAT ATAS KELULUSANNYA!').toUpperCase(),
      body: msg || 'Selamat menempuh babak baru yang penuh kesuksesan, keberkahan, dan pencapaian hebat!',
      rows: [['Ucapan Dari', senderName(ctx)]],
      footer: 'GRADUATION CARD • THE DAXX LIFE STUDIO'
    })
  }
})
