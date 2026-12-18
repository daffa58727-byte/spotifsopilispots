'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_tidur', { users: {} })

module.exports = makeFeature({
  name: 'catattidur',
  command: ['catattidur'],
  subcat: 'harian',
  emoji: '🛌',
  desc: 'Catat durasi tidur harian & pantau rata-rata kualitas tidur mingguanmu',
  usage: '.catattidur <jam_tidur mis. 7.5> | riwayat',
  async handler(ctx, fmt) {
    const list = (store.data.users[ctx.sender] ||= [])
    const arg = String(ctx.args[0] || 'riwayat').toLowerCase()
    if (arg !== 'riwayat') {
      const hrs = Number(arg)
      if (!hrs || hrs < 1 || hrs > 18) throw new Error('Contoh: .catattidur 7.5')
      list.push({ hrs, d: fmt.nowWib().slice(0, 11) })
      store.flush()
      const verdict = hrs >= 7 && hrs <= 9 ? '🟢 Ideal & Sehat!' : hrs < 6 ? '🔴 Kurang Tidur!' : '🟡 Cukup'
      return ctx.reply(`🛌 Tidur *${hrs} jam* tercatat! (${verdict})`)
    }
    if (!list.length) return ctx.reply('🛌 Belum ada catatan tidur. Catat: *.catattidur 7.5*')
    const recent = list.slice(-7)
    const avg = (recent.reduce((a, b) => a + b.hrs, 0) / recent.length).toFixed(1)
    return ctx.reply(fmt.card({ icon: '🛌', title: 'JURNAL TIDUR 7 HARI TERAKHIR', rows: [['Rata-rata Tidur', `*${avg} jam / malam*`, '🌙']], sections: [{ head: 'Riwayat', lines: recent.map((x, i) => `${i + 1}. ${x.d} — *${x.hrs} jam*`) }] }))
  }
})
