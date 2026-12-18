'use strict'
const { makeFeature, getMention, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_piala', { groups: {} })

module.exports = makeFeature({
  name: 'pialagrup',
  command: ['pialagrup'],
  subcat: 'party',
  emoji: '🏆',
  desc: 'Nominasi & voting gelar kocak grup (Paling Ramai, Paling Kocak, Paling Ghosting)',
  usage: '.pialagrup vote <kategori> @user | hasil',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'hasil').toLowerCase()
    const g = (store.data.groups[ctx.from] ||= {})
    if (act === 'vote') {
      const cat = String(ctx.args[1] || '').toLowerCase()
      const target = getMention(ctx)
      if (!cat || !target) throw new Error('Contoh: .pialagrup vote terkocak @teman')
      g[cat] ||= {}
      g[cat][target] = (g[cat][target] || 0) + 1
      store.flush()
      return ctx.sock.sendMessage(ctx.from, { text: `🏆 Suara masuk untuk *@${fmt.jidNum(target)}* di kategori *${cat.toUpperCase()}* (${g[cat][target]} suara)!`, mentions: [target] }, { quoted: ctx.msg })
    }
    const cats = Object.entries(g)
    if (!cats.length) return ctx.reply('🏆 Belum ada nominasi Piala Grup. Vote sekarang: *.pialagrup vote terkocak @teman*')
    const mentions = []
    const lines = cats.map(([cat, map]) => {
      const [winId, votes] = Object.entries(map).sort((a, b) => b[1] - a[1])[0]
      mentions.push(winId)
      return `🏆 *${cat.toUpperCase()}* › @${fmt.jidNum(winId)} (${votes} suara)`
    })
    return ctx.sock.sendMessage(ctx.from, { text: fmt.card({ icon: '🏆', title: 'PIALA PENGHARGAAN GRUP', sections: [{ head: 'Pemenang Sementara', lines }] }), mentions }, { quoted: ctx.msg })
  }
})
