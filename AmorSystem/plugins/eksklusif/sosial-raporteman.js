'use strict'
const crypto = require('crypto')
const { makeFeature, getMention, bar } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'raporteman',
  command: ['raporteman'],
  subcat: 'sosial',
  emoji: '📋',
  desc: 'Cek Rapor Sifat teman di grup (Kocak, Ramah, Fast-Respon, Sabar, Sultan)',
  usage: '.raporteman [@teman]',
  async handler(ctx, fmt) {
    const target = getMention(ctx) || ctx.sender
    const h = crypto.createHash('sha256').update('RAPOR-' + target).digest()
    const s = (i) => 45 + (h[i] % 56)
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({
        icon: '📋',
        title: `RAPOR SIFAT @${fmt.jidNum(target)}`,
        rows: [
          ['Tingkat Kocak', `[${bar(s(0))}] ${s(0)}%`, '😂'],
          ['Keramahan', `[${bar(s(1))}] ${s(1)}%`, '😊'],
          ['Fast-Respon', `[${bar(s(2))}] ${s(2)}%`, '⚡'],
          ['Kesabaran', `[${bar(s(3))}] ${s(3)}%`, '🧘'],
          ['Aura Sultan', `[${bar(s(4))}] ${s(4)}%`, '👑']
        ]
      }),
      mentions: [target]
    }, { quoted: ctx.msg })
  }
})
