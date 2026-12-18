'use strict'
const { makeFeature, getMention, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_julukan', { users: {} })

module.exports = makeFeature({
  name: 'julukan',
  command: ['julukan'],
  subcat: 'sosial',
  emoji: '🏷️',
  desc: 'Kasih & kumpulkan julukan kocak / nickname untuk teman-teman di grup',
  usage: '.julukan kasih @user <julukan> | lihat [@user]',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'lihat').toLowerCase()
    const target = getMention(ctx) || ctx.sender
    if (act === 'kasih') {
      const nick = ctx.args.slice(1).filter((a) => !a.startsWith('@')).join(' ').trim()
      if (!nick) throw new Error('Contoh: .julukan kasih @teman Si Raja Begadang')
      const arr = (store.data.users[target] ||= [])
      if (!arr.includes(nick)) arr.push(nick)
      store.flush()
      return ctx.sock.sendMessage(ctx.from, { text: `🏷️ Julukan *"${nick}"* resmi disematkan ke @${fmt.jidNum(target)}!`, mentions: [target] }, { quoted: ctx.msg })
    }
    const arr = store.data.users[target] || []
    if (!arr.length) return ctx.reply('🏷️ Belum ada julukan! Beri julukan: *.julukan kasih @teman Raja Mabar*')
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({ icon: '🏷️', title: `KOLEKSI JULUKAN @${fmt.jidNum(target)}`, sections: [{ head: `${arr.length} Julukan`, lines: arr.map((n, i) => `${i + 1}. *${n}*`) }] }),
      mentions: [target]
    }, { quoted: ctx.msg })
  }
})
