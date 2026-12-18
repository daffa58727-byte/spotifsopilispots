'use strict'
const { makeFeature, getMention, senderName } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'salamkangen',
  command: ['salamkangen'],
  subcat: 'sosial',
  emoji: '🌸',
  desc: 'Kirim kartu ucapan salam kangen / sapaan manis buat teman yang lama menghilang',
  usage: '.salamkangen @teman [pesan tambahan]',
  groupOnly: true,
  async handler(ctx, fmt) {
    const target = getMention(ctx)
    if (!target) throw new Error('Tag teman yang lama nggak muncul! Contoh: .salamkangen @teman Kapan ngopi bareng lagi?')
    const extra = ctx.args.filter((a) => !a.startsWith('@')).join(' ').trim() || 'Udah lama nggak nongol di grup nih, semoga sehat & lancar selalu ya!'
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({ icon: '🌸', status: 'Warm Greeting', title: 'SALAM KANGEN DARI GRUP', text: `Hai *@${fmt.jidNum(target)}*!\n_${extra}_\n\n— Dari *${senderName(ctx)}* 💐` }),
      mentions: [target]
    }, { quoted: ctx.msg })
  }
})
