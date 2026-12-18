// plugins/info/catmenu.js — Shortcut langsung ke setiap kategori menu (.gamemenu, .rpgmenu, .aimenu, dll.)
'use strict'

const cats = require('../../lib/categories')
const menu = require('./menu')

const CMD_TO_CAT = {}

// Daftarkan semua kategori baku: .<cat>menu dan .menu<cat>
for (const c of cats.ORDER) {
  const key = String(c || '').toLowerCase().trim()
  if (!key || key === 'all') continue
  // Jangan timpa .richmenu / .menurich (sudah ditangani plugins/info/menurich.js)
  if (key !== 'rich') {
    CMD_TO_CAT[`${key}menu`] = key
    CMD_TO_CAT[`menu${key}`] = key
  }
}

// Tambahan alias populer Bahasa Indonesia / singkat
const EXTRA_ALIASES = {
  downloadmenu: 'downloader',
  menudownload: 'downloader',
  dlmenu: 'downloader',
  menudl: 'downloader',
  stikermenu: 'sticker',
  menustiker: 'sticker',
  gambarmenu: 'image',
  menugambar: 'image',
  grupmenu: 'group',
  menugrup: 'group',
  islamicmenu: 'islam',
  menuislamic: 'islam',
  religimenu: 'islam',
  menureligi: 'islam',
  pencarianmenu: 'search',
  menupencarian: 'search',
  carimenu: 'search',
  menucari: 'search',
  musikmenu: 'audio',
  menumusik: 'audio',
  docmenu: 'dokumen',
  menudoc: 'dokumen',
  saluranmenu: 'channel',
  menusaluran: 'channel',
  chmenu: 'channel',
  menuch: 'channel',
  tokomenu: 'store',
  menutoko: 'store',
  premmenu: 'premium',
  menuprem: 'premium',
  bcmenu: 'broadcast',
  menubc: 'broadcast',
  jpmmenu: 'broadcast',
  menujpm: 'broadcast',
  profilemenu: 'profil',
  menuprofile: 'profil',
  usermenu: 'profil',
  menuuser: 'profil',
  daxxmenu: 'eksklusif',
  menudaxx: 'eksklusif',
  exclusivemenu: 'eksklusif',
  menuexclusive: 'eksklusif'
}

for (const [cmd, cat] of Object.entries(EXTRA_ALIASES)) {
  if (!CMD_TO_CAT[cmd]) CMD_TO_CAT[cmd] = cats.canon(cat)
}

module.exports = {
  name: 'catmenu',
  command: Object.keys(CMD_TO_CAT),
  category: 'info',
  desc: 'Shortcut cepat membuka menu per kategori (.gamemenu, .rpgmenu, .aimenu, .stickermenu, dll.)',
  usage: '.<kategori>menu [halaman]',
  async run(ctx) {
    const cmd = String(ctx.command || '').toLowerCase()
    const targetCat = CMD_TO_CAT[cmd] || cats.canon(cmd.replace(/^menu|menu$/g, ''))
    const extraArgs = Array.isArray(ctx.args) ? ctx.args : []
    return menu.run({
      ...ctx,
      args: [targetCat, ...extraArgs],
      text: [targetCat, ...extraArgs].join(' ').trim()
    })
  }
}
