'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')

const chains = new Map()

module.exports = makeFeature({
  name: 'estafetkata',
  command: ['estafetkata'],
  subcat: 'party',
  emoji: '⚡',
  desc: 'Game Estafet 3-Kata — tiap member cuma boleh tambah tepat 3 kata!',
  usage: '.estafetkata <tepat 3 kata> | baca | reset',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || '').toLowerCase()
    if (act === 'reset') { chains.delete(ctx.from); return ctx.reply('🔄 Estafet 3-Kata direset!') }
    if (act === 'baca' || !ctx.text) {
      const arr = chains.get(ctx.from) || []
      if (!arr.length) throw new Error('Belum ada kalimat! Mulai dengan 3 kata: .estafetkata Kucing oren terbang')
      return ctx.reply(fmt.card({ icon: '⚡', title: 'HASIL ESTAFET 3-KATA', text: arr.join(' ') }))
    }
    const words = ctx.text.trim().split(/\s+/)
    if (words.length !== 3) throw new Error(`Harus TEPAT 3 kata! Kamu mengirim ${words.length} kata.`)
    const arr = chains.get(ctx.from) || []
    arr.push(words.join(' '))
    chains.set(ctx.from, arr)
    return ctx.reply(`⚡ Kalimat saat ini (${arr.length} giliran):\n_"${arr.join(' ')}"_`)
  }
})
