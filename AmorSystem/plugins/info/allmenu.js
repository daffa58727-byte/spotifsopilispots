// plugins/info/allmenu.js — Tampilkan seluruh perintah Amor Md
'use strict'
const menu = require('./menu')
module.exports = {
  name: 'allmenu',
  command: ['allmenu', 'menuall'],
  category: 'info',
  desc: 'Tampilkan seluruh daftar perintah Amor Md',
  run: async (ctx) => menu.run({ ...ctx, args: ['all'], text: 'all' })
}
