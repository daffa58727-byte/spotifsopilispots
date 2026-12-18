'use strict'
const { makeFeature, pick, senderName, createStore } = require('../../lib/eksklusif/core')
const { TANTANGAN_GRUP } = require('../../lib/eksklusif/partydata')

const store = createStore('eksklusif_tantangan', { chats: {} })

module.exports = makeFeature({
  name: 'tantangangrup',
  command: ['tantangangrup'],
  subcat: 'party',
  emoji: '🔥',
  desc: 'Tantangan seru harian satu grup dengan daftar member yang sudah ikutan!',
  usage: '.tantangangrup [baru | selesai]',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || '').toLowerCase()
    if (act === 'baru' || !store.data.chats[ctx.from]) {
      store.data.chats[ctx.from] = { task: pick(TANTANGAN_GRUP), done: [] }
      store.flush()
    }
    const cur = store.data.chats[ctx.from]
    if (act === 'selesai') {
      const nm = senderName(ctx)
      if (!cur.done.includes(nm)) { cur.done.push(nm); store.flush() }
      return ctx.reply(`✅ *${nm}* menyelesaikan tantangan grup! (${cur.done.length} peserta)`)
    }
    return ctx.reply(fmt.card({
      icon: '🔥',
      title: 'TANTANGAN GRUP HARI INI',
      text: cur.task,
      rows: [['Sudah Selesai', cur.done.length ? cur.done.join(', ') : '_Belum ada_', '🏅']],
      tip: 'Sudah kerjakan? Ketik .tantangangrup selesai • Ganti tantangan: .tantangangrup baru'
    }))
  }
})
