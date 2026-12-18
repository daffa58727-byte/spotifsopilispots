'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')

const chairs = new Map()

module.exports = makeFeature({
  name: 'rebutkursi',
  command: ['rebutkursi'],
  subcat: 'party',
  emoji: '🪑',
  desc: 'Game Rebut Kursi (Musical Chairs) — siapa cepat ketik, dia dapat kursi!',
  usage: '.rebutkursi [mulai <jumlah_kursi> | duduk]',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'duduk').toLowerCase()
    if (act === 'mulai') {
      const slots = Math.max(1, Math.min(10, parseInt(ctx.args[1] || '3', 10)))
      chairs.set(ctx.from, { slots, seated: [] })
      return ctx.reply(fmt.card({ icon: '🎵', title: 'MUSIK BERHENTI! REBUT KURSI!', text: `🪑 Tersedia *${slots} kursi*! Buruan ketik *.rebutkursi* sekarang!` }))
    }
    const g = chairs.get(ctx.from)
    if (!g) throw new Error('Belum ada sesi Rebut Kursi! Mulai dengan .rebutkursi mulai 3')
    if (g.seated.some((x) => x.id === ctx.sender)) return ctx.reply('🪑 Kamu sudah aman duduk di kursi!')
    g.seated.push({ id: ctx.sender, name: senderName(ctx) })
    const rem = g.slots - g.seated.length
    if (rem <= 0) {
      const list = g.seated.map((x, i) => `${i + 1}. 🪑 *${x.name}*`).join('\n')
      chairs.delete(ctx.from)
      return ctx.reply(fmt.card({ icon: '🏁', title: 'SEMUA KURSI PENUH!', text: `Yang berhasil duduk aman:\n${list}\n\nYang telat = ELIMINASI! 😂` }))
    }
    return ctx.reply(`🪑 *${senderName(ctx)}* berhasil duduk! Sisa *${rem} kursi* lagi!`)
  }
})
