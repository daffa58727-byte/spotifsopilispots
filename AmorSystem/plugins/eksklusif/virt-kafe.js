'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { getCafe, getCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'kafe',
  command: ['kafe'],
  subcat: 'virtual',
  emoji: '☕',
  desc: 'Buka & kelola Kafe Kopi virtualmu sendiri (rating, stok minuman & omzet!)',
  usage: '.kafe',
  async handler(ctx, fmt) {
    const c = getCafe(ctx.sender, senderName(ctx))
    const stockLines = Object.entries(c.stock || {}).filter(([, v]) => v > 0).map(([k, v]) => `☕ *${k.toUpperCase()}* — ${v} cup siap saji`)
    return ctx.reply(fmt.card({
      icon: '☕',
      status: `Kafe Level ${c.level}`,
      title: c.name.toUpperCase(),
      rows: [
        ['Saldo Koin', `${getCoins(ctx.sender)} Koin`, '🪙'],
        ['Reputasi / Pelanggan', `⭐ ${c.rep} Rep • ${c.served} dilayani`, '👥'],
        ['Kas Harian Kafe', `${c.dailySales} Koin (.tutupkafe untuk klaim)`, '💰']
      ],
      sections: [{ head: 'Stok Minuman Siap Saji', lines: stockLines.length ? stockLines : ['_Stok kosong! Racik kopi dulu: .racikkopi kopsu_'] }],
      tip: 'Perintah: .racikkopi | .layanipelanggan | .upgradekafe | .menukafe | .tutupkafe'
    }))
  }
})
