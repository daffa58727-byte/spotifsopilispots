'use strict'
const { makeFeature, shuffle, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_bracket', { groups: {} })

module.exports = makeFeature({
  name: 'joinbracket',
  command: ['joinbracket'],
  subcat: 'kompetisi',
  emoji: '📝',
  desc: 'Daftarkan tim/namamu ke Turnamen Bracket grup yang sedang dibuka!',
  usage: '.joinbracket [Nama Tim]',
  groupOnly: true,
  async handler(ctx, fmt) {
    const t = store.data.groups[ctx.from]
    if (!t) throw new Error('Belum ada turnamen! Buat dulu: .bracket Turnamen Mabar|4')
    if (t.teams.length >= t.size) throw new Error('Slot turnamen sudah penuh! Cek bagan di .lihatbracket')
    const team = String(ctx.text || senderName(ctx)).trim()
    if (t.teams.includes(team)) throw new Error(`Tim *${team}* sudah terdaftar!`)
    t.teams.push(team)
    let extra = ''
    if (t.teams.length === t.size) {
      const shuf = shuffle(t.teams)
      t.matches = []
      for (let i = 0; i < shuf.length; i += 2) {
        t.matches.push({ id: i / 2 + 1, round: 1, a: shuf[i], b: shuf[i + 1], winner: '' })
      }
      extra = '\n\n🔥 *SLOT PENUH!* Bagan otomatis diundi — cek dengan *.lihatbracket*!'
    }
    store.flush()
    return ctx.reply(`✅ *${team}* terdaftar di *${t.title}* (${t.teams.length}/${t.size})!${extra}`)
  }
})
