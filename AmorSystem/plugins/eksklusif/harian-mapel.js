'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_mapel', { chats: {} })

module.exports = makeFeature({
  name: 'mapel',
  command: ['mapel'],
  subcat: 'harian',
  emoji: '📚',
  desc: 'Simpan & cek cepat Jadwal Pelajaran / Kuliah per hari!',
  usage: '.mapel set <hari> <daftar mapel> | .mapel <hari | semua>',
  async handler(ctx, fmt) {
    const bag = (store.data.chats[ctx.from] ||= {})
    const arg0 = String(ctx.args[0] || 'semua').toLowerCase()
    if (arg0 === 'set') {
      const day = String(ctx.args[1] || '').toLowerCase()
      const list = ctx.args.slice(2).join(' ').trim()
      if (!day || !list) throw new Error('Contoh: .mapel set senin Matematika, Bahasa Indonesia, Fisika')
      bag[day] = list
      store.flush()
      return ctx.reply(`📚 Jadwal hari *${day.toUpperCase()}* tersimpan:\n${list}`)
    }
    if (arg0 === 'semua') {
      const entries = Object.entries(bag)
      if (!entries.length) return ctx.reply('📚 Jadwal pelajaran belum diisi. Contoh: *.mapel set senin B.Indo, MTK, Biologi*')
      const lines = entries.map(([d, v]) => `📌 *${d.toUpperCase()}*: ${v}`)
      return ctx.reply(fmt.card({ icon: '📚', title: 'JADWAL PELAJARAN / KULIAH', sections: [{ head: 'Mingguan', lines }] }))
    }
    if (!bag[arg0]) throw new Error(`Jadwal hari "${arg0}" belum diisi! Set dengan: .mapel set ${arg0} <daftar mapel>`)
    return ctx.reply(fmt.card({ icon: '📚', title: `JADWAL HARI ${arg0.toUpperCase()}`, text: bag[arg0] }))
  }
})
