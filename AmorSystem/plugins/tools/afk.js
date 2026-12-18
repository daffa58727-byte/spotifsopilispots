// plugins/tools/afk.js — Tandai dirimu sedang AFK (mendukung nomor bot & user biasa)
'use strict'

const { setAfk, ignoreAfkMsg } = require('../../lib/guard')

module.exports = {
  name: 'afk',
  command: ['afk'],
  category: 'tools',
  desc: 'Tandai dirimu sedang AFK (ketik .unafk atau kirim pesan/media apa saja untuk kembali)',
  usage: '.afk [alasan]',
  run: async ({ sock, msg, from, sender, text, prefix }) => {
    const reason = String(text || '').trim().slice(0, 100)
    const ids = [sender]
    if (msg?.key?.fromMe) {
      if (sock?.user?.id) ids.push(sock.user.id)
      if (sock?.user?.lid) ids.push(sock.user.lid)
    }
    for (const id of ids) setAfk(id, reason)

    const sent = await sock.sendMessage(
      from,
      {
        text:
          `💤 Kamu sekarang *AFK*${reason ? `: *${reason}*` : ''}\n` +
          `Orang yang mention atau reply pesanmu akan diberi tahu otomatis.\n` +
          `_Kirim pesan/media apa saja atau ketik *${prefix}unafk* untuk keluar dari mode AFK._`
      },
      { quoted: msg }
    )
    if (sent?.key?.id) ignoreAfkMsg(sent.key.id)
  }
}
