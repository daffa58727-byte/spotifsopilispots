// .tema — ganti tema tampilan kartu Rich HTML eksklusif The Daxx Life
'use strict'
const theme = require('../../lib/theme')
const uimode = require('../../lib/uimode')
const fmt = require('../../lib/fmt')

module.exports = {
  name: 'tema',
  command: ['tema', 'theme', 'gayatampilan'],
  category: 'info',
  emoji: '🎨',
  desc: 'Lihat & ganti tema kartu Rich HTML The Daxx Life',
  usage: '.tema rich <nama> | warna <tema|kategori> | reset',
  async run({ args, prefix, reply, isOwner }) {
    const sub = String(args[0] || '').toLowerCase()
    const val = args[1]
    const cur = theme.richId()
    const richList = Object.entries(theme.RICH).map(
      ([id, t]) => `${t.emoji} *${id}* — ${t.name}${id === cur ? '  ✅' : ''}`
    )

    if (!sub) {
      return reply(
        fmt.card({
          icon: '🎨',
          status: 'Theme Studio',
          title: 'TEMA RICH THE DAXX LIFE',
          rows: [
            ['Mode Tampilan', uimode.get().toUpperCase(), '🎛️'],
            ['Tema Aktif', `${theme.rich().emoji} ${theme.rich().name}`, '♦️'],
            ['Mode Warna', theme.unify() ? 'Satu Tema' : 'Per Kategori', '🌈']
          ],
          sections: [{ head: '8 Tema Eksklusif', lines: richList }],
          tip: `Ganti tema: ${prefix}tema rich bloodmoon  |  Reset: ${prefix}tema reset`
        })
      )
    }

    if (!isOwner) return reply('👑 Hanya Owner The Daxx Life yang dapat mengganti tema global.')

    if (sub === 'reset') {
      theme.setRich('crimson')
      theme.setUnify(true)
      return reply('✅ Tema berhasil direset ke *♦️ Crimson Obsidian (Gelap Default)*!')
    }
    if (sub === 'warna') {
      const v = String(val || '').toLowerCase()
      if (!['tema', 'kategori'].includes(v)) return reply(`Pilih: *${prefix}tema warna tema* atau *${prefix}tema warna kategori*`)
      theme.setUnify(v === 'tema')
      return reply(`✅ Mode warna kartu diatur ke *${v.toUpperCase()}*.`)
    }
    if (sub === 'rich') {
      const id = theme.setRich(val)
      if (!id) return reply(`❌ Tema "${val || ''}" tidak ditemukan. Cek daftar dengan *${prefix}tema*`)
      return reply(`✅ Tema kartu Rich diubah ke *${theme.RICH[id].emoji} ${theme.RICH[id].name}*! Ketik *${prefix}menu* untuk melihat hasilnya.`)
    }
    return reply(`Gunakan: *${prefix}tema*, *${prefix}tema rich <nama>*, atau *${prefix}tema reset*`)
  }
}
