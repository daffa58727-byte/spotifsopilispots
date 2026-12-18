'use strict'
const { makeFeature, bar } = require('../../lib/eksklusif/core')
const { vStore, PET_STAGES, getPet } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'tamagotchi',
  command: ['tamagotchi'],
  subcat: 'virtual',
  emoji: '🐣',
  desc: 'Adopsi & rawat Tamagotchi virtualmu (lapar, mood, bersih, energi & evolusi!)',
  usage: '.tamagotchi [nama_pet_baru]',
  async handler(ctx, fmt) {
    let pet = getPet(ctx.sender)
    if (!pet) {
      const name = String(ctx.text || 'Mochi').trim().slice(0, 20)
      pet = { name, stage: 0, exp: 0, hunger: 85, mood: 85, clean: 90, energy: 90 }
      vStore.data.pets[ctx.sender] = pet
      vStore.flush()
      return ctx.reply(`🥚 Selamat! Kamu mengadopsi Tamagotchi bernama *${name}*!\nRawat dengan: *.berimakan*, *.mainpet*, *.mandipet*, *.tidurpet*, lalu *.evolusipet*!`)
    }
    const st = PET_STAGES[pet.stage] || PET_STAGES[0]
    const next = PET_STAGES[pet.stage + 1]
    return ctx.reply(fmt.card({
      icon: st.emoji,
      status: `Tahap ${pet.stage + 1}/5`,
      title: `${pet.name.toUpperCase()} (${st.name})`,
      rows: [
        ['Kenyang', `[${bar(pet.hunger)}] ${pet.hunger}%`, '🍖'],
        ['Bahagia', `[${bar(pet.mood)}] ${pet.mood}%`, '💖'],
        ['Kebersihan', `[${bar(pet.clean)}] ${pet.clean}%`, '🛁'],
        ['Energi', `[${bar(pet.energy)}] ${pet.energy}%`, '⚡'],
        ['EXP Evolusi', next ? `${pet.exp} / ${next.minExp} XP` : 'MAX LEGEND! 👑', '✨']
      ],
      tip: 'Rawat: .berimakan | .mainpet | .mandipet | .tidurpet | .evolusipet'
    }))
  }
})
