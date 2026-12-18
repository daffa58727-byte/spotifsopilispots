'use strict'
const { makeFeature, pick } = require('../../lib/eksklusif/core')

const REPLIES = [
  'Makasih ya sudah mau cerita. Rasanya memang berat kadang-kadang, tapi kamu sudah bertahan sejauh ini — itu luar biasa. Tarik napas pelan, istirahat sebentar ya. 🤍',
  'Aku dengar kok ceritamu. Wajar banget merasa capek atau jenuh. Nggak semua hal harus beres hari ini; pelan-pelan satu langkah aja sudah cukup keren! ✨',
  'Semangat terus ya! Badai yang lagi kamu lewati sekarang bakal jadi cerita betapa kuatnya kamu di masa depan. Jangan lupa minum air & jaga kesehatanmu. 🌿',
  'Valid banget perasaanmu itu. Kalau hari ini terasa penuh, kasih izin buat dirimu sendiri buat rehat tanpa merasa bersalah ya. Besok kita mulai lagi dengan energi baru! 🌙'
]

module.exports = makeFeature({
  name: 'curhat',
  command: ['curhat'],
  subcat: 'sosial',
  emoji: '🫂',
  desc: 'Ruang curhat santai dengan respon hangat & penguat saat lagi capek/galau',
  usage: '.curhat <ceritakan apa yang kamu rasakan>',
  async handler(ctx, fmt) {
    if (!ctx.text) throw new Error('Ceritakan apa saja yang lagi ada di pikiranmu: .curhat Hari ini capek banget...')
    return ctx.reply(fmt.card({ icon: '🫂', status: 'Ruang Aman', title: 'PELUK HANGAT UNTUKMU', text: pick(REPLIES) }))
  }
})
