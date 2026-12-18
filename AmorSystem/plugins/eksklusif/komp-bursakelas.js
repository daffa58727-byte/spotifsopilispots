'use strict'
const { makeFeature, senderName, createStore } = require('../../lib/eksklusif/core')

const poinStore = createStore('eksklusif_poingrup', { groups: {} })
const hadiahStore = createStore('eksklusif_hadiah', { groups: {} })

module.exports = makeFeature({
  name: 'bursakelas',
  command: ['bursakelas'],
  subcat: 'kompetisi',
  emoji: '🎟️',
  desc: 'Tukarkan Poin Apresiasi grupmu dengan hadiah dari .hadiahgrup!',
  usage: '.bursakelas <nomor_hadiah>',
  groupOnly: true,
  async handler(ctx) {
    const idx = parseInt(ctx.args[0], 10) - 1
    const list = hadiahStore.data.groups[ctx.from] || [{ name: 'Request Judul / Pin Pesan', cost: 5 }, { name: 'Gelar VIP Grup 7 Hari', cost: 10 }]
    if (isNaN(idx) || !list[idx]) throw new Error('Pilih nomor hadiah dari .hadiahgrup! Contoh: .bursakelas 1')
    const item = list[idx]
    const g = (poinStore.data.groups[ctx.from] ||= {})
    const myPts = g[ctx.sender] || 0
    if (myPts < item.cost) throw new Error(`Poinmu belum cukup! Butuh ${item.cost} 🌟 (Poin kamu: ${myPts} 🌟).`)
    g[ctx.sender] = myPts - item.cost
    poinStore.flush()
    return ctx.reply(`🎉 *PENUKARAN SUKSES!*\n*${senderName(ctx)}* menukarkan *${item.cost} 🌟* untuk: 🎁 *${item.name}*!\n_(Sisa poin: ${g[ctx.sender]} 🌟)_`)
  }
})
