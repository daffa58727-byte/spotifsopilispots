'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, getPet } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'mainpet',
  command: ['mainpet'],
  subcat: 'virtual',
  emoji: '🎾',
  desc: 'Ajak main Tamagotchi untuk meningkatkan kebahagiaan & EXP evolusi!',
  usage: '.mainpet',
  async handler(ctx) {
    const pet = getPet(ctx.sender)
    if (!pet) throw new Error('Adopsi Tamagotchi dulu: .tamagotchi Mochi')
    if (pet.energy < 15) throw new Error(`*${pet.name}* kelelahan! Tidurkan dulu dengan .tidurpet`)
    pet.mood = Math.min(100, pet.mood + 25)
    pet.energy = Math.max(0, pet.energy - 15)
    pet.hunger = Math.max(0, pet.hunger - 10)
    pet.exp += 22
    vStore.flush()
    return ctx.reply(`🎾 *${pet.name}* senang banget diajak main! Mood: *${pet.mood}%* • Energi: *${pet.energy}%* • EXP: *${pet.exp}*`)
  }
})
