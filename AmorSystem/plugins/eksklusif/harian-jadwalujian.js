'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_ujian', { chats: {} })

module.exports = makeFeature({
  name: 'jadwalujian',
  command: ['jadwalujian'],
  subcat: 'harian',
  emoji: '📝',
  desc: 'Simpan jadwal ujian/UTS/UAS lengkap hitung mundur hari otomatis',
  usage: '.jadwalujian tambah Mapel|YYYY-MM-DD | list | hapus <no>',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.chats[ctx.from] ||= [])
    if (act === 'tambah') {
      const [mapel, date] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      const ts = new Date(`${date}T07:00:00+07:00`).getTime()
      if (!mapel || isNaN(ts)) throw new Error('Contoh: .jadwalujian tambah Bahasa Indonesia|2026-12-08')
      list.push({ mapel, date, ts })
      store.flush()
      return ctx.reply(`📝 Jadwal ujian *${mapel}* (${date}) disimpan!`)
    }
    if (act === 'hapus') {
      const i = parseInt(ctx.args[1], 10) - 1
      if (isNaN(i) || !list[i]) throw new Error('Nomor tidak valid!')
      const [rem] = list.splice(i, 1); store.flush()
      return ctx.reply(`🗑️ Jadwal ujian *${rem.mapel}* dihapus.`)
    }
    if (!list.length) return ctx.reply('📝 Belum ada jadwal ujian. Tambah: *.jadwalujian tambah Matematika|2026-12-10*')
    const lines = list.map((x, i) => {
      const days = Math.ceil((x.ts - Date.now()) / 86400000)
      return `${i + 1}. *${x.mapel}* (${x.date}) — ${days > 0 ? `⏳ H-${days}` : '✅ Hari H / Selesai'}`
    })
    return ctx.reply(fmt.card({ icon: '📝', title: 'JADWAL UJIAN & HITUNG MUNDUR', sections: [{ head: 'Daftar Ujian', lines }] }))
  }
})
