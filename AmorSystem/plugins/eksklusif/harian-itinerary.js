'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_trip', { chats: {} })

module.exports = makeFeature({
  name: 'itinerary',
  command: ['itinerary'],
  subcat: 'harian',
  emoji: '🗺️',
  desc: 'Susun jadwal perjalanan liburan (Hari, Jam & Lokasi) bareng teman grup',
  usage: '.itinerary tambah Hari1|09:00|Pantai Kuta | lihat | reset',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'lihat').toLowerCase()
    const list = (store.data.chats[ctx.from] ||= [])
    if (act === 'reset') { store.data.chats[ctx.from] = []; store.flush(); return ctx.reply('🗺️ Itinerary direset!') }
    if (act === 'tambah') {
      const [day, time, spot] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      if (!day || !spot) throw new Error('Contoh: .itinerary tambah Hari 1|09:00|Pantai Pandawa')
      list.push({ day, time: time || '-', spot })
      store.flush()
      return ctx.reply(`🗺️ Agenda *${day} (${time || '-'}) — ${spot}* ditambahkan!`)
    }
    if (!list.length) return ctx.reply('🗺️ Rencana perjalanan kosong. Tambah: *.itinerary tambah Hari 1|08:00|Kawah Putih*')
    return ctx.reply(fmt.card({ icon: '🗺️', title: 'RENCANA PERJALANAN (ITINERARY)', sections: [{ head: `${list.length} Agenda`, lines: list.map((x, i) => `${i + 1}. *[${x.day} • ${x.time}]* ${x.spot}`) }] }))
  }
})
