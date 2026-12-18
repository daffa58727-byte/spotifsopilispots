'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')

module.exports = makeFeature({
  name: 'pilihkorban',
  command: ['pilihkorban'],
  subcat: 'party',
  emoji: '🎯',
  desc: 'Spin acak 1 anggota grup untuk traktir / presentasi / tantangan!',
  usage: '.pilihkorban [alasan mis. yang traktir es teh]',
  groupOnly: true,
  async handler(ctx, fmt) {
    const md = await ctx.sock.groupMetadata(ctx.from)
    const chosen = pick(md.participants.map((p) => p.id))
    const reason = ctx.text || 'menerima tantangan dari grup!'
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({ icon: '🎯', status: 'Target Terpilih', title: 'RODA TAKDIR GRUP', text: `🎉 Selamat *@${fmt.jidNum(chosen)}*, kamu terpilih untuk: *${reason}*!` }),
      mentions: [chosen]
    }, { quoted: ctx.msg })
  }
})
