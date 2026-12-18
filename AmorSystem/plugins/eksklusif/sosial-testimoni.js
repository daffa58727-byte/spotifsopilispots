'use strict'
const { makeFeature, getMention, senderName, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_testi', { users: {} })

module.exports = makeFeature({
  name: 'testimoni',
  command: ['testimoni'],
  subcat: 'sosial',
  emoji: '⭐',
  desc: 'Tulis & lihat kumpulan testimoni / ulasan terpercaya untuk teman atau seller',
  usage: '.testimoni tulis @user <ulasan> | lihat [@user]',
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'lihat').toLowerCase()
    const target = getMention(ctx) || ctx.sender
    if (act === 'tulis') {
      if (target === ctx.sender) throw new Error('Tag teman/seller yang ingin diberi testimoni! Contoh: .testimoni tulis @seller Fast respon & amanah!')
      const msg = ctx.args.slice(1).filter((a) => !a.startsWith('@')).join(' ').trim()
      if (!msg) throw new Error('Tulis isi testimoninya!')
      const bag = (store.data.users[target] ||= [])
      bag.push({ by: senderName(ctx), msg, at: fmt.nowWib().slice(0, 11) })
      store.flush()
      return ctx.sock.sendMessage(ctx.from, { text: `⭐ Testimoni untuk *@${fmt.jidNum(target)}* berhasil diterbitkan!`, mentions: [target] }, { quoted: ctx.msg })
    }
    const bag = store.data.users[target] || []
    if (!bag.length) return ctx.reply('⭐ Belum ada testimoni untuk pengguna ini.')
    return ctx.sock.sendMessage(ctx.from, {
      text: fmt.card({ icon: '⭐', title: `TESTIMONI @${fmt.jidNum(target)} (${bag.length})`, sections: [{ head: 'Ulasan Masuk', lines: bag.slice(-8).reverse().map((t, i) => `${i + 1}. ⭐⭐⭐⭐⭐ "${t.msg}" — _${t.by} (${t.at})_`) }] }),
      mentions: [target]
    }, { quoted: ctx.msg })
  }
})
