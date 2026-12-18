'use strict'
const { makeFeature, pick, shuffle, senderName } = require('../../lib/eksklusif/core')
const { SPYFALL_LOCATIONS } = require('../../lib/eksklusif/partydata')

const rooms = new Map()

module.exports = makeFeature({
  name: 'spyfall',
  command: ['spyfall'],
  subcat: 'party',
  emoji: '🕵️',
  desc: 'Game Spyfall grup — cari siapa Mata-Mata yang tidak tahu lokasi rahasia!',
  usage: '.spyfall buat | gabung | mulai | tuduh @user | stop',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || '').toLowerCase()
    const room = rooms.get(ctx.from)

    if (act === 'buat') {
      rooms.set(ctx.from, { host: ctx.sender, players: [ctx.sender], started: false, spy: null, loc: null })
      return ctx.reply(fmt.card({
        icon: '🕵️',
        status: 'Lobby Spyfall',
        title: 'GAME SPYFALL DIBUKA!',
        text: `Host: *${senderName(ctx)}*\nMinimal 3 pemain untuk mulai!`,
        tip: `Ketik ${ctx.prefix}spyfall gabung lalu ${ctx.prefix}spyfall mulai`
      }))
    }

    if (!room) throw new Error(`Belum ada room Spyfall di grup ini! Buat dulu: ${ctx.prefix}spyfall buat`)

    if (act === 'gabung' || act === 'join') {
      if (room.started) throw new Error('Permainan sudah berjalan!')
      if (!room.players.includes(ctx.sender)) room.players.push(ctx.sender)
      return ctx.reply(`✅ *${senderName(ctx)}* bergabung! Total pemain: *${room.players.length}* (min. 3).`)
    }

    if (act === 'mulai' || act === 'start') {
      if (room.players.length < 3) throw new Error(`Pemain kurang! Baru ada ${room.players.length}/3 pemain.`)
      const loc = pick(SPYFALL_LOCATIONS)
      const spy = pick(room.players)
      const roles = shuffle(loc.roles)
      room.started = true
      room.spy = spy
      room.loc = loc.place

      for (let i = 0; i < room.players.length; i++) {
        const pid = room.players[i]
        const text = pid === spy
          ? `🕵️ *RAHASIA SPYFALL*\n\nKamu adalah *MATA-MATA (SPY)*!\nKamu TIDAK tahu lokasinya. Dengarkan obrolan teman-temanmu dan tebak lokasinya tanpa ketahuan!`
          : `🕵️ *RAHASIA SPYFALL*\n\n📍 Lokasi: *${loc.place}*\n🎭 Peranmu: *${roles[i % roles.length]}*\n\nAjukan pertanyaan pintar di grup untuk menemukan siapa Mata-Matanya!`
        await ctx.sock.sendMessage(pid, { text }).catch(() => {})
      }

      return ctx.reply(fmt.card({
        icon: '🕵️',
        status: 'Permainan Dimulai!',
        title: 'PERAN DIKIRIM KE CHAT PRIBADI',
        text: `Cek chat pribadi masing-masing!\nSaling lempar pertanyaan di grup untuk menemukan 1 Mata-Mata di antara kalian.`,
        rows: [['Jumlah Pemain', `${room.players.length} orang`, '👥']],
        tip: `Jika sudah yakin siapa mata-matanya, ketik ${ctx.prefix}spyfall tuduh @user`
      }))
    }

    if (act === 'tuduh' || act === 'vote') {
      if (!room.started) throw new Error('Game belum dimulai!')
      const target = ctx.msg?.message?.extendedTextMessage?.contextInfo?.mentionedJid?.[0]
      if (!target) throw new Error(`Tag tersangka! Contoh: ${ctx.prefix}spyfall tuduh @user`)
      rooms.delete(ctx.from)
      const win = target === room.spy
      return ctx.sock.sendMessage(ctx.from, {
        text: fmt.card({
          icon: win ? '🎉' : '😈',
          title: win ? 'MATA-MATA TERTANGKAP!' : 'SALAH TUDUH! MATA-MATA MENANG!',
          rows: [
            ['Mata-Mata Asli', `@${fmt.jidNum(room.spy)}`, '🕵️'],
            ['Lokasi Rahasia', room.loc, '📍']
          ]
        }),
        mentions: [room.spy, target]
      }, { quoted: ctx.msg })
    }

    if (act === 'stop') {
      rooms.delete(ctx.from)
      return ctx.reply('🛑 Sesi Spyfall di grup ini dihentikan.')
    }

    throw new Error(`Pilihan: buat | gabung | mulai | tuduh @user | stop`)
  }
})
