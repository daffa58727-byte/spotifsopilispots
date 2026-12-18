'use strict'
const { makeFeature, bar } = require('../../lib/eksklusif/core')
const { getAquarium, getCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'akuarium',
  command: ['akuarium'],
  subcat: 'virtual',
  emoji: '🐠',
  desc: 'Lihat akuarium ikan hias virtualmu, kejernihan air & daftar koleksi ikan!',
  usage: '.akuarium',
  async handler(ctx, fmt) {
    const aq = getAquarium(ctx.sender)
    const coins = getCoins(ctx.sender)
    const lines = aq.fish.length
      ? aq.fish.map((f, i) => `${i + 1}. ${f.emoji} *${f.name}* — Ukuran ${f.size}cm • Nilai ${f.value} Koin`)
      : ['_Akuarium masih kosong! Beli ikan dulu dengan .beliikan_']
    return ctx.reply(fmt.card({
      icon: '🐠',
      status: 'Akuarium Virtual',
      title: `AKUARIUM ${ctx.msg.pushName || 'KAMU'}`,
      rows: [
        ['Koin Virtual', `${coins} Koin`, '🪙'],
        ['Kejernihan Air', `[${bar(aq.water)}] ${aq.water}%`, '💧'],
        ['Jumlah Ikan', `${aq.fish.length} / 10 ekor`, '🐟']
      ],
      sections: [{ head: 'Ikan di Akuarium', lines }],
      tip: 'Perintah: .beliikan | .kasihmakanikan | .bersihakuarium | .jualikan | .lombaikan'
    }))
  }
})
