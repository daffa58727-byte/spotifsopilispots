'use strict'
const { makeFeature, getMention } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'suratkaleng',
  command: ['suratkaleng'],
  subcat: 'sosial',
  emoji: '✉️',
  desc: 'Kirim surat rahasia manis/lucu ke teman grup tanpa menampilkan namamu!',
  usage: '.suratkaleng @target <isi surat>',
  groupOnly: true,
  async handler(ctx, fmt) {
    const target = getMention(ctx)
    const msg = ctx.args.filter((a) => !a.startsWith('@')).join(' ').trim()
    if (!target || !msg) throw new Error('Contoh: .suratkaleng @teman Makasih ya selalu bikin grup rame!')
    await ctx.sock.sendMessage(target, {
      text: fmt.card({ icon: '✉️', status: 'Pengirim Rahasia', title: 'SURAT KALENG UNTUKMU', text: `_"${msg}"_`, tip: 'Dikirim secara anonim dari salah satu teman grupmu!' })
    }).catch(() => {})
    return ctx.reply('✉️ Surat rahasiamu sudah diterbangkan ke Chat Pribadi penerima!')
  }
})
