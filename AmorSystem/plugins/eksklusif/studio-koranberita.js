'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'koranberita',
  command: ['koranberita'],
  subcat: 'studio',
  emoji: '📰',
  desc: 'Cetak gambar halaman depan Koran Breaking News dengan headline custom!',
  usage: '.koranberita Headline|Isi Berita Singkat',
  async handler(ctx, fmt) {
    const [head, body] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!head) throw new Error('Contoh: .koranberita HEBOH! Anak Kost Menang Undian|Warga sekitar ikut merayakan kemenangan tak terduga hari ini.')
    return sendVisualCard(ctx, fmt, {
      w: 920, h: 560, light: true, bg1: '#f5f1e6', bg2: '#e7dfd0', accent: '#991b1b',
      header: 'HARIAN DAXX TIMES • BREAKING NEWS',
      badge: fmt.nowWib().slice(0, 11),
      title: head.toUpperCase(),
      subtitle: `LAPORAN EKSKLUSIF — REPORTER: ${senderName(ctx).toUpperCase()}`,
      body: body || `Kabar mengejutkan datang hari ini dan langsung menjadi perbincangan hangat di seluruh grup WhatsApp!`,
      footer: 'EDISI KHUSUS • HARGA RP 2.000 • THE DAXX TIMES'
    }, `📰 *BREAKING NEWS:* ${head}`)
  }
})
