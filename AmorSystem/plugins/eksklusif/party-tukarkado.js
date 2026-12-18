'use strict'
const { makeFeature, shuffle, senderName } = require('../../lib/eksklusif/core')

const rooms = new Map()

module.exports = makeFeature({
  name: 'tukarkado',
  command: ['tukarkado'],
  subcat: 'party',
  emoji: '🎁',
  desc: 'Secret Santa / Tukar Kado grup otomatis (undi rahasia via Chat Pribadi!)',
  usage: '.tukarkado buat <budget> | ikut | undi | stop',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || '').toLowerCase()
    const room = rooms.get(ctx.from)

    if (act === 'buat') {
      const budget = ctx.args.slice(1).join(' ') || 'Rp25.000 – Rp50.000'
      rooms.set(ctx.from, { budget, list: [{ id: ctx.sender, name: senderName(ctx) }] })
      return ctx.reply(fmt.card({
        icon: '🎁',
        status: 'Secret Santa Dibuka',
        title: 'ACARA TUKAR KADO GRUP',
        rows: [['Budget Kado', budget, '💰'], ['Peserta', '1 orang (min. 3)', '👥']],
        tip: `Daftar dengan ${ctx.prefix}tukarkado ikut • Undi dengan ${ctx.prefix}tukarkado undi`
      }))
    }
    if (!room) throw new Error('Belum ada acara tukar kado! Buat dulu: .tukarkado buat Rp30.000')
    if (act === 'ikut' || act === 'join') {
      if (!room.list.some((p) => p.id === ctx.sender)) room.list.push({ id: ctx.sender, name: senderName(ctx) })
      return ctx.reply(`🎁 *${senderName(ctx)}* terdaftar di Tukar Kado! Total peserta: *${room.list.length}* orang.`)
    }
    if (act === 'undi') {
      if (room.list.length < 3) throw new Error('Minimal 3 peserta untuk mengundi Tukar Kado!')
      const order = shuffle(room.list)
      for (let i = 0; i < order.length; i++) {
        const giver = order[i]
        const receiver = order[(i + 1) % order.length]
        await ctx.sock.sendMessage(giver.id, {
          text: `🎁 *RAHASIA TUKAR KADO (SECRET SANTA)*\n\nKamu kebagian menyiapkan kado untuk:\n🎯 *${receiver.name}* (+${fmt.jidNum(receiver.id)})\n💰 Budget: *${room.budget}*\n\n🤫 Rahasiakan sampai hari tukar kado ya!`
        }).catch(() => {})
      }
      rooms.delete(ctx.from)
      return ctx.reply(`🎉 *UNDIAN TUKAR KADO SELESAI!*\nTarget kado rahasia sudah dikirim ke Chat Pribadi seluruh *${order.length} peserta*!`)
    }
    if (act === 'stop') { rooms.delete(ctx.from); return ctx.reply('🛑 Acara tukar kado dibatalkan.') }
    throw new Error('Gunakan: .tukarkado buat <budget> | ikut | undi | stop')
  }
})
