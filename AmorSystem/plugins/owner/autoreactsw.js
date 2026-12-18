// plugins/owner/autoreactsw.js — Auto react semua Status/Story WhatsApp (PN & LID) + Diagnostik
'use strict'

const autosw = require('../../lib/autosw')

function formatDiag(d) {
  const { config, stats, recent } = d
  const lines = [
    `📊 *DIAGNOSTIK AUTO STORY WA*`,
    `• Auto Read  : *${config.read ? '✅ ON' : '❌ OFF'}*`,
    `• Auto React : *${config.react ? '✅ ON' : '❌ OFF'}* (${config.emojis.join(' ')})`,
    `• Story Masuk: *${stats.received}* (skip: ${stats.skipped})`,
    `• Read OK/Err: *${stats.readOk}* / *${stats.readFail}*`,
    `• React OK/Err: *${stats.reactOk}* / *${stats.reactFail}*`
  ]
  if (recent.length) {
    lines.push('', `*Log Terakhir:*`)
    for (const r of recent.slice(0, 5)) {
      if (r.status === 'done') {
        lines.push(`• [${r.at}] ${r.from} (${r.mtype}) → Read:${r.read} | React:${r.react}${r.err ? `\n  ⚠️ ${r.err}` : ''}`)
      } else {
        lines.push(`• [${r.at}] ${r.status}: ${r.reason || r.err || '-'}`)
      }
    }
  } else {
    lines.push('', `_Belum ada event story (status@broadcast) yang diterima bot sejak restart terakhir._`)
  }
  return lines.join('\n')
}

module.exports = {
  name: 'autoreactsw',
  command: ['autoreactsw', 'autoreaksi', 'reactsw', 'autoreactstory'],
  category: 'owner',
  owner: true,
  desc: 'Auto react semua status/story WhatsApp (mendukung 1 atau banyak emoji acak + cek log)',
  usage: '.autoreactsw on [emoji...] | off | cek',
  async run({ args, prefix, command, reply }) {
    const cfg = autosw.getConfig()
    const act = String(args?.[0] || '').toLowerCase()
    const emojiArgs = (args || []).slice(1).join(' ').trim()

    if (!act) {
      return reply(
        `🔥 *AUTO REACT STORY WA*\n\n` +
        `• Status : *${cfg.react ? '✅ AKTIF (ON)' : '❌ MATI (OFF)'}*\n` +
        `• Emoji  : ${cfg.emojis.join(' ')}\n\n` +
        `*Cara pakai:*\n` +
        `• \`${prefix}${command} on\` — aktifkan (emoji saat ini)\n` +
        `• \`${prefix}${command} on 🔥 😍 ❤️\` — aktifkan + pilih emoji acak\n` +
        `• \`${prefix}${command} off\` — matikan\n` +
        `• \`${prefix}${command} cek\` — cek log story masuk & error`
      )
    }

    if (['cek', 'status', 'debug', 'log'].includes(act)) {
      return reply(formatDiag(autosw.getDiagnostics()))
    }

    if (['on', 'aktif', 'enable', '1'].includes(act)) {
      const updated = autosw.setReact(true, emojiArgs || undefined)
      return reply(
        `✅ *AUTO REACT STORY AKTIF*\n\n` +
        `• Emoji: ${updated.emojis.join(' ')}\n` +
        `_Bot akan otomatis memberi reaksi pada setiap story/status WA baru._\n` +
        `_Ketik \`${prefix}${command} cek\` setelah ada story baru untuk cek lognya._`
      )
    }

    if (['off', 'mati', 'nonaktif', 'disable', '0'].includes(act)) {
      autosw.setReact(false)
      return reply('❌ *AUTO REACT STORY DIMATIKAN.*')
    }

    if (!/^[a-z0-9]+$/i.test(act)) {
      const updated = autosw.setReact(true, args.join(' '))
      return reply(`✅ *AUTO REACT STORY AKTIF*\n• Emoji diubah ke: ${updated.emojis.join(' ')}`)
    }

    return reply(`❌ Gunakan \`${prefix}${command} on [emoji]\`, \`${prefix}${command} off\`, atau \`${prefix}${command} cek\`.`)
  }
}
