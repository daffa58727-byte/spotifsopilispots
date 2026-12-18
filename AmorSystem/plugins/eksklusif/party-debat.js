'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')
const { DEBAT_MOSI } = require('../../lib/eksklusif/partydata')

const debates = new Map()

module.exports = makeFeature({
  name: 'debat',
  command: ['debat'],
  subcat: 'party',
  emoji: '⚖️',
  desc: 'Arena Debat Grup — mosi panas acak, kubu Pro vs Kontra & voting pemenang!',
  usage: '.debat [mulai [mosi] | pro | kontra | hasil]',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'mulai').toLowerCase()
    if (act === 'mulai') {
      const mosi = ctx.args.slice(1).join(' ').trim() || pick(DEBAT_MOSI)
      debates.set(ctx.from, { mosi, pro: new Set(), kontra: new Set() })
      return ctx.reply(fmt.card({
        icon: '⚖️',
        status: 'Debat Dibuka',
        title: 'ARENA DEBAT GRUP',
        text: `🔥 *Mosi:* "${mosi}"`,
        tip: 'Pilih kubumu: .debat pro  atau  .debat kontra  • Cek skor: .debat hasil'
      }))
    }
    const d = debates.get(ctx.from)
    if (!d) throw new Error('Belum ada debat aktif! Mulai dengan .debat mulai')
    if (act === 'pro') { d.kontra.delete(ctx.sender); d.pro.add(ctx.sender); return ctx.reply(`🔵 *${ctx.msg.pushName}* masuk kubu *PRO*! (PRO: ${d.pro.size} vs KONTRA: ${d.kontra.size})`) }
    if (act === 'kontra') { d.pro.delete(ctx.sender); d.kontra.add(ctx.sender); return ctx.reply(`🔴 *${ctx.msg.pushName}* masuk kubu *KONTRA*! (PRO: ${d.pro.size} vs KONTRA: ${d.kontra.size})`) }
    const win = d.pro.size > d.kontra.size ? '🔵 KUBU PRO UNGGUL' : d.kontra.size > d.pro.size ? '🔴 KUBU KONTRA UNGGUL' : '🤝 IMBANG!'
    return ctx.reply(fmt.card({ icon: '⚖️', title: 'HASIL DEBAT GRUP', text: `Mosi: _"${d.mosi}"_`, rows: [['Kubu PRO', `${d.pro.size} pendukung`, '🔵'], ['Kubu KONTRA', `${d.kontra.size} pendukung`, '🔴'], ['Status', win, '🏆']] }))
  }
})
