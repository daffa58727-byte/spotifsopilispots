'use strict'
const ttautodl = require('../../lib/ttautodl')

module.exports = {
  name: 'autott',
  command: ['autott', 'autotiktok', 'ttauto'],
  category: 'tools',
  emoji: '🎵',
  desc: 'Aktifkan atau matikan auto-download link TikTok tanpa prefix',
  usage: '.autott <on|off>',
  async run({ args, prefix, command, reply, isOwner }) {
    const brand = global.botname || 'Amor Md'
    const arg = String(args?.[0] || '').trim().toLowerCase()

    if (!arg || !['on', 'off', '1', '0', 'aktif', 'mati'].includes(arg)) {
      const status = ttautodl.isAutoTikTokEnabled() ? 'AKTIF (ON)' : 'NONAKTIF (OFF)'
      return reply(
        `> ✦ 🎵 *AUTO DOWNLOAD TIKTOK*\n\n` +
        `> ◇ Status : *${status}*\n` +
        `> ◇ Nyalakan : \`${prefix}${command} on\`\n` +
        `> ◇ Matikan : \`${prefix}${command} off\`\n\n` +
        `> ◈ *${brand}*`
      )
    }

    if (isOwner === false) {
      return reply(`> ✦ ❌ Perintah ini khusus untuk *Owner ${brand}*.\n> ◈ *${brand}*`)
    }

    const enable = ['on', '1', 'aktif'].includes(arg)
    ttautodl.setAutoTikTokEnabled(enable)

    return reply(
      `> ✦ ${enable ? '✅' : '🛑'} *AUTO DOWNLOAD TIKTOK*\n\n` +
      `> ◇ Status diubah menjadi : *${enable ? 'AKTIF (ON)' : 'NONAKTIF (OFF)'}*\n` +
      `> ◇ ${enable ? 'Link TikTok yang dikirim di chat akan otomatis diunduh (video/slide + audio).' : 'Bot tidak lagi otomatis mengunduh link TikTok tanpa prefix.'}\n\n` +
      `> ◈ *${brand}*`
    )
  }
}
