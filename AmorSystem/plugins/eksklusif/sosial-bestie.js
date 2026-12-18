'use strict'
const { makeFeature, getMention, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_bestie', { pairs: {} })

module.exports = makeFeature({
  name: 'bestie',
  command: ['bestie'],
  subcat: 'sosial',
  emoji: '🤝',
  desc: 'Naikkan Level Bestie & status persahabatan bareng sahabatmu di grup!',
  usage: '.bestie @sahabat',
  groupOnly: true,
  async handler(ctx, fmt) {
    const target = getMention(ctx)
    if (!target || target === ctx.sender) throw new Error('Tag sahabatmu! Contoh: .bestie @sahabat')
    const key = [ctx.sender, target].sort().join('|')
    const p = (store.data.pairs[key] ||= { pts: 0 })
    p.pts += 10
    store.flush()
    const lv = Math.floor(p.pts / 30) + 1
    const rank = lv >= 10 ? '👑 Soulmate Abadi' : lv >= 5 ? '💎 Bestie Sejati' : lv >= 2 ? '🔥 Sobat Kental' : '🤝 Teman Akrab'
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({ icon: '🤝', title: 'BESTIE LEVEL TRACKER', rows: [['Pasangan Bestie', `@${fmt.jidNum(ctx.sender)} × @${fmt.jidNum(target)}`, '💖'], ['Level / Poin', `Lv.${lv} (${p.pts} poin • +10)`, '✨'], ['Status', rank, '🏅']] }),
      mentions: [ctx.sender, target]
    }, { quoted: ctx.msg })
  }
})
