// plugins/tools/unafk.js — Keluar dari mode AFK secara manual (berfungsi juga di nomor bot)
'use strict'

const { clearAfk, ignoreAfkMsg } = require('../../lib/guard')
const { userOf, formatUptime } = require('../../lib/utils')

module.exports = {
  name: 'unafk',
  command: ['unafk', 'stopafk', 'back'],
  category: 'tools',
  desc: 'Matikan status AFK secara manual (termasuk untuk nomor bot)',
  usage: '.unafk',
  run: async ({ sock, msg, from, sender }) => {
    const ids = [sender]
    if (msg?.key?.fromMe) {
      if (sock?.user?.id) ids.push(sock.user.id)
      if (sock?.user?.lid) ids.push(sock.user.lid)
    }

    let cleared = null
    for (const id of ids) {
      const info = clearAfk(id)
      if (info && !cleared) cleared = info
    }

    // Bersihkan juga AFK di database kernel grup jika ada
    try {
      const gAfk = global.kdb?.groups?.[from]?.afk
      if (gAfk && typeof gAfk === 'object') {
        for (const id of ids) {
          const u = userOf(id)
          if (gAfk[u]) {
            if (!cleared) cleared = { since: gAfk[u].since || Date.now(), reason: gAfk[u].reason || '' }
            delete gAfk[u]
          }
        }
      }
    } catch {}

    const me = userOf(sender)
    if (!cleared) {
      const sent = await sock.sendMessage(from, { text: 'ℹ️ Kamu sedang tidak dalam mode AFK.' }, { quoted: msg })
      if (sent?.key?.id) ignoreAfkMsg(sent.key.id)
      return
    }

    const secs = Math.max(1, (Date.now() - (cleared.since || Date.now())) / 1000)
    const sent = await sock.sendMessage(
      from,
      {
        text: `👋 @${me} telah keluar dari mode AFK (AFK selama *${formatUptime(secs)}*).`,
        mentions: [sender]
      },
      { quoted: msg }
    )
    if (sent?.key?.id) ignoreAfkMsg(sent.key.id)
  }
}
