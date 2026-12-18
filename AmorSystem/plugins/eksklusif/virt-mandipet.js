'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, getPet } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'mandipet',
  command: ['mandipet'],
  subcat: 'virtual',
  emoji: '🛁',
  desc: 'Mandikan Tamagotchi agar wangi, bersih 100% & selalu sehat!',
  usage: '.mandipet',
  async handler(ctx) {
    const pet = getPet(ctx.sender)
    if (!pet) throw new Error('Adopsi Tamagotchi dulu: .tamagotchi Mochi')
    pet.clean = 100
    pet.mood = Math.min(100, pet.mood + 10)
    pet.exp += 12
    vStore.flush()
    return ctx.reply(`🛁 *${pet.name}* sudah mandi busa dan wangi banget! Kebersihan: *100%* • EXP: *${pet.exp}*`)
  }
})
