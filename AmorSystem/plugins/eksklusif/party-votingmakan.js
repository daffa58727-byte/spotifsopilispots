'use strict'
const { makeFeature, pick, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_votemakan', { chats: {} })

module.exports = makeFeature({
  name: 'votingmakan',
  command: ['votingmakan'],
  subcat: 'party',
  emoji: '🍜',
  desc: 'Bingung makan bareng apa? Usulkan menu, voting bareng & putuskan otomatis!',
  usage: '.votingmakan usul <menu> | pilih <no> | hasil | reset',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'hasil').toLowerCase()
    const g = (store.data.chats[ctx.from] ||= { items: [], votes: {} })
    if (act === 'reset') { store.data.chats[ctx.from] = { items: [], votes: {} }; store.flush(); return ctx.reply('🔄 Voting makan direset!') }
    if (act === 'usul') {
      const m = ctx.args.slice(1).join(' ').trim()
      if (!m) throw new Error('Contoh: .votingmakan usul Ayam Geprek')
      g.items.push(m)
      store.flush()
      return ctx.reply(`🍜 *${m}* masuk daftar pilihan (#${g.items.length})! Vote dengan *.votingmakan pilih ${g.items.length}*`)
    }
    if (act === 'pilih') {
      const idx = parseInt(ctx.args[1], 10) - 1
      if (isNaN(idx) || !g.items[idx]) throw new Error('Nomor pilihan tidak valid!')
      g.votes[ctx.sender] = idx
      store.flush()
      return ctx.reply(`✅ Suara kamu masuk untuk *${g.items[idx]}*!`)
    }
    if (!g.items.length) return ctx.reply('🍜 Belum ada usulan menu! Tambah dengan *.votingmakan usul Bakso*')
    const counts = g.items.map((_, i) => Object.values(g.votes).filter((v) => v === i).length)
    const maxV = Math.max(...counts)
    const leaders = g.items.filter((_, i) => counts[i] === maxV)
    const winner = leaders.length > 1 ? `${pick(leaders)} (Tie-break Spin!)` : leaders[0]
    const lines = g.items.map((it, i) => `${i + 1}. *${it}* — ${counts[i]} suara`)
    return ctx.reply(fmt.card({ icon: '🍜', title: 'VOTING MAKAN BARENG', sections: [{ head: 'Pilihan Menu', lines }], rows: [['Pemenang Saat Ini', `🏆 *${winner}*`, '🍽️']] }))
  }
})
