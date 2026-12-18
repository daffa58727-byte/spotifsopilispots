'use strict'
const { makeFeature, rp, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_uangkas', { groups: {} })

module.exports = makeFeature({
  name: 'uangkas',
  command: ['uangkas'],
  subcat: 'harian',
  emoji: '💰',
  desc: 'Buku Uang Kas Kelas / Grup lengkap (masuk, keluar, daftar yang sudah bayar!)',
  usage: '.uangkas masuk <nominal> <ket> | keluar <nominal> <ket> | laporan',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'laporan').toLowerCase()
    const g = (store.data.groups[ctx.from] ||= { saldo: 0, log: [] })
    if (act === 'masuk' || act === 'keluar') {
      const amt = Number(String(ctx.args[1] || '').replace(/[^0-9]/g, ''))
      const ket = ctx.args.slice(2).join(' ').trim() || (act === 'masuk' ? `Iuran ${senderName(ctx)}` : 'Pengeluaran Kas')
      if (!amt) throw new Error(`Contoh: .uangkas ${act} 10000 Kas minggu ini`)
      g.saldo += act === 'masuk' ? amt : -amt
      g.log.unshift({ type: act, amt, ket, by: senderName(ctx), at: fmt.nowWib() })
      g.log = g.log.slice(0, 20)
      store.flush()
      return ctx.reply(`💰 Kas *${act.toUpperCase()}* ${rp(amt)} (${ket}) tercatat! Saldo kas grup: *${rp(g.saldo)}*.`)
    }
    const recent = g.log.slice(0, 8).map((x) => `${x.type === 'masuk' ? '🟢 +' : '🔴 -'}${rp(x.amt)} — ${x.ket} _(${x.by})_`)
    return ctx.reply(fmt.card({
      icon: '💰',
      title: 'BUKU UANG KAS GRUP',
      rows: [['Saldo Kas Saat Ini', `*${rp(g.saldo)}*`, '🏦']],
      sections: [{ head: 'Transaksi Terbaru', lines: recent.length ? recent : ['_Belum ada catatan kas._'] }],
      tip: 'Catat: .uangkas masuk 5000 Iuran Andi | .uangkas keluar 15000 Spidol'
    }))
  }
})
