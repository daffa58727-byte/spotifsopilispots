'use strict'
const { makeFeature, senderName, randInt } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'kartumember',
  command: ['kartumember'],
  subcat: 'studio',
  emoji: '🪪',
  desc: 'Cetak gambar Kartu Member VIP Komunitas bergaya Crimson-Gold!',
  usage: '.kartumember Nama|NamaKomunitas|Jabatan',
  async handler(ctx, fmt) {
    const [name, comm, role] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    return sendVisualCard(ctx, fmt, {
      w: 920, h: 500, bg1: '#090609', bg2: '#1f080e', accent: '#dc2626',
      header: `${(comm || 'THE DAXX LIFE COMMUNITY').toUpperCase()} • VIP PASS`,
      badge: 'VERIFIED',
      title: (name || senderName(ctx)).toUpperCase(),
      subtitle: `ROLE: ${(role || 'VIP MEMBER').toUpperCase()}`,
      twoCol: true,
      barcode: true,
      rows: [
        ['Nomor Anggota', `VIP-${randInt(1000, 9999)}`],
        ['Bergabung', fmt.nowWib().slice(0, 11)],
        ['Nomor WA', `+${fmt.jidNum(ctx.sender)}`],
        ['Status', 'AKTIF • PRIORITAS']
      ]
    })
  }
})
