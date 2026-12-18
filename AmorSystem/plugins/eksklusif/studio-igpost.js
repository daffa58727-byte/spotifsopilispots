'use strict'
const { makeFeature, senderName, randInt } = require('../../lib/eksklusif/core')
const { sendVisualCard } = require('../../lib/eksklusif/canvas')

module.exports = makeFeature({
  name: 'igpost',
  command: ['igpost'],
  subcat: 'studio',
  emoji: '📸',
  desc: 'Buat gambar mockup Postingan Instagram aesthetic dengan caption & likes!',
  usage: '.igpost Username|Caption Keren',
  async handler(ctx, fmt) {
    const [user, cap] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    const uname = (user || senderName(ctx)).replace(/\s+/g, '_').toLowerCase()
    const caption = cap || 'Menikmati hari dengan tenang, fokus ke hal yang bikin bahagia.'
    const likes = randInt(1200, 98500).toLocaleString('id-ID')
    return sendVisualCard(ctx, fmt, {
      w: 840, h: 640, light: true, bg1: '#ffffff', bg2: '#fafafa', accent: '#e1306c',
      header: `@${uname}  •  VERIFIED`,
      badge: 'FOLLOWING',
      title: `"${caption}"`,
      titleSize: 34,
      subtitle: `❤️ ${likes} likes   •   💬 ${randInt(45, 900)} comments`,
      rows: [['Lokasi', 'Indonesia • Aesthetic Feed'], ['Waktu', 'Baru saja']],
      footer: 'INSTAGRAM MOCKUP • THE DAXX LIFE STUDIO'
    })
  }
})
