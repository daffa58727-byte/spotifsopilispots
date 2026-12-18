'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_liga', { groups: {} })

module.exports = makeFeature({
  name: 'daftarliga',
  command: ['daftarliga'],
  subcat: 'kompetisi',
  emoji: '📋',
  desc: 'Daftarkan tim baru ke Liga Klasemen Grup!',
  usage: '.daftarliga <NamaTim>',
  groupOnly: true,
  async handler(ctx) {
    const lg = store.data.groups[ctx.from]
    if (!lg) throw new Error('Buat liga dulu: .liga Liga Mabar')
    const nm = String(ctx.text || '').trim()
    if (!nm) throw new Error('Contoh: .daftarliga Garuda FC')
    const k = nm.toLowerCase()
    if (lg.teams[k]) throw new Error(`Tim *${nm}* sudah ada di liga!`)
    lg.teams[k] = { name: nm, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }
    store.flush()
    return ctx.reply(`⚽ Tim *${nm}* resmi bergabung ke *${lg.title}*!`)
  }
})
