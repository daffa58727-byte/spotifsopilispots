'use strict'
// plugins/search/ttsearch.js — Cari & kirim video TikTok (6-Engine Fallback)
const axios = require('axios')

const formatNum = (n = 0) => Number(n || 0).toLocaleString('id-ID')
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function fixUrl(u, base = 'https://www.tikwm.com') {
  if (!u || typeof u !== 'string') return ''
  const s = u.trim()
  if (!s) return ''
  if (s.startsWith('http://') || s.startsWith('https://')) return s
  if (s.startsWith('//')) return 'https:' + s
  if (s.startsWith('/')) return base + s
  return ''
}

function normalizeList(rawList, base = 'https://www.tikwm.com') {
  if (!Array.isArray(rawList)) return []
  return rawList
    .map((v) => {
      if (!v || typeof v !== 'object') return null
      const videoUrl = fixUrl(
        v.play || v.video || v.no_watermark || v.wmplay || v.link || v.url || v.video_url || v.media?.play || '',
        base
      )
      if (!videoUrl) return null
      return {
        title: String(v.title || v.desc || v.caption || '-').slice(0, 180),
        author: v.author?.nickname || v.author?.unique_id || v.author?.name || (typeof v.author === 'string' ? v.author : '-'),
        plays: v.play_count || v.stats?.plays || v.stats?.playCount || v.views || 0,
        likes: v.digg_count || v.stats?.likes || v.stats?.diggCount || v.likes || 0,
        videoUrl
      }
    })
    .filter(Boolean)
}

async function searchTikTokVideos(query, count = 5) {
  // Mesin 1: api-cloud.my.id/search/tiktok (tercepat & paling stabil)
  try {
    const res = await axios.get(`https://api-cloud.my.id/search/tiktok?q=${encodeURIComponent(query)}`, {
      timeout: 20000,
      headers: { 'User-Agent': UA }
    })
    const raw = res?.data?.result || res?.data?.data?.videos || res?.data?.data || []
    const items = normalizeList(raw)
    if (items.length) return items.slice(0, count)
  } catch (e) {
    console.log('[TTSEARCH] api-cloud fallback:', e.message)
  }

  // Mesin 2: api.siputzx.my.id/api/s/tiktok (langsung)
  try {
    const res = await axios.get(`https://api.siputzx.my.id/api/s/tiktok?query=${encodeURIComponent(query)}`, {
      timeout: 20000,
      headers: { 'User-Agent': UA }
    })
    const raw = res?.data?.data || res?.data?.result || []
    const items = normalizeList(raw)
    if (items.length) return items.slice(0, count)
  } catch (e) {
    console.log('[TTSEARCH] siputzx direct fallback:', e.message)
  }

  // Mesin 3: api.azbry.com/api/search/ttsearch
  try {
    const res = await axios.get(`https://api.azbry.com/api/search/ttsearch?q=${encodeURIComponent(query)}`, {
      timeout: 20000,
      headers: { 'User-Agent': UA }
    })
    const raw = res?.data?.result || res?.data?.data || []
    const items = normalizeList(raw)
    if (items.length) return items.slice(0, count)
  } catch (e) {
    console.log('[TTSEARCH] azbry fallback:', e.message)
  }

  // Mesin 4: tikwm.com POST
  try {
    const form = new URLSearchParams({ keywords: query, count: String(count), cursor: '0', HD: '1' })
    const res = await axios.post('https://www.tikwm.com/api/feed/search', form.toString(), {
      timeout: 20000,
      headers: {
        'User-Agent': UA,
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'Accept': 'application/json, text/javascript, */*; q=0.01',
        'Origin': 'https://www.tikwm.com',
        'Referer': 'https://www.tikwm.com/'
      }
    })
    const raw = res?.data?.data?.videos || []
    const items = normalizeList(raw)
    if (items.length) return items.slice(0, count)
  } catch (e) {
    console.log('[TTSEARCH] tikwm POST fallback:', e.message)
  }

  // Mesin 5: revid.ai/api/tiktok-search + tikwm resolver
  try {
    const res = await axios.post(
      'https://www.revid.ai/api/tiktok-search',
      { keywords: query, filtersFast: ['nbChar > 10'], extraParams: { sort: '' } },
      { timeout: 20000, headers: { 'Content-Type': 'application/json', 'User-Agent': UA } }
    )
    const raw = res?.data?.videos || res?.data?.data || res?.data?.results || []
    const items = normalizeList(raw)
    if (items.length) return items.slice(0, count)
  } catch (e) {
    console.log('[TTSEARCH] revid fallback:', e.message)
  }

  return []
}

module.exports = {
  name: 'ttsearch',
  command: ['ttsearch', 'tiktoksearch', 'searchtiktok', 'tts'],
  category: 'search',
  emoji: '🎵',
  desc: 'Cari video TikTok berdasarkan kata kunci (6 mesin cadangan)',
  usage: '.ttsearch <kata kunci>',
  async run({ sock, msg, from, text, prefix, command, react, reply }) {
    const brand = global.botname || 'Amor Md'
    const query = String(text || '').trim()
    if (!query) {
      return reply(
        `> ✦ 📖 Panduan\n\n` +
        `> 「 🎵 TIKTOK SEARCH 」\n\n` +
        `> ◇ Format : ${prefix}${command} <kata kunci>\n` +
        `> ◇ Contoh : ${prefix}${command} honkai\n\n` +
        `> ◈ *${brand}*`
      )
    }

    if (react) await react('🔍')
    try {
      const videos = await searchTikTokVideos(query, 5)
      if (!videos.length) {
        if (react) await react('❌')
        return reply(`> ✦ ❌ Tidak ditemukan video TikTok untuk : *${query}*\n> ◇ Semua server pencarian sedang padat, coba kata kunci lain.\n> ◈ *${brand}*`)
      }

      const maxSend = Math.min(videos.length, 3)
      for (let i = 0; i < maxSend; i++) {
        const v = videos[i]
        const caption = [
          `> ✦ 🎵 *TIKTOK SEARCH (${i + 1}/${maxSend})*`,
          `> ◇ Judul : ${v.title}`,
          `> ◇ Uploader : ${v.author}`,
          `> ◇ Views : ${formatNum(v.plays)} • Likes : ${formatNum(v.likes)}`,
          `> ◈ *${brand}*`
        ].join('\n')

        await sock.sendMessage(
          from,
          {
            video: { url: v.videoUrl },
            mimetype: 'video/mp4',
            caption
          },
          { quoted: msg }
        )
        if (i < maxSend - 1) await delay(1200)
      }

      if (react) await react('✅')
    } catch (err) {
      if (react) await react('❌')
      return reply(`> ✦ ❌ Gagal mencari TikTok\n> ◇ ${err.message}\n> ◈ *${brand}*`)
    }
  }
}
