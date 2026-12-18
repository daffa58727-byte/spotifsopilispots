'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_saran', { groups: {} })

module.exports = makeFeature({
  name: 'kotaksaran',
  command: ['kotaksaran'],
  subcat: 'sosial',
  emoji: '📥',
  desc: 'Kotak Saran & Aspirasi anonim grup (nama pengirim disembunyikan!)',
  usage: '.kotaksaran kirim <saran> | lihat',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'lihat').toLowerCase()
    const list = (store.data.groups[ctx.from] ||= [])
    if (act === 'kirim') {
      const s = ctx.args.slice(1).join(' ').trim()
      if (!s) throw new Error('Contoh: .kotaksaran kirim Yuk adain mabar tiap malam Minggu!')
      list.push({ s, at: fmt.nowWib().slice(0, 11) })
      store.flush()
      return ctx.reply('📥 Saran anonim kamu berhasil masuk Kotak Saran grup!')
    }
    if (!list.length) return ctx.reply('📥 Kotak saran grup masih kosong. Kirim: *.kotaksaran kirim <saran>*')
    return ctx.reply(fmt.card({ icon: '📥', title: 'KOTAK SARAN ANONIM GRUP', sections: [{ head: `${list.length} Aspirasi`, lines: list.slice(-10).map((x, i) => `${i + 1}. "${x.s}" _(${x.at})_`) }] }))
  }
})
