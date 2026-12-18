'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, getPet } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'berimakan',
  command: ['berimakan'],
  subcat: 'virtual',
  emoji: '🍖',
  desc: 'Beri makan Tamagotchi kesayanganmu untuk naikkan kenyang & EXP!',
  usage: '.berimakan',
  async handler(ctx) {
    const pet = getPet(ctx.sender)
    if (!pet) throw new Error('Kamu belum punya Tamagotchi! Adopsi dulu: .tamagotchi Mochi')
    pet.hunger = Math.min(100, pet.hunger + 25)
    pet.mood = Math.min(100, pet.mood + 8)
    pet.clean = Math.max(0, pet.clean - 5)
    pet.exp += 15
    vStore.flush()
    return ctx.reply(`🍖 *${pet.name}* makan dengan lahap! Kenyang: *${pet.hunger}%* • EXP: *${pet.exp}*`)
  }
})
