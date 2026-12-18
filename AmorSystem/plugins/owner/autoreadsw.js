// plugins/owner/autoreadsw.js — Auto read/lihat semua Status/Story WhatsApp (PN & LID) + Diagnostik
'use strict'

const autosw = require('../../lib/autosw')

module.exports = {
  name: 'autoreadsw',
  command: ['autoreadsw', 'autoreadstory', 'readstory', 'bacasw'],
  category: 'owner',
  owner: true,
  desc: 'Auto baca/lihat semua status/story WhatsApp secara otomatis',
  usage: '.autoreadsw on | off | cek',
  async run({ args, prefix, command, reply }) {
    const cfg = autosw.getConfig()
    const act = String(args?.[0] || '').toLowerCase()

    if (!act) {
      return reply(
        `👁️ *AUTO READ STORY WA*\n\n` +
        `• Status : *${cfg.read ? '✅ AKTIF (ON)' : '❌ MATI (OFF)'}*\n\n` +
        `*Cara pakai:*\n` +
        `• \`${prefix}${command} on\` — aktifkan\n` +
        `• \`${prefix}${command} off\` — matikan\n` +
        `• \`${prefix}${command} cek\` — cek log story masuk & status`
      )
    }

    if (['cek', 'status', 'debug', 'log'].includes(act)) {
      const d = autosw.getDiagnostics()
      const lines = [
        `📊 *DIAGNOSTIK AUTO STORY WA*`,
        `• Auto Read  : *${d.config.read ? '✅ ON' : '❌ OFF'}*`,
        `• Auto React : *${d.config.react ? '✅ ON' : '❌ OFF'}* (${d.config.emojis.join(' ')})`,
        `• Story Masuk: *${d.stats.received}* (skip: ${d.stats.skipped})`,
        `• Read OK/Err: *${d.stats.readOk}* / *${d.stats.readFail}*`,
        `• React OK/Err: *${d.stats.reactOk}* / *${d.stats.reactFail}*`
      ]
      if (d.recent.length) {
        lines.push('', `*Log Terakhir:*`)
        for (const r of d.recent.slice(0, 5)) {
          if (r.status === 'done') {
            lines.push(`• [${r.at}] ${r.from} (${r.mtype}) → Read:${r.read} | React:${r.react}${r.err ? `\n  ⚠️ ${r.err}` : ''}`)
          } else {
            lines.push(`• [${r.at}] ${r.status}: ${r.reason || r.err || '-'}`)
          }
        }
      } else {
        lines.push('', `_Belum ada event story (status@broadcast) yang diterima bot sejak restart terakhir._`)
      }
      return reply(lines.join('\n'))
    }

    if (['on', 'aktif', 'enable', '1'].includes(act)) {
      autosw.setRead(true)
      return reply(
        `✅ *AUTO READ STORY AKTIF.*\n` +
        `_Bot akan otomatis membaca semua story/status WA baru._\n` +
        `_Ketik \`${prefix}${command} cek\` setelah ada story baru untuk cek lognya._`
      )
    }

    if (['off', 'mati', 'nonaktif', 'disable', '0'].includes(act)) {
      autosw.setRead(false)
      return reply('❌ *AUTO READ STORY DIMATIKAN.*')
    }

    return reply(`❌ Gunakan \`${prefix}${command} on\`, \`${prefix}${command} off\`, atau \`${prefix}${command} cek\`.`)
  }
}
