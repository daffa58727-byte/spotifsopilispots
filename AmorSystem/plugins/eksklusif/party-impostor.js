'use strict'
const { makeFeature, pick, senderName } = require('../../lib/eksklusif/core')
const { IMPOSTOR_PAIRS } = require('../../lib/eksklusif/partydata')

const rooms = new Map()

module.exports = makeFeature({
  name: 'impostor',
  command: ['impostor'],
  subcat: 'party',
  emoji: '🎭',
  desc: 'Game Impostor Kata Rahasia — 1 orang dapat kata berbeda via PM, temukan dia!',
  usage: '.impostor buat | gabung | mulai | buka',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || '').toLowerCase()
    const room = rooms.get(ctx.from)
    if (act === 'buat') {
      rooms.set(ctx.from, { players: [ctx.sender], started: false })
      return ctx.reply('🎭 *LOBBY IMPOSTOR KATA DIBUKA!* Ketik *.impostor gabung* (min. 3 orang), lalu *.impostor mulai*!')
    }
    if (!room) throw new Error('Buat room dulu: .impostor buat')
    if (act === 'gabung') {
      if (!room.players.includes(ctx.sender)) room.players.push(ctx.sender)
      return ctx.reply(`🎭 *${senderName(ctx)}* masuk lobby! (${room.players.length} pemain)`)
    }
    if (act === 'mulai') {
      if (room.players.length < 3) throw new Error('Minimal 3 pemain!')
      const [wNormal, wImp] = pick(IMPOSTOR_PAIRS)
      const imp = pick(room.players)
      room.started = true; room.imp = imp; room.words = [wNormal, wImp]
      for (const pid of room.players) {
        const w = pid === imp ? wImp : wNormal
        await ctx.sock.sendMessage(pid, { text: `🎭 *KATA RAHASIA IMPOSTOR*\n\nKata kamu adalah: *${w}*\nDeskripsikan kata ini di grup tanpa menyebut katanya secara langsung!` }).catch(() => {})
      }
      return ctx.reply(`🎭 *GAME DIMULAI!* Kata rahasia sudah masuk ke PM ${room.players.length} pemain. Mulai deskripsikan katamu lalu tebak siapa Impostornya! Ketik *.impostor buka* untuk membuka jawaban.`)
    }
    if (act === 'buka') {
      if (!room.started) throw new Error('Game belum dimulai.')
      const imp = room.imp, [wn, wi] = room.words
      rooms.delete(ctx.from)
      return ctx.sock.sendMessage(ctx.from, {
        text: fmt.card({ icon: '🎭', title: 'PENGUNGKAPAN IMPOSTOR!', rows: [['Impostor', `@${fmt.jidNum(imp)}`, '😈'], ['Kata Warga', wn, '👥'], ['Kata Impostor', wi, '🤫']] }),
        mentions: [imp]
      }, { quoted: ctx.msg })
    }
    throw new Error('Gunakan: .impostor buat | gabung | mulai | buka')
  }
})
