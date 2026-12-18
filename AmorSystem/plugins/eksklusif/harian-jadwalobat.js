'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'jadwalobat',
  command: ['jadwalobat'],
  subcat: 'harian',
  emoji: '💊',
  desc: 'Setel pengingat minum obat / vitamin otomatis lewat mention WA',
  usage: '.jadwalobat <menit 1-240> <nama obat/vitamin>',
  async handler(ctx, fmt) {
    const mins = parseInt(ctx.args[0], 10)
    const med = ctx.args.slice(1).join(' ').trim()
    if (!mins || mins < 1 || mins > 240 || !med) throw new Error('Contoh: .jadwalobat 60 Vitamin C 500mg')
    setTimeout(async () => {
      await ctx.sock.sendMessage(ctx.from, {
        text: fmt.card({ icon: '💊', status: 'Waktunya Minum Obat', title: med.toUpperCase(), text: `Halo @${fmt.jidNum(ctx.sender)}, jangan lupa minum *${med}* sekarang ya! Semoga sehat selalu!` }),
        mentions: [ctx.sender]
      }).catch(() => {})
    }, mins * 60 * 1000)
    return ctx.reply(`💊 Pengingat minum *${med}* aktif untuk *${mins} menit* lagi!`)
  }
})
