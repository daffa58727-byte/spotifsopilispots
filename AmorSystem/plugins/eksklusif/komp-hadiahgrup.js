'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_hadiah', { groups: {} })

module.exports = makeFeature({
  name: 'hadiahgrup',
  command: ['hadiahgrup'],
  subcat: 'kompetisi',
  emoji: '🎁',
  desc: 'Kelola daftar hadiah yang bisa ditukar pakai Poin Apresiasi grup!',
  usage: '.hadiahgrup tambah NamaHadiah|BiayaPoin | list',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.groups[ctx.from] ||= [{ name: 'Request Judul / Pin Pesan', cost: 5 }, { name: 'Gelar VIP Grup 7 Hari', cost: 10 }])
    if (act === 'tambah') {
      const [name, cRaw] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      const cost = parseInt(cRaw, 10)
      if (!name || !cost) throw new Error('Contoh: .hadiahgrup tambah Traktir Es Teh|15')
      list.push({ name, cost })
      store.flush()
      return ctx.reply(`🎁 Hadiah *${name}* (${cost} 🌟) ditambahkan ke katalog grup!`)
    }
    const lines = list.map((h, i) => `${i + 1}. 🎁 *${h.name}* — ${h.cost} 🌟`)
    return ctx.reply(fmt.card({ icon: '🎁', title: 'KATALOG HADIAH POIN GRUP', sections: [{ head: 'Tukar dengan .bursakelas <no>', lines }] }))
  }
})
