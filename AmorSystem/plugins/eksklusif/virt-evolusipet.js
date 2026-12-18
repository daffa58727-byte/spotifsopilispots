'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')
const { vStore, PET_STAGES, getPet } = require('../../lib/eksklusif/virtual')

module.exports = makeFeature({
  name: 'evolusipet',
  command: ['evolusipet'],
  subcat: 'virtual',
  emoji: '🌟',
  desc: 'Evolusikan Tamagotchi dari Telur ➔ Bayi ➔ Remaja ➔ Dewasa ➔ Naga Legenda!',
  usage: '.evolusipet',
  async handler(ctx, fmt) {
    const pet = getPet(ctx.sender)
    if (!pet) throw new Error('Adopsi Tamagotchi dulu: .tamagotchi Mochi')
    const next = PET_STAGES[pet.stage + 1]
    if (!next) return ctx.reply(`👑 *${pet.name}* sudah mencapai bentuk tertinggi (*Naga Legendaris*)!`)
    if (pet.exp < next.minExp) throw new Error(`EXP belum cukup! Butuh *${next.minExp} XP* untuk evolusi ke *${next.name}* (EXP sekarang: ${pet.exp}).`)
    pet.stage += 1
    vStore.flush()
    return ctx.reply(fmt.card({ icon: next.emoji, status: 'EVOLUSI SUKSES!', title: `${pet.name.toUpperCase()} BEREVOLUSI!`, text: `✨ *${pet.name}* kini berubah menjadi ${next.emoji} *${next.name}*!` }))
  }
})
