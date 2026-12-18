'use strict'
const { makeFeature, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_tempat', { groups: {} })

module.exports = makeFeature({
  name: 'reviewtempat',
  command: ['reviewtempat'],
  subcat: 'sosial',
  emoji: '📍',
  desc: 'Daftar rekomendasi & review kafe / tempat nongkrong / kuliner dari grup',
  usage: '.reviewtempat tambah NamaTempat|Skor 1-5|Catatan | list',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.groups[ctx.from] ||= [])
    if (act === 'tambah') {
      const [place, sc, note] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      const stars = Math.max(1, Math.min(5, parseInt(sc, 10) || 5))
      if (!place) throw new Error('Contoh: .reviewtempat tambah Kopi Tuku|5|Kopi susunya juara, wifi kenceng!')
      list.push({ place, stars, note: note || '-', by: senderName(ctx) })
      store.flush()
      return ctx.reply(`📍 Rekomendasi *${place}* (${'⭐'.repeat(stars)}) disimpan!`)
    }
    if (!list.length) return ctx.reply('📍 Belum ada review tempat nongkrong! Tambah: *.reviewtempat tambah NamaKafe|5|Enak buat nugas*')
    const lines = list.slice(-10).reverse().map((x, i) => `${i + 1}. *${x.place}* ${'⭐'.repeat(x.stars)}\n┃   _${x.note}_ (by ${x.by})`)
    return ctx.reply(fmt.card({ icon: '📍', title: 'REKOMENDASI TEMPAT NONGKRONG', sections: [{ head: 'Spot Pilihan', lines }] }))
  }
})
