'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_bracket', { groups: {} })

module.exports = makeFeature({
  name: 'bracket',
  command: ['bracket'],
  subcat: 'kompetisi',
  emoji: '🏆',
  desc: 'Buat Turnamen Sistem Gugur (4 atau 8 tim) langsung di grup!',
  usage: '.bracket <Nama Turnamen> | <4 atau 8>',
  groupOnly: true,
  async handler(ctx, fmt) {
    const [title, sizeRaw] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!title) throw new Error('Contoh: .bracket Turnamen MLBB Kelas|4')
    const size = Number(sizeRaw) === 8 ? 8 : 4
    store.data.groups[ctx.from] = { title, size, teams: [], matches: [], champion: '' }
    store.flush()
    return ctx.reply(fmt.card({
      icon: '🏆',
      status: `Turnamen ${size} Tim`,
      title,
      text: `Pendaftaran dibuka! Tim/pemain silakan daftar dengan *.joinbracket <NamaTim>* (Slot: 0/${size}).`
    }))
  }
})
