// lib/viewonce.js — Penangkap, Cache, Auto-RVO, DM Owner & Diagnostik View-Once untuk Amor Md
'use strict'

const pino = require('pino')
const Baileys = require('./baileys')
const { createStore } = require('./store')
const { userOf, getContextInfo } = require('./utils')

const logger = pino({ level: 'silent' })
const store = createStore('rvo', { auto: {}, dm: false })

const MAX_CACHE = 150
const CACHE_TTL = 2 * 60 * 60 * 1000 // 2 jam

const cache = new Map()        // stanzaId -> rec
const latestByChat = new Map() // chatJid -> stanzaId

const stats = {
  seen: 0,
  byChat: {},
  ok: 0,
  fail: 0,
  lastError: ''
}

const SUPPORTED_MEDIA = ['imageMessage', 'videoMessage', 'audioMessage']

function rvoEnabled(jid) {
  return !!store.data.auto?.[jid]
}

function setRvo(jid, on) {
  if (!store.data.auto || typeof store.data.auto !== 'object') store.data.auto = {}
  if (on) store.data.auto[jid] = true
  else delete store.data.auto[jid]
  store.save()
  return !!on
}

function rvoDm() {
  return !!store.data.dm
}

function setRvoDm(on) {
  store.data.dm = !!on
  store.save()
  return !!on
}

function ownerDmJid(sock) {
  const cfgNum = String(global.ownernumber || (Array.isArray(global.owner) ? global.owner[0] : '') || '').replace(/\D/g, '')
  if (cfgNum && cfgNum.length >= 8) return `${cfgNum}@s.whatsapp.net`
  const botNum = userOf(sock?.user?.id || '')
  return botNum ? `${botNum}@s.whatsapp.net` : ''
}

function pruneCache() {
  const now = Date.now()
  for (const [id, rec] of cache) {
    if (now - rec.at > CACHE_TTL) cache.delete(id)
  }
  while (cache.size > MAX_CACHE) {
    const oldestKey = cache.keys().next().value
    if (!oldestKey) break
    cache.delete(oldestKey)
  }
}

// Bongkar semua pembungkus view-once / ephemeral / futureProof di Baileys
function extractMediaPayload(rawMessage, { allowRegularMedia = false } = {}) {
  let cur = rawMessage
  let isViewOnce = false

  for (let depth = 0; depth < 12 && cur && typeof cur === 'object'; depth++) {
    if (cur.viewOnceMessage?.message) {
      isViewOnce = true
      cur = cur.viewOnceMessage.message
      continue
    }
    if (cur.viewOnceMessageV2?.message) {
      isViewOnce = true
      cur = cur.viewOnceMessageV2.message
      continue
    }
    if (cur.viewOnceMessageV2Extension?.message) {
      isViewOnce = true
      cur = cur.viewOnceMessageV2Extension.message
      continue
    }
    if (cur.ephemeralMessage?.message) {
      cur = cur.ephemeralMessage.message
      continue
    }
    if (cur.documentWithCaptionMessage?.message) {
      cur = cur.documentWithCaptionMessage.message
      continue
    }
    if (cur.editedMessage?.message) {
      cur = cur.editedMessage.message
      continue
    }
    if (cur.deviceSentMessage?.message) {
      cur = cur.deviceSentMessage.message
      continue
    }
    if (cur.associatedChildMessage?.message) {
      cur = cur.associatedChildMessage.message
      continue
    }
    break
  }

  if (!cur || typeof cur !== 'object') return null

  for (const mtype of SUPPORTED_MEDIA) {
    const media = cur[mtype]
    if (!media || typeof media !== 'object') continue
    if (media.viewOnce) isViewOnce = true
    if (!isViewOnce && !allowRegularMedia) continue
    const hasSource = !!(media.url || media.directPath)
    return {
      mtype,
      media,
      isViewOnce,
      hasSource,
      caption: media.caption || '',
      mimetype: media.mimetype || '',
      ptt: !!media.ptt
    }
  }
  return null
}

async function downloadBuffer(sock, extracted, msgLike) {
  const errs = []
  const kind = extracted.mtype === 'imageMessage'
    ? 'image'
    : extracted.mtype === 'videoMessage'
      ? 'video'
      : 'audio'

  if (typeof Baileys.downloadContentFromMessage === 'function') {
    try {
      const stream = await Baileys.downloadContentFromMessage(extracted.media, kind)
      const chunks = []
      for await (const chunk of stream) chunks.push(chunk)
      const buf = Buffer.concat(chunks)
      if (buf.length > 0) return buf
      errs.push('downloadContentFromMessage: buffer kosong')
    } catch (e) {
      errs.push(`downloadContentFromMessage: ${e?.message || e}`)
    }
  }

  if (typeof Baileys.downloadMediaMessage === 'function' && msgLike) {
    try {
      const wrappedMsg = {
        key: msgLike.key || {},
        message: { [extracted.mtype]: extracted.media }
      }
      const buf = await Baileys.downloadMediaMessage(
        wrappedMsg,
        'buffer',
        {},
        { logger, reuploadRequest: sock?.updateMediaMessage }
      )
      if (Buffer.isBuffer(buf) && buf.length > 0) return buf
      errs.push('downloadMediaMessage: buffer kosong')
    } catch (e) {
      errs.push(`downloadMediaMessage: ${e?.message || e}`)
    }
  }

  if (!extracted.hasSource && !errs.some((x) => /url|directpath/i.test(x))) {
    errs.unshift('No valid media URL or directPath present in message')
  }

  const err = new Error(errs[errs.length - 1] || 'Gagal mengunduh media sekali-lihat')
  err.notes = errs
  throw err
}

function observe(sock, msg, upsertType = 'notify') {
  try {
    if (!msg?.message || !msg?.key?.id) return false
    const jid = msg.key.remoteJid
    if (!jid || jid === 'status@broadcast' || jid.endsWith('@broadcast') || jid.endsWith('@newsletter')) return false

    const ts = Number(msg.messageTimestamp || 0)
    if (upsertType === 'append' && ts > 0 && Date.now() / 1000 - ts > 300) return false

    const extracted = extractMediaPayload(msg.message, { allowRegularMedia: false })
    if (!extracted) return false

    const id = msg.key.id
    if (cache.has(id)) return true

    pruneCache()
    stats.seen++
    stats.byChat[jid] = (stats.byChat[jid] || 0) + 1

    const sender = jid.endsWith('@g.us')
      ? (msg.key.participant || msg.participant || '')
      : (msg.key.fromMe ? (sock.user?.id || '') : jid)

    const rec = {
      id,
      jid,
      sender,
      pushName: msg.pushName || '',
      fromMe: !!msg.key.fromMe,
      mtype: extracted.mtype,
      caption: extracted.caption,
      mimetype: extracted.mimetype,
      ptt: extracted.ptt,
      buffer: null,
      error: null,
      at: Date.now(),
      pending: null
    }

    rec.pending = (async () => {
      try {
        const buf = await downloadBuffer(sock, extracted, msg)
        rec.buffer = buf
        stats.ok++
        console.log(`[RVO] tersimpan ke cache (${rec.mtype}, ${(buf.length / 1024).toFixed(1)} KB) id=${id}`)
        return buf
      } catch (e) {
        rec.error = String(e?.message || e)
        stats.fail++
        stats.lastError = rec.error.slice(0, 140)
        console.log(`[RVO] gagal unduh cache ${id}:`, rec.error)
        return null
      } finally {
        rec.pending = null
      }
    })()

    cache.set(id, rec)
    latestByChat.set(jid, id)

    if (rvoEnabled(jid) && !msg.key.fromMe) {
      rec.pending.then(async (buf) => {
        if (!buf) return
        try {
          await reveal(sock, jid, rec, {
            quoted: msg,
            note: 'auto-rvo aktif',
            to: rvoDm() ? ownerDmJid(sock) : ''
          })
        } catch (e) {
          console.log('[RVO AUTO] gagal kirim:', e?.message || e)
        }
      }).catch(() => {})
    }

    return true
  } catch (err) {
    console.log('[RVO OBSERVE]', err?.message || err)
    return false
  }
}

function lastViewOnce(jid) {
  pruneCache()
  const id = latestByChat.get(jid)
  if (id && cache.has(id)) return cache.get(id)
  let latest = null
  for (const rec of cache.values()) {
    if (rec.jid === jid && (!latest || rec.at > latest.at)) latest = rec
  }
  return latest
}

async function resolveForRvo(sock, { jid, msg, stanzaId, quotedMessage }) {
  const notes = []

  if (stanzaId && cache.has(stanzaId)) {
    const rec = cache.get(stanzaId)
    if (rec.pending) await rec.pending
    if (Buffer.isBuffer(rec.buffer) && rec.buffer.length > 0) {
      return { rec }
    }
    notes.push(`Cache ID ${stanzaId}: ${rec.error || 'buffer tidak tersedia'}`)
  } else if (stanzaId) {
    notes.push(`Cache memori: tidak ada entri untuk ID ${stanzaId} (masuk sebelum bot online / bukan view-once saat diterima)`)
  }

  const ci = getContextInfo(msg) || {}
  const qMsg = quotedMessage || ci.quotedMessage
  if (qMsg) {
    const extracted = extractMediaPayload(qMsg, { allowRegularMedia: true })
    if (extracted) {
      try {
        const msgLike = {
          key: {
            remoteJid: jid,
            id: stanzaId || ci.stanzaId,
            participant: ci.participant
          },
          message: qMsg
        }
        const buf = await downloadBuffer(sock, extracted, msgLike)
        stats.ok++
        const rec = {
          id: stanzaId || ci.stanzaId || '',
          jid,
          sender: ci.participant || (jid.endsWith('@g.us') ? '' : jid),
          pushName: '',
          mtype: extracted.mtype,
          caption: extracted.caption,
          mimetype: extracted.mimetype,
          ptt: extracted.ptt,
          buffer: buf,
          at: Date.now()
        }
        return { rec }
      } catch (e) {
        stats.fail++
        stats.lastError = String(e?.message || e).slice(0, 140)
        notes.push(`Unduh langsung quoted: ${stats.lastError}`)
        if (Array.isArray(e.notes)) notes.push(...e.notes.map((x) => `  • ${x}`))
      }
    } else {
      notes.push('Pesan yang di-reply tidak memuat payload media (kemungkinan sudah dibuka / dilucuti WhatsApp)')
    }
  } else {
    notes.push('Tidak ada payload quotedMessage')
  }

  const err = new Error('Media sekali-lihat tidak ditemukan atau sudah dihapus server WhatsApp.')
  err.notes = notes
  throw err
}

async function reveal(sock, fromJid, rec, { quoted, note = '', to = '' } = {}) {
  if (!rec) throw new Error('Data media sekali-lihat kosong.')
  if (rec.pending) await rec.pending
  if (!Buffer.isBuffer(rec.buffer) || !rec.buffer.length) {
    throw new Error(rec.error || 'Buffer media kosong / gagal diunduh.')
  }

  const dest = to || fromJid
  const isDmRoute = !!to && to !== fromJid
  const senderNum = userOf(rec.sender || '')
  const mentions = rec.sender && senderNum ? [rec.sender] : []

  const metaLines = ['👁️ *READ VIEW-ONCE*']
  if (senderNum) metaLines.push(`• Pengirim : @${senderNum}`)
  if (isDmRoute) metaLines.push(`• Asal Chat : ${fromJid.endsWith('@g.us') ? 'Grup' : 'Chat Pribadi'} (${fromJid})`)
  if (note) metaLines.push(`• Info : _${note}_`)
  if (rec.caption) metaLines.push('', rec.caption)
  const caption = metaLines.join('\n')

  const sendOpts = !isDmRoute && quoted ? { quoted } : {}

  if (rec.mtype === 'imageMessage') {
    await sock.sendMessage(dest, { image: rec.buffer, caption, mentions }, sendOpts)
  } else if (rec.mtype === 'videoMessage') {
    await sock.sendMessage(dest, { video: rec.buffer, caption, mentions }, sendOpts)
  } else if (rec.mtype === 'audioMessage') {
    await sock.sendMessage(
      dest,
      { audio: rec.buffer, mimetype: rec.mimetype || 'audio/ogg; codecs=opus', ptt: !!rec.ptt },
      sendOpts
    )
    if (isDmRoute || note) {
      await sock.sendMessage(dest, { text: caption, mentions }).catch(() => {})
    }
  } else {
    throw new Error(`Tipe media tidak didukung: ${rec.mtype}`)
  }

  return { dest, isDmRoute }
}

function viewOnceStats(jid) {
  pruneCache()
  return {
    seen: stats.seen,
    here: stats.byChat[jid] || 0,
    ok: stats.ok,
    fail: stats.fail,
    lastError: stats.lastError,
    cached: cache.size
  }
}

module.exports = {
  observe,
  lastViewOnce,
  resolveForRvo,
  reveal,
  rvoEnabled,
  setRvo,
  rvoDm,
  setRvoDm,
  ownerDmJid,
  viewOnceStats
}
