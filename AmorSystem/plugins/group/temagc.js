'use strict'
/**
 * plugins/group/temagc.js — Ganti tema warna / wallpaper chat grup (Amor Md)
 * Ported cleanly from temagc.js (CommonJS + Amor Md aesthetic UI)
 * Commands: .temagc | .tema | .settema | .theme
 */

const crypto = require('crypto')
const fs = require('fs')
const os = require('os')
const path = require('path')
const axios = require('axios')
const baileys = require('../../lib/baileys.js')
const { getMedia } = require('../../lib/utils.js')

const COLOR_PRESETS = {
  pink: 'ff69b4',
  biru: '1e90ff',
  ungu: '9b59b6',
  hitam: '121212',
  hijau: '2ecc71',
  merah: 'e74c3c',
  kuning: 'f1c40f',
  oren: 'e67e22',
  putih: 'f5f6fa',
  abu: '7f8c8d',
  coklat: '8d6e63',
  tosca: '1abc9c',
  navy: '1b2a49',
  lavender: 'b497d6'
}

const RESET_WORDS = new Set(['reset', 'hapus', 'clear', 'limpar', 'default', 'bawaan'])
const MAX_IN = 15 * 1024 * 1024

function parseThemeInput(text) {
  const q = String(text || '').trim()
  if (!q) return { type: 'none' }
  const low = q.toLowerCase()
  if (RESET_WORDS.has(low)) return { type: 'reset', label: 'Reset ke tema bawaan' }
  if (COLOR_PRESETS[low]) {
    return { type: 'color', hex: COLOR_PRESETS[low], label: `Warna ${low} (#${COLOR_PRESETS[low].toUpperCase()})` }
  }
  const h = q.match(/^#?([0-9a-f]{6})$/i) || q.match(/^#?([0-9a-f]{3})$/i)
  if (h) {
    const hex = h[1].length === 3 ? h[1].split('').map((c) => c + c).join('') : h[1]
    return { type: 'color', hex: hex.toLowerCase(), label: `Warna #${hex.toUpperCase()}` }
  }
  const u = q.match(/^(https?:\/\/\S+)$/i)
  if (u) return { type: 'url', url: u[1], label: 'Wallpaper dari URL' }
  return { type: 'bad' }
}

function encryptChatWallpaper(img) {
  const mediaKey = crypto.randomBytes(32)
  const ex = Buffer.from(
    crypto.hkdfSync('sha256', mediaKey, Buffer.alloc(32), Buffer.from('WhatsApp Chat Wallpaper Keys'), 112)
  )
  const iv = ex.subarray(0, 16)
  const cipherKey = ex.subarray(16, 48)
  const macKey = ex.subarray(48, 80)
  const c = crypto.createCipheriv('aes-256-cbc', cipherKey, iv)
  const enc = Buffer.concat([c.update(img), c.final()])
  const mac = crypto.createHmac('sha256', macKey).update(Buffer.concat([iv, enc])).digest().subarray(0, 10)
  const encFile = Buffer.concat([enc, mac])
  return {
    encFile,
    mediaKey,
    fileSha256: crypto.createHash('sha256').update(img).digest(),
    fileEncSha256: crypto.createHash('sha256').update(encFile).digest()
  }
}

async function uploadDirect(sock, encFile, fileEncSha256) {
  const conn =
    (await sock.refreshMediaConn?.(false).catch(() => null)) ||
    (await sock.refreshMediaConn?.(true).catch(() => null))
  const auth = conn?.auth
  if (!auth) return null
  const hosts = conn.hosts?.length ? conn.hosts : [{ hostname: 'mmg.whatsapp.net' }]
  const token = fileEncSha256.toString('base64url')
  for (const h of hosts) {
    const host = h.hostname || h
    const url = `https://${host}/mms/chat-wallpaper-image/${encodeURIComponent(token)}?auth=${encodeURIComponent(auth)}&token=${encodeURIComponent(token)}`
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream', Origin: 'https://web.whatsapp.com' },
        body: encFile,
        signal: AbortSignal.timeout(30000)
      })
      if (!res.ok) continue
      const j = await res.json().catch(() => null)
      const directPath = j?.direct_path || j?.directPath
      if (directPath) return directPath
    } catch {}
  }
  return null
}

async function uploadWallpaper(sock, img) {
  const e = encryptChatWallpaper(img)
  const direct = await uploadDirect(sock, e.encFile, e.fileEncSha256)
  if (direct) {
    return {
      directPath: direct,
      mediaKey: e.mediaKey,
      fileEncSha256: e.fileEncSha256,
      fileSha256: e.fileSha256
    }
  }
  if (typeof sock.waUploadToServer !== 'function') {
    throw new Error('Unggah ke server WhatsApp tidak tersedia di versi Baileys ini.')
  }
  const tmp = path.join(os.tmpdir(), `wp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.enc`)
  try {
    fs.writeFileSync(tmp, e.encFile)
    const up = await sock.waUploadToServer(tmp, {
      fileEncSha256B64: e.fileEncSha256.toString('base64'),
      mediaType: 'image'
    })
    if (!up?.directPath) throw new Error('Server CDN tidak mengembalikan directPath.')
    return {
      directPath: up.directPath,
      mediaKey: e.mediaKey,
      fileEncSha256: e.fileEncSha256,
      fileSha256: e.fileSha256
    }
  } finally {
    try { fs.unlinkSync(tmp) } catch {}
  }
}

async function prepareWallpaper(buf) {
  if (!Buffer.isBuffer(buf) || !buf.length) throw new Error('Gambar kosong / gagal diunduh.')
  let sharp = null
  try { sharp = require('sharp') } catch {}
  if (!sharp) {
    if (buf.length > 5 * 1024 * 1024) throw new Error('Gambar terlalu besar (maks 5 MB).')
    return buf
  }
  try {
    return await sharp(buf, { failOn: 'none' })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer()
  } catch {
    throw new Error('File bukan gambar yang valid (gunakan JPG, PNG, atau WEBP).')
  }
}

const varint = (n) => {
  const o = []
  while (n > 127) {
    o.push((n & 127) | 128)
    n = Math.floor(n / 128)
  }
  o.push(n)
  return Buffer.from(o)
}

function encodeTheme(obj) {
  const T = baileys.proto?.Message?.ChatThemeSetting
  if (!T?.encode) throw new Error('Fork Baileys ini tidak mendukung proto ChatThemeSetting.')
  return Buffer.from(T.encode(T.create(obj)).finish())
}

function wrapProtocol(themeBytes) {
  const inner = Buffer.concat([Buffer.from([0x10, 34, 0xf2, 0x01]), varint(themeBytes.length), themeBytes])
  return Buffer.concat([Buffer.from([0x62]), varint(inner.length), inner])
}

function themeObject(parsed, upload) {
  const base = { settingTimestampMs: Date.now() }
  if (parsed.type === 'reset') return { ...base, clearTheme: true }
  if (parsed.type === 'color') {
    const c = (0xff000000 | parseInt(parsed.hex, 16)) >>> 0
    return { ...base, solidColor: { backgroundLightArgb: c, backgroundDarkArgb: c, isDoodleEnabled: true } }
  }
  return {
    ...base,
    customImage: {
      directPath: upload.directPath,
      mediaKey: upload.mediaKey,
      fileEncSha256: upload.fileEncSha256,
      fileSha256: upload.fileSha256,
      dimLevel: 0
    }
  }
}

async function sendGroupTheme(sock, meta, obj) {
  const me = sock.authState?.creds?.me || sock.user || {}
  const mode = meta?.addressingMode || 'lid'
  const meId = mode === 'lid' && me.lid ? me.lid : me.id
  if (!meId) throw new Error('Identitas bot tidak terbaca.')
  if (!sock.signalRepository?.encryptGroupMessage || typeof sock.sendNode !== 'function') {
    throw new Error('Fork Baileys ini tidak mendukung encryptGroupMessage/sendNode.')
  }
  const writePad = baileys.writeRandomPadMax16 || ((b) => b)
  const genId = baileys.generateMessageIDV2 || baileys.generateMessageID || (() => crypto.randomBytes(12).toString('hex').toUpperCase())
  const data = writePad(wrapProtocol(encodeTheme(obj)))
  const { ciphertext } = await sock.signalRepository.encryptGroupMessage({ group: meta.id, data, meId })
  await sock.sendNode({
    tag: 'message',
    attrs: { id: genId(me.id), to: meta.id, type: 'media', addressing_mode: mode },
    content: [{ tag: 'enc', attrs: { v: '2', type: 'skmsg', mediatype: 'chat_theme' }, content: ciphertext }]
  })
}

module.exports = {
  name: 'temagc',
  command: ['temagc', 'tema', 'settema', 'theme'],
  category: 'group',
  group: true,
  emoji: '🎨',
  desc: 'Ganti tema warna / wallpaper chat grup (admin, owner)',
  usage: '.temagc <#hex | warna | reset> atau reply foto / link foto',
  async run({ sock, msg, from, text, prefix, isGroup, isAdmin, isOwner, isBotAdmin, reply, react }) {
    const brand = global.botname || 'Amor Md'
    const p = prefix || '.'

    if (isGroup === false || !String(from || '').endsWith('@g.us')) {
      return reply(`> ✦ ❌ Perintah ini hanya bisa digunakan di dalam grup.\n> ◈ *${brand}*`)
    }
    if (!(isAdmin || isOwner)) {
      return reply(`> ✦ ❌ Khusus *Admin Grup* atau *Owner* yang bisa mengganti tema grup.\n> ◈ *${brand}*`)
    }

    const parsed = parseThemeInput(text)
    const media = await getMedia(sock, msg, ['imageMessage', 'documentMessage']).catch(() => null)
    const hasImg = !!(media?.buffer && (media.type !== 'documentMessage' || /^image\//i.test(media.mimetype || '')))

    if (parsed.type === 'bad') {
      return reply(
        `> ✦ ❌ *FORMAT TIDAK DIKENALI*\n\n` +
        `> ◇ Pakai kode hex (\`#ff69b4\`), nama warna (\`pink\`), reply foto, link foto, atau \`${p}temagc reset\`.\n` +
        `> ◈ *${brand}*`
      )
    }

    if (parsed.type === 'none' && !hasImg) {
      return reply(
        `> ✦ 🎨 *TEMA GRUP*\n\n` +
        `> 「 WARNA 」\n` +
        `> ◇ \`${p}temagc #ff69b4\`\n` +
        `> ◇ \`${p}temagc pink\`\n` +
        `> ◇ Pilihan : ${Object.keys(COLOR_PRESETS).join(', ')}\n\n` +
        `> 「 WALLPAPER 」\n` +
        `> ◇ Kirim / reply foto + \`${p}temagc\`\n` +
        `> ◇ \`${p}temagc https://situs.com/foto.jpg\`\n\n` +
        `> 「 RESET 」\n` +
        `> ◇ \`${p}temagc reset\`\n\n` +
        `> ◈ *${brand}*`
      )
    }

    if (react) await react('⏳')
    try {
      const meta = await sock.groupMetadata(from).catch(() => null)
      if (!meta) throw new Error('Gagal mengambil metadata grup.')
      if (meta.restrict && isBotAdmin === false) {
        throw new Error('Jadikan bot admin grup dulu supaya bisa mengubah tema grup.')
      }

      let label = parsed.label || ''
      let upload = null

      if (parsed.type !== 'color' && parsed.type !== 'reset') {
        let buf = null
        if (hasImg) {
          buf = media.buffer
          label = `Wallpaper (${media.type === 'documentMessage' ? 'dokumen' : 'foto'})`
        } else if (parsed.type === 'url') {
          const r = await axios.get(parsed.url, {
            responseType: 'arraybuffer',
            timeout: 25000,
            maxContentLength: MAX_IN
          })
          const mime = String(r.headers?.['content-type'] || '')
          if (!/^image\//i.test(mime)) throw new Error(`Alamat itu bukan gambar (${mime || 'tidak diketahui'}).`)
          buf = Buffer.from(r.data)
        }
        if (!buf) throw new Error('Gambar tidak ditemukan.')
        const img = await prepareWallpaper(buf)
        upload = await uploadWallpaper(sock, img)
      }

      const obj = themeObject(parsed.type === 'color' || parsed.type === 'reset' ? parsed : { type: 'img' }, upload)
      await sendGroupTheme(sock, { ...meta, id: meta.id || from }, obj)

      if (react) await react('✅')
      return reply(
        `> ✦ 🎨 *TEMA GRUP DIPERBARUI*\n\n` +
        `> ◇ Status : Terkirim ✅\n` +
        `> ◇ Tema : ${label}\n` +
        `> ◇ Jika belum berubah, tutup-buka WhatsApp atau tunggu beberapa detik.\n\n` +
        `> ◈ *${brand}*`
      )
    } catch (err) {
      if (react) await react('❌')
      return reply(`> ✦ ❌ *GAGAL MENGGANTI TEMA*\n> ◇ ${err.message}\n> ◈ *${brand}*`)
    }
  }
}
