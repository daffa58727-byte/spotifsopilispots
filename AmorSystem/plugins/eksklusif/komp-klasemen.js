'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_liga', { groups: {} })

module.exports = makeFeature({
  name: 'klasemen',
  command: ['klasemen'],
  subcat: 'kompetisi',
  emoji: '📊',
  desc: 'Tampilkan tabel Klasemen Liga Grup lengkap (Main, Menang, SG, Poin)',
  usage: '.klasemen',
  groupOnly: true,
  async handler(ctx, fmt) {
    const lg = store.data.groups[ctx.from]
    if (!lg) throw new Error('Belum ada liga aktif! Buat: .liga NamaLiga')
    const sorted = Object.values(lg.teams).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga))
    if (!sorted.length) return ctx.reply('⚽ Belum ada tim terdaftar. Daftar dengan *.daftarliga <NamaTim>*')
    const lines = sorted.map((t, i) => `${i + 1}. *${t.name}* — ${t.p}M (${t.w}W/${t.d}D/${t.l}L) SG:${t.gf - t.ga >= 0 ? '+' : ''}${t.gf - t.ga} • *${t.pts} Poin*`)
    return ctx.reply(fmt.card({ icon: '📊', title: `KLASEMEN ${lg.title.toUpperCase()}`, sections: [{ head: 'Peringkat Liga', lines }] }))
  }
})
