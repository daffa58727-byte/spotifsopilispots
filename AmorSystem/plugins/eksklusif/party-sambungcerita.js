'use strict'
const { makeFeature, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_cerita', { chats: {} })

module.exports = makeFeature({
  name: 'sambungcerita',
  command: ['sambungcerita'],
  subcat: 'party',
  emoji: '📖',
  desc: 'Cerita estafet kolaboratif di grup — tiap orang lanjutkan 1 kalimat jadi novel kocak!',
  usage: '.sambungcerita mulai <kalimat awal> | tambah <kalimat> | baca | reset',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'baca').toLowerCase()
    const rest = ctx.args.slice(1).join(' ').trim()
    const cur = store.data.chats[ctx.from]

    if (act === 'mulai') {
      if (!rest) throw new Error('Contoh: .sambungcerita mulai Pada suatu malam hujan deras, pintu kost terbuka sendiri...')
      store.data.chats[ctx.from] = { entries: [{ by: senderName(ctx), text: rest }] }
      store.flush()
      return ctx.reply(`📖 *CERITA ESTAFET DIMULAI!*\n\n_"${rest}"_\n\nLanjutkan dengan: *.sambungcerita tambah <kalimatmu>*`)
    }
    if (act === 'reset') {
      delete store.data.chats[ctx.from]
      store.flush()
      return ctx.reply('🗑️ Cerita estafet grup direset.')
    }
    if (!cur?.entries?.length) throw new Error('Belum ada cerita aktif. Mulai: .sambungcerita mulai <kalimat pembuka>')

    if (act === 'tambah' || act === 'lanjut') {
      if (!rest) throw new Error('Tulis kalimat lanjutannya! Contoh: .sambungcerita tambah Ternyata itu cuma kucing oren bawa sandal.')
      cur.entries.push({ by: senderName(ctx), text: rest.slice(0, 180) })
      store.flush()
      return ctx.reply(`✍️ *${senderName(ctx)}* melanjutkan cerita (Total ${cur.entries.length} kalimat):\n_"${rest}"_\n\nBaca utuhnya: *.sambungcerita baca*`)
    }

    const full = cur.entries.map((e) => e.text).join(' ')
    const authors = [...new Set(cur.entries.map((e) => e.by))].join(', ')
    return ctx.reply(fmt.card({
      icon: '📖',
      title: `NOVEL KOLABORASI GRUP (${cur.entries.length} KALIMAT)`,
      text: full,
      rows: [['Penulis', authors, '✍️']]
    }))
  }
})
