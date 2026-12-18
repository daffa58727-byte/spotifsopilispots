'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_diet', { users: {} })

module.exports = makeFeature({
  name: 'targetdiet',
  command: ['targetdiet'],
  subcat: 'harian',
  emoji: '🥗',
  desc: 'Catat progres berat badan mingguan & lihat tren naik/turun otomatis',
  usage: '.targetdiet <berat_kg> | progres',
  async handler(ctx, fmt) {
    const list = (store.data.users[ctx.sender] ||= [])
    const arg = String(ctx.args[0] || 'progres').toLowerCase()
    if (arg !== 'progres') {
      const kg = Number(arg)
      if (!kg || kg < 25 || kg > 250) throw new Error('Contoh: .targetdiet 64.5')
      list.push({ kg, d: fmt.nowWib().slice(0, 11) })
      store.flush()
      const diff = list.length > 1 ? (kg - list[0].kg).toFixed(1) : '0.0'
      return ctx.reply(`🥗 Berat badan *${kg} kg* tercatat! Perubahan dari awal: *${Number(diff) > 0 ? '+' : ''}${diff} kg*.`)
    }
    if (!list.length) return ctx.reply('🥗 Belum ada catatan berat badan. Catat: *.targetdiet 65*')
    const first = list[0].kg, last = list[list.length - 1].kg
    const delta = (last - first).toFixed(1)
    return ctx.reply(fmt.card({
      icon: '🥗',
      title: 'PROGRES BERAT BADAN',
      rows: [['Awal ➔ Sekarang', `${first} kg ➔ *${last} kg*`, '⚖️'], ['Total Perubahan', `${Number(delta) > 0 ? '+' : ''}${delta} kg`, '📊']],
      sections: [{ head: 'Catatan Terakhir', lines: list.slice(-6).map((x, i) => `${i + 1}. ${x.d} — *${x.kg} kg*`) }]
    }))
  }
})
