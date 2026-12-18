'use strict'
const { makeFeature, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_ultah', { groups: {} })

module.exports = makeFeature({
  name: 'ultahgrup',
  command: ['ultahgrup'],
  subcat: 'sosial',
  emoji: '🎂',
  desc: 'Kalender ulang tahun seluruh member grup + hitung mundur terdekat!',
  usage: '.ultahgrup set <DD-MM> | list',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const g = (store.data.groups[ctx.from] ||= {})
    if (act === 'set') {
      const m = String(ctx.args[1] || '').match(/^(\d{1,2})[-/](\d{1,2})$/)
      if (!m) throw new Error('Contoh: .ultahgrup set 17-08')
      g[ctx.sender] = { name: senderName(ctx), d: Number(m[1]), m: Number(m[2]) }
      store.flush()
      return ctx.reply(`🎂 Ulang tahun *${senderName(ctx)}* (${m[1]}/${m[2]}) tercatat di kalender grup!`)
    }
    const entries = Object.values(g)
    if (!entries.length) return ctx.reply('🎂 Belum ada data ulang tahun! Daftarkan punyamu: *.ultahgrup set 23-11*')
    const now = new Date()
    const sorted = entries.map((e) => {
      const next = new Date(now.getFullYear(), e.m - 1, e.d)
      if (next < now) next.setFullYear(now.getFullYear() + 1)
      return { ...e, days: Math.ceil((next - now) / 86400000) }
    }).sort((a, b) => a.days - b.days)
    const lines = sorted.map((e, i) => `${i + 1}. 🎂 *${e.name}* (${e.d}/${e.m}) — ${e.days === 0 ? '🎉 HARI INI!' : `${e.days} hari lagi`}`)
    return ctx.reply(fmt.card({ icon: '🎂', title: 'KALENDER ULANG TAHUN GRUP', sections: [{ head: 'Urutan Terdekat', lines }] }))
  }
})
