// plugins/owner/addpremall.js — Tambahkan semua member grup ke premium (aman untuk PN & LID)
'use strict'

const ownerDb = require('../../lib/adapter/owner')
const premx = require('../../lib/premx')
const { userOf, isBot } = require('../../lib/utils')

function getExtDb() {
  try {
    const mod = require('../../lib/ext/src/lib/vanxone-database.js')
    return typeof mod.getDatabase === 'function' ? mod.getDatabase() : null
  } catch {
    return null
  }
}

module.exports = {
  name: 'addpremall',
  command: ['addpremall', 'addpremiumall', 'setpremall'],
  category: 'owner',
  owner: true,
  group: true,
  desc: 'Menambahkan semua member grup ini ke daftar premium',
  usage: '.addpremall [hari]',
  async run({ sock, msg, from, args, groupMetadata, reply }) {
    const md = groupMetadata || (await sock.groupMetadata(from).catch(() => null))
    const participants = Array.isArray(md?.participants) ? md.participants : []
    if (!participants.length) return reply('❌ Gagal membaca daftar member grup ini.')

    const days = (() => {
      const n = parseInt(String(args?.[0] || '').replace(/[^0-9]/g, ''), 10)
      return n > 0 && n <= 3650 ? n : 0
    })()

    await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }).catch(() => {})

    const extDb = getExtDb()
    if (extDb?.data && !Array.isArray(extDb.data.premium)) extDb.data.premium = []

    let added = 0
    let already = 0
    const until = days > 0 ? Date.now() + days * 86400000 : 0

    for (const p of participants) {
      const rawId = p.phoneNumber || (p.jid && !p.jid.endsWith('@lid') ? p.jid : null) || p.id || p.lid
      if (!rawId) continue
      if (isBot(sock, rawId) || (p.id && isBot(sock, p.id))) continue

      let num = userOf(rawId)
      if (!num) continue

      // Coba resolve LID -> PN jika ada
      if (String(rawId).endsWith('@lid')) {
        try {
          const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(rawId)
          if (pn) num = userOf(pn)
        } catch {}
      }

      const jid = `${num}@s.whatsapp.net`
      const ok1 = ownerDb.addPrem(jid)
      const pLid = p.lid || (String(p.id || '').endsWith('@lid') ? p.id : null)
      if (pLid) ownerDb.addPrem(pLid)

      if (until > 0 && premx?.st?.data?.exp) {
        premx.st.data.exp[num] = until
        if (pLid) premx.st.data.exp[userOf(pLid)] = until
      }

      if (extDb?.data) {
        if (!extDb.data.premium.includes(num)) extDb.data.premium.push(num)
        try {
          const u = extDb.getUser?.(jid) || extDb.setUser?.(jid, {})
          if (u && typeof u === 'object') {
            u.isPremium = true
            extDb.setUser?.(jid, u)
          }
        } catch {}
      }

      if (ok1) added++
      else already++
    }

    if (until > 0) premx?.st?.save?.()
    try { extDb?.save?.() } catch {}

    await sock.sendMessage(from, { react: { text: '💎', key: msg.key } }).catch(() => {})
    return reply(
      `💎 *ADD PREMIUM ALL BERHASIL*\n\n` +
      `• *Grup:* ${md.subject || '-'}\n` +
      `• *Total Member:* ${participants.length}\n` +
      `• *Baru Ditambahkan:* ${added}\n` +
      `• *Sudah Premium:* ${already}\n` +
      `• *Durasi:* ${days > 0 ? `${days} hari` : 'Permanen'}\n` +
      `• *Total Premium Bot:* ${ownerDb.listPrem().length}`
    )
  }
}
