'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { vStore, getCafe, getCoins, addCoins } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'upgradekafe',
  command: ['upgradekafe'],
  subcat: 'virtual',
  emoji: '✨',
  desc: 'Upgrade mesin espresso & interior kafemu agar tip pelanggan makin besar!',
  usage: '.upgradekafe',
  async handler(ctx) {
    const c = getCafe(ctx.sender, senderName(ctx))
    const cost = c.level * 400
    if (getCoins(ctx.sender) < cost) throw new Error(`Butuh ${cost} Koin untuk upgrade ke Level ${c.level + 1} (Saldo: ${getCoins(ctx.sender)}).`)
    addCoins(ctx.sender, -cost)
    c.level += 1
    vStore.flush()
    return ctx.reply(`✨ *${c.name}* naik ke *Level ${c.level}*! Mesin espresso baru terpasang — tip pelanggan makin melimpah!`)
  }
})
