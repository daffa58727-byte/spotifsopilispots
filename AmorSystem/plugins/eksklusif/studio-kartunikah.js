'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'kartunikah',
  command: ['kartunikah'],
  subcat: 'studio',
  emoji: '💍',
  desc: 'Cetak gambar Kartu Nikah Virtual kocak untuk pasangan di grup!',
  usage: '.kartunikah NamaSuami|NamaIstri|Tanggal',
  async handler(ctx, fmt) {
    const [p1, p2, dt] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!p1 || !p2) throw new Error('Contoh: .kartunikah Romeo|Juliet|23 November 2026')
    return sendVisualCard(ctx, fmt, {
      w: 900, h: 520, bg1: '#052e16', bg2: '#14532d', accent: '#eab308',
      header: 'KARTU NIKAH VIRTUAL • KUA GRUP WHATSAPP',
      badge: 'SAH!',
      title: `${p1.toUpperCase()}  ♥  ${p2.toUpperCase()}`,
      subtitle: 'SEMOGA SAKINAH, MAWADDAH, WARAHMAH (SECARA VIRTUAL)',
      twoCol: true,
      rows: [
        ['Tanggal Akad', dt || fmt.nowWib().slice(0, 11)],
        ['Mahar', 'Kuota Unlimited & Kasih Sayang'],
        ['Saksi', 'Seluruh Member Grup'],
        ['Status', 'TERCATAT DI DATABASE BOT']
      ],
      footer: 'HIBURAN SEMATA • THE DAXX LIFE STUDIO'
    })
  }
})
