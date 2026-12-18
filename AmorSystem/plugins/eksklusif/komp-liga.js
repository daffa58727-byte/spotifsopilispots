'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_liga', { groups: {} })

module.exports = makeFeature({
  name: 'liga',
  command: ['liga'],
  subcat: 'kompetisi',
  emoji: '⚽',
  desc: 'Buat Liga Klasemen Grup (Futsal, FIFA, eFootball, MLBB, dll.)!',
  usage: '.liga <Nama Liga>',
  groupOnly: true,
  async handler(ctx, fmt) {
    const title = String(ctx.text || '').trim()
    if (!title) throw new Error('Contoh: .liga Liga Futsal Minggu Pagi')
    store.data.groups[ctx.from] = { title, teams: {} }
    store.flush()
    return ctx.reply(fmt.card({ icon: '⚽', title: `LIGA DIBUKA: ${title}`, text: 'Daftarkan tim dengan *.daftarliga <NamaTim>*, catat skor dengan *.hasilmatch TimA 2-1 TimB*, cek tabel di *.klasemen*!' }))
  }
})
