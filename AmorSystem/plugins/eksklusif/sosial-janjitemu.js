'use strict'
const { makeFeature, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_janji', { chats: {} })

module.exports = makeFeature({
  name: 'janjitemu',
  command: ['janjitemu'],
  subcat: 'sosial',
  emoji: '🤝',
  desc: 'Catat & pantau jadwal janjian ketemu / mabar bareng teman',
  usage: '.janjitemu buat Agenda|TanggalJam|Lokasi | list | hapus <no>',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.chats[ctx.from] ||= [])
    if (act === 'buat') {
      const [agenda, when, loc] = ctx.args.slice(1).join(' ').split('|').map((s) => (s || '').trim())
      if (!agenda || !when) throw new Error('Contoh: .janjitemu buat Mabar Rank|Malam ini 20.30|Discord/WA')
      list.push({ agenda, when, loc: loc || '-', by: senderName(ctx) })
      store.flush()
      return ctx.reply(`🤝 Janjian *${agenda}* (${when}) tercatat! Jangan sampai wacana ya! 😂`)
    }
    if (act === 'hapus') {
      const i = parseInt(ctx.args[1], 10) - 1
      if (isNaN(i) || !list[i]) throw new Error('Nomor tidak valid!')
      list.splice(i, 1); store.flush()
      return ctx.reply('🗑️ Janjian dihapus.')
    }
    if (!list.length) return ctx.reply('🤝 Belum ada janjian! Buat: *.janjitemu buat Futsal|Sabtu 16.00|Lapangan A*')
    return ctx.reply(fmt.card({ icon: '🤝', title: 'DAFTAR JANJIAN (ANTI-WACANA)', sections: [{ head: `${list.length} Agenda`, lines: list.map((x, i) => `${i + 1}. *${x.agenda}* — ${x.when} @ ${x.loc}`) }] }))
  }
})
