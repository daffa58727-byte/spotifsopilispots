'use strict'
const { makeFeature, randInt, getMention } = require('../../lib/eksklusif/core')

const bombs = new Map()

module.exports = makeFeature({
  name: 'bomwaktu',
  command: ['bomwaktu'],
  subcat: 'party',
  emoji: '💣',
  desc: 'Game Bom Waktu estafet — lempar bom ke teman sebelum meledak di tanganmu!',
  usage: '.bomwaktu mulai | oper @teman',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || '').toLowerCase()
    if (act === 'mulai') {
      if (bombs.has(ctx.from)) return ctx.reply('💣 Masih ada bom aktif di grup ini! Buruan oper!')
      const sec = randInt(20, 45)
      const timer = setTimeout(async () => {
        const b = bombs.get(ctx.from)
        if (!b) return
        bombs.delete(ctx.from)
        await ctx.sock.sendMessage(ctx.from, {
          text: fmt.card({ icon: '💥', status: 'DUAAARR!!', title: 'BOM WAKTU MELEDAK!', text: `💥 Bom meledak di tangan *@${fmt.jidNum(b.holder)}* setelah ${b.passes}x operan! 😂` }),
          mentions: [b.holder]
        }).catch(() => {})
      }, sec * 1000)
      bombs.set(ctx.from, { holder: ctx.sender, passes: 0, timer })
      return ctx.sock.sendMessage(ctx.from, {
        text: `💣 *BOM WAKTU AKTIF!* Sedang dipegang *@${fmt.jidNum(ctx.sender)}*!\nCepat oper ke teman lain dengan *.bomwaktu oper @teman* sebelum meledak!`,
        mentions: [ctx.sender]
      }, { quoted: ctx.msg })
    }
    const b = bombs.get(ctx.from)
    if (!b) throw new Error('Belum ada bom aktif! Mulai dengan .bomwaktu mulai')
    if (act === 'oper') {
      if (b.holder !== ctx.sender) return ctx.reply('❌ Bom sedang tidak ada di tanganmu!')
      const next = getMention(ctx)
      if (!next || next === ctx.sender) throw new Error('Tag teman lain untuk dilempari bom! Contoh: .bomwaktu oper @teman')
      b.holder = next
      b.passes += 1
      return ctx.sock.sendMessage(ctx.from, {
        text: `💣 *WUUSSH!* Bom dilempar ke *@${fmt.jidNum(next)}*! (Operan ke-${b.passes}) Cepat oper lagi!`,
        mentions: [next]
      }, { quoted: ctx.msg })
    }
    throw new Error('Gunakan: .bomwaktu mulai atau .bomwaktu oper @teman')
  }
})
