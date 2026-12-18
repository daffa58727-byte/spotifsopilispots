'use strict'
const { makeFeature, rp, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_lelang', { groups: {} })

module.exports = makeFeature({
  name: 'lelang',
  command: ['lelang'],
  subcat: 'kompetisi',
  emoji: '🔨',
  desc: 'Buka sesi Lelang barang / akun / hadiah di grup dengan harga awal!',
  usage: '.lelang NamaBarang|HargaAwal|KelipatanBid',
  groupOnly: true,
  async handler(ctx, fmt) {
    const [item, startRaw, stepRaw] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    const start = Number(String(startRaw || '').replace(/[^0-9]/g, ''))
    const step = Number(String(stepRaw || '5000').replace(/[^0-9]/g, '')) || 5000
    if (!item || !start) throw new Error('Contoh: .lelang Akun ML Mythic|50000|5000')
    store.data.groups[ctx.from] = { item, host: ctx.sender, hostName: senderName(ctx), bid: start, step, leader: null, leaderName: '-', count: 0 }
    store.flush()
    return ctx.reply(fmt.card({
      icon: '🔨',
      status: 'Lelang Dibuka!',
      title: item.toUpperCase(),
      rows: [
        ['Penjual / Host', senderName(ctx), '👤'],
        ['Harga Awal (OB)', rp(start), '💰'],
        ['Min. Kenaikan (INC)', rp(step), '📈']
      ],
      tip: `Ajukan penawaran: ${ctx.prefix}bid <nominal>`
    }))
  }
})
