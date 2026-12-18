'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_belanja', { chats: {} })

module.exports = makeFeature({
  name: 'daftarbelanja',
  command: ['daftarbelanja'],
  subcat: 'harian',
  emoji: '🛒',
  desc: 'Checklist daftar belanja bareng/pribadi (tambah, coret sudah beli, hapus)',
  usage: '.daftarbelanja tambah <item> | beli <no> | reset | list',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.chats[ctx.from] ||= [])
    if (act === 'tambah') {
      const item = ctx.args.slice(1).join(' ').trim()
      if (!item) throw new Error('Contoh: .daftarbelanja tambah Telur 1kg')
      list.push({ item, done: false })
      store.flush()
      return ctx.reply(`🛒 *${item}* ditambahkan ke daftar belanja!`)
    }
    if (act === 'beli') {
      const i = parseInt(ctx.args[1], 10) - 1
      if (isNaN(i) || !list[i]) throw new Error('Nomor tidak valid!')
      list[i].done = !list[i].done
      store.flush()
      return ctx.reply(`${list[i].done ? '✅' : '⬜'} *${list[i].item}* diperbarui!`)
    }
    if (act === 'reset') { store.data.chats[ctx.from] = []; store.flush(); return ctx.reply('🧹 Daftar belanja dikosongkan!') }
    if (!list.length) return ctx.reply('🛒 Daftar belanja kosong. Tambah: *.daftarbelanja tambah Beras 5kg*')
    return ctx.reply(fmt.card({ icon: '🛒', title: 'DAFTAR BELANJA', sections: [{ head: `${list.length} Item`, lines: list.map((x, i) => `${i + 1}. ${x.done ? '✅ ~' + x.item + '~' : '⬜ ' + x.item}`) }] }))
  }
})
