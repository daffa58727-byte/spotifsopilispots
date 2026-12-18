// plugins/downloader/play.js — Putar & unduh audio YouTube (Smart Original/Variant Filter + Anti-Salah Audio)
'use strict'

const fs = require('fs')
const path = require('path')
const axios = require('axios')
const { fetchAndSend } = require('../../lib/mediadl')
const ytLite = require('../../lib/youtube')
const ytultra = require('../../lib/ytultra')
const cobaltpool = require('../../lib/cobaltpool')

let yts = null
try { yts = require('yt-search') } catch {}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const CACHE_DIR = path.join(process.cwd(), 'database', 'cache', 'audio')
try { fs.mkdirSync(CACHE_DIR, { recursive: true }) } catch {}

// Kata kunci varian non-original (DJ, koplo, cover, remix, breakbeat, dll.)
// Jika user TIDAK mengetik kata-kata ini di query, hasil varian akan ditolak/dipenalti.
// Jika user MENGETIK (mis. ".play dj ...", ".play breakbeat ...", ".play koplo ..."), filter otomatis di-bypass!
const VARIANT_RE = /\b(dj|koplo|cover|remix|breakbeat|jedag\s*jedug|jj|dangdut|funkot|slowed|reverb|sped\s*up|speed\s*up|nightcore|karaoke|instrumental|acoustic|akustik|live|mashup|parody|bootleg|bass\s*boost|8d|lofi|lo-fi|piano\s*version|guitar\s*version|violin|orchestra|tribute|remake|versi\s+cewek|versi\s+cowok|full\s*bass|thai\s*style|jedag|amv|fmv|gmv|edit|edits|tiktok|shorts|reaction|velocity|capcut)\b/i

function formatViews(n) {
  if (typeof n === 'string') return n || '0'
  if (!n) return '0'
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B'
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M'
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K'
  return String(n)
}

function safeName(s) {
  return String(s || 'audio').replace(/[\\/:*?"<>|\n\r]+/g, '_').trim().slice(0, 80)
}

function cachePaths(videoId) {
  const safe = String(videoId || '').replace(/[^A-Za-z0-9_-]/g, '')
  if (!safe) return null
  return {
    audio: path.join(CACHE_DIR, `yt-${safe}.mp3`),
    meta: path.join(CACHE_DIR, `yt-${safe}.json`),
    thumb: path.join(CACHE_DIR, `yt-${safe}.jpg`)
  }
}

async function readCache(videoId) {
  const p = cachePaths(videoId)
  if (!p) return null
  try {
    const [audio, metaRaw] = await Promise.all([
      fs.promises.readFile(p.audio),
      fs.promises.readFile(p.meta, 'utf8')
    ])
    if (audio.length < 15 * 1024) return null
    const thumb = await fs.promises.readFile(p.thumb).catch(() => null)
    return { audio, meta: JSON.parse(metaRaw), thumb }
  } catch {
    return null
  }
}

async function writeCache(videoId, audio, meta, thumb) {
  const p = cachePaths(videoId)
  if (!p || !Buffer.isBuffer(audio) || audio.length < 15 * 1024 || audio.length > 40 * 1024 * 1024) return
  try {
    await fs.promises.writeFile(p.audio, audio)
    await fs.promises.writeFile(p.meta, JSON.stringify(meta || {}))
    if (Buffer.isBuffer(thumb) && thumb.length > 1000) await fs.promises.writeFile(p.thumb, thumb)
  } catch {}
}

function pickBestCandidate(candidates, query) {
  if (!Array.isArray(candidates) || !candidates.length) return null
  const wantsVariant = VARIANT_RE.test(query)

  // Jika user memang mencari DJ / breakbeat / koplo / cover / remix,
  // bypass filter original dan langsung ambil hasil paling relevan dari YouTube!
  if (wantsVariant) return candidates[0]

  const scored = candidates.map((v, idx) => {
    const title = String(v.title || '')
    const author = String(v.author || v.channel || '')
    const combined = `${title} ${author}`
    let score = Math.max(0, 20 - idx * 2) // pertahankan relevansi urutan awal YouTube

    // Tolak keras DJ / koplo / cover / remix / breakbeat jika user tidak memintanya
    if (VARIANT_RE.test(combined)) score -= 200

    // Prioritaskan sumber resmi / audio asli
    if (/-\s*topic$/i.test(author)) score += 60
    if (/vevo/i.test(author)) score += 45
    if (/official\s*(audio|music\s*video|lyric|video|\bmv\b)/i.test(title)) score += 35

    // Hindari video terlalu pendek (< 30s) atau kompilasi panjang (> 15 menit)
    const sec = Number(v.seconds || 0)
    if (sec > 0 && sec < 40) score -= 40
    if (sec > 900) score -= 50

    return { v, score }
  })

  scored.sort((a, b) => b.score - a.score)
  return scored[0].v
}

async function searchVideo(query) {
  // Jika user langsung kirim URL YouTube
  const idFromUrl = ytLite.videoIdFrom ? ytLite.videoIdFrom(query) : null
  if (yts) {
    try {
      if (idFromUrl) {
        const v = await yts({ videoId: idFromUrl })
        if (v?.url) {
          return {
            videoId: v.videoId || idFromUrl,
            title: v.title,
            url: v.url,
            thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${idFromUrl}/hqdefault.jpg`,
            views: v.views || 0,
            ago: v.ago || '-',
            author: v.author?.name || '-',
            duration: v.timestamp || '-',
            seconds: Number(v.seconds || 0)
          }
        }
      }
      const r = await yts(query)
      if (r?.videos?.length) {
        const list = r.videos.slice(0, 10).map((v) => ({
          videoId: v.videoId || ytLite.videoIdFrom?.(v.url) || '',
          title: v.title,
          url: v.url,
          thumbnail: v.thumbnail || (v.videoId ? `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg` : ''),
          views: v.views || 0,
          ago: v.ago || '-',
          author: v.author?.name || '-',
          duration: v.timestamp || v.duration?.timestamp || '-',
          seconds: Number(v.seconds || v.duration?.seconds || 0)
        }))
        const picked = pickBestCandidate(list, query)
        if (picked) return picked
      }
    } catch (e) {
      console.log('[PLAY] yt-search gagal, pakai fallback lib/youtube:', e.message)
    }
  }

  const list = await ytLite.search(query, 8)
  if (!list?.length) throw new Error('Video/lagu tidak ditemukan di YouTube.')
  const mapped = list.map((it) => ({
    videoId: it.id || it.videoId || ytLite.videoIdFrom?.(it.url) || '',
    title: it.title,
    url: it.url,
    thumbnail: it.thumb,
    views: it.views || 0,
    ago: it.published || '-',
    author: it.channel || it.author || '-',
    duration: it.duration || '-',
    seconds: Number(it.seconds || 0)
  }))
  return pickBestCandidate(mapped, query) || mapped[0]
}

function findAudioUrl(data, depth = 0) {
  if (!data || depth > 6) return null
  if (typeof data === 'string') {
    return /^https?:\/\/.+/i.test(data) && !/\.(jpg|jpeg|png|webp|svg)(\?|$)/i.test(data) ? data : null
  }
  if (Array.isArray(data)) {
    for (const item of data) {
      const f = findAudioUrl(item, depth + 1)
      if (f) return f
    }
    return null
  }
  if (typeof data !== 'object') return null
  const keys = ['download_url', 'downloadUrl', 'download', 'audioUrl', 'audio_url', 'mp3', 'dl', 'url', 'link']
  for (const k of keys) {
    if (!data[k]) continue
    const v = data[k]
    if (typeof v === 'string' && /^https?:\/\//i.test(v) && !/\.(jpg|jpeg|png|webp)(\?|$)/i.test(v)) return v
    const f = findAudioUrl(v, depth + 1)
    if (f) return f
  }
  for (const v of Object.values(data)) {
    const f = findAudioUrl(v, depth + 1)
    if (f) return f
  }
  return null
}

async function fetchValidAudio(url, extraHeaders = {}) {
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 90000,
    maxRedirects: 5,
    maxContentLength: 60 * 1024 * 1024,
    headers: { 'User-Agent': UA, Accept: '*/*', ...extraHeaders },
    validateStatus: (s) => s >= 200 && s < 300
  })
  const buf = Buffer.from(res.data)
  const ct = String(res.headers['content-type'] || '').toLowerCase()
  if (buf.length < 20 * 1024 || ct.includes('text/html') || ct.includes('application/json')) {
    throw new Error('Respons bukan file audio valid')
  }
  const head4 = buf.subarray(0, 4).toString('latin1')
  const isMp3 = buf.subarray(0, 3).toString('latin1') === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
  const isMp4 = buf.subarray(4, 8).toString('latin1') === 'ftyp'
  const isOgg = head4 === 'OggS'
  const isWav = head4 === 'RIFF'
  const isWebm = head4 === '\x1aE\xdf\xa3'
  if (!isMp3 && !isMp4 && !isOgg && !isWav && !isWebm && !ct.startsWith('audio/')) {
    throw new Error('Format bukan audio')
  }
  const mimetype = isMp3 ? 'audio/mpeg' : isOgg ? 'audio/ogg' : isWav ? 'audio/wav' : isWebm ? 'audio/webm' : isMp4 ? 'audio/mp4' : 'audio/mpeg'
  return { buffer: buf, mimetype }
}

async function tryLoaderTo(ytUrl) {
  const key = global.loaderkey || 'dfcb6d76f2f6a9894gjkege8a4ab232222'
  const { data } = await axios.get('https://p.savenow.to/ajax/download.php', {
    params: { copyright: 0, format: 'mp3', url: ytUrl, api: key },
    headers: { 'User-Agent': UA },
    timeout: 25000
  })
  if (!data?.success || !data?.id) throw new Error('loader.to gagal init')
  for (let i = 0; i < 18; i++) {
    await new Promise((r) => setTimeout(r, 2000))
    const prog = await axios.get('https://p.savenow.to/ajax/progress.php', {
      params: { id: data.id },
      headers: { 'User-Agent': UA },
      timeout: 15000
    }).then((r) => r.data).catch(() => null)
    if (prog?.download_url) return await fetchValidAudio(prog.download_url)
    if (prog?.progress >= 1000 && !prog?.download_url) break
  }
  throw new Error('loader.to timeout')
}

async function tryYtUltra(ytUrl) {
  const { medias } = await ytultra.fetchMedias(ytUrl)
  const picked = ytultra.pick(medias, { audio: true })
  if (!picked?.url) throw new Error('ytultra audio kosong')
  return await fetchValidAudio(picked.url)
}

async function tryCobalt(ytUrl) {
  const res = await cobaltpool.resolve(ytUrl, { audio: true, tries: 3 })
  if (!res?.url) throw new Error('cobalt kosong')
  return await fetchValidAudio(res.url)
}

// HANYA gunakan endpoint ytmp3 berbasis URL persis (tidak pakai ytplay2?q= yang mencari ulang & sering salah kirim DJ/cover!)
async function tryPublicApis(ytUrl) {
  const endpoints = [
    { name: 'siputzx', url: `https://api.siputzx.my.id/api/d/ytmp3?url=${encodeURIComponent(ytUrl)}` },
    { name: 'deline', url: `https://api.deline.web.id/downloader/ytmp3?url=${encodeURIComponent(ytUrl)}` },
    { name: 'kyzzz', url: `https://api.kyzzz.xyz/api/downloader/ytmp3?url=${encodeURIComponent(ytUrl)}` },
    { name: 'izuka', url: `https://my.izuka-api.xyz/api/downloader/ytmp3?url=${encodeURIComponent(ytUrl)}` }
  ]
  const errs = []
  for (const ep of endpoints) {
    try {
      const { data } = await axios.get(ep.url, { headers: { 'User-Agent': UA }, timeout: 25000 })
      const dlUrl = findAudioUrl(data)
      if (!dlUrl) throw new Error('URL audio kosong')
      return await fetchValidAudio(dlUrl)
    } catch (e) {
      errs.push(`${ep.name}: ${e.message}`)
    }
  }
  throw new Error(errs.slice(0, 3).join(' | '))
}

async function fetchThumb(video) {
  const urls = [
    video.videoId ? `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg` : null,
    video.thumbnail
  ].filter(Boolean)
  for (const u of urls) {
    try {
      const res = await axios.get(u, { responseType: 'arraybuffer', timeout: 12000 })
      const buf = Buffer.from(res.data)
      if (buf.length > 1000) return buf
    } catch {}
  }
  return null
}

module.exports = {
  name: 'play',
  command: ['play', 'playaudio', 'putar', 'lagu'],
  category: 'downloader',
  emoji: '🎵',
  desc: 'Cari & putar musik dari YouTube (audio selalu sinkron dengan video yang ditampilkan)',
  usage: '.play <judul lagu / link YouTube>',
  energi: 1,
  selfReact: true,
  async run({ sock, msg, from, text, prefix, reply }) {
    const brand = global.botname || 'Amor Md'
    const query = String(text || '').trim()
    if (!query) {
      return reply(
        `> ✦ 📖 Panduan\n\n` +
        `> 「 🎵 PLAY MUSIC 」\n\n` +
        `> ◇ \`${prefix}play komang\`\n` +
        `> ◇ \`${prefix}play dj komang\`\n` +
        `> ◇ \`${prefix}play https://youtu.be/...\`\n\n` +
        `> ◈ *${brand}*`
      )
    }

    const react = (emoji) => sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {})
    await react('⏳')

    try {
      const video = await searchVideo(query)
      const thumbBuf = await fetchThumb(video)

      const caption = [
        `> ✦ 🎵 *NOW PLAYING*`,
        ``,
        `> ◇ Judul : *${video.title}*`,
        `> ◇ Channel : ${video.author}`,
        `> ◇ Durasi : ${video.duration}`,
        `> ◇ Views : ${formatViews(video.views)}`,
        `> ◇ Link : ${video.url}`,
        `> ◈ *${brand}*`
      ].join('\n')

      // Cek cache lokal dulu
      const cached = video.videoId ? await readCache(video.videoId) : null
      if (cached) {
        await sock.sendMessage(from, { image: cached.thumb || thumbBuf || { url: video.thumbnail }, caption }, { quoted: msg }).catch(() => {})
        await sock.sendMessage(from, {
          audio: cached.audio,
          mimetype: 'audio/mpeg',
          ptt: false,
          fileName: `${safeName(video.title)}.mp3`
        }, { quoted: msg })
        await react('✅')
        return
      }

      // Kirim info lagu terlebih dahulu
      await sock.sendMessage(from, {
        image: thumbBuf || { url: video.thumbnail },
        caption: `${caption}\n\n> _⏳ Sedang mengunduh audio..._`
      }, { quoted: msg }).catch(() => {})

      // Cascade multi-engine langsung dari video.url yang persis sama
      const engines = [
        ['loader.to', () => tryLoaderTo(video.url)],
        ['ytultra', () => tryYtUltra(video.url)],
        ['cobalt', () => tryCobalt(video.url)],
        ['public-apis', () => tryPublicApis(video.url)]
      ]

      let audioResult = null
      const failLog = []
      for (const [name, fn] of engines) {
        try {
          audioResult = await fn()
          if (audioResult?.buffer) break
        } catch (e) {
          failLog.push(`${name}: ${e.message}`)
          console.log(`[PLAY] engine ${name} gagal:`, e.message)
        }
      }

      if (audioResult?.buffer) {
        await sock.sendMessage(from, {
          audio: audioResult.buffer,
          mimetype: audioResult.mimetype || 'audio/mpeg',
          ptt: false,
          fileName: `${safeName(video.title)}.mp3`
        }, { quoted: msg })
        if (video.videoId) {
          writeCache(video.videoId, audioResult.buffer, video, thumbBuf).catch(() => {})
        }
        await react('✅')
        return
      }

      // Cadangan terakhir: lib/mediadl (yt-dlp + bin/cookies.txt)
      try {
        await fetchAndSend(sock, from, msg, video.url, { audio: true, max: 1 })
        await react('✅')
        return
      } catch (eYtdlp) {
        failLog.push(`yt-dlp: ${eYtdlp.message}`)
      }

      throw new Error(`Semua server audio sedang sibuk.\nDetail: ${failLog.slice(0, 3).join(' • ')}`)
    } catch (err) {
      console.error('[PLAY ERROR]:', err)
      await react('❌')
      return reply(`> ✦ ❌ *PLAY GAGAL*\n> ◇ ${err.message || 'Gagal mengambil audio.'}\n> ◈ *${brand}*`)
    }
  }
}
