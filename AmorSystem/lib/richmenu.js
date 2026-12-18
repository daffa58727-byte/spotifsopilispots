// lib/richmenu.js — Menu Mode RICH Eksklusif "The Daxx Life" (Crimson Editorial Bento)
'use strict'

const ui = require('./ui')
const uimode = require('./uimode')
const { getUser, expNeeded, topUsers, countUsers } = require('./db')
const { userOf } = require('./utils')

const EX_SUBS = [
  { id: 'party', icon: 'gamepad', label: 'Game Party', desc: 'Spyfall, Bingo, Impostor, Bom Waktu' },
  { id: 'harian', icon: 'house', label: 'Harian & Kost', desc: 'Uang Kas, Piket, Mapel, Resep Kost' },
  { id: 'sosial', icon: 'heart', label: 'Sosial & Curhat', desc: 'Kapsul Waktu, Diary, Surat Kaleng' },
  { id: 'studio', icon: 'palette', label: 'Studio PNG', desc: 'Koran Berita, Rapor, Tiket Konser' },
  { id: 'virtual', icon: 'fish', label: 'Dunia Virtual', desc: 'Akuarium, Kafe, Tamagotchi, Taman' },
  { id: 'kompetisi', icon: 'trophy', label: 'Turnamen & Liga', desc: 'Bracket, Klasemen Liga & Lelang' }
]

async function sendNativeMenu(ctx, sub) {
  const richui = require('./richui')
  const { catIcon, cmdIcon } = require('./menuicons')
  const { sock, msg, from, sender, isOwner, prefix, plugins } = ctx
  const list = Array.isArray(plugins) ? plugins : [...plugins]
  const { groups, order } = ui.collect(list, isOwner)

  const cats = order.map((c) => ({
    id: c,
    icon: catIcon(c),
    label: ui.labelOf(c),
    desc: ui.longDescOf(c),
    items: groups[c].map((p) => ({ i: cmdIcon(p, c), c: ui.mainCmd(p), d: p.desc || '' }))
  }))

  // Kelompokkan 120 fitur eksklusif user ke 6 kartu bento khusus!
  const exPlugins = list.filter((p) => p && p.subcat && p.subcat !== 'hub' && ['eksklusif', 'daxx'].includes(String(p.category || '').toLowerCase()))
  const exclusive = EX_SUBS.map((meta) => ({
    ...meta,
    items: exPlugins
      .filter((p) => p.subcat === meta.id)
      .sort((a, b) => String(a.name).localeCompare(String(b.name)))
      .map((p) => ({ i: meta.icon, c: ui.mainCmd(p), d: p.desc || '' }))
  })).filter((x) => x.items.length > 0)

  const key = String(sub || '').trim().toLowerCase()
  let startSub = ''
  let hit = ''
  let start = 'home'
  if (key.startsWith('eksklusif:')) {
    startSub = key.slice('eksklusif:'.length)
    start = startSub ? 'cat' : 'home'
  } else if (key === 'eksklusif') {
    start = 'home'
  } else if (key === 'all') {
    start = 'all'
  } else {
    hit = order.find((c) => c.toLowerCase() === key) || ''
    if (hit) start = 'cat'
  }

  const n = userOf(sender)
  const u = getUser(sender)
  if (msg.pushName) u.name = msg.pushName
  const need = expNeeded(u.level)
  const ranking = topUsers('level', 1e9)
  const pos = ranking.findIndex((x) => x.id === n) + 1
  let avatar = ''
  try {
    avatar = await richui.avatarUri(await ui.avatarOf(sock, sender))
  } catch {}

  const total = cats.reduce((a, c) => a + c.items.length, 0)
  const card = richui.menuApp({
    prefix,
    start,
    cat: hit || '',
    sub: startSub || '',
    link: global.uiTapLink ? `https://wa.me/${userOf(sock.user?.id)}?text=` : '',
    exclusive,
    user: {
      greeting: ui.greeting(),
      name: u.name || ui.maskNumber(n),
      status: isOwner ? 'OWNER' : 'MEMBER',
      chat: from.endsWith('@g.us') ? 'Grup' : 'Pribadi',
      avatar,
      level: u.level,
      pct: Math.min(100, Math.floor((u.exp / need) * 100)),
      exp: ui.fmt(u.exp),
      expNeed: ui.fmt(need),
      money: ui.rp(u.money),
      bank: ui.rp(u.bank),
      limit: u.limit,
      rank: pos,
      rankTotal: ranking.length
    },
    info: {
      mode: 'Public',
      users: typeof countUsers === 'function' ? countUsers() : ranking.length,
      total,
      uptime: Math.floor(process.uptime())
    },
    cats
  })
  await richui.sendHtml(sock, from, card.html, card.label)
  return true
}

async function send(ctx, sub = '') {
  if (!uimode.isRich() || (global.config && global.config.richMode === false)) return false
  try {
    if (!ctx || !ctx.plugins || (!Array.isArray(ctx.plugins) && typeof ctx.plugins[Symbol.iterator] !== 'function')) return false
    if (!uimode.isNative()) return false
    return await sendNativeMenu(ctx, sub)
  } catch (err) {
    console.log('[RICHMENU] kartu HTML gagal, pakai menu button/teks:', err.message)
    return false
  }
}

module.exports = { send, sendNativeMenu }
