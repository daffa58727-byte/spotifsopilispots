'use strict'
const { makeFeature, senderName } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'kartumabar',
  command: ['kartumabar'],
  subcat: 'studio',
  emoji: '🎮',
  desc: 'Cetak gambar Kartu Profil Gamer / ID Mabar (Game, Nick, Role, Rank, ID)!',
  usage: '.kartumabar Game|Nickname|Role|Rank|ID',
  async handler(ctx, fmt) {
    const [game, nick, role, rank, gid] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    if (!game) throw new Error('Contoh: .kartumabar Mobile Legends|DaxxPro|Jungler|Mythic Glory|123456789')
    return sendVisualCard(ctx, fmt, {
      w: 940, h: 520, bg1: '#050816', bg2: '#1a0918', accent: '#ef4444',
      header: `GAMER ID CARD  •  ${game.toUpperCase()}`,
      badge: 'OPEN MABAR',
      title: (nick || senderName(ctx)).toUpperCase(),
      subtitle: `RANK: ${(rank || 'PRO PLAYER').toUpperCase()}`,
      twoCol: true,
      rows: [
        ['Main Role', role || 'All Role'],
        ['In-Game ID', gid || 'Tanya di Chat'],
        ['Jadwal Mabar', 'Malam 20.00 - 23.00 WIB'],
        ['Status', 'SIAP PUSH RANK!']
      ],
      footer: 'ESPORTS PROFILE CARD • THE DAXX LIFE'
    })
  }
})
