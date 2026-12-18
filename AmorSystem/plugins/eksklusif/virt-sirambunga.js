'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, getGarden } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'sirambunga',
  command: ['sirambunga'],
  subcat: 'virtual',
  emoji: '🚿',
  desc: 'Siram semua pot bunga di tamanmu agar tumbuh & mekar sempurna!',
  usage: '.sirambunga',
  async handler(ctx) {
    const g = getGarden(ctx.sender)
    if (!g.plots.length) throw new Error('Belum ada bunga ditanam! Tanam dulu: .tanambunga mawar')
    let ready = 0
    for (const p of g.plots) {
      p.growth = Math.min(100, p.growth + 40)
      if (p.growth >= 100) ready++
    }
    vStore.flush()
    return ctx.reply(`🚿 Semua bunga disiram segar! *${ready}/${g.plots.length}* pot sudah mekar 100% dan siap dipanen dengan *.panenbunga*!`)
  }
})
