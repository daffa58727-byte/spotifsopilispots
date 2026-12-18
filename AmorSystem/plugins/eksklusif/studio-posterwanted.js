'use strict'
const { makeFeature, senderName, randInt } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'posterwanted',
  command: ['posterwanted'],
  subcat: 'studio',
  emoji: '🤠',
  desc: 'Cetak gambar Poster BURONAN / WANTED klasik lengkap nilai Bounty!',
  usage: '.posterwanted Nama|Bounty|Kasus Kocak',
  async handler(ctx, fmt) {
    const [name, bounty, crime] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    return sendVisualCard(ctx, fmt, {
      w: 820, h: 600, light: true, bg1: '#f5e6c8', bg2: '#e2c997', accent: '#7c2d12',
      header: '★  WANTED — DEAD OR ALIVE  ★',
      badge: 'HIGH BOUNTY',
      title: (name || senderName(ctx)).toUpperCase(),
      titleSize: 52,
      subtitle: `REWARD: ${bounty || '฿ ' + randInt(50, 999) + '.000.000'}`,
      body: `KASUS: ${crime || 'Terlalu keren, sering menghilang tanpa kabar di grup, dan dicari karena bikin kangen!'}`,
      footer: 'MARINE / SHERIFF OFFICE • THE DAXX LIFE'
    })
  }
})
