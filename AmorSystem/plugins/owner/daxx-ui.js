'use strict'
const fmt = require('../../lib/fmt')

module.exports = {
  name: 'daxxui',
  command: ['daxxui', 'daxxtheme'],
  category: 'owner',
  emoji: '🎨',
  desc: 'Atur gaya tampilan UI eksklusif The Daxx Life secara instan',
  usage: '.daxxui <crimson|cyber|minimal|royal>',
  owner: true,
  async run(ctx) {
    const { args, prefix } = ctx
    const opt = String(args[0] || '').toLowerCase()

    if (opt && fmt.PRESETS[opt]) {
      const p = fmt.setPreset(opt)
      return ctx.reply(
        fmt.card({
          icon: p.badge,
          status: 'UI Diperbarui',
          title: `GAYA ${p.name}`,
          text: 'Seluruh tampilan kartu teks *The Daxx Life* sekarang memakai gaya ini secara real-time!',
          rows: [['Preset Aktif', `${p.badge} ${p.name}`, '🎨']]
        })
      )
    }

    const cur = fmt.getUiStore().data.preset || 'crimson'
    const lines = Object.entries(fmt.PRESETS).map(
      ([k, v]) => `${k === cur ? '✅' : v.badge} *${prefix}daxxui ${k}* — ${v.name}`
    )
    return ctx.reply(
      fmt.card({
        icon: '🎨',
        title: 'THE DAXX LIFE UI CONTROLLER',
        sections: [{ head: 'Pilih Gaya Bingkai UI', lines }],
        tip: `Gaya saat ini: ${cur.toUpperCase()}`
      })
    )
  }
}
