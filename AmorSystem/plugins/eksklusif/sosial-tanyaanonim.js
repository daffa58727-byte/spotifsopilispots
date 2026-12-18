'use strict'
const { makeFeature, getMention, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_qna', { inbox: {} })

module.exports = makeFeature({
  name: 'tanyaanonim',
  command: ['tanyaanonim'],
  subcat: 'sosial',
  emoji: '❓',
  desc: 'Sesi Q&A anonim ala NGL langsung di WhatsApp (kirim & baca pertanyaan!)',
  usage: '.tanyaanonim kirim @user <pertanyaan> | inbox',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'inbox').toLowerCase()
    if (act === 'kirim') {
      const target = getMention(ctx)
      const q = ctx.args.slice(1).filter((a) => !a.startsWith('@')).join(' ').trim()
      if (!target || !q) throw new Error('Contoh: .tanyaanonim kirim @teman Siapa crush kamu sekarang?')
      ;(store.data.inbox[target] ||= []).push({ q, at: fmt.nowWib().slice(0, 11) })
      store.flush()
      return ctx.reply('❓ Pertanyaan anonim terkirim! Penerima bisa membacanya dengan *.tanyaanonim inbox*.')
    }
    const list = store.data.inbox[ctx.sender] || []
    if (!list.length) return ctx.reply('❓ Inbox Q&A anonim kamu masih kosong!')
    return ctx.reply(fmt.card({ icon: '❓', title: `INBOX TANYA ANONIM (${list.length})`, sections: [{ head: 'Pertanyaan Masuk', lines: list.slice(-8).reverse().map((x, i) => `${i + 1}. "${x.q}" _(${x.at})_`) }] }))
  }
})
