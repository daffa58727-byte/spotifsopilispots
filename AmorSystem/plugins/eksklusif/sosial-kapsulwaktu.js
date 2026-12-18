'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_kapsul', { users: {} })

module.exports = makeFeature({
  name: 'kapsulwaktu',
  command: ['kapsulwaktu'],
  subcat: 'sosial',
  emoji: '⏳',
  desc: 'Kirim pesan rahasia untuk dirimu di masa depan (terkunci sampai tanggal buka!)',
  usage: '.kapsulwaktu tanam YYYY-MM-DD|Pesan untuk masa depan | buka',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'buka').toLowerCase()
    const list = (store.data.users[ctx.sender] ||= [])
    if (act === 'tanam') {
      const [date, ...msgParts] = ctx.args.slice(1).join(' ').split('|')
      const unlockTs = new Date(`${String(date || '').trim()}T00:00:00+07:00`).getTime()
      const msg = msgParts.join('|').trim()
      if (isNaN(unlockTs) || !msg) throw new Error('Contoh: .kapsulwaktu tanam 2027-01-01|Semoga tahun depan makin sukses!')
      list.push({ date: date.trim(), unlockTs, msg, created: fmt.nowWib().slice(0, 11) })
      store.flush()
      return ctx.reply(`⏳ *KAPSUL WAKTU DITANAM!*\nPesanmu terkunci aman dan baru bisa dibuka pada tanggal *${date.trim()}*!`)
    }
    if (!list.length) return ctx.reply('⏳ Kamu belum punya Kapsul Waktu. Buat: *.kapsulwaktu tanam 2027-01-01|Halo diriku di masa depan!*')
    const now = Date.now()
    const lines = list.map((c, i) => {
      if (now >= c.unlockTs) return `${i + 1}. 🔓 *[TERBUKA ${c.date}]* "${c.msg}" _(ditulis ${c.created})_`
      const rem = Math.ceil((c.unlockTs - now) / 86400000)
      return `${i + 1}. 🔒 *[TERKUNCI]* Terbuka ${c.date} (${rem} hari lagi)`
    })
    return ctx.reply(fmt.card({ icon: '⏳', title: 'KAPSUL WAKTU PRIBADI', sections: [{ head: `${list.length} Kapsul`, lines }] }))
  }
})
