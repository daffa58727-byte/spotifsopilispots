'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')
const { DETEKTIF_CASES } = require('../../lib/eksklusif/partydata')

const cases = new Map()

module.exports = makeFeature({
  name: 'detektif',
  command: ['detektif'],
  subcat: 'party',
  emoji: '🔍',
  desc: 'Pecahkan kasus misteri detektif mini dari bukti TKP & tebak pelakunya!',
  usage: '.detektif [mulai | bukti | tuduh <nama>]',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'mulai').toLowerCase()
    let st = cases.get(ctx.from)
    if (act === 'mulai' || !st) {
      const c = pick(DETEKTIF_CASES)
      st = { c, idx: 0 }
      cases.set(ctx.from, st)
      return ctx.reply(fmt.card({ icon: '🔍', status: 'Kasus Baru', title: c.title, text: c.tkp, tip: 'Cek bukti: .detektif bukti • Tuduh pelaku: .detektif tuduh <nama>' }))
    }
    if (act === 'bukti') {
      const shown = st.c.clues.slice(0, st.idx + 1)
      st.idx = Math.min(st.c.clues.length - 1, st.idx + 1)
      return ctx.reply(fmt.card({ icon: '🔎', title: 'BUKTI INVESTIGASI', sections: [{ head: `${shown.length}/${st.c.clues.length} Bukti`, lines: shown.map((x, i) => `${i + 1}. ${x}`) }] }))
    }
    if (act === 'tuduh') {
      const who = ctx.args.slice(1).join(' ').trim().toLowerCase()
      if (!who) throw new Error('Contoh: .detektif tuduh Ciko')
      if (who === st.c.culprit.toLowerCase()) {
        cases.delete(ctx.from)
        return ctx.reply(fmt.card({ icon: '🎉', status: 'Kasus Terpecahkan!', title: `PELAKU: ${st.c.culprit.toUpperCase()}`, text: st.c.explain }))
      }
      return ctx.reply(`❌ Bukan *${who}*! Periksa lagi bukti dengan *.detektif bukti*.`)
    }
    throw new Error('Gunakan: .detektif mulai | bukti | tuduh <nama>')
  }
})
