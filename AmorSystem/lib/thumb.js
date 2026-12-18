// =====================================================================
//  lib/thumb.js — RANDOM THUMBNAIL GALLERY + FAKE DOCUMENT 999TB REGISTRY
//
//   global.thumbnail       foto bot: link https://... ATAU path lokal ('./media/thumbnail.jpg').
//   global.thumbnailRotate true = pilih random dari galeri banner/fakedoc (anti-ulang berturut-turut)
//   global.menuThumbPool   'all' (5 banner + 10 foto) | 'banners' (5 banner saja) | 'fakedocs' (10 foto saja)
//   global.menuFakeDoc     true = setiap menu dikirim sebagai Fake Document (preview foto + ukuran palsu 999TB)
//   global.fakeDocSize     ukuran palsu dalam byte (default: 999000000000000 = 999 TB)
//   global.fakeDocName     judul dokumen palsu (default: 'Amor Md')
// =====================================================================
'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const ROOT = path.join(__dirname, '..')
const THUMB_DIR = path.join(ROOT, 'media', 'thumbnails')
const FAKEDOC_DIR = path.join(ROOT, 'media', 'fakedocs')
const BUNDLED = [
  path.join(ROOT, 'media', 'thumbnail.jpg'),
  path.join(ROOT, 'assets', 'daxx-banner.jpg')
]
const MAX_IMAGE = 8 * 1024 * 1024
const MAX_VIDEO = 14 * 1024 * 1024
const TTL = 30 * 60 * 1000

const cache = new Map()      // path/url -> { buf, sha, at }
const inflight = new Map()
const fakeDocRegistry = new Map() // sha256(base64) -> { title, fileName, mimetype, fileLength, pageCount, jpegThumbnail, at }
const lastPickedByPool = new Map()

const isUrl = (s) => /^https?:\/\//i.test(String(s || '').trim())
const clean = (s) => String(s || '').trim().replace(/^file:\/\//i, '')

function localPath(s) {
  const p = clean(s)
  if (!p || isUrl(p)) return ''
  const abs = path.isAbsolute(p) ? p : path.resolve(ROOT, p)
  try { return fs.statSync(abs).isFile() ? abs : '' } catch { return '' }
}

function listGallery() {
  try {
    if (!fs.existsSync(THUMB_DIR)) return []
    return fs.readdirSync(THUMB_DIR)
      .filter((f) => /^thumb\d+\.(jpe?g|png|webp)$/i.test(f))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((f) => ({
        docPath: path.join(THUMB_DIR, f),
        previewPath: path.join(THUMB_DIR, f.replace(/^thumb(\d+)\.[^.]+$/i, 'preview$1.jpg'))
      }))
  } catch {
    return []
  }
}

function listFakeDocGallery() {
  try {
    if (!fs.existsSync(FAKEDOC_DIR)) return []
    return fs.readdirSync(FAKEDOC_DIR)
      .filter((f) => /^doc\d+\.(jpe?g|png|webp)$/i.test(f))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((f) => ({
        docPath: path.join(FAKEDOC_DIR, f),
        previewPath: path.join(FAKEDOC_DIR, f.replace(/^doc(\d+)\.[^.]+$/i, 'preview$1.jpg'))
      }))
  } catch {
    return []
  }
}

function pickRandomIndex(len, poolKey) {
  if (len <= 1) return 0
  const prev = lastPickedByPool.get(poolKey)
  let idx = Math.floor(Math.random() * len)
  if (idx === prev) {
    idx = (idx + 1 + Math.floor(Math.random() * (len - 1))) % len
  }
  lastPickedByPool.set(poolKey, idx)
  return idx
}

function readCachedFile(absPath) {
  const hit = cache.get(absPath)
  if (hit) return hit.buf
  try {
    const buf = fs.readFileSync(absPath)
    if (buf.length > 100) {
      cache.set(absPath, { buf, sha: crypto.createHash('sha256').update(buf).digest('base64'), at: Date.now() })
      return buf
    }
  } catch {}
  return null
}

function sha256Of(buf, absPath = null) {
  if (absPath && cache.has(absPath) && cache.get(absPath).sha) return cache.get(absPath).sha
  return crypto.createHash('sha256').update(buf).digest('base64')
}

async function fetchBuf(url, max, ms = 15000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0 Amor Md' }, redirect: 'follow' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const len = Number(res.headers.get('content-length') || 0)
  if (len && len > max) throw new Error('file terlalu besar')
  const buf = Buffer.from(await res.arrayBuffer())
  if (buf.length < 100) throw new Error('file kosong')
  if (buf.length > max) throw new Error('file terlalu besar')
  const type = String(res.headers.get('content-type') || '')
  if (/text\/html|application\/json/i.test(type)) throw new Error('bukan gambar/video (' + type + ')')
  return buf
}

async function load(src, max) {
  const key = clean(src)
  if (!key) return null
  const hit = cache.get(key)
  if (hit && (!isUrl(key) || Date.now() - hit.at < TTL)) return hit.buf
  if (inflight.has(key)) return inflight.get(key)
  const job = (async () => {
    try {
      let buf = null
      if (isUrl(key)) buf = await fetchBuf(key, max)
      else {
        const p = localPath(key)
        if (p) {
          const st = fs.statSync(p)
          if (st.size > 100 && st.size <= max) buf = fs.readFileSync(p)
        }
      }
      if (buf) cache.set(key, { buf, sha: crypto.createHash('sha256').update(buf).digest('base64'), at: Date.now() })
      return buf
    } catch (err) {
      if (!load.warned) load.warned = new Set()
      if (!load.warned.has(key)) { load.warned.add(key); console.log(`[THUMB] gagal memuat "${key.slice(0, 90)}": ${err.message} — memakai gambar bawaan`) }
      return hit ? hit.buf : null
    } finally {
      inflight.delete(key)
    }
  })()
  inflight.set(key, job)
  return job
}

function bundled() {
  for (const f of BUNDLED) {
    const buf = readCachedFile(f)
    if (buf) return buf
  }
  return Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
}

// Pilih random dari galeri 5 banner (untuk thumbnail/rich menu/banner)
async function pickBanner() {
  const src = clean(global.thumbnail)
  const isDefaultLocal = !src || src === './media/thumbnail.jpg' || src === 'media/thumbnail.jpg'

  if (global.thumbnailRotate !== false && isDefaultLocal) {
    const gallery = listGallery()
    if (gallery.length) {
      const idx = pickRandomIndex(gallery.length, 'banners')
      const item = gallery[idx]
      const buf = readCachedFile(item.docPath)
      if (buf) {
        const previewBuf = readCachedFile(item.previewPath)
        return { buf, previewBuf, srcPath: item.docPath }
      }
    }
  }

  const singleSrc = localPath(global.thumbnail) || path.join(ROOT, 'media', 'thumbnail.jpg')
  const buf = (await load(global.thumbnail, MAX_IMAGE)) || bundled()
  const previewBuf = readCachedFile(path.join(ROOT, 'media', 'thumbnail-preview.jpg'))
  return { buf, previewBuf, srcPath: singleSrc }
}

// Pilih random untuk Fake Document berdasarkan pool: 'fakedocs' (10 foto), 'banners' (5 banner), atau 'all' (15 gambar)
async function pickFakeDocMedia(pool = 'fakedocs') {
  const mode = String(pool || 'fakedocs').toLowerCase()
  if (global.thumbnailRotate === false || mode === 'single') {
    return pickBanner()
  }
  let items = []
  if (mode === 'banners') {
    items = listGallery()
  } else if (mode === 'all') {
    items = [...listGallery(), ...listFakeDocGallery()]
  } else {
    items = listFakeDocGallery()
  }

  if (items.length) {
    const idx = pickRandomIndex(items.length, `pool:${mode}`)
    const item = items[idx]
    const buf = readCachedFile(item.docPath)
    if (buf) {
      const previewBuf = readCachedFile(item.previewPath)
      return { buf, previewBuf, srcPath: item.docPath }
    }
  }
  return pickBanner()
}

// Foto thumbnail bot (Buffer) — random dari galeri banner
async function image() {
  const { buf } = await pickBanner()
  return buf
}

// Foto thumbnail kecil (JPEG 300x300 tajam untuk jpegThumbnail / externalAdReply)
async function small(size = 300, srcBuf = null) {
  const buf = Buffer.isBuffer(srcBuf) ? srcBuf : await image()
  try {
    return await require('sharp')(buf)
      .resize(size, size, { fit: 'cover', position: 'north' })
      .jpeg({ quality: 80 })
      .toBuffer()
  } catch {
    return buf
  }
}

// Registri hash SHA-256 Fake Document agar lib/richfix.js mengunci fileLength=999TB, title, fileName, & jpegThumbnail tepat sebelum kirim
function registerFakeDoc(sha, meta) {
  if (!sha || !meta) return
  fakeDocRegistry.set(sha, { ...meta, at: Date.now() })
  if (fakeDocRegistry.size > 100) {
    fakeDocRegistry.delete(fakeDocRegistry.keys().next().value)
  }
}

function lookupFakeDoc(sha) {
  if (!sha) return null
  return fakeDocRegistry.get(sha) || null
}

// Fake Document Global (999 TB + Preview Foto Tampil):
// mimetype wajib 'image/png' + jpegThumbnail 300px agar WhatsApp Android menampilkan preview foto besar di atas bar dokumen!
async function fakeDoc(opts = {}) {
  const pool = opts.pool || 'fakedocs'
  const { buf, previewBuf, srcPath } = await pickFakeDocMedia(pool)
  const jpegThumbnail = previewBuf || (await small(300, buf))
  const brand = String(global.botname || 'Amor Md').trim()
  const rawTitle = String(opts.title || opts.fileName || global.fakeDocName || brand).replace(/\.(jpe?g|png|pdf|webp)$/i, '').trim() || brand
  const fileName = rawTitle.endsWith('.png') ? rawTitle : `${rawTitle}.png`
  const title = rawTitle
  const mimetype = opts.mimetype || 'image/png'
  const fileLength = Number(opts.fileLength || global.fakeDocSize || 999000000000000)
  const pageCount = Number(opts.pageCount || 999)

  const sha = sha256Of(buf, srcPath)
  registerFakeDoc(sha, { title, fileName, mimetype, fileLength, pageCount, jpegThumbnail })

  return {
    document: buf,
    mimetype,
    title,
    fileName,
    fileLength,
    pageCount,
    jpegThumbnail
  }
}

const gifOn = () => global.thumbnailGif !== false && !!clean(global.thumbnailvid || global.thumbnailGifSrc)
async function gif() {
  if (!gifOn()) return null
  const buf = await load(global.thumbnailvid || global.thumbnailGifSrc, MAX_VIDEO)
  if (!buf) return null
  const head = buf.slice(0, 12).toString('latin1')
  if (/^GIF8/.test(head)) return { buffer: buf, mimetype: 'image/gif', isGifImage: true }
  return { buffer: buf, mimetype: 'video/mp4' }
}

async function menuMedia() {
  const g = await gif()
  if (g && !g.isGifImage) return { video: g.buffer, gifPlayback: true, mimetype: g.mimetype }
  return { image: await image() }
}

const publicUrl = () => (isUrl(global.thumbnail) ? clean(global.thumbnail) : '')

function install() {
  global.getThumbnail = image
  global.getThumbnailSmall = small
  global.getMenuMedia = menuMedia
  global.getThumbGif = gif
  global.getFakeDoc = fakeDoc
}

function reset() {
  cache.clear()
  if (load.warned) load.warned.clear()
}

function saveLocal(buf, name) {
  const dir = path.join(ROOT, 'media')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, name), buf)
  return './media/' + name
}

function setSetting(name, value) {
  const file = path.join(ROOT, 'settings.js')
  let src = fs.readFileSync(file, 'utf8')
  const lit = typeof value === 'string' ? `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'` : String(value)
  const re = new RegExp(`^(\\s*global\\.${name}\\s*=\\s*)(?:'[^'\\n]*'|"[^"\\n]*"|\`[^\`\\n]*\`|true|false|null|[\\w.\\-]+)`, 'm')
  if (re.test(src)) src = src.replace(re, (_, pre) => pre + lit)
  else if (/global\.thumbnail\s*=.*\n/.test(src)) src = src.replace(/(global\.thumbnail\s*=.*\n)/, `$1global.${name} = ${lit}\n`)
  else src += `\nglobal.${name} = ${lit}\n`
  fs.writeFileSync(file, src)
  global[name] = value
  reset()
  return true
}

module.exports = {
  image,
  small,
  fakeDoc,
  pickBanner,
  pickFakeDocMedia,
  registerFakeDoc,
  lookupFakeDoc,
  gif,
  gifOn,
  menuMedia,
  publicUrl,
  install,
  reset,
  saveLocal,
  setSetting,
  isUrl,
  localPath,
  bundled,
  load
}
