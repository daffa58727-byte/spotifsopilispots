'use strict'
const { makeFeature, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_rsvp', { groups: {} })

module.exports = makeFeature({
  name: 'rsvp',
  command: ['rsvp'],
  subcat: 'harian',
  emoji: '🎟️',
  desc: 'Undangan nongkrong/bukber/mabar dengan daftar Hadir, Izin & Ragu!',
  usage: '.rsvp buat Acara|Waktu|Tempat | hadir | izin | ragu | cek',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'cek').toLowerCase()
    if (act === 'buat') {
      const [title, time, place] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      if (!title) throw new Error('Contoh: .rsvp buat Nongkrong Akhir Pekan|Sabtu 19.00|Kafe Kopi Kenangan')
      store.data.groups[ctx.from] = { title, time: time || '-', place: place || '-', resp: {} }
      store.flush()
      return ctx.reply(fmt.card({
        icon: '🎟️',
        status: 'Undangan Acara',
        title,
        rows: [['Waktu', time || '-', '🕒'], ['Lokasi', place || '-', '📍']],
        tip: 'Konfirmasi kehadiranmu: .rsvp hadir | .rsvp izin | .rsvp ragu'
      }))
    }
    const ev = store.data.groups[ctx.from]
    if (!ev) throw new Error('Belum ada acara RSVP! Buat dengan: .rsvp buat NamaAcara|Waktu|Lokasi')
    if (['hadir', 'izin', 'ragu'].includes(act)) {
      ev.resp[ctx.sender] = { name: senderName(ctx), st: act }
      store.flush()
    }
    const all = Object.values(ev.resp)
    const fmtList = (k) => all.filter((x) => x.st === k).map((x) => x.name).join(', ') || '_Belum ada_'
    return ctx.reply(fmt.card({
      icon: '🎟️',
      title: `DAFTAR RSVP: ${ev.title}`,
      rows: [
        ['Waktu & Tempat', `${ev.time} • ${ev.place}`, '📍'],
        [`✅ Hadir (${all.filter((x) => x.st === 'hadir').length})`, fmtList('hadir'), '🟢'],
        [`🟡 Ragu (${all.filter((x) => x.st === 'ragu').length})`, fmtList('ragu'), '🟡'],
        [`❌ Izin (${all.filter((x) => x.st === 'izin').length})`, fmtList('izin'), '🔴']
      ]
    }))
  }
})
