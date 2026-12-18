'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_diary', { users: {} })

module.exports = makeFeature({
  name: 'diary',
  command: ['diary'],
  subcat: 'sosial',
  emoji: '📓',
  desc: 'Buku Diary harian pribadi bertanggal (hanya kamu yang bisa baca!)',
  usage: '.diary tulis <isi hari ini> | baca | hapus <no>',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'baca').toLowerCase()
    const list = (store.data.users[ctx.sender] ||= [])
    if (act === 'tulis') {
      const txt = ctx.args.slice(1).join(' ').trim()
      if (!txt) throw new Error('Contoh: .diary tulis Hari ini akhirnya kelar semua tugas, lega banget!')
      list.push({ txt, at: fmt.nowWib() })
      store.flush()
      return ctx.reply(`📓 Halaman Diary #${list.length} tersimpan!`)
    }
    if (act === 'hapus') {
      const i = parseInt(ctx.args[1], 10) - 1
      if (isNaN(i) || !list[i]) throw new Error('Nomor halaman tidak valid!')
      list.splice(i, 1); store.flush()
      return ctx.reply('🗑️ Halaman diary dihapus.')
    }
    if (!list.length) return ctx.reply('📓 Buku diary kamu masih kosong. Mulai menulis: *.diary tulis Hari ini seru banget!*')
    const lines = list.slice(-5).map((e, i) => `*#${list.length - Math.min(5, list.length) + i + 1}* _(${e.at})_\n┃   ${e.txt}`)
    return ctx.reply(fmt.card({ icon: '📓', title: 'BUKU DIARY PRIBADI', sections: [{ head: '5 Halaman Terbaru', lines }] }))
  }
})
