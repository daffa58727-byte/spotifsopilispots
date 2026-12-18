// lib/ttautodl.js — Auto-download video/slide + audio TikTok otomatis tanpa prefix .tt (Toggle ON/OFF)
'use strict'

const fs = require('fs')
const path = require('path')

const STATE_FILE = path.join(__dirname, '..', 'database', 'autott.json')

function loadState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const data = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))
      if (data && typeof data.enabled === 'boolean') return data
    }
  } catch {}
  return { enabled: false }
}

function saveState(state) {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true })
    fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2))
  } catch {}
}

let autoTtState = loadState()

function isAutoTikTokEnabled() {
  return !!autoTtState.enabled
}

function setAutoTikTokEnabled(val) {
  autoTtState.enabled = !!val
  saveState(autoTtState)
  return autoTtState.enabled
}

const TT_LINK_RE = /https?:\/\/(?:(?:vt|vm)\.tiktok\.com\/[A-Za-z0-9._\-/?=&%#]+|(?:www\.)?tiktok\.com\/@[\w.-]+\/(?:video|photo)\/\d+[^\s]*)/i
const seenLinks = new Map()
const SEEN_TTL = 60 * 1000

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

function extractText(msg) {
  const m = msg?.message
  if (!m || typeof m !== 'object') return ''
  const unwrapped =
    m.viewOnceMessage?.message ||
    m.viewOnceMessageV2?.message ||
    m.ephemeralMessage?.message ||
    m.documentWithCaptionMessage?.message ||
    m
  return (
    unwrapped.conversation ||
    unwrapped.extendedTextMessage?.text ||
    unwrapped.imageMessage?.caption ||
    unwrapped.videoMessage?.caption ||
    ''
  )
}

function formatNumber(num = 0) {
  return Number(num || 0).toLocaleString('id-ID')
}

function formatDuration(sec = 0) {
  const s = Number(sec) || 0
  const m = Math.floor(s / 60).toString().padStart(2, '0')
  const rem = Math.floor(s % 60).toString().padStart(2, '0')
  return `${m}:${rem}`
}

async function fetchTikTokData(url) {
  try {
    const res = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`, {
      signal: AbortSignal.timeout(25000),
      headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    })
    const json = await res.json().catch(() => null)
    if (json?.data) return json.data
  } catch {}

  if (typeof global.fetchApi === 'function') {
    try {
      const apiRes = await global.fetchApi('siputzx', 'api/d/tiktok', { url })
      if (apiRes?.data) {
        const d = apiRes.data
        return {
          title: d.title || d.desc || '-',
          play_count: d.stats?.playCount || d.play_count || 0,
          duration: d.duration || 0,
          author: d.author || {},
          play: d.video || d.no_watermark || d.play || d.play_url,
          music: d.music || d.audio || d.music_url,
          images: d.images || d.photo || d.images_url
        }
      }
    } catch {}
  }

  return null
}

async function sendTikTokAudio(sock, from, msg, data) {
  const audio = data?.music_info?.play || data?.music || data?.audio || data?.music_url
  if (!audio) return
  try {
    const audioUrl = audio.startsWith('http') ? audio : `https://www.tikwm.com${audio}`
    const safeTitle = String(data?.title || 'tiktok_audio').replace(/[\\/:*?"<>|\n\r]+/g, ' ').trim().slice(0, 60)
    await sock.sendMessage(
      from,
      {
        audio: { url: audioUrl },
        mimetype: 'audio/mpeg',
        fileName: `${safeTitle || 'tiktok_audio'}.mp3`
      },
      { quoted: msg }
    )
  } catch (e) {
    console.log('[TT-AUTODL] gagal kirim audio:', e?.message || e)
  }
}

async function handlePassiveTikTok(sock, msg, { from, body }) {
  try {
    if (!isAutoTikTokEnabled()) return false
    if (!msg?.message || !msg?.key?.id || !from) return false
    if (from === 'status@broadcast' || from.endsWith('@newsletter')) return false

    const rawText = String(body || extractText(msg) || '').trim()
    if (!rawText) return false

    const match = rawText.match(TT_LINK_RE)
    if (!match) return false

    const url = match[0]
    const dedupKey = `${from}:${msg.key.id}:${url}`
    const now = Date.now()
    for (const [k, ts] of seenLinks) {
      if (now - ts > SEEN_TTL) seenLinks.delete(k)
    }
    if (seenLinks.has(dedupKey)) return true
    seenLinks.set(dedupKey, now)

    await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } }).catch(() => {})

    const data = await fetchTikTokData(url)
    const videoUrl = data?.play || data?.video || data?.no_watermark || data?.play_url || data?.video_url
    const images = Array.isArray(data?.images) ? data.images.filter(Boolean) : []
    const authorName = data?.author?.nickname || data?.author?.unique_id || '-'
    const brand = global.botname || 'Amor Md'

    if (images.length) {
      for (let i = 0; i < images.length; i++) {
        const caption = i === 0 ? [
          `> ✦ 🖼️ *TIKTOK PHOTO SLIDE*`,
          `> ◇ Judul : ${data?.title || '-'}`,
          `> ◇ Uploader : ${authorName}`,
          `> ◇ Total Foto : ${images.length}`,
          `> ◇ Views : ${formatNumber(data?.play_count)}`,
          `> ◈ *${brand}*`
        ].join('\n') : undefined

        await sock.sendMessage(
          from,
          {
            image: { url: images[i] },
            caption
          },
          { quoted: msg }
        )
        if (i < images.length - 1) await delay(1200)
      }

      // Auto-kirim audio TikTok untuk slide foto juga!
      await sendTikTokAudio(sock, from, msg, data)
      await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {})
      return true
    }

    if (!videoUrl) {
      await sock.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
      await sock.sendMessage(
        from,
        { text: `> ✦ ❌ Gagal mengunduh video TikTok dari link tersebut.\n> ◈ *${brand}*` },
        { quoted: msg }
      ).catch(() => {})
      return true
    }

    const caption = [
      `> ✦ 🎬 *TIKTOK VIDEO DOWNLOADER*`,
      `> ◇ Judul : ${data?.title || '-'}`,
      `> ◇ Uploader : ${authorName}`,
      `> ◇ Durasi : ${formatDuration(data?.duration)}`,
      `> ◇ Views : ${formatNumber(data?.play_count)}`,
      `> ◈ *${brand}*`
    ].join('\n')

    await sock.sendMessage(
      from,
      {
        video: { url: videoUrl },
        caption,
        mimetype: 'video/mp4'
      },
      { quoted: msg }
    )

    // Auto-kirim audio TikTok persis seperti fitur .tt biasa!
    await sendTikTokAudio(sock, from, msg, data)

    await sock.sendMessage(from, { react: { text: '✅', key: msg.key } }).catch(() => {})
    return true
  } catch (err) {
    console.log('[TT-AUTODL]', err?.message || err)
    await sock.sendMessage(from, { react: { text: '❌', key: msg.key } }).catch(() => {})
    return true
  }
}

module.exports = { handlePassiveTikTok, isAutoTikTokEnabled, setAutoTikTokEnabled, TT_SHORT_LINK_RE: TT_LINK_RE, TT_LINK_RE }
