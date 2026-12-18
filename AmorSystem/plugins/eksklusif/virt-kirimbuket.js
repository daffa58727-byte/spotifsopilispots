'use strict'
const { makeFeature, getMention, senderName } = require('../../lib/eksklusif/core')
const { vStore, FLOWER_CATALOG, getGarden } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'kirimbuket',
  command: ['kirimbuket'],
  subcat: 'virtual',
  emoji: '🌹',
  desc: 'Hadiahkan buket bunga hasil panenmu langsung ke teman di grup!',
  usage: '.kirimbuket @teman [pesan]',
  groupOnly: true,
  async handler(ctx, fmt) {
    const target = getMention(ctx)
    if (!target || target === ctx.sender) throw new Error('Tag teman yang mau dikirimi buket! Contoh: .kirimbuket @teman Semangat terus ya!')
    const g = getGarden(ctx.sender)
    const avail = Object.entries(g.bouquets || {}).find(([, v]) => v > 0)
    if (!avail) throw new Error('Kamu belum punya stok buket! Tanam & panen dulu di .tamanbunga')
    const [flowerKey] = avail
    const info = FLOWER_CATALOG[flowerKey]
    g.bouquets[flowerKey] -= 1
    vStore.flush()
    const msg = ctx.args.filter((a) => !a.startsWith('@')).join(' ').trim() || 'Semoga harimu seindah bunga ini!'
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({ icon: info.emoji, status: 'Hadiah Buket Bunga', title: `BUKET ${info.name.toUpperCase()}`, text: `💐 Untuk *@${fmt.jidNum(target)}* dari *${senderName(ctx)}*:\n_"${msg}"_` }),
      mentions: [target]
    }, { quoted: ctx.msg })
  }
})
