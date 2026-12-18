'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_keluarga', { families: {} })

module.exports = makeFeature({
  name: 'pohonkeluarga',
  command: ['pohonkeluarga'],
  subcat: 'sosial',
  emoji: '🌳',
  desc: 'Lihat silsilah Keluarga Virtual milikmu (orang tua & anak adopsi di grup!)',
  usage: '.pohonkeluarga',
  async handler(ctx, fmt) {
    const f = store.data.families[ctx.sender] || { parent: null, children: [] }
    const mentions = [ctx.sender, ...(f.parent ? [f.parent] : []), ...f.children]
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({
        icon: '🌳',
        title: `POHON KELUARGA @${fmt.jidNum(ctx.sender)}`,
        rows: [
          ['Orang Tua Virtual', f.parent ? `@${fmt.jidNum(f.parent)}` : '_Belum punya_', '👑'],
          ['Anak Adopsi', f.children.length ? f.children.map((c) => `@${fmt.jidNum(c)}`).join(', ') : '_Belum mengadopsi (.adopsi @teman)_', '🐣']
        ]
      }),
      mentions
    }, { quoted: ctx.msg })
  }
})
