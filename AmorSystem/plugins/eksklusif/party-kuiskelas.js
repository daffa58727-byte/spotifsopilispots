'use strict'
const { makeFeature, pick, senderName } = require('../../lib/eksklusif/core')
const { KUIS_BANK } = require('../../lib/eksklusif/partydata')

const sessions = new Map()

module.exports = makeFeature({
  name: 'kuiskelas',
  command: ['kuiskelas'],
  subcat: 'party',
  emoji: '🏫',
  desc: 'Kuis cepat rebutan poin se-grup dengan papan skor langsung!',
  usage: '.kuiskelas mulai | jawab <teks> | skor | stop',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'mulai').toLowerCase()
    let st = sessions.get(ctx.from)
    if (act === 'stop') { sessions.delete(ctx.from); return ctx.reply('🛑 Kuis Kelas selesai!') }
    if (act === 'skor' && st) {
      const top = Object.values(st.scores).sort((a, b) => b.pts - a.pts).slice(0, 10)
      const lines = top.length ? top.map((u, i) => `${i + 1}. *${u.name}* — ${u.pts} poin`) : ['Belum ada skor.']
      return ctx.reply(fmt.card({ icon: '🏆', title: 'KLASEMEN KUIS KELAS', sections: [{ head: 'Skor Sementara', lines }] }))
    }
    if (act === 'jawab' && st?.q) {
      const ans = ctx.args.slice(1).join(' ').trim().toLowerCase()
      if (ans && (ans === st.q[1].toLowerCase() || st.q[1].toLowerCase().includes(ans) && ans.length >= 3)) {
        const u = (st.scores[ctx.sender] ||= { name: senderName(ctx), pts: 0 })
        u.pts += 10
        const prevAns = st.q[1]
        st.q = pick(KUIS_BANK)
        return ctx.reply(`🎉 *BENAR!* (+10 poin untuk *${u.name}*, total ${u.pts} poin • Jawaban: ${prevAns})\n\n❓ *Soal Berikutnya:*\n${st.q[0]}`)
      }
      return ctx.reply('❌ Belum benar! Coba lagi!')
    }
    if (!st) st = { scores: {}, q: null }
    st.q = pick(KUIS_BANK)
    sessions.set(ctx.from, st)
    return ctx.reply(fmt.card({ icon: '🏫', title: 'KUIS CEPAT GRUP', text: `❓ ${st.q[0]}`, tip: 'Jawab cepat: .kuiskelas jawab <jawaban> • Skor: .kuiskelas skor' }))
  }
})
