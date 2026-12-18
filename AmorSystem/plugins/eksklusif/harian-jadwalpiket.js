'use strict'
const { makeFeature, shuffle, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_piket', { groups: {} })
const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

module.exports = makeFeature({
  name: 'jadwalpiket',
  command: ['jadwalpiket'],
  subcat: 'harian',
  emoji: '🧹',
  desc: 'Generator & penyimpan Jadwal Piket Kelas/Kost otomatis (Senin–Sabtu)',
  usage: '.jadwalpiket buat nama1, nama2, ... | lihat',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'lihat').toLowerCase()
    if (act === 'buat') {
      const names = shuffle(ctx.args.slice(1).join(' ').split(/[,\n]+/).map((s) => s.trim()).filter(Boolean))
      if (names.length < 3) throw new Error('Masukkan minimal 3 nama! Contoh: .jadwalpiket buat Andi, Budi, Cici, Dika, Eko, Fani')
      const sched = {}
      DAYS.forEach((d) => { sched[d] = [] })
      names.forEach((nm, i) => sched[DAYS[i % DAYS.length]].push(nm))
      store.data.groups[ctx.from] = sched
      store.flush()
    }
    const sched = store.data.groups[ctx.from]
    if (!sched) throw new Error('Belum ada jadwal piket! Buat otomatis: .jadwalpiket buat Nama1, Nama2, Nama3, ...')
    const lines = DAYS.filter((d) => sched[d]?.length).map((d) => `📌 *${d}* › ${sched[d].join(', ')}`)
    return ctx.reply(fmt.card({ icon: '🧹', title: 'JADWAL PIKET GRUP / KELAS', sections: [{ head: 'Pembagian Harian', lines }] }))
  }
})
