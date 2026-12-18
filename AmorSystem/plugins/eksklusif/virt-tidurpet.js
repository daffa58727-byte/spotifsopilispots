'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, getPet } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'tidurpet',
  command: ['tidurpet'],
  subcat: 'virtual',
  emoji: '😴',
  desc: 'Tidurkan Tamagotchi untuk memulihkan energi penuh 100%!',
  usage: '.tidurpet',
  async handler(ctx) {
    const pet = getPet(ctx.sender)
    if (!pet) throw new Error('Adopsi Tamagotchi dulu: .tamagotchi Mochi')
    pet.energy = 100
    pet.exp += 10
    vStore.flush()
    return ctx.reply(`😴 *${pet.name}* tidur nyenyak dan bangun segar bugar! Energi: *100%*!`)
  }
})
