'use strict'
const { makeFeature, pick, getMention } = require('../../lib/eksklusif/core')
const { DEBAT_MOSI } = require('../../lib/eksklusif/partydata')

module.exports = makeFeature({
  name: 'aduargumen',
  command: ['aduargumen'],
  subcat: 'party',
  emoji: '🎤',
  desc: 'Tantang teman 1v1 adu argumen spontan dengan mosi kocak acak!',
  usage: '.aduargumen @lawan',
  groupOnly: true,
  async handler(ctx, fmt) {
    const opp = getMention(ctx)
    if (!opp || opp === ctx.sender) throw new Error('Tag 1 teman untuk diajak duel argumen! Contoh: .aduargumen @teman')
    const mosi = pick(DEBAT_MOSI)
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({
        icon: '🎤',
        status: 'Duel 1v1',
        title: 'ADU ARGUMEN SPONTAN!',
        text: `🔥 *Topik:* "${mosi}"`,
        rows: [
          ['Kubu SETUJU', `@${fmt.jidNum(ctx.sender)}`, '🔵'],
          ['Kubu MENOLAK', `@${fmt.jidNum(opp)}`, '🔴'],
          ['Durasi', '2 Menit — Member lain jadi Juri!', '⏱️']
        ]
      }),
      mentions: [ctx.sender, opp]
    }, { quoted: ctx.msg })
  }
})
