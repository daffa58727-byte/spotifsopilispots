'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_pinjam', { users: {} })

module.exports = makeFeature({
  name: 'pinjambarang',
  command: ['pinjambarang'],
  subcat: 'harian',
  emoji: '🔄',
  desc: 'Catat barang yang dipinjam teman (charger, helm, buku) biar tidak hilang!',
  usage: '.pinjambarang tambah Peminjam|Barang | balik <no> | list',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.users[ctx.sender] ||= [])
    if (act === 'tambah') {
      const [who, item] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      if (!who || !item) throw new Error('Contoh: .pinjambarang tambah Raka|Charger Type-C')
      list.push({ who, item, back: false, at: fmt.nowWib().slice(0, 11) })
      store.flush()
      return ctx.reply(`🔄 Tercatat: *${who}* meminjam *${item}*!`)
    }
    if (act === 'balik') {
      const i = parseInt(ctx.args[1], 10) - 1
      if (isNaN(i) || !list[i]) throw new Error('Nomor tidak valid!')
      list[i].back = true; store.flush()
      return ctx.reply(`✅ *${list[i].item}* sudah dikembalikan oleh *${list[i].who}*!`)
    }
    if (!list.length) return ctx.reply('🔄 Tidak ada catatan barang dipinjam. Tambah: *.pinjambarang tambah Nama|Barang*')
    return ctx.reply(fmt.card({ icon: '🔄', title: 'CATATAN PINJAM BARANG', sections: [{ head: 'Daftar Barang', lines: list.map((x, i) => `${i + 1}. ${x.back ? '✅' : '⏳'} *${x.item}* — ${x.who} (${x.at})`) }] }))
  }
})
