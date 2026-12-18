'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_tugas', { users: {} })

module.exports = makeFeature({
  name: 'ceklisttugas',
  command: ['ceklisttugas'],
  subcat: 'harian',
  emoji: '📋',
  desc: 'Tracker PR & Tugas Sekolah/Kuliah lengkap deadline & tanda selesai',
  usage: '.ceklisttugas tambah Mapel|Tugas|Deadline | selesai <no> | list',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.users[ctx.sender] ||= [])
    if (act === 'tambah') {
      const [mapel, task, dl] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      if (!mapel || !task) throw new Error('Contoh: .ceklisttugas tambah B.Indonesia|Esai 500 kata|Jumat')
      list.push({ mapel, task, dl: dl || '-', done: false })
      store.flush()
      return ctx.reply(`📋 Tugas *${mapel}* ("${task}") masuk daftar!`)
    }
    if (act === 'selesai') {
      const i = parseInt(ctx.args[1], 10) - 1
      if (isNaN(i) || !list[i]) throw new Error('Nomor tugas tidak valid!')
      list[i].done = true; store.flush()
      return ctx.reply(`✅ Mantap! Tugas *${list[i].mapel} — ${list[i].task}* selesai!`)
    }
    if (!list.length) return ctx.reply('📋 Tidak ada PR/Tugas! Tambah: *.ceklisttugas tambah MTK|Hal 42|Besok*')
    const lines = list.map((t, i) => `${i + 1}. ${t.done ? '✅' : '⬜'} *[${t.mapel}]* ${t.task} _(DL: ${t.dl})_`)
    return ctx.reply(fmt.card({ icon: '📋', title: 'TRACKER PR & TUGAS', sections: [{ head: `${list.filter((x) => !x.done).length} Belum Selesai`, lines }] }))
  }
})
