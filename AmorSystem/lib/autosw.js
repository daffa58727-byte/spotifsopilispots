// lib/autosw.js — Auto Read & Auto React Status/Story WA v2 (Full Diagnostic + Multi-Strategy Read/React)
'use strict'

const fs = require('fs')
const path = require('path')
const { userOf } = require('./utils')

const DB_DIR = path.join(__dirname, '..', 'database')
const DB_FILE = path.join(DB_DIR, 'autosw.json')
const DEFAULT_EMOJIS = ['🔥', '❤️', '😍', '👍', '✨']

const SKIP_TYPES = new Set([
  'protocolMessage',
  'reactionMessage',
  'pollUpdateMessage',
  'senderKeyDistributionMessage'
])

const seenStatus = new Set()
const recentLogs = [] // Ring buffer max 8 entri untuk .autoreactsw cek / .autoreadsw cek
const stats = {
  received: 0,
  skipped: 0,
  readOk: 0,
  readFail: 0,
  reactOk: 0,
  reactFail: 0,
  lastAt: 0
}

let state = {
  read: false,
  react: false,
  emojis: ['🔥']
}

function pushLog(entry) {
  recentLogs.unshift({ at: new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' }), ...entry })
  if (recentLogs.length > 8) recentLogs.pop()
}

function loadState() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))
      if (parsed && typeof parsed === 'object') {
        state = {
          read: !!parsed.read,
          react: !!parsed.react,
          emojis: Array.isArray(parsed.emojis) && parsed.emojis.length ? parsed.emojis : ['🔥']
        }
        return
      }
    }
  } catch {}

  try {
    const db = require('./ext/src/lib/vanxone-database.js').getDatabase?.()
    if (db && typeof db.setting === 'function') {
      const oldRead = db.setting('autoReadSW')
      const oldReact = db.setting('autoReactSW')
      if (oldRead?.enabled) state.read = true
      if (oldReact?.enabled) {
        state.react = true
        if (oldReact.emoji) state.emojis = [oldReact.emoji]
      }
    }
  } catch {}
}
loadState()

function saveState() {
  try {
    fs.mkdirSync(DB_DIR, { recursive: true })
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2))
  } catch (err) {
    console.log('[AUTOSW] gagal menyimpan:', err.message)
  }

  try {
    const db = require('./ext/src/lib/vanxone-database.js').getDatabase?.()
    if (db && typeof db.setting === 'function') {
      db.setting('autoReadSW', { enabled: state.read })
      db.setting('autoReactSW', { enabled: state.react, emoji: state.emojis[0] || '🔥' })
      db.save?.()
    }
  } catch {}
}

// Baca konfigurasi terkini (utamakan database/autosw.json, fallback vanxone-database jika autosw.json belum pernah dibuat)
function getEffectiveConfig() {
  if (!fs.existsSync(DB_FILE)) {
    try {
      const db = require('./ext/src/lib/vanxone-database.js').getDatabase?.()
      if (db && typeof db.setting === 'function') {
        const oldRead = db.setting('autoReadSW')
        const oldReact = db.setting('autoReactSW')
        if (typeof oldRead?.enabled === 'boolean') state.read = oldRead.enabled
        if (typeof oldReact?.enabled === 'boolean') {
          state.react = oldReact.enabled
          if (oldReact.emoji && !state.emojis.length) state.emojis = [oldReact.emoji]
        }
      }
    } catch {}
  }
  return { ...state, emojis: [...state.emojis] }
}

function getConfig() {
  return getEffectiveConfig()
}

function setRead(enabled) {
  state.read = !!enabled
  saveState()
  return getConfig()
}

function setReact(enabled, emojis) {
  state.react = !!enabled
  if (Array.isArray(emojis) && emojis.length) {
    state.emojis = emojis.slice(0, 15)
  } else if (typeof emojis === 'string' && emojis.trim()) {
    state.emojis = emojis.trim().split(/[\s,|]+/).filter(Boolean).slice(0, 15)
  }
  if (!state.emojis.length) state.emojis = ['🔥']
  saveState()
  return getConfig()
}

function getDiagnostics() {
  return {
    config: getEffectiveConfig(),
    stats: { ...stats },
    recent: [...recentLogs]
  }
}

function normalizeJid(jid) {
  if (!jid) return ''
  const s = String(jid).trim()
  if (/:\d+@/.test(s)) {
    const [u, srv] = s.split('@')
    return `${u.split(':')[0]}@${srv}`
  }
  return s
}

async function resolveStatusParticipant(sock, msg) {
  const raw = normalizeJid(msg?.key?.participant || msg?.participant || '')
  const alt = normalizeJid(
    msg?.key?.participantAlt ||
    msg?.key?.participantPn ||
    msg?.key?.senderPn ||
    msg?.participantAlt ||
    ''
  )
  let pnJid = ''

  if (alt && alt.endsWith('@s.whatsapp.net')) {
    pnJid = alt
  } else if (raw && raw.endsWith('@s.whatsapp.net')) {
    pnJid = raw
  } else if (raw && raw.endsWith('@lid')) {
    try {
      const mapped = await sock.signalRepository?.lidMapping?.getPNForLID?.(raw).catch(() => null)
      if (mapped) pnJid = normalizeJid(mapped)
    } catch {}
    if (!pnJid) {
      try {
        const lidMod = require('./ext/src/lib/vanxone-lid.js')
        const cached = lidMod?.getCachedJid?.(raw) || lidMod?.lidToJid?.(raw)
        if (cached && String(cached).endsWith('@s.whatsapp.net')) pnJid = normalizeJid(cached)
      } catch {}
    }
  }

  return { raw, alt, pnJid, primary: pnJid || raw }
}

async function handleStatus(sock, msg, upsertType = 'notify') {
  try {
    const cfg = getEffectiveConfig()
    const key = msg?.key
    if (!key?.id || key.remoteJid !== 'status@broadcast') return

    stats.received++
    stats.lastAt = Date.now()

    if (!cfg.read && !cfg.react) {
      stats.skipped++
      return
    }

    if (key.fromMe) {
      stats.skipped++
      pushLog({ status: 'skip', reason: 'story dari nomor bot sendiri (fromMe)', type: upsertType })
      return
    }

    if (!msg.message) {
      stats.skipped++
      pushLog({ status: 'skip', reason: 'msg.message kosong (gagal dekripsi / stub)', type: upsertType, from: key.participant || '-' })
      console.log(`[AUTOSW] Skip: msg.message kosong dari ${key.participant || '-'}`)
      return
    }

    const mtypes = Object.keys(msg.message).filter((k) => k !== 'messageContextInfo')
    if (!mtypes.length || mtypes.every((k) => SKIP_TYPES.has(k))) {
      stats.skipped++
      return
    }

    const ts = Number(msg.messageTimestamp || 0)
    const ageSec = ts > 0 ? Math.floor(Date.now() / 1000 - ts) : 0
    if (upsertType === 'append' && ageSec > 1800) {
      stats.skipped++
      pushLog({ status: 'skip', reason: `story lama (${ageSec}d, append)`, from: key.participant || '-' })
      return
    }

    if (seenStatus.has(key.id)) return
    seenStatus.add(key.id)
    if (seenStatus.size > 500) seenStatus.delete(seenStatus.values().next().value)

    const { raw, alt, pnJid, primary } = await resolveStatusParticipant(sock, msg)
    if (!primary) {
      stats.skipped++
      pushLog({ status: 'skip', reason: 'participant kosong', type: upsertType })
      console.log('[AUTOSW] Skip: participant kosong pada key:', JSON.stringify(key))
      return
    }

    // Jeda natural ringan (0.6 - 1.4 detik)
    await new Promise((r) => setTimeout(r, 600 + Math.floor(Math.random() * 800)))

    let readResult = 'off'
    let reactResult = 'off'
    const errs = []

    // 1. AUTO READ STORY
    if (cfg.read || cfg.react) {
      let ok = false
      const exactPart = key.participant || raw
      const receiptTargets = [...new Set([exactPart, raw, pnJid].filter(Boolean))]

      if (typeof sock.sendReceipt === 'function') {
        for (const t of receiptTargets) {
          try {
            await sock.sendReceipt('status@broadcast', t, [key.id], 'read')
            ok = true
          } catch (e) {
            errs.push(`sendReceipt(${t}): ${e?.message || e}`)
          }
        }
      }

      if (typeof sock.readMessages === 'function') {
        try {
          await sock.readMessages([key])
          ok = true
        } catch (e) {
          errs.push(`readMessages: ${e?.message || e}`)
        }
      }

      if (ok) {
        stats.readOk++
        readResult = 'OK'
      } else {
        stats.readFail++
        readResult = 'GAGAL'
      }
      console.log(`[AUTOREADSW] ${readResult} -> @${userOf(primary)} | raw=${raw} | pn=${pnJid || '-'} | type=${mtypes[0]}`)
    }

    // 2. AUTO REACT STORY
    if (cfg.react) {
      await new Promise((r) => setTimeout(r, 500 + Math.floor(Math.random() * 700)))
      const pool = cfg.emojis.length ? cfg.emojis : DEFAULT_EMOJIS
      const emoji = pool[Math.floor(Math.random() * pool.length)]

      const myPn = normalizeJid(sock.user?.id || sock.authState?.creds?.me?.id || '')
      const myLid = normalizeJid(sock.user?.lid || sock.authState?.creds?.me?.lid || '')
      const rawSend = typeof sock.__rawSend === 'function' ? sock.__rawSend : sock.sendMessage.bind(sock)

      // statusJidList: WA membutuhkan PN (@s.whatsapp.net) untuk enkripsi perangkat; hanya pakai LID jika PN tidak ada
      const statusJidList = pnJid
        ? [...new Set([pnJid, myPn].filter(Boolean))]
        : [...new Set([raw, alt, myPn, myLid].filter(Boolean))]

      // Key asli yang dikirim WhatsApp (remoteJid + id + fromMe + participant asli)
      const exactKey = {
        remoteJid: 'status@broadcast',
        id: key.id,
        fromMe: false,
        participant: key.participant || raw
      }

      let reactOk = false
      try {
        await rawSend(
          'status@broadcast',
          {
            react: {
              text: emoji,
              key: exactKey,
              senderTimestampMs: Date.now()
            }
          },
          { statusJidList, broadcast: true }
        )
        reactOk = true
        reactResult = `OK (${emoji})`
        console.log(`[AUTOREACTSW] OK ${emoji} -> @${userOf(primary)} (list: ${statusJidList.join(',')})`)
      } catch (e1) {
        errs.push(`react1: ${e1?.message || e1}`)
        // Fallback: coba participant berupa PN jika berbeda dari key asli
        if (pnJid && exactKey.participant !== pnJid) {
          try {
            await rawSend(
              'status@broadcast',
              {
                react: {
                  text: emoji,
                  key: { ...exactKey, participant: pnJid },
                  senderTimestampMs: Date.now()
                }
              },
              { statusJidList, broadcast: true }
            )
            reactOk = true
            reactResult = `OK-PN (${emoji})`
            console.log(`[AUTOREACTSW] OK-PN ${emoji} -> @${userOf(primary)}`)
          } catch (e2) {
            errs.push(`react2: ${e2?.message || e2}`)
          }
        }
      }

      if (reactOk) stats.reactOk++
      else {
        stats.reactFail++
        reactResult = 'GAGAL'
        console.log(`[AUTOREACTSW] GAGAL -> @${userOf(primary)}:`, errs.join(' | '))
      }
    }

    pushLog({
      status: 'done',
      from: `@${userOf(primary)}`,
      raw,
      pn: pnJid || '-',
      mtype: mtypes[0],
      read: readResult,
      react: reactResult,
      err: errs.length ? errs[errs.length - 1].slice(0, 120) : ''
    })
  } catch (err) {
    console.log('[AUTOSW ERROR]', err?.message || err)
    pushLog({ status: 'error', err: String(err?.message || err).slice(0, 120) })
  }
}

module.exports = { getConfig, setRead, setReact, getDiagnostics, handleStatus }
