'use strict'
const { makeFeature, getMention, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_keluarga', { families: {} })

module.exports = makeFeature({
  name: 'adopsi',
  command: ['adopsi'],
  subcat: 'sosial',
  emoji: '🐣',
  desc: 'Adopsi teman grup sebagai anak virtual di Pohon Keluarga!',
  usage: '.adopsi @teman',
  groupOnly: true,
  async handler(ctx, fmt) {
    const child = getMention(ctx)
    if (!child || child === ctx.sender) throw new Error('Tag teman yang mau kamu adopsi! Contoh: .adopsi @teman')
    const pFam = (store.data.families[ctx.sender] ||= { parent: null, children: [] })
    const cFam = (store.data.families[child] ||= { parent: null, children: [] })
    if (!pFam.children.includes(child)) pFam.children.push(child)
    cFam.parent = ctx.sender
    store.flush()
    return ctx.sock.sendMessage(ctx.from, {
      text: `🎉 *SELAMAT!* @${fmt.jidNum(ctx.sender)} resmi mengadopsi @${fmt.jidNum(child)} sebagai anak virtual! Cek silsilah di *.pohonkeluarga* 🌳`,
      mentions: [ctx.sender, child]
    }, { quoted: ctx.msg })
  }
})
