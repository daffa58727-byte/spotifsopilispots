'use strict'
const { makeFeature, rp, getMention, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_talangan', { groups: {} })

module.exports = makeFeature({
  name: 'catatanhutang',
  command: ['catatanhutang'],
  subcat: 'sosial',
  emoji: '💳',
  desc: 'Catat talangan jajan / parkir / makan di tongkrongan biar tetap akur',
  usage: '.catatanhutang tambah @teman <nominal> <ket> | lunas <no> | list',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'list').toLowerCase()
    const list = (store.data.groups[ctx.from] ||= [])
    if (act === 'tambah') {
      const who = getMention(ctx)
      const rest = ctx.args.slice(1).filter((a) => !a.startsWith('@'))
      const amt = Number(String(rest[0] || '').replace(/[^0-9]/g, ''))
      const note = rest.slice(1).join(' ').trim() || 'Talangan jajan'
      if (!who || !amt) throw new Error('Contoh: .catatanhutang tambah @teman 18000 Es kopi')
      list.push({ from: senderName(ctx), to: who, amt, note, paid: false })
      store.flush()
      return ctx.sock.sendMessage(ctx.from, { text: `💳 Tercatat talangan *${rp(amt)}* (${note}) dari *${senderName(ctx)}* untuk @${fmt.jidNum(who)}.`, mentions: [who] }, { quoted: ctx.msg })
    }
    if (act === 'lunas') {
      const i = parseInt(ctx.args[1], 10) - 1
      if (isNaN(i) || !list[i]) throw new Error('Nomor tidak valid!')
      list[i].paid = true; store.flush()
      return ctx.reply(`✅ Talangan #${i + 1} (${rp(list[i].amt)}) ditandai *LUNAS*!`)
    }
    if (!list.length) return ctx.reply('💳 Belum ada catatan talangan di grup ini!')
    const mentions = list.map((x) => x.to)
    const lines = list.map((x, i) => `${i + 1}. ${x.paid ? '✅' : '⏳'} @${fmt.jidNum(x.to)} ➔ ${x.from}: *${rp(x.amt)}* _(${x.note})_`)
    return ctx.sock.sendMessage(ctx.from, { text: fmt.card({ icon: '💳', title: 'CATATAN TALANGAN TONGKRONGAN', sections: [{ head: 'Daftar', lines }] }), mentions }, { quoted: ctx.msg })
  }
})
