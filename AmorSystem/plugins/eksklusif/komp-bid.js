'use strict'
const { makeFeature, rp, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_lelang', { groups: {} })

module.exports = makeFeature({
  name: 'bid',
  command: ['bid'],
  subcat: 'kompetisi',
  emoji: '💵',
  desc: 'Ajukan penawaran (Bid) lebih tinggi pada lelang grup yang sedang berjalan',
  usage: '.bid <nominal>',
  groupOnly: true,
  async handler(ctx) {
    const auc = store.data.groups[ctx.from]
    if (!auc) throw new Error('Tidak ada lelang aktif di grup ini!')
    const amt = Number(String(ctx.args[0] || '').replace(/[^0-9]/g, ''))
    const minNext = auc.count === 0 ? auc.bid : auc.bid + auc.step
    if (!amt || amt < minNext) throw new Error(`Bid terlalu rendah! Minimal penawaran sekarang: *${rp(minNext)}*`)
    auc.bid = amt
    auc.leader = ctx.sender
    auc.leaderName = senderName(ctx)
    auc.count += 1
    store.flush()
    return ctx.reply(`🔨 *BID DITERIMA!* *${auc.leaderName}* memimpin lelang *${auc.item}* dengan tawaran *${rp(amt)}*! (Bid berikutnya min. ${rp(amt + auc.step)})`)
  }
})
