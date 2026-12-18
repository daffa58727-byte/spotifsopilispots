/**
 * Plugin: AudioSticker (Fast Encode + TikTok Link Support + Mode 1:1)
 * Author: OvaL • Enhanced for Amor Md
 * Channel: https://whatsapp.com/channel/0029Vb9fLIaCcW4kBde0TN0b
 * Don't delete this credits!
 */
'use strict'

const path = require('node:path')
const os = require('node:os')
const fs = require('node:fs/promises')
const { randomBytes } = require('node:crypto')
const { execFile } = require('node:child_process')
const { promisify } = require('node:util')
const axios = require('axios')

const Baileys = require('../../lib/baileys.js')
const { getMedia } = require('../../lib/utils.js')

const execFileAsync = promisify(execFile)
const proto = Baileys?.proto
const prepareWAMessageMedia = Baileys?.prepareWAMessageMedia

// Resolve ffmpeg binary (mendukung @ffmpeg-installer/ffmpeg, ffmpeg-static, atau ffmpeg sistem)
function resolveFfmpeg() {
  try {
    const inst = require('@ffmpeg-installer/ffmpeg')
    if (inst?.path) return inst.path
  } catch {}
  try {
    const stat = require('ffmpeg-static')
    if (typeof stat === 'string' && stat) return stat
  } catch {}
  return 'ffmpeg'
}

const FFMPEG_BIN = resolveFfmpeg()

// ==========================================
//                 CONFIG
// ==========================================

const MEDIA_DIR = path.resolve(__dirname, '../../media')
const STICKER_PATH = path.join(MEDIA_DIR, 'sticker.webp')

const MAX_VIDEO_SIZE = 25 * 1024 * 1024
const MAX_STICKER_SIZE = 950 * 1024
const TARGET_STICKER_SIZE = MAX_STICKER_SIZE - (8 * 1024)
const MAX_TIKTOK_SECONDS = 25

const TT_URL_RE = /https?:\/\/(?:(?:vt|vm)\.tiktok\.com\/[A-Za-z0-9._\-/?=&%#]+|(?:www\.|m\.)?tiktok\.com\/[^\s]+)/i
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const patchedTypes = new WeakSet()

const aestheticReply = (status, title, lines = []) => {
  const brand = String(global.botname || 'Amor Md')
  const out = [
    `> ✦ ${status}`,
    '',
    `> 「 ${title} 」`,
    ''
  ]
  for (const l of lines) {
    out.push(l.trim() === '' ? '' : `> ${l}`)
  }
  out.push('', `> ◈ *${brand}*`)
  return out.join('\n')
}

// ==========================================
// DOWNLOAD TIKTOK VIDEO (FAST)
// ==========================================

async function downloadTikTokVideo(url) {
  let videoUrl = ''

  // Mesin 1: tikwm.com API
  try {
    const form = new URLSearchParams({ url, hd: '0' })
    const res = await axios.post('https://www.tikwm.com/api/', form.toString(), {
      timeout: 20000,
      headers: {
        'User-Agent': UA,
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'Origin': 'https://www.tikwm.com',
        'Referer': 'https://www.tikwm.com/'
      }
    })
    const d = res?.data?.data
    const play = d?.play || d?.wmplay
    if (play) videoUrl = play.startsWith('http') ? play : `https://www.tikwm.com${play}`
  } catch (e) {
    console.log('[AUDIO STICKER] tikwm fallback:', e.message)
  }

  // Mesin 2: global.fetchApi('siputzx', 'api/d/tiktok')
  if (!videoUrl && typeof global.fetchApi === 'function') {
    try {
      const apiRes = await global.fetchApi('siputzx', 'api/d/tiktok', { url })
      const d = apiRes?.data
      videoUrl = d?.video || d?.no_watermark || d?.play || d?.play_url || ''
    } catch {}
  }

  if (!videoUrl) {
    throw new Error('Gagal mengambil video dari link TikTok tersebut.')
  }

  const vidRes = await axios.get(videoUrl, {
    responseType: 'arraybuffer',
    timeout: 35000,
    maxContentLength: MAX_VIDEO_SIZE,
    headers: { 'User-Agent': UA }
  })

  const buf = Buffer.from(vidRes.data)
  if (!buf.length) throw new Error('Video TikTok kosong.')
  return buf
}

// ==========================================
// STICKER METADATA / EXIF
// ==========================================

function addStickerMetadata(webp, config = {}) {
  if (config.enabled === false) return webp

  if (
    !Buffer.isBuffer(webp) ||
    webp.length < 20 ||
    webp.toString('ascii', 0, 4) !== 'RIFF' ||
    webp.toString('ascii', 8, 12) !== 'WEBP'
  ) {
    throw new Error('File animated WebP tidak valid.')
  }

  const metadata = {
    'sticker-pack-id': config.id || 'amor-md-audiosticker',
    'sticker-pack-name': config.pack || 'Amor Md Audio Sticker',
    'sticker-pack-publisher': config.author || 'Amor Md',
    emojis: Array.isArray(config.emojis) ? config.emojis : ['✨']
  }

  const jsonBuffer = Buffer.from(JSON.stringify(metadata), 'utf8')
  const exifHeader = Buffer.from([
    0x49, 0x49, 0x2A, 0x00,
    0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57,
    0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00,
    0x00, 0x00
  ])
  exifHeader.writeUIntLE(jsonBuffer.length, 14, 4)
  const exifData = Buffer.concat([exifHeader, jsonBuffer])

  const chunks = []
  let offset = 12
  let vp8xFound = false

  while (offset < webp.length) {
    if (offset + 8 > webp.length) throw new Error('Header chunk WebP tidak lengkap.')
    const type = webp.toString('ascii', offset, offset + 4)
    const size = webp.readUInt32LE(offset + 4)
    const paddedSize = size + (size % 2)
    const end = offset + 8 + paddedSize
    if (end > webp.length) throw new Error(`Chunk ${type} rusak.`)

    if (type === 'VP8X') {
      const chunk = Buffer.from(webp.subarray(offset, end))
      if (size < 10) throw new Error('Chunk VP8X tidak valid.')
      chunk[8] |= 0x08
      chunks.push(chunk)
      vp8xFound = true
    } else if (type !== 'EXIF') {
      chunks.push(Buffer.from(webp.subarray(offset, end)))
    }
    offset = end
  }

  if (!vp8xFound) throw new Error('VP8X tidak ditemukan. Pastikan output berupa animated WebP.')

  const exifChunk = Buffer.alloc(8 + exifData.length + (exifData.length % 2))
  exifChunk.write('EXIF', 0, 4, 'ascii')
  exifChunk.writeUInt32LE(exifData.length, 4)
  exifData.copy(exifChunk, 8)
  chunks.push(exifChunk)

  const result = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), ...chunks])
  result.writeUInt32LE(result.length - 8, 4)
  return result
}

// ==========================================
// PATCH AUDIO STICKER ENCODER
// ==========================================

function patchAudioStickerEncoder(Message) {
  const FutureProof = Message.FutureProofMessage || proto.FutureProofMessage
  const entries = [
    [Message, 'audioStickerMessage', 1074, FutureProof],
    [Message.StickerMessage, 'audioMessage', 210, Message.AudioMessage]
  ]

  for (const [Type, field, tag, Target] of entries) {
    if (!Type?.encode || !Target?.encode) {
      throw new Error(`Encoder protobuf ${field} tidak tersedia.`)
    }
    if (patchedTypes.has(Type)) continue

    const originalEncode = Type.encode
    Type.encode = function (message, writer) {
      if (!message?.[field]) return originalEncode(message, writer)
      return Target.encode(
        message[field],
        originalEncode(message, writer).uint32(tag).fork()
      ).ldelim()
    }
    patchedTypes.add(Type)
  }
}

// ==========================================
// VIDEO TO ANIMATED WEBP (FAST SMART PRESETS)
// ==========================================

async function convertVideo(inputPath, outputPath, { crop = false, maxSec = 0, isLarge = false } = {}) {
  // Gunakan compression_level 3 (3x-4x lebih cepat dari level 6) + preset adaptif agar tidak lama!
  const presets = isLarge
    ? [
        { fps: 20, size: 320, quality: 32 },
        { fps: 18, size: 256, quality: 25 },
        { fps: 15, size: 224, quality: 20 },
        { fps: 12, size: 192, quality: 16 }
      ]
    : [
        { fps: 24, size: 420, quality: 42 },
        { fps: 20, size: 320, quality: 32 },
        { fps: 18, size: 256, quality: 24 },
        { fps: 15, size: 224, quality: 18 },
        { fps: 12, size: 192, quality: 14 }
      ]

  let lastSize = 0
  let lastError = null

  for (const preset of presets) {
    try {
      await fs.rm(outputPath, { force: true })

      const filter = crop
        ? [
            `fps=${preset.fps}`,
            `crop='min(iw,ih)':'min(iw,ih)'`,
            `scale=${preset.size}:${preset.size}:flags=fast_bilinear`
          ].join(',')
        : [
            `fps=${preset.fps}`,
            `format=rgba`,
            `scale=${preset.size}:${preset.size}:force_original_aspect_ratio=decrease:flags=fast_bilinear`,
            `pad=${preset.size}:${preset.size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`
          ].join(',')

      const args = ['-y', '-i', inputPath]
      if (maxSec > 0) args.push('-t', String(maxSec))
      args.push(
        '-map', '0:v:0',
        '-an',
        '-sn',
        '-dn',
        '-vf', filter,
        '-c:v', 'libwebp',
        '-preset', 'default',
        '-quality', String(preset.quality),
        '-compression_level', '3',
        '-loop', '0',
        '-vsync', '0',
        '-threads', '0',
        outputPath
      )

      await execFileAsync(FFMPEG_BIN, args, {
        timeout: 120000,
        maxBuffer: 10 * 1024 * 1024
      })

      const stat = await fs.stat(outputPath)
      lastSize = stat.size

      console.log(
        `[AUDIO STICKER] ${crop ? '1:1' : 'FIT'} | ${preset.fps} FPS | ${preset.size}px | ${(lastSize / 1024).toFixed(2)} KB`
      )

      if (stat.size > 0 && stat.size <= TARGET_STICKER_SIZE) {
        return stat
      }
    } catch (error) {
      lastError = error
      console.error('[AUDIO STICKER] FFmpeg:', error.message)
    }
  }

  await fs.rm(outputPath, { force: true })

  if (lastSize > TARGET_STICKER_SIZE) {
    throw new Error(
      `Sticker terlalu besar setelah kompresi (${(lastSize / 1024).toFixed(2)} KB). Coba video berdurasi lebih pendek.`
    )
  }

  throw new Error(`Konversi video gagal.\n${lastError?.message || 'Hasil WebP kosong.'}`)
}

// ==========================================
// EXTRACT ORIGINAL AUDIO (FAST)
// ==========================================

async function extractAudio(inputPath, outputPath, { maxSec = 0 } = {}) {
  try {
    const args = ['-y', '-i', inputPath]
    if (maxSec > 0) args.push('-t', String(maxSec))
    args.push(
      '-map', '0:a:0',
      '-vn',
      '-ac', '1',
      '-ar', '48000',
      '-c:a', 'libopus',
      '-b:a', '48k',
      '-vbr', 'on',
      '-compression_level', '5',
      '-application', 'voip',
      '-avoid_negative_ts', 'make_zero',
      outputPath
    )

    await execFileAsync(FFMPEG_BIN, args, {
      timeout: 120000,
      maxBuffer: 10 * 1024 * 1024
    })
  } catch (error) {
    console.error('[AUDIO EXTRACT ERROR]', error.message)
    throw new Error('Video tidak memiliki audio atau audio gagal diekstrak.')
  }

  const audioBuffer = await fs.readFile(outputPath)
  if (!audioBuffer.length) throw new Error('Audio hasil ekstraksi kosong.')
  return audioBuffer
}

// ==========================================
// MAIN PLUGIN (AMOR MD FAST EDITION)
// ==========================================

module.exports = {
  name: 'audiostc',
  command: ['audiostc', 'saudio', 'audiosticker', 'stikeraudio'],
  category: 'sticker',
  emoji: '🔊',
  desc: 'Buat animated audio sticker bersuara cepat (support video langsung, reply, & link TikTok maks 25 detik)',
  usage: '.saudio [crop|1:1] [link tiktok] [pack|author]',
  async run({ sock, msg, from, text, config, prefix, command, reply, react }) {
    let tempDir

    try {
      if (!proto?.Message) throw new Error('Protobuf tidak ditemukan pada lib/baileys.js.')
      if (typeof prepareWAMessageMedia !== 'function') {
        throw new Error('prepareWAMessageMedia tidak tersedia pada lib/baileys.js.')
      }

      let rawText = String(text || '').trim()

      // Deteksi mode crop / 1:1 di mana saja (depan atau belakang)
      const crop = /\b(?:crop|1:1|square|kotak)\b/i.test(rawText)
      if (crop) rawText = rawText.replace(/\b(?:crop|1:1|square|kotak)\b/gi, '').replace(/\s{2,}/g, ' ').trim()

      // Deteksi link TikTok di teks atau pesan yang di-reply
      const quotedMsg = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
      const quotedText = quotedMsg?.conversation || quotedMsg?.extendedTextMessage?.text || ''
      const ttMatch = rawText.match(TT_URL_RE) || quotedText.match(TT_URL_RE)
      const ttUrl = ttMatch ? ttMatch[0] : ''
      if (ttUrl) rawText = rawText.replace(ttUrl, '').trim()

      // Ambil video: dari link TikTok atau dari media pesan/reply
      let videoBuffer = null
      let maxSec = 0

      if (ttUrl) {
        if (react) await react('⏳')
        videoBuffer = await downloadTikTokVideo(ttUrl)
        maxSec = MAX_TIKTOK_SECONDS
      } else {
        const media = await getMedia(sock, msg, ['videoMessage'])
        if (!media?.buffer) {
          return reply(
            aestheticReply('📖 Panduan', '🔊 AUDIO STICKER', [
              'Reply/kirim video atau tempel link TikTok :',
              `◇ ${prefix}${command} — ukuran ikut video (tanpa border hitam)`,
              `◇ ${prefix}${command} crop — potong penuh kotak 1:1`,
              `◇ ${prefix}${command} <link tiktok> — langsung ambil maks ${MAX_TIKTOK_SECONDS}s dari TikTok`,
              `◇ ${prefix}${command} crop <link tiktok> — potong 1:1 dari TikTok`,
              `◇ ${prefix}${command} Pack|Author — custom nama pack & author`
            ])
          )
        }
        videoBuffer = media.buffer
        if (react) await react('⏳')
      }

      if (videoBuffer.length > MAX_VIDEO_SIZE) {
        return reply(
          aestheticReply('❌ Gagal', '🔊 AUDIO STICKER', [
            '◇ Ukuran video maksimal 25 MB.'
          ])
        )
      }

      await fs.mkdir(MEDIA_DIR, { recursive: true })
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'audiostc-'))

      const inputPath = path.join(tempDir, 'input.mp4')
      const outputPath = path.join(tempDir, 'sticker.webp')
      const audioPath = path.join(tempDir, 'audio.ogg')

      await fs.writeFile(inputPath, videoBuffer)

      // Video > 2.5 MB atau dari TikTok langsung mulai dari preset 320px/20fps agar super cepat
      const isLarge = Boolean(ttUrl) || videoBuffer.length > 2.5 * 1024 * 1024

      // 1 & 2. Jalankan konversi WebP dan ekstraksi Audio SECARA PARALEL biar loading jauh lebih cepat!
      const [, audioBuffer] = await Promise.all([
        convertVideo(inputPath, outputPath, { crop, maxSec, isLarge }),
        extractAudio(inputPath, audioPath, { maxSec })
      ])

      const rawSticker = await fs.readFile(outputPath)
      if (!rawSticker.length) throw new Error('Hasil konversi WebP kosong.')

      // 3. Metadata EXIF
      const [customPack, ...customAuthor] = rawText.split('|')
      const packName = customPack.trim() || config?.stickerPack || global.packname || 'Amor Md'
      const authorName = customAuthor.join('|').trim() || config?.stickerAuthor || global.author || 'Amor Md'

      const stickerBuffer = addStickerMetadata(rawSticker, {
        pack: packName,
        author: authorName
      })

      if (stickerBuffer.length > MAX_STICKER_SIZE) {
        throw new Error(
          `Sticker melebihi batas setelah EXIF ditambahkan: ${(stickerBuffer.length / 1024).toFixed(2)} KB.`
        )
      }

      await fs.writeFile(STICKER_PATH, stickerBuffer).catch(() => {})

      // 4. Upload media ke server WA secara paralel
      if (typeof sock.waUploadToServer !== 'function') {
        throw new Error('waUploadToServer tidak tersedia.')
      }

      const uploadOptions = {
        upload: sock.waUploadToServer,
        logger: sock.logger
      }

      const [stickerMedia, audioMedia] = await Promise.all([
        prepareWAMessageMedia({ sticker: stickerBuffer }, uploadOptions),
        prepareWAMessageMedia(
          { audio: audioBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
          uploadOptions
        )
      ])

      if (!stickerMedia?.stickerMessage) throw new Error('Gagal mempersiapkan sticker.')
      if (!audioMedia?.audioMessage) throw new Error('Gagal mempersiapkan audio.')

      audioMedia.audioMessage.ptt = true

      // 5. Patch protobuf encoder untuk AudioSticker
      const Message = proto.Message
      const FutureProof = Message.FutureProofMessage || proto.FutureProofMessage
      patchAudioStickerEncoder(Message)

      const sticker = Message.StickerMessage.create({
        ...stickerMedia.stickerMessage,
        audioMessage: audioMedia.audioMessage
      })

      const payload = Message.create({
        audioStickerMessage: FutureProof.create({
          message: Message.create({ stickerMessage: sticker })
        }),
        messageContextInfo: { messageSecret: randomBytes(32) }
      })

      console.log(
        `[AUDIO STICKER] Mengirim... Mode: ${crop ? '1:1' : 'FIT'} | Src: ${ttUrl ? 'TikTok' : 'Media'} | WebP: ${(stickerBuffer.length / 1024).toFixed(2)} KB | Audio: ${(audioBuffer.length / 1024).toFixed(2)} KB`
      )

      await sock.relayMessage(from, payload, {})

      if (react) await react('✅')
    } catch (error) {
      console.error('[AUDIO STICKER ERROR]', error)
      if (react) await react('❌')
      const errLines = String(error.message || 'Terjadi kesalahan.')
        .split('\n')
        .filter(Boolean)
        .map((l) => `◇ ${l}`)
      return reply(aestheticReply('❌ Gagal', '🔊 AUDIO STICKER', errLines))
    } finally {
      if (tempDir) {
        await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {})
      }
    }
  }
}
