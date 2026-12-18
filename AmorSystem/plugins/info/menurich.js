'use strict'
const richmenu = require('../../lib/richmenu')

module.exports = {
  name: 'menurich',
  command: ['menurich', 'richmenu'],
  category: 'info',
  desc: 'Buka Menu Rich HTML Interaktif Gaya Eksklusif Amor Md',
  usage: '.menurich [kategori | all]',
  async run(ctx) {
    try {
      await richmenu.sendNativeMenu(ctx, ctx.text || '')
    } catch (err) {
      return ctx.reply(`⚠️ Gagal mengirim Menu Rich HTML (${err.message}). Gunakan *${ctx.prefix}menu* untuk mode tombol.`)
    }
  }
}
