'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')
const { MISI_RAHASIA } = require('../../lib/eksklusif/partydata')

module.exports = makeFeature({
  name: 'misirahasia',
  command: ['misirahasia'],
  subcat: 'party',
  emoji: '🕶️',
  desc: 'Terima misi rahasia kocak lewat PM untuk dijalankan diam-diam di grup!',
  usage: '.misirahasia',
  async handler(ctx) {
    const misi = pick(MISI_RAHASIA)
    await ctx.sock.sendMessage(ctx.sender, {
      text: `🕶️ *MISI RAHASIA THE DAXX LIFE*\n\n🎯 *Tugasmu:*\n${misi}\n\n🤫 Jangan sampai teman-temanmu tahu kamu sedang menjalankan misi ini!`
    })
    return ctx.reply(ctx.isGroup ? '🕶️ Misi rahasia sudah dikirim ke *Chat Pribadi* kamu! Cek sekarang!' : '🕶️ Misi rahasia sudah diberikan di atas. Selamat bertugas agen!')
  }
})
