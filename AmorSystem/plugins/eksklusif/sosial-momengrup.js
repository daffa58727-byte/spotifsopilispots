'use strict'
const { makeFeature, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_momen', { groups: {} })

module.exports = makeFeature({
  name: 'momengrup',
  command: ['momengrup'],
  subcat: 'sosial',
  emoji: '📸',
  desc: 'Hall of Fame grup — abadikan kutipan kocak & momen bersejarah grup!',
  usage: '.momengrup simpan <momen / reply chat> | lihat',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'lihat').toLowerCase()
    const list = (store.data.groups[ctx.from] ||= [])
    if (act === 'simpan') {
      const q = ctx.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation || ''
      const txt = ctx.args.slice(1).join(' ').trim() || q
      if (!txt) throw new Error('Tulis momen atau reply chat kocak lalu ketik .momengrup simpan!')
      list.push({ txt, by: senderName(ctx), at: fmt.nowWib().slice(0, 11) })
      store.flush()
      return ctx.reply(`📸 Momen #${list.length} resmi masuk *Hall of Fame* grup!`)
    }
    if (!list.length) return ctx.reply('📸 Hall of Fame grup masih kosong. Abadikan chat kocak dengan *.momengrup simpan*!')
    return ctx.reply(fmt.card({ icon: '📸', title: 'HALL OF FAME MOMEN GRUP', sections: [{ head: `${list.length} Kenangan`, lines: list.slice(-10).reverse().map((m, i) => `${i + 1}. _"${m.txt}"_ — (${m.at})`) }] }))
  }
})
