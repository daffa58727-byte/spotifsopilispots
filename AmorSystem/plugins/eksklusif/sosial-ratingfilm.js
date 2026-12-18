'use strict'
const { makeFeature, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_film', { groups: {} })

module.exports = makeFeature({
  name: 'ratingfilm',
  command: ['ratingfilm'],
  subcat: 'sosial',
  emoji: '🎬',
  desc: 'Katalog review & rating film/anime/drakor bareng komunitas grup (1–10)',
  usage: '.ratingfilm tambah Judul|Skor 1-10|Ulasan | list',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.groups[ctx.from] ||= [])
    if (act === 'tambah') {
      const [title, sc, rev] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      const score = Math.max(1, Math.min(10, Number(sc)))
      if (!title || isNaN(score)) throw new Error('Contoh: .ratingfilm tambah Oppenheimer|9.5|Sinematografi gila keren!')
      list.push({ title, score, rev: rev || '-', by: senderName(ctx) })
      store.flush()
      return ctx.reply(`🎬 Review *${title}* (${score}/10) ditambahkan!`)
    }
    if (!list.length) return ctx.reply('🎬 Belum ada review film! Tambah: *.ratingfilm tambah Interstellar|10|Wajib tonton*')
    const lines = list.slice(-10).reverse().map((x, i) => `${i + 1}. *${x.title}* — ⭐ *${x.score}/10*\n┃   _"${x.rev}"_ (${x.by})`)
    return ctx.reply(fmt.card({ icon: '🎬', title: 'REVIEW FILM & ANIME KOMUNITAS', sections: [{ head: 'Rekomendasi', lines }] }))
  }
})
