'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')

const seats = new Map()

module.exports = makeFeature({
  name: 'kursipanas',
  command: ['kursipanas'],
  subcat: 'party',
  emoji: '🪑',
  desc: 'Kursi Panas Grup — pilih 1 orang duduk di kursi panas & jawab pertanyaan teman!',
  usage: '.kursipanas [mulai | nilai <1-10>]',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'mulai').toLowerCase()
    if (act === 'mulai') {
      const md = await ctx.sock.groupMetadata(ctx.from)
      const target = pick(md.participants.map((p) => p.id))
      seats.set(ctx.from, { target, scores: [] })
      return ctx.sock.sendMessage(ctx.from, {
        text: fmt.card({
          icon: '🪑',
          status: 'Hot Seat',
          title: 'KURSI PANAS GRUP!',
          text: `🔥 *@${fmt.jidNum(target)}* terpilih duduk di Kursi Panas!\nMember lain silakan lempar 3 pertanyaan jujur lalu beri nilai dengan *.kursipanas nilai 1-10*!`,
        }),
        mentions: [target]
      }, { quoted: ctx.msg })
    }
    const cur = seats.get(ctx.from)
    if (!cur) throw new Error('Belum ada yang duduk di kursi panas! Ketik .kursipanas mulai')
    if (act === 'nilai') {
      const sc = Math.max(1, Math.min(10, parseInt(ctx.args[1], 10)))
      if (isNaN(sc)) throw new Error('Contoh: .kursipanas nilai 9')
      cur.scores.push(sc)
      const avg = (cur.scores.reduce((a, b) => a + b, 0) / cur.scores.length).toFixed(1)
      return ctx.reply(`⭐ Nilai *${sc}/10* masuk! Rata-rata kejujuran saat ini: *${avg}/10* (${cur.scores.length} juri).`)
    }
    throw new Error('Gunakan: .kursipanas mulai atau .kursipanas nilai <1-10>')
  }
})
