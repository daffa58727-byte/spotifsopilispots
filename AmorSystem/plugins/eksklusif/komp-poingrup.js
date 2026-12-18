'use strict'
const { makeFeature, getMention, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_poingrup', { groups: {} })

module.exports = makeFeature({
  name: 'poingrup',
  command: ['poingrup'],
  subcat: 'kompetisi',
  emoji: '🌟',
  desc: 'Kasih poin apresiasi (bintang) ke teman yang membantu & lihat top member!',
  usage: '.poingrup kasih @teman | top',
  groupOnly: true,
  async handler(ctx, fmt) {
    const g = (store.data.groups[ctx.from] ||= {})
    if (String(ctx.args[0] || '').toLowerCase() === 'kasih') {
      const target = getMention(ctx)
      if (!target || target === ctx.sender) throw new Error('Tag teman yang ingin diberi poin apresiasi! Contoh: .poingrup kasih @teman')
      g[target] = (g[target] || 0) + 1
      store.flush()
      return ctx.sock.sendMessage(ctx.from, { text: `🌟 *${senderName(ctx)}* memberi +1 Poin Apresiasi untuk *@${fmt.jidNum(target)}*! (Total: *${g[target]} 🌟*)`, mentions: [target] }, { quoted: ctx.msg })
    }
    const top = Object.entries(g).sort((a, b) => b[1] - a[1]).slice(0, 10)
    if (!top.length) return ctx.reply('🌟 Belum ada poin apresiasi di grup ini! Kasih poin: *.poingrup kasih @teman*')
    const mentions = top.map(([id]) => id)
    const lines = top.map(([id, pts], i) => `${i + 1}. @${fmt.jidNum(id)} — *${pts} 🌟*`)
    return ctx.sock.sendMessage(ctx.from, { text: fmt.card({ icon: '🌟', title: 'PAPAN APRESIASI GRUP', sections: [{ head: 'Member Paling Berjasa', lines }] }), mentions }, { quoted: ctx.msg })
  }
})
