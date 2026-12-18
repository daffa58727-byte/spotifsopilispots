// Hook jawaban game tebak-tebakan (tanpa prefix — mendukung member & nomor bot/owner)
'use strict'
const Q = require('../../lib/adapter/quiz.js')

module.exports = {
  name: 'vanxone-quiz-hook',
  hook: true,
  passive: async ({ sock, msg, from, sender, body, prefix, isOwner }) => {
    if (!Q.games.has(from) || !body) return false
    if (prefix && body.startsWith(prefix)) return false
    if (msg.key?.fromMe && (!isOwner || /⏱️|❓ \*SOAL\*|🎉 \*BENAR!\*|⌛ \*Waktu habis!\*/i.test(body))) return false
    return Q.answer(sock, from, sender, msg, body)
  }
}
