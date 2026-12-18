'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')
const { IDE_KADO } = require('../../lib/eksklusif/partydata')

module.exports = makeFeature({
  name: 'idekado',
  command: ['idekado'],
  subcat: 'sosial',
  emoji: '🎁',
  desc: 'Rekomendasi ide kado anti-mainstream untuk teman, pacar, ortu, atau wisuda',
  usage: '.idekado [teman | pacar | ortu | wisuda]',
  async handler(ctx, fmt) {
    const k = String(ctx.args[0] || 'teman').toLowerCase()
    const pool = IDE_KADO[k] || IDE_KADO.teman
    return ctx.reply(fmt.card({
      icon: '🎁',
      title: `IDE KADO UNTUK ${k.toUpperCase()}`,
      rows: [['Rekomendasi Utama', `✨ *${pick(pool)}*`, '🎯']],
      sections: [{ head: 'Alternatif Lainnya', lines: pool.map((x, i) => `${i + 1}. ${x}`) }]
    }))
  }
})
