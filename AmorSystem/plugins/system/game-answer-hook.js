// plugins/system/game-answer-hook.js — Menjalankan answerHandler / before untuk semua game e1 & e7 yang belum ter-hook
'use strict'

const reg = require('../../lib/adapter/modreg')
const e3 = require('../../lib/adapter/e3')

const E1_GAMES = [
  'game/tebakdrakor',
  'game/tebakgambar',
  'game/tebakgame',
  'game/tebakgd',
  'game/tebakhewan',
  'game/tebakkalimat',
  'game/tebaklagu',
  'game/tebakmakanan',
  'game/tebaknegara',
  'game/tebakpikiran',
  'game/tebakprofesi',
  'game/tictactoev2'
]

const E7_GAMES = [
  { rel: 'game/bns', mode: 'sock' },
  { rel: 'game/tebakanime', mode: 'obj' },
  { rel: 'game/lengkapikalimat', mode: 'before' }
]

let extDbCache = undefined
function getExtDb() {
  if (extDbCache !== undefined) return extDbCache
  try {
    const mod = require('../../lib/ext/src/lib/vanxone-database.js')
    extDbCache = typeof mod.getDatabase === 'function' ? mod.getDatabase() : null
  } catch {
    extDbCache = null
  }
  return extDbCache
}

module.exports = {
  name: 'daxx-game-answer-hook',
  hook: true,
  async passive(ctx) {
    const { sock, msg, from, body, prefix, isOwner } = ctx
    if (!body || !msg?.message || !from) return false
    if (prefix && body.startsWith(prefix)) return false
    // Abaikan pesan soal / balasan otomatis bot sendiri
    if (msg.key?.fromMe && (!isOwner || /⏱️|❓ \*SOAL\*|💡 Petunjuk|Sisa waktu:/i.test(body))) return false

    const reply = (text, chatId, options = {}) =>
      sock.sendMessage(chatId || from, { text: String(text), ...options }, { quoted: msg })

    let m = null
    const ensureM = () => {
      if (!m) {
        e3.extend(sock)
        m = e3.buildM(sock, { ...ctx, text: body, args: body.trim().split(/\s+/), command: '' }, reply, true)
        m.text = body
        m.body = body
      }
      return m
    }

    // 1. Engine 1 games (answerHandler(m, sock))
    for (const rel of E1_GAMES) {
      let mod
      try { mod = await reg.get('engine1', rel) } catch { continue }
      const fn = mod?.answerHandler || mod?.default?.answerHandler
      if (typeof fn !== 'function') continue
      try {
        const res = await fn(ensureM(), sock)
        if (res === true) return true
      } catch (err) {
        console.log(`[GAME-HOOK e1:${rel}]`, err?.message || err)
      }
    }

    // 2. Engine 7 games (bns, tebakanime, lengkapikalimat)
    for (const item of E7_GAMES) {
      let mod
      try { mod = await reg.get('engine7', item.rel) } catch { continue }
      try {
        if (item.mode === 'sock') {
          const fn = mod?.answerHandler || mod?.default?.answerHandler
          if (typeof fn === 'function' && (await fn(ensureM(), sock)) === true) return true
        } else if (item.mode === 'obj') {
          const fn = mod?.answerHandler || mod?.default?.answerHandler
          if (typeof fn === 'function' && (await fn(ensureM(), { sock, db: getExtDb() })) === true) return true
        } else if (item.mode === 'before') {
          const fn = mod?.handler?.before || mod?.before || mod?.default?.before
          if (typeof fn === 'function') {
            const bm = ensureM()
            // hanya jalankan jika memang ada sesi lengkapikalimat aktif
            if (sock.lengkapikalimat && sock.lengkapikalimat[from]) {
              const res = await fn.call(sock, bm)
              if (res === true) return true
            }
          }
        }
      } catch (err) {
        console.log(`[GAME-HOOK e7:${item.rel}]`, err?.message || err)
      }
    }

    return false
  }
}
