'use strict'
const { makeFeature, rp, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_lelang', { groups: {} })

module.exports = makeFeature({
  name: 'tutuplelang',
  command: ['tutuplelang'],
  subcat: 'kompetisi',
  emoji: '🏁',
  desc: 'Ketok palu tutup lelang & umumkan pemenang resmi!',
  usage: '.tutuplelang',
  groupOnly: true,
  async handler(ctx, fmt) {
    const auc = store.data.groups[ctx.from]
    if (!auc) throw new Error('Tidak ada lelang yang sedang berjalan.')
    if (auc.host !== ctx.sender && !ctx.isOwner && !ctx.isAdmin) throw new Error('Hanya pembuat lelang atau admin grup yang bisa menutup lelang!')
    delete store.data.groups[ctx.from]
    store.flush()
    if (!auc.leader) return ctx.reply(`🔨 Lelang *${auc.item}* ditutup tanpa penawar.`)
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({
        icon: '🏁',
        status: 'SOLD! KETOK PALU!',
        title: auc.item.toUpperCase(),
        rows: [['Pemenang Sah', `@${fmt.jidNum(auc.leader)} (${auc.leaderName})`, '🏆'], ['Harga Akhir', `*${rp(auc.bid)}*`, '💰']]
      }),
      mentions: [auc.leader]
    }, { quoted: ctx.msg })
  }
})
