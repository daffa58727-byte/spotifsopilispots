'use strict'
/**
 * plugins/tools/amor.js — AMOR Auto Web Feature Scraper & WA Plugin Builder
 *
 * Memindai seluruh fitur nyata pada sebuah website (search, terbaru, jadwal rilis,
 * detail, genre, upload, convert, merge, compress, form, & seluruh script/API),
 * lalu otomatis membangkitkan:
 *   1. Satu file scraper + plugin WA siap pakai dengan nama & command PERSIS
 *      sesuai nama website (mis. `ilovepdf.js` -> `.ilovepdf`, `nanime.js` -> `.nanime`).
 *   2. Ringkasan estetik di WhatsApp memakai Native Table + Sekilas Kode (Syntax Highlight).
 *   3. Arsip ZIP berisi 100% seluruh script mentah (inline, eksternal, & lazy JS chunk)
 *      tanpa ada satupun yang terlewat.
 *
 * Contoh:
 *   .amor ambil scraper dari website ini https://www.ilovepdf.com tanpa terkecuali
 *   .amor ambil scraper dari https://nanime.tv
 *   .amor pasang https://nanime.tv   (Owner: langsung pasang & aktifkan `.nanime`)
 */

const fs = require('fs')
const path = require('path')
const axios = require('axios')
const cheerio = require('cheerio')
const AdmZip = require('adm-zip')

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const URL_RE = /https?:\/\/[^\s<>"'`()]+/gi
const MAX_SCRIPT_FILES = 120
const MAX_TOTAL_SCRIPT_BYTES = 28 * 1024 * 1024
const MAX_SINGLE_SCRIPT_BYTES = 6 * 1024 * 1024
const FETCH_CONCURRENCY = 6

// Kecualikan .amor dari FakeDoc agar progress edit live berjalan real-time
if (!Array.isArray(global.fakeDocExclude)) global.fakeDocExclude = []
for (const _c of ['amor', 'amorscrape', 'autoscraper', 'web2scraper']) {
  if (!global.fakeDocExclude.includes(_c)) global.fakeDocExclude.push(_c)
}

function getAIRich() {
  if (typeof global.AIRich === 'function') return global.AIRich
  try {
    const mb = require('../../lib/MessageBuilder.js')
    if (typeof mb?.AIRich === 'function') return mb.AIRich
  } catch {}
  try {
    const bc = require('../../lib/baileys-compat.js')
    if (typeof bc?.AIRich === 'function') return bc.AIRich
  } catch {}
  return null
}

function cleanUrl(raw) {
  return String(raw || '')
    .trim()
    .replace(/[),.;!?]+$/, '')
}

function resolveUrl(href, base) {
  try {
    if (!href) return ''
    const h = String(href).trim()
    if (!h || /^(javascript:|mailto:|tel:|data:|blob:|#)/i.test(h)) return ''
    return new URL(h, base).href
  } catch {
    return ''
  }
}

// Ambil nama bersih website untuk nama file & command (mis. www.ilovepdf.com -> ilovepdf, v2.nanime.tv -> nanime)
function extractSiteName(hostname) {
  const cleanHost = String(hostname || '')
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0]

  const multiTld = [
    'co.id', 'my.id', 'web.id', 'biz.id', 'or.id', 'ac.id', 'sch.id', 'go.id',
    'co.uk', 'co.jp', 'com.my', 'com.sg', 'com.au', 'com.br', 'com.tw', 'eu.org',
    'vercel.app', 'netlify.app', 'pages.dev', 'github.io', 'blogspot.com', 'wordpress.com', 'onrender.com', 'herokuapp.com'
  ]

  let base = cleanHost
  for (const tld of multiTld) {
    if (base.endsWith('.' + tld)) {
      base = base.slice(0, -(tld.length + 1))
      break
    }
  }

  let parts = base.split('.').filter(Boolean)
  // Jika belum terpotong multiTld, buang TLD terakhir (.com, .tv, .net, .org, .id, .xyz, dll.)
  if (base === cleanHost && parts.length >= 2) {
    parts.pop()
  }
  // Buang subdomain umum di depan
  const skipSub = /^(www\d*|m|mobile|app|web|beta|id|en|v\d+|old|new|dl|cdn|play|watch|stream|w\d+)$/i
  while (parts.length > 1 && skipSub.test(parts[0])) {
    parts.shift()
  }

  const chosen = parts[parts.length - 1] || parts[0] || 'web'
  const slug = chosen.replace(/[^a-z0-9]/g, '').slice(0, 22)
  return slug && /^[a-z]/.test(slug) ? slug : `web${slug || 'site'}`
}

function safeSlug(str, fallback = 'fitur') {
  const s = String(str || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 28)
  return s || fallback
}

function safeFileName(str, fallback = 'script.js') {
  const s = String(str || '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80)
  return s || fallback
}

function formatBytes(bytes) {
  const n = Number(bytes || 0)
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / (1024 * 1024)).toFixed(2)} MB`
}

function clipText(str, max = 42) {
  const s = String(str || '').replace(/\s+/g, ' ').trim()
  if (s.length <= max) return s
  return s.slice(0, Math.max(1, max - 1)) + '…'
}

async function runPool(items, limit, worker) {
  const results = new Array(items.length)
  let idx = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (idx < items.length) {
      const i = idx++
      results[i] = await worker(items[i], i)
    }
  })
  await Promise.all(workers)
  return results
}

function extractCookiesFromHeaders(headers) {
  const sc = headers?.['set-cookie']
  if (!Array.isArray(sc) || !sc.length) return ''
  return sc.map((c) => String(c).split(';')[0].trim()).filter(Boolean).join('; ')
}

function detectFramework(html, headers) {
  const found = []
  const h = String(html || '')
  const powered = String(headers?.['x-powered-by'] || '')
  const server = String(headers?.server || '')

  if (/__NEXT_DATA__|\/_next\/static\//i.test(h)) found.push('Next.js')
  if (/__NUXT__|\/_nuxt\//i.test(h)) found.push('Nuxt.js')
  if (/wp-content|wp-includes|wp-json/i.test(h)) found.push('WordPress')
  if (/data-reactroot|react-dom|__REACT_DEVTOOLS/i.test(h)) found.push('React')
  if (/data-v-[a-f0-9]+|vue\.runtime/i.test(h)) found.push('Vue.js')
  if (/svelte-|__sveltekit/i.test(h)) found.push('SvelteKit')
  if (/ng-version|angular/i.test(h)) found.push('Angular')
  if (/vite\/client|\/assets\/index-[a-zA-Z0-9_-]+\.js/i.test(h)) found.push('Vite')
  if (/cf-browser-verification|challenges\.cloudflare\.com|__cf_chl/i.test(h) || /cloudflare/i.test(server)) {
    found.push('Cloudflare')
  }
  if (powered) found.push(powered)
  return [...new Set(found)]
}

function extractJsChunkUrls(jsCode, scriptBaseUrl, pageOrigin) {
  const found = new Set()
  const code = String(jsCode || '')
  if (!code) return []

  const directRe = /["'`]((?:https?:\/\/|\/|\.\/|\.\.\/)[^"'`\s\\<>]{2,220}\.(?:m?js|cjs)(?:\?[^"'`\s\\<>]{0,80})?)["'`]/gi
  let m
  while ((m = directRe.exec(code)) !== null) {
    const u = resolveUrl(m[1], scriptBaseUrl)
    if (u && !/\.(?:map|css|png|jpg|svg)$/i.test(u.split('?')[0])) {
      try {
        const parsed = new URL(u)
        if (parsed.origin === pageOrigin || /(?:cdn|static|assets|chunks|js)/i.test(parsed.hostname)) {
          found.add(u)
        }
      } catch {}
    }
  }

  const nextChunkRe = /["'`](static\/chunks\/[^"'`\s\\]{2,140}\.js)["'`]/gi
  while ((m = nextChunkRe.exec(code)) !== null) {
    const u = resolveUrl('/_next/' + m[1], pageOrigin)
    if (u) found.add(u)
  }

  return [...found]
}

function isLikelyStaticAsset(u) {
  const clean = String(u || '').split('?')[0].toLowerCase()
  return /\.(png|jpe?g|gif|webp|svg|ico|bmp|avif|woff2?|ttf|eot|otf|css|scss|less|map|mp4|mp3|wav|ogg|webm|pdf|zip|rar|7z|gz|mjs|cjs|js)$/.test(clean)
}

function isIgnoredVendorDomain(u) {
  return /^https?:\/\/(?:www\.)?(?:w3\.org|schema\.org|xmlns\.com|google-analytics\.com|googletagmanager\.com|googlesyndication\.com|doubleclick\.net|facebook\.net|connect\.facebook\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|sentry\.io|clarity\.ms|hotjar\.com|recaptcha\.net|gstatic\.com|apple\.com\/DTDs)/i.test(
    String(u || '')
  )
}

function analyzeSourceCode(code, sourceLabel, pageOrigin, collectors) {
  const src = String(code || '')
  if (!src) return

  const addEndpoint = (rawUrl, method = 'GET', source = sourceLabel, extra = {}) => {
    const trimmed = String(rawUrl || '').trim()
    if (!trimmed || trimmed.length > 320) return
    if (/^(javascript:|mailto:|tel:|data:|blob:|#|\*)/i.test(trimmed)) return
    if (isLikelyStaticAsset(trimmed)) return

    let full = trimmed
    if (/^\/\//.test(trimmed)) full = 'https:' + trimmed
    else if (trimmed.startsWith('/')) full = pageOrigin + trimmed
    else if (!/^https?:\/\//i.test(trimmed) && !/^wss?:\/\//i.test(trimmed)) {
      if (/^(?:api|v\d+|ajax|wp-json|graphql|rpc|upload|convert|process|task|download|search)\//i.test(trimmed)) {
        full = pageOrigin + '/' + trimmed
      } else {
        return
      }
    }

    if (isIgnoredVendorDomain(full)) return
    const key = `${method.toUpperCase()} ${full}`
    if (!collectors.endpoints.has(key)) {
      collectors.endpoints.set(key, {
        method: method.toUpperCase(),
        url: full,
        path: (() => {
          try {
            const p = new URL(full)
            return p.origin === pageOrigin ? p.pathname + p.search : full
          } catch {
            return full
          }
        })(),
        source,
        ...extra
      })
    }
  }

  let m

  const fetchRe = /\bfetch\s*\(\s*["'`]([^"'`\n]{2,260})["'`](?:\s*,\s*\{([\s\S]{0,400}?)\})?/gi
  while ((m = fetchRe.exec(src)) !== null) {
    const opts = m[2] || ''
    const meth = (opts.match(/method\s*:\s*["'`](GET|POST|PUT|PATCH|DELETE|HEAD)["'`]/i) || [])[1] || 'GET'
    addEndpoint(m[1], meth, sourceLabel, { via: 'fetch' })
  }

  const axiosMethodRe = /\baxios\.(get|post|put|patch|delete|head)\s*\(\s*["'`]([^"'`\n]{2,260})["'`]/gi
  while ((m = axiosMethodRe.exec(src)) !== null) {
    addEndpoint(m[2], m[1], sourceLabel, { via: 'axios' })
  }

  const axiosObjRe = /\baxios\s*\(\s*\{([\s\S]{0,450}?)\}\s*\)/gi
  while ((m = axiosObjRe.exec(src)) !== null) {
    const blk = m[1]
    const u = (blk.match(/\burl\s*:\s*["'`]([^"'`\n]{2,260})["'`]/i) || [])[1]
    const meth = (blk.match(/\bmethod\s*:\s*["'`](GET|POST|PUT|PATCH|DELETE)["'`]/i) || [])[1] || 'GET'
    if (u) addEndpoint(u, meth, sourceLabel, { via: 'axios' })
  }

  const xhrRe = /\.open\s*\(\s*["'`](GET|POST|PUT|PATCH|DELETE)["'`]\s*,\s*["'`]([^"'`\n]{2,260})["'`]/gi
  while ((m = xhrRe.exec(src)) !== null) {
    addEndpoint(m[2], m[1], sourceLabel, { via: 'xhr' })
  }

  const jqRe = /\$\.(get|post|getJSON)\s*\(\s*["'`]([^"'`\n]{2,260})["'`]/gi
  while ((m = jqRe.exec(src)) !== null) {
    addEndpoint(m[2], m[1].toLowerCase() === 'post' ? 'POST' : 'GET', sourceLabel, { via: 'jquery' })
  }

  const wsRe = /new\s+(?:WebSocket|EventSource)\s*\(\s*["'`]([^"'`\n]{4,260})["'`]/gi
  while ((m = wsRe.exec(src)) !== null) {
    collectors.websockets.add(m[1])
  }

  const apiPathRe = /["'`]((?:https?:\/\/[^"'`\s\\<>]{4,180})?\/(?:api|v[1-9]|ajax|wp-json|graphql|gql|rpc|backend|service|services|upload|convert|process|task|start|download|downloader|search|scrape|stream|proxy|rest)[^"'`\s\\<>]{0,180})["'`]/gi
  while ((m = apiPathRe.exec(src)) !== null) {
    const raw = m[1]
    if (!raw.includes('${')) {
      addEndpoint(raw, 'GET', sourceLabel, { via: 'pattern' })
    } else {
      addEndpoint(raw.replace(/\$\{[^}]+\}/g, '{param}'), 'GET', sourceLabel, { via: 'template' })
    }
  }

  const extApiRe = /["'`](https?:\/\/(?:api|backend|gateway|graphql|data|rest|upload)\.[a-z0-9.-]+\.[a-z]{2,}(?:\/[^"'`\s\\<>]{0,180})?)["'`]/gi
  while ((m = extApiRe.exec(src)) !== null) {
    addEndpoint(m[1], 'GET', sourceLabel, { via: 'external-api' })
  }

  const gqlRe = /\b(query|mutation)\s+([A-Za-z0-9_]+)\s*(?:\([^)]*\))?\s*\{/g
  while ((m = gqlRe.exec(src)) !== null) {
    collectors.graphqlOps.add(`${m[1]} ${m[2]}`)
  }

  const hdrRe = /["'`](x-api-key|x-csrf-token|x-xsrf-token|x-auth-token|x-requested-with|authorization|apikey|api-key)["'`]\s*:\s*["'`]([^"'`\n]{1,120})["'`]/gi
  while ((m = hdrRe.exec(src)) !== null) {
    collectors.headerHints[m[1]] = m[2]
  }
}

// ─── DETEKSI FITUR NYATA WEBSITE (iLovePDF -> merge/compress/upload/convert; Nanime -> search/terbaru/jadwal/genre/detail) ───
const IGNORE_NAV_RE = /^(login|sign\s*in|sign\s*up|register|daftar\s*akun|masuk|logout|keluar|privacy|privasi|terms|syarat|ketentuan|tos|dmca|about|tentang|contact|kontak|faq|help|bantuan|pricing|harga|business|desktop|mobile|cookies|disclaimer|sitemap|home|beranda|menu|toggle|close|back|next|prev|previous|\d+)$/i

const TOOL_RE = /\b(pdf|word|excel|ppt|powerpoint|jpg|jpeg|png|webp|gif|svg|html|mp3|mp4|video|audio|image|img|foto|gambar|merge|gabung|split|pisah|compress|kompres|convert|konversi|ubah|upload|unggah|download|unduh|rotate|putar|watermark|unlock|buka|protect|kunci|sign|edit|crop|potong|resize|remove|hapus|bg|background|upscale|ocr|scan|repair|perbaiki|organize|atur|extract|ekstrak|compare|redact|translate|terjemah|short|bypass|generator|maker|create|buat|encode|decode|hash|check|cek|stalk)\b/i
const SCHEDULE_RE = /\b(jadwal|schedule|rilis|release|calendar|kalender|airing|tayang|hari\s*ini|today)\b/i
const LATEST_RE = /\b(terbaru|latest|new|baru|recent|update|ongoing|on-going|episode|eps|chapter|rilisan|baru\s*saja)\b/i
const POPULAR_RE = /\b(populer|popular|trending|top|hot|best|rating|terbaik|terlaris|favorit|recommended|rekomendasi)\b/i
const GENRE_RE = /\b(genre|genres|kategori|category|categories|tag|tags|tema|theme)\b/i
const LISTING_RE = /\b(anime|manga|komik|manhwa|manhua|movie|film|drakor|drama|series|batch|tamat|complete|completed|ova|ona|list|daftar|archive|arsip|katalog|catalog|news|berita|artikel|blog|post|explore|browse|discover|all)\b/i
const SEARCH_RE = /\b(search|cari|find|pencarian|query|lookup)\b/i

function normalizeFeatureSlug(rawLabel, urlPath, typeHint) {
  const label = String(rawLabel || '').trim()
  const p = String(urlPath || '').split('?')[0].replace(/^\/+|\/+$/g, '')
  const comb = `${label} ${p}`.toLowerCase()

  if (typeHint === 'search') return 'search'
  if (typeHint === 'schedule' || SCHEDULE_RE.test(comb)) {
    if (/jadwal|rilis/i.test(comb)) return 'jadwal'
    return 'schedule'
  }
  if (typeHint === 'latest' || (LATEST_RE.test(comb) && !TOOL_RE.test(comb))) {
    if (/ongoing|on-going/i.test(comb)) return 'ongoing'
    if (/terbaru|baru|update/i.test(comb)) return 'terbaru'
    return 'latest'
  }
  if (typeHint === 'popular' || (POPULAR_RE.test(comb) && !TOOL_RE.test(comb))) {
    return /populer/i.test(comb) ? 'populer' : 'popular'
  }
  if (typeHint === 'genre' || (GENRE_RE.test(comb) && !TOOL_RE.test(comb))) {
    return /kategori/i.test(comb) ? 'kategori' : 'genre'
  }

  // Untuk tool seperti "Merge PDF", "PDF to Word", "Compress PDF" -> merge_pdf, pdf_to_word, compress_pdf
  const fromPath = p.split('/').filter(Boolean).pop() || ''
  if (label && label.length >= 2 && label.length <= 32) {
    return safeSlug(label, safeSlug(fromPath, 'fitur'))
  }
  return safeSlug(fromPath, 'fitur')
}

function classifyLinkFeature(label, urlObj) {
  const cleanLabel = String(label || '').replace(/\s+/g, ' ').trim()
  const pathname = urlObj.pathname || '/'
  const combined = `${cleanLabel} ${pathname}`.toLowerCase()

  if (!cleanLabel || cleanLabel.length < 2 || cleanLabel.length > 60) return null
  if (IGNORE_NAV_RE.test(cleanLabel)) return null
  if (pathname === '/' && !urlObj.search) return null
  if (isLikelyStaticAsset(pathname)) return null
  if (/^\/(login|signin|signup|register|auth|account|profile|pricing|privacy|terms|legal|contact|about|help|faq|cart|checkout|cdn-cgi)\b/i.test(pathname)) {
    return null
  }
  // Hindari artikel/episode satuan ber-slug terlalu panjang (itu masuk .detail, bukan menu fitur)
  const segs = pathname.split('/').filter(Boolean)
  if (segs.length >= 3 && segs[segs.length - 1].length > 35) return null
  if (/\bepisode-\d+|\bchapter-\d+/i.test(pathname)) return null

  if (SEARCH_RE.test(combined)) {
    return { kind: 'search', category: 'Search', label: cleanLabel, url: urlObj.href, path: pathname + urlObj.search }
  }
  if (TOOL_RE.test(combined)) {
    return { kind: 'tool', category: 'Tool/Convert', label: cleanLabel, url: urlObj.href, path: pathname + urlObj.search }
  }
  if (SCHEDULE_RE.test(combined)) {
    return { kind: 'schedule', category: 'Jadwal', label: cleanLabel, url: urlObj.href, path: pathname + urlObj.search }
  }
  if (LATEST_RE.test(combined)) {
    return { kind: 'feed', category: 'Terbaru', label: cleanLabel, url: urlObj.href, path: pathname + urlObj.search }
  }
  if (POPULAR_RE.test(combined)) {
    return { kind: 'feed', category: 'Populer', label: cleanLabel, url: urlObj.href, path: pathname + urlObj.search }
  }
  if (GENRE_RE.test(combined)) {
    return { kind: 'feed', category: 'Genre', label: cleanLabel, url: urlObj.href, path: pathname + urlObj.search }
  }
  if (LISTING_RE.test(combined)) {
    return { kind: 'feed', category: 'Daftar', label: cleanLabel, url: urlObj.href, path: pathname + urlObj.search }
  }
  return null
}

function discoverWebsiteFeatures($, finalUrl, origin, forms, endpoints) {
  const features = []
  const seenKey = new Set()
  const usedSlugs = new Set(['menu', 'help', 'list', 'info'])

  const uniqueSlug = (base) => {
    let s = safeSlug(base, 'fitur')
    if (!/^[a-z]/.test(s)) s = 'f' + s
    let out = s
    let n = 2
    while (usedSlugs.has(out)) {
      out = `${s}${n++}`
    }
    usedSlugs.add(out)
    return out
  }

  const pushFeature = (feat) => {
    const key = `${feat.kind}|${feat.url.split('#')[0]}`
    if (seenKey.has(key)) return
    seenKey.add(key)
    feat.name = uniqueSlug(feat.preferredSlug || normalizeFeatureSlug(feat.label, feat.path || feat.url, feat.kind))
    features.push(feat)
  }

  // 1. Deteksi fitur SEARCH dari <form>
  for (const f of forms) {
    const searchField = (f.fields || []).find(
      (inp) => inp.type === 'search' || /^(s|q|query|keyword|search|cari|term|judul|title)$/i.test(inp.name)
    )
    const fileField = (f.fields || []).find((inp) => inp.type === 'file')

    if (fileField || /multipart\/form-data/i.test(f.enctype || '')) {
      pushFeature({
        preferredSlug: /convert/i.test(`${f.id} ${f.action}`) ? 'convert' : 'upload',
        kind: 'upload',
        category: 'Upload/Tool',
        label: f.label || (f.id && !/^form_\d+$/i.test(f.id) ? f.id : 'Upload & Proses File'),
        url: f.action,
        path: f.action.startsWith(origin) ? f.action.slice(origin.length) || '/' : f.action,
        method: f.method || 'POST',
        fileField: fileField?.name || 'file',
        fields: f.fields || []
      })
    } else if (searchField || SEARCH_RE.test(`${f.id} ${f.action}`)) {
      pushFeature({
        preferredSlug: 'search',
        kind: 'search',
        category: 'Search',
        label: 'Pencarian Konten',
        url: f.action,
        path: f.action.startsWith(origin) ? f.action.slice(origin.length) || '/' : f.action,
        method: f.method || 'GET',
        queryParam: searchField?.name || 's',
        fields: f.fields || []
      })
    }
  }

  // 2. Deteksi fitur dari Navigasi, Header, Menu, & Tool Cards (mis. semua tool di iLovePDF, semua menu di Nanime)
  const navSelectors = [
    'header a[href]',
    'nav a[href]',
    '.menu a[href]',
    '.navbar a[href]',
    '.tools a[href]',
    '.tools__item a[href]',
    '[class*="tool"] a[href]',
    '[class*="card"] a[href]',
    '[class*="nav"] a[href]',
    'main a[href]'
  ]

  const inspectedHrefs = new Set()
  for (const sel of navSelectors) {
    $(sel).each((_, el) => {
      if (features.length >= 42) return
      const $a = $(el)
      const href = $a.attr('href')
      const abs = resolveUrl(href, finalUrl)
      if (!abs || inspectedHrefs.has(abs)) return
      let uObj
      try { uObj = new URL(abs) } catch { return }
      if (uObj.origin !== origin) return

      // Ambil label paling bersih (prioritas heading/title di dalam card, lalu teks pendek, lalu title/aria-label)
      const innerHead = $a.find('h1, h2, h3, h4, .title, [class*="title"], strong').first().text().trim()
      const rawText = innerHead || $a.attr('title') || $a.attr('aria-label') || $a.text().trim()
      const descText = $a.find('p, .desc, [class*="desc"]').first().text().trim()
      const classified = classifyLinkFeature(rawText, uObj)
      if (!classified) return

      inspectedHrefs.add(abs)
      pushFeature({
        ...classified,
        description: clipText(descText || classified.label, 80),
        method: 'GET'
      })
    })
  }

  // 3. Jika belum ada fitur "terbaru" tapi halaman utama punya daftar konten/artikel/anime, tambahkan fitur `terbaru` dari homepage
  const hasFeed = features.some((f) => f.kind === 'feed')
  const hasTool = features.some((f) => f.kind === 'tool' || f.kind === 'upload')
  const hasSearch = features.some((f) => f.kind === 'search')

  if (!hasFeed && !hasTool) {
    pushFeature({
      preferredSlug: 'terbaru',
      kind: 'feed',
      category: 'Terbaru',
      label: 'Konten Terbaru (Beranda)',
      url: finalUrl,
      path: '/',
      method: 'GET',
      description: 'Ambil daftar konten terbaru langsung dari beranda'
    })
  } else if (hasFeed && !features.some((f) => /^(terbaru|latest|ongoing)$/i.test(f.name))) {
    pushFeature({
      preferredSlug: 'terbaru',
      kind: 'feed',
      category: 'Terbaru',
      label: 'Update Terbaru (Beranda)',
      url: finalUrl,
      path: '/',
      method: 'GET',
      description: 'Ambil daftar update terbaru dari halaman utama'
    })
  }

  // Jika belum ada fitur search tapi ada endpoint search atau WP/standard query
  if (!hasSearch) {
    const searchEp = endpoints.find((e) => /\/(search|cari|find)\b|[?&](s|q|query|keyword)=/i.test(e.url))
    if (searchEp) {
      pushFeature({
        preferredSlug: 'search',
        kind: 'search',
        category: 'Search',
        label: 'Pencarian',
        url: searchEp.url,
        path: searchEp.path,
        method: searchEp.method || 'GET',
        queryParam: 'q'
      })
    } else if (hasFeed) {
      // Fallback search standar untuk situs konten (?s=query)
      pushFeature({
        preferredSlug: 'search',
        kind: 'search',
        category: 'Search',
        label: 'Cari Konten',
        url: origin + '/',
        path: '/?s={query}',
        method: 'GET',
        queryParam: 's'
      })
    }
  }

  // 4. Tambahkan fitur `detail` untuk situs konten (anime/berita/komik/katalog)
  if (hasFeed) {
    pushFeature({
      preferredSlug: 'detail',
      kind: 'detail',
      category: 'Detail',
      label: 'Detail Halaman / Item',
      url: finalUrl,
      path: '<link halaman>',
      method: 'GET',
      description: 'Ambil judul, sinopsis, info, daftar episode/link dari URL item'
    })
  }

  // 5. Tambahkan fitur API penting dari script JS (upload/convert/process/download/search/api)
  const importantApiRe = /\/(api|v\d+|upload|convert|process|task|start|download|search|schedule|jadwal|latest|popular|genre|anime|episode|stream|video|audio|wp-json)/i
  for (const ep of endpoints) {
    if (features.length >= 55) break
    if (!importantApiRe.test(ep.url)) continue
    if (ep.via === 'form') continue
    const isUploadEp = /\/(upload|convert|process|task|start)/i.test(ep.path)
    const segs = String(ep.path || '').split('?')[0].split('/').filter(Boolean)
    const shortLabel = segs.slice(-2).join(' ') || 'API Endpoint'
    pushFeature({
      preferredSlug: isUploadEp ? safeSlug(segs.slice(-1)[0], 'process') : safeSlug(segs.slice(-2).join(''), 'api'),
      kind: isUploadEp ? 'upload' : 'api',
      category: isUploadEp ? 'Upload/API' : 'API',
      label: clipText(shortLabel, 34),
      url: ep.url,
      path: ep.path,
      method: ep.method,
      probeStatus: ep.probeStatus || null,
      description: `[${ep.method}] ${clipText(ep.path, 55)}`
    })
  }

  return features
}

async function harvestWebsite(targetUrl, onStage) {
  const notify = async (step, detail) => {
    if (typeof onStage === 'function') {
      await Promise.resolve(onStage(step, detail)).catch(() => {})
    }
  }

  await notify(1, 'Mengambil HTML utama, cookie, header & struktur menu web...')

  const mainRes = await axios.get(targetUrl, {
    timeout: 30000,
    maxRedirects: 8,
    responseType: 'text',
    transformResponse: [(d) => d],
    headers: {
      'User-Agent': UA,
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7'
    },
    validateStatus: () => true
  })

  const finalUrl = mainRes.request?.res?.responseUrl || targetUrl
  const parsedFinal = new URL(finalUrl)
  const origin = parsedFinal.origin
  const host = parsedFinal.hostname
  const siteName = extractSiteName(host)
  const html = typeof mainRes.data === 'string' ? mainRes.data : String(mainRes.data || '')
  const cookies = extractCookiesFromHeaders(mainRes.headers)
  const frameworks = detectFramework(html, mainRes.headers)

  if (!html.trim()) {
    throw new Error(`Website mengembalikan respons kosong (HTTP ${mainRes.status}).`)
  }

  const $ = cheerio.load(html)
  const title = $('title').first().text().trim() || host

  const meta = {}
  $('meta').each((_, el) => {
    const k = $(el).attr('name') || $(el).attr('property') || $(el).attr('http-equiv')
    const v = $(el).attr('content')
    if (k && v) meta[k] = v.slice(0, 300)
  })

  const forms = []
  $('form').each((idx, el) => {
    const $f = $(el)
    const action = resolveUrl($f.attr('action') || finalUrl, finalUrl) || finalUrl
    const method = String($f.attr('method') || 'GET').toUpperCase()
    const enctype = String($f.attr('enctype') || '')
    const id = $f.attr('id') || $f.attr('name') || `form_${idx + 1}`
    const label = $f.attr('aria-label') || $f.find('button[type="submit"], input[type="submit"]').first().text().trim() || ''
    const fields = []
    $f.find('input, select, textarea, button[name]').each((__, inp) => {
      const $i = $(inp)
      const name = $i.attr('name')
      if (!name) return
      fields.push({
        name,
        type: $i.attr('type') || inp.tagName.toLowerCase(),
        value: $i.attr('value') || '',
        placeholder: $i.attr('placeholder') || ''
      })
    })
    forms.push({ id, label, method, enctype, action, fields })
  })

  // ─── PANEN 100% SCRIPT (INLINE + EKSTERNAL + LAZY CHUNK) ───
  const inlineScripts = []
  const externalScriptQueue = []
  const queuedSet = new Set()
  const jsonLd = []
  let nextData = null
  let nuxtData = null

  const queueExternalScript = (rawSrc, discoveredFrom = 'html') => {
    const u = resolveUrl(rawSrc, finalUrl)
    if (!u || queuedSet.has(u)) return
    queuedSet.add(u)
    externalScriptQueue.push({ url: u, discoveredFrom })
  }

  $('script').each((idx, el) => {
    const $s = $(el)
    const src = $s.attr('src')
    const type = String($s.attr('type') || 'text/javascript').trim()
    const id = $s.attr('id') || ''

    if (src) queueExternalScript(src, 'html:<script>')
    const content = $s.html() || ''
    if (content.trim()) {
      inlineScripts.push({
        index: idx + 1,
        id,
        type,
        bytes: Buffer.byteLength(content, 'utf8'),
        content
      })
      if (/ld\+json/i.test(type)) {
        try { jsonLd.push(JSON.parse(content)) } catch {}
      }
      if (id === '__NEXT_DATA__') {
        try { nextData = JSON.parse(content) } catch {}
      }
      if (id === '__NUXT_DATA__') {
        try { nuxtData = JSON.parse(content) } catch {}
      }
    }
  })

  $('link[href]').each((_, el) => {
    const $l = $(el)
    const rel = String($l.attr('rel') || '').toLowerCase()
    const as = String($l.attr('as') || '').toLowerCase()
    const href = $l.attr('href') || ''
    if (rel.includes('modulepreload') || (rel.includes('preload') && as === 'script') || /\.m?js(?:\?|$)/i.test(href)) {
      queueExternalScript(href, `html:<link rel="${rel}">`)
    }
  })

  for (const inl of inlineScripts) {
    for (const chunkUrl of extractJsChunkUrls(inl.content, finalUrl, origin)) {
      queueExternalScript(chunkUrl, `inline-#${inl.index}`)
    }
  }

  await notify(
    2,
    `Mengunduh ${externalScriptQueue.length} script eksternal & memindai lazy JS chunk (${inlineScripts.length} inline)...`
  )

  const downloadedScripts = []
  const failedScripts = []
  let totalScriptBytes = 0

  const fetchOneScript = async (item) => {
    if (totalScriptBytes >= MAX_TOTAL_SCRIPT_BYTES) {
      failedScripts.push({ url: item.url, reason: 'Batas aman RAM 28 MB tercapai' })
      return null
    }
    try {
      const res = await axios.get(item.url, {
        timeout: 18000,
        maxRedirects: 5,
        maxContentLength: MAX_SINGLE_SCRIPT_BYTES,
        responseType: 'text',
        transformResponse: [(d) => d],
        headers: {
          'User-Agent': UA,
          Referer: finalUrl,
          ...(cookies ? { Cookie: cookies } : {})
        },
        validateStatus: (s) => s >= 200 && s < 400
      })
      const code = typeof res.data === 'string' ? res.data : String(res.data || '')
      const bytes = Buffer.byteLength(code, 'utf8')
      if (!bytes) return null
      totalScriptBytes += bytes
      const rec = { url: item.url, discoveredFrom: item.discoveredFrom, bytes, content: code }
      downloadedScripts.push(rec)
      return rec
    } catch (e) {
      failedScripts.push({ url: item.url, reason: e.message || 'HTTP error' })
      return null
    }
  }

  const pass1Items = externalScriptQueue.slice(0, MAX_SCRIPT_FILES)
  const cursor = pass1Items.length
  const pass1Done = await runPool(pass1Items, FETCH_CONCURRENCY, fetchOneScript)

  for (const rec of pass1Done) {
    if (!rec) continue
    for (const chunkUrl of extractJsChunkUrls(rec.content, rec.url, origin)) {
      if (externalScriptQueue.length >= MAX_SCRIPT_FILES) break
      queueExternalScript(chunkUrl, `chunk:${path.basename(rec.url.split('?')[0])}`)
    }
  }

  if (externalScriptQueue.length > cursor) {
    const pass2Items = externalScriptQueue.slice(cursor, MAX_SCRIPT_FILES)
    await notify(2, `Mengunduh ${pass2Items.length} lazy JS chunk tambahan...`)
    await runPool(pass2Items, FETCH_CONCURRENCY, fetchOneScript)
  }

  await notify(
    3,
    `Memetakan seluruh fitur web & menganalisis ${inlineScripts.length + downloadedScripts.length} script...`
  )

  const collectors = {
    endpoints: new Map(),
    websockets: new Set(),
    graphqlOps: new Set(),
    headerHints: {}
  }

  analyzeSourceCode(html, 'page.html', origin, collectors)
  for (const inl of inlineScripts) {
    analyzeSourceCode(inl.content, `inline-${inl.index}`, origin, collectors)
  }
  for (const ext of downloadedScripts) {
    const label = safeFileName(path.basename(ext.url.split('?')[0]) || 'script.js')
    analyzeSourceCode(ext.content, label, origin, collectors)
  }

  const endpoints = [...collectors.endpoints.values()]

  // Temukan seluruh fitur nyata pada website
  const features = discoverWebsiteFeatures($, finalUrl, origin, forms, endpoints)

  // Deep-inspect maks 3 halaman fitur tool/upload pertama untuk menangkap form upload / endpoint internalnya
  const toolSubPages = features.filter((f) => f.kind === 'tool' && f.url !== finalUrl).slice(0, 3)
  if (toolSubPages.length) {
    await runPool(toolSubPages, 3, async (feat) => {
      try {
        const subRes = await axios.get(feat.url, {
          timeout: 10000,
          responseType: 'text',
          transformResponse: [(d) => d],
          headers: { 'User-Agent': UA, Referer: finalUrl, ...(cookies ? { Cookie: cookies } : {}) },
          validateStatus: (s) => s >= 200 && s < 400
        })
        const subHtml = typeof subRes.data === 'string' ? subRes.data : ''
        if (!subHtml) return
        const $sub = cheerio.load(subHtml)
        const $fileInp = $sub('input[type="file"]').first()
        if ($fileInp.length) {
          feat.acceptsFile = true
          feat.fileField = $fileInp.attr('name') || 'file'
          feat.accept = $fileInp.attr('accept') || ''
          const $f = $fileInp.closest('form')
          if ($f.length && $f.attr('action')) {
            feat.uploadAction = resolveUrl($f.attr('action'), feat.url) || feat.url
          }
        }
        // Cek script halaman fitur untuk endpoint upload/process
        $sub('script').each((_, el) => {
          const code = $sub(el).html() || ''
          if (code.trim()) analyzeSourceCode(code, `tool:${feat.name}`, origin, collectors)
        })
      } catch {}
    })
  }

  const allEndpoints = [...collectors.endpoints.values()]

  return {
    targetUrl,
    finalUrl,
    origin,
    host,
    siteName,
    httpStatus: mainRes.status,
    title,
    frameworks,
    cookies,
    meta,
    html,
    forms,
    jsonLd,
    nextData,
    nuxtData,
    inlineScripts,
    downloadedScripts,
    failedScripts,
    totalScriptBytes,
    endpoints: allEndpoints,
    features,
    websockets: [...collectors.websockets],
    graphqlOps: [...collectors.graphqlOps],
    headerHints: collectors.headerHints
  }
}

function buildCodePreview(data, generated) {
  const sampleFeats = data.features.slice(0, 5)
  const fnPreview = sampleFeats
    .map((f) => {
      if (f.kind === 'search') {
        return `async function ${f.name}(query) {\n  return runFeature('${f.name}', { query })\n}`
      }
      if (f.kind === 'upload' || f.kind === 'tool') {
        return `async function ${f.name}(fileBuf, fileName) {\n  return runFeature('${f.name}', { fileBuf, fileName })\n}`
      }
      if (f.kind === 'detail') {
        return `async function ${f.name}(url) {\n  return runFeature('${f.name}', { url })\n}`
      }
      return `async function ${f.name}(params = {}) {\n  return runFeature('${f.name}', params)\n}`
    })
    .join('\n\n')

  const moreCount = Math.max(0, data.features.length - sampleFeats.length)

  return [
    `'use strict'`,
    `// Scraper & Plugin WA — ${data.siteName.toUpperCase()} (${data.host})`,
    `const axios = require('axios')`,
    `const cheerio = require('cheerio')`,
    ``,
    `const SITE_URL = ${JSON.stringify(data.finalUrl)}`,
    ``,
    fnPreview || `async function terbaru() {\n  return scrapeList(SITE_URL)\n}`,
    moreCount > 0 ? `\n// ... +${moreCount} fitur lainnya tersedia di file ${generated.pluginFileName}` : '',
    ``,
    `module.exports = {`,
    `  name: ${JSON.stringify(data.siteName)},`,
    `  command: [${JSON.stringify(data.siteName)}],`,
    `  scraper: { ${sampleFeats.map((f) => f.name).join(', ')}${moreCount > 0 ? ', ...' : ''} }`,
    `}`
  ]
    .filter((x) => x !== '')
    .join('\n')
}

function generateSiteScraperPlugin(data) {
  const siteName = data.siteName
  const pluginFileName = `${siteName}.js`

  const featuresMeta = data.features.map((f) => ({
    name: f.name,
    kind: f.kind,
    category: f.category,
    label: f.label,
    description: f.description || f.label,
    url: f.url,
    path: f.path || '/',
    method: f.method || 'GET',
    queryParam: f.queryParam || 'q',
    fileField: f.fileField || 'file',
    accept: f.accept || '',
    acceptsFile: Boolean(f.acceptsFile || f.kind === 'upload'),
    uploadAction: f.uploadAction || '',
    fields: (f.fields || []).slice(0, 15)
  }))

  const featureMethodsCode = featuresMeta
    .map((f) => {
      if (f.kind === 'search') {
        return `/** [${f.category}] ${f.label} -> ${f.url} */\nasync function ${f.name}(query = '') {\n  return runFeature(${JSON.stringify(f.name)}, { query })\n}`
      }
      if (f.kind === 'detail') {
        return `/** [${f.category}] ${f.label} */\nasync function ${f.name}(url) {\n  return runFeature(${JSON.stringify(f.name)}, { url })\n}`
      }
      if (f.kind === 'upload' || f.kind === 'tool') {
        return `/** [${f.category}] ${f.label} -> ${f.url} */\nasync function ${f.name}(input = {}) {\n  return runFeature(${JSON.stringify(f.name)}, input)\n}`
      }
      return `/** [${f.category}] ${f.label} -> ${f.url} */\nasync function ${f.name}(params = {}) {\n  return runFeature(${JSON.stringify(f.name)}, params)\n}`
    })
    .join('\n\n')

  const exportedFnNames = featuresMeta.map((f) => f.name)

  const pluginCode = `'use strict'
/**
 * Scraper & Plugin WhatsApp — ${siteName.toUpperCase()} (${data.host})
 * Dibuat otomatis oleh Amor Md (.amor) pada ${new Date().toISOString()}
 * Total fitur terdeteksi: ${featuresMeta.length} fitur
 * Total script dipindai : ${data.inlineScripts.length} inline + ${data.downloadedScripts.length} eksternal/chunk
 *
 * Pasang ke Bot WA:
 *   Taruh file \`${pluginFileName}\` ke folder \`AmorSystem/plugins/tools/\` lalu restart bot.
 *   Ketik \`.${siteName}\` di chat WA untuk melihat semua fitur yang tersedia.
 *
 * Pakai langsung di Node.js:
 *   const ${siteName} = require('./${pluginFileName}').scraper
 */

const axios = require('axios')
const cheerio = require('cheerio')
const FormData = require('form-data')

const SITE_NAME = ${JSON.stringify(siteName)}
const SITE_HOST = ${JSON.stringify(data.host)}
const SITE_URL = ${JSON.stringify(data.finalUrl)}
const ORIGIN = ${JSON.stringify(data.origin)}
const DEFAULT_UA = ${JSON.stringify(UA)}

const FEATURES = ${JSON.stringify(featuresMeta, null, 2)}

let cookieJar = ''

function getAIRich() {
  if (typeof global.AIRich === 'function') return global.AIRich
  try {
    const mb = require('../../lib/MessageBuilder.js')
    if (typeof mb?.AIRich === 'function') return mb.AIRich
  } catch {}
  return null
}

function getButton() {
  if (typeof global.Button === 'function') return global.Button
  try {
    const mb = require('../../lib/MessageBuilder.js')
    if (typeof mb?.Button === 'function') return mb.Button
  } catch {}
  return null
}

function mergeCookies(existing, setCookie) {
  const map = new Map()
  for (const part of String(existing || '').split(';')) {
    const [k, ...rest] = part.trim().split('=')
    if (k && rest.length) map.set(k, rest.join('='))
  }
  if (Array.isArray(setCookie)) {
    for (const raw of setCookie) {
      const first = String(raw).split(';')[0].trim()
      const [k, ...rest] = first.split('=')
      if (k && rest.length) map.set(k, rest.join('='))
    }
  }
  return [...map.entries()].map(([k, v]) => \`\${k}=\${v}\`).join('; ')
}

function absUrl(href, base = SITE_URL) {
  try {
    if (!href || /^(javascript:|mailto:|tel:|data:|#)/i.test(String(href).trim())) return ''
    return new URL(href, base).href
  } catch {
    return ''
  }
}

function clip(s, max = 44) {
  const str = String(s || '').replace(/\\s+/g, ' ').trim()
  return str.length <= max ? str : str.slice(0, max - 1) + '…'
}

async function httpRequest(targetUrl, opts = {}) {
  const url = /^https?:\\/\\//i.test(targetUrl) ? targetUrl : new URL(targetUrl, ORIGIN).href
  const headers = {
    'User-Agent': DEFAULT_UA,
    Referer: SITE_URL,
    Accept: 'application/json, text/html, */*',
    ...(cookieJar ? { Cookie: cookieJar } : {}),
    ...(opts.headers || {})
  }
  const res = await axios({
    url,
    method: opts.method || 'GET',
    params: opts.params,
    data: opts.data,
    headers,
    timeout: opts.timeout || 25000,
    maxRedirects: 6,
    validateStatus: () => true
  })
  cookieJar = mergeCookies(cookieJar, res.headers?.['set-cookie'])
  return {
    ok: res.status >= 200 && res.status < 300,
    status: res.status,
    url: res.request?.res?.responseUrl || url,
    contentType: String(res.headers?.['content-type'] || '').toLowerCase(),
    data: res.data
  }
}

// Ekstraktor kartu konten universal (anime, berita, film, komik, produk, daftar)
function scrapeCardsFromHtml(html, pageUrl = SITE_URL) {
  const $ = cheerio.load(String(html || ''))
  const items = []
  const seen = new Set()

  const cardSelectors = [
    'article',
    '.animepost', '.bs', '.bsx', '.post', '.item', '.card', '.box', '.entry',
    '.listupd a', '.venz li', '.detpost', '.thumb', '.film-poster', '.movie-item',
    'li.col-md-3', 'li.col-sm-4', '.grid > div', 'main li'
  ]

  for (const sel of cardSelectors) {
    $(sel).each((_, el) => {
      if (items.length >= 25) return
      const $el = $(el)
      const $a = $el.is('a') ? $el : $el.find('a[href]').first()
      const link = absUrl($a.attr('href'), pageUrl)
      if (!link || seen.has(link)) return
      if (/\\/(login|register|privacy|terms|contact|about|dmca|page\\/\\d+)\\b/i.test(link)) return

      const title =
        $el.find('h1, h2, h3, h4, .title, .tt, .jdlflm, .entry-title, [class*="title"]').first().text().trim() ||
        $a.attr('title') ||
        $el.find('img').first().attr('alt') ||
        $a.text().trim()

      const cleanTitle = String(title || '').replace(/\\s+/g, ' ').trim()
      if (cleanTitle.length < 2 || cleanTitle.length > 140) return

      const img =
        $el.find('img').first().attr('data-src') ||
        $el.find('img').first().attr('data-lazy-src') ||
        $el.find('img').first().attr('src') ||
        ''

      const badge =
        $el.find('.epx, .epz, .episode, .status, .typez, .score, .rating, .time, .date, time, [class*="ep"], [class*="badge"]').first().text().replace(/\\s+/g, ' ').trim()

      seen.add(link)
      items.push({
        title: cleanTitle,
        info: badge.slice(0, 40),
        thumb: absUrl(img, pageUrl),
        url: link
      })
    })
    if (items.length >= 8) break
  }

  // Fallback: jika belum dapat kartu, kumpulkan link konten utama
  if (items.length < 3) {
    $('main a[href], #content a[href], body a[href]').each((_, el) => {
      if (items.length >= 20) return
      const $a = $(el)
      const link = absUrl($a.attr('href'), pageUrl)
      const title = $a.text().replace(/\\s+/g, ' ').trim()
      if (!link || seen.has(link) || title.length < 4 || title.length > 120) return
      if (/^#/.test($a.attr('href') || '')) return
      seen.add(link)
      items.push({ title, info: '', thumb: '', url: link })
    })
  }

  return {
    pageTitle: $('title').first().text().trim(),
    items
  }
}

// Ekstraktor jadwal rilis (mengelompokkan per hari)
function scrapeScheduleFromHtml(html, pageUrl = SITE_URL) {
  const $ = cheerio.load(String(html || ''))
  const daysRe = /(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu|monday|tuesday|wednesday|thursday|friday|saturday|sunday|random)/i
  const schedule = []

  $('h2, h3, h4, .kglist321 h2, .schedule h2, [class*="day"] h2, [class*="jadwal"] h2, .tab-pane, section').each((_, el) => {
    const $el = $(el)
    const headingText = $el.is('h2,h3,h4') ? $el.text().trim() : $el.find('h2,h3,h4,.title').first().text().trim()
    const m = headingText.match(daysRe)
    if (!m) return

    const dayName = m[1].charAt(0).toUpperCase() + m[1].slice(1).toLowerCase()
    const container = $el.is('h2,h3,h4') ? $el.parent() : $el
    const titles = []
    container.find('a[href]').each((__, a) => {
      const t = $(a).text().replace(/\\s+/g, ' ').trim()
      const u = absUrl($(a).attr('href'), pageUrl)
      if (t.length >= 2 && t.length <= 100 && u && !titles.some((x) => x.title === t)) {
        titles.push({ title: t, url: u })
      }
    })
    if (titles.length && !schedule.some((d) => d.day === dayName)) {
      schedule.push({ day: dayName, items: titles.slice(0, 12) })
    }
  })

  if (!schedule.length) {
    return { schedule: [], fallback: scrapeCardsFromHtml(html, pageUrl) }
  }
  return { schedule }
}

// Ekstraktor halaman detail (sinopsis, info tabel, daftar episode/download)
function scrapeDetailFromHtml(html, pageUrl = SITE_URL) {
  const $ = cheerio.load(String(html || ''))
  const title = $('h1').first().text().replace(/\\s+/g, ' ').trim() || $('title').first().text().trim()
  const thumb =
    $('meta[property="og:image"]').attr('content') ||
    absUrl($('.thumb img, .poster img, article img').first().attr('src'), pageUrl)
  const desc =
    $('meta[name="description"]').attr('content') ||
    $('.sinopc, .sinopsis, .entry-content p, .desc, article p').first().text().replace(/\\s+/g, ' ').trim()

  const links = []
  const seen = new Set()
  $('a[href]').each((_, el) => {
    if (links.length >= 25) return
    const $a = $(el)
    const t = $a.text().replace(/\\s+/g, ' ').trim()
    const u = absUrl($a.attr('href'), pageUrl)
    if (!u || seen.has(u) || t.length < 2) return
    if (/episode|eps|chapter|download|unduh|nonton|watch|batch|mp4|pdf|mirror|480p|720p|1080p/i.test(t + ' ' + u)) {
      seen.add(u)
      links.push({ label: clip(t, 48), url: u })
    }
  })

  return {
    title,
    thumb: absUrl(thumb, pageUrl),
    description: clip(desc, 650),
    links
  }
}

async function runFeature(featureName, input = {}) {
  const feat = FEATURES.find((f) => f.name === featureName)
  if (!feat) throw new Error(\`Fitur "\${featureName}" tidak ditemukan di \${SITE_NAME}.\`)

  // 1. SEARCH
  if (feat.kind === 'search') {
    const q = typeof input === 'string' ? input.trim() : String(input.query || input.q || '').trim()
    if (!q) throw new Error(\`Masukkan kata kunci pencarian! Contoh: .\${SITE_NAME} \${feat.name} <kata kunci>\`)

    let target = feat.url
    let params = {}
    if (target.includes('{query}') || target.includes('{param}')) {
      target = target.replace(/\\{(?:query|param)\\}/g, encodeURIComponent(q))
    } else {
      params[feat.queryParam || 's'] = q
    }

    const res = await httpRequest(target, {
      method: feat.method || 'GET',
      ...(feat.method === 'POST' ? { data: new URLSearchParams(params).toString() } : { params })
    })

    if (typeof res.data === 'object') {
      return { kind: 'api', feature: feat, status: res.status, url: res.url, data: res.data }
    }
    const scraped = scrapeCardsFromHtml(res.data, res.url)
    return { kind: 'list', feature: feat, query: q, status: res.status, url: res.url, ...scraped }
  }

  // 2. SCHEDULE / JADWAL RILIS
  if (feat.kind === 'schedule') {
    const res = await httpRequest(feat.url, { method: 'GET' })
    if (typeof res.data === 'object') {
      return { kind: 'api', feature: feat, status: res.status, url: res.url, data: res.data }
    }
    const parsed = scrapeScheduleFromHtml(res.data, res.url)
    return { kind: 'schedule', feature: feat, status: res.status, url: res.url, ...parsed }
  }

  // 3. DETAIL HALAMAN
  if (feat.kind === 'detail') {
    const target = typeof input === 'string' ? input.trim() : String(input.url || input.query || '').trim()
    if (!target || !/^https?:\\/\\//i.test(target)) {
      throw new Error(\`Masukkan link halaman dari \${SITE_HOST}. Contoh: .\${SITE_NAME} detail \${SITE_URL}\`)
    }
    const res = await httpRequest(target, { method: 'GET' })
    const detail = scrapeDetailFromHtml(res.data, res.url)
    return { kind: 'detail', feature: feat, status: res.status, url: res.url, ...detail }
  }

  // 4. UPLOAD / CONVERT / TOOL
  if (feat.kind === 'upload' || feat.kind === 'tool') {
    const fileBuf = input?.fileBuf
    const fileName = input?.fileName || 'upload.bin'

    // Ambil halaman tool dulu untuk cookie & CSRF hidden token
    const pageRes = await httpRequest(feat.url, { method: 'GET' })
    const $ = typeof pageRes.data === 'string' ? cheerio.load(pageRes.data) : null
    const hiddenTokens = {}
    let formAction = feat.uploadAction || feat.url
    let fileFieldName = feat.fileField || 'file'

    if ($) {
      const $fileInput = $('input[type="file"]').first()
      if ($fileInput.length) {
        fileFieldName = $fileInput.attr('name') || fileFieldName
        const $form = $fileInput.closest('form')
        if ($form.length) {
          if ($form.attr('action')) formAction = absUrl($form.attr('action'), pageRes.url) || formAction
          $form.find('input[type="hidden"][name]').each((_, el) => {
            const k = $(el).attr('name')
            const v = $(el).attr('value')
            if (k && v) hiddenTokens[k] = v
          })
        }
      }
    }

    // Jika user menyertakan file (reply dokumen/gambar/video), langsung upload ke form/endpoint tool
    if (Buffer.isBuffer(fileBuf) && fileBuf.length > 0) {
      const form = new FormData()
      for (const [k, v] of Object.entries(hiddenTokens)) form.append(k, v)
      form.append(fileFieldName, fileBuf, { filename: fileName })

      const upRes = await httpRequest(formAction, {
        method: 'POST',
        data: form,
        headers: form.getHeaders(),
        timeout: 45000
      })
      return {
        kind: 'upload_result',
        feature: feat,
        status: upRes.status,
        url: upRes.url,
        contentType: upRes.contentType,
        data: typeof upRes.data === 'object' ? upRes.data : scrapeDetailFromHtml(upRes.data, upRes.url)
      }
    }

    // Jika tanpa file, kembalikan info detail tool + endpoint + field upload-nya
    return {
      kind: 'tool_info',
      feature: feat,
      status: pageRes.status,
      url: pageRes.url,
      formAction,
      fileFieldName,
      accept: feat.accept || ($ ? $('input[type="file"]').first().attr('accept') || '' : ''),
      title: $ ? $('h1').first().text().trim() || $('title').first().text().trim() : feat.label,
      description: $ ? $('meta[name="description"]').attr('content') || feat.description : feat.description
    }
  }

  // 5. API ENDPOINT
  if (feat.kind === 'api') {
    const params = typeof input === 'object' && input !== null ? input : { q: String(input || '') }
    const res = await httpRequest(feat.url, {
      method: feat.method || 'GET',
      ...(feat.method === 'GET' ? { params } : { data: params })
    })
    return { kind: 'api', feature: feat, status: res.status, url: res.url, data: res.data }
  }

  // 6. FEED / TERBARU / POPULER / GENRE / DAFTAR
  const res = await httpRequest(feat.url, { method: 'GET' })
  if (typeof res.data === 'object') {
    return { kind: 'api', feature: feat, status: res.status, url: res.url, data: res.data }
  }
  const scraped = scrapeCardsFromHtml(res.data, res.url)
  return { kind: 'list', feature: feat, status: res.status, url: res.url, ...scraped }
}

${featureMethodsCode}

const scraper = {
  SITE_NAME,
  SITE_HOST,
  SITE_URL,
  FEATURES,
  runFeature,
  httpRequest${exportedFnNames.length ? ',\n  ' + exportedFnNames.join(',\n  ') : ''}
}

module.exports = {
  name: SITE_NAME,
  command: [SITE_NAME],
  category: 'tools',
  emoji: '🕷️',
  desc: \`Scraper otomatis \${SITE_HOST} (\${FEATURES.length} fitur: \${FEATURES.slice(0, 5).map((f) => f.name).join(', ')})\`,
  usage: \`.\${SITE_NAME} <fitur> [query/url/reply file]\`,
  scraper,
  async run({ sock, msg, from, args, prefix, command, reply, react }) {
    const brand = global.botname || 'Amor Md'
    const p = prefix || '.'
    const rawSub = String(args?.[0] || '').toLowerCase().trim()
    const sub = rawSub.replace(/[_-]+/g, '')
    const restText = (args || []).slice(1).join(' ').trim()
    const AIRich = getAIRich()
    const Button = getButton()

    // Tampilkan menu utama berbentuk BUTTON INTERAKTIF (klik langsung jalan + tetap bisa ketik sub fitur langsung)
    if (!sub || sub === 'menu' || sub === 'help' || sub === 'list') {
      const quickPreview = FEATURES.slice(0, 6)
        .map((f) => \`> ◇ \\\`\${p}\${command} \${f.name}\\\` — \${clip(f.label, 28)}\`)
        .join('\\n')

      const bodyText =
        \`✦ 🕷️ *\${SITE_NAME.toUpperCase()} SCRAPER*\\n\` +
        \`────────────────────────\\n\` +
        \`🌐 Website : \${SITE_URL}\\n\` +
        \`⚡ Total   : *\${FEATURES.length} fitur* siap pakai\\n\\n\` +
        \`Ketuk tombol di bawah untuk langsung menjalankan fitur, atau akses cepat lewat perintah:\\n\` +
        \`\${quickPreview}\${FEATURES.length > 6 ? \`\\n> ◇ ... dan *\${FEATURES.length - 6}* fitur lainnya di tombol pilih!\` : ''}\`

      // 1. Prioritas Utama: Interactive Button (Dropdown Semua Sub-Fitur + Quick Reply Buttons)
      if (Button) {
        try {
          const btn = new Button(sock)
            .setTitle(\`🕷️ \${SITE_NAME.toUpperCase()}\`)
            .setBody(bodyText)
            .setFooter(\`✦ \${brand} • Klik tombol atau ketik \${p}\${command} <fitur>\`)

          if (FEATURES.length <= 4) {
            for (const f of FEATURES) {
              btn.addReply(\`⚡ \${clip(f.label, 22)}\`, \`\${p}\${command} \${f.name}\`)
            }
          } else {
            // Dropdown berisi SELURUH sub-fitur yang dikelompokkan berdasarkan kategori
            btn.addSelection(\`📋 Pilih Fitur (\${FEATURES.length})\`)
            const groups = new Map()
            for (const f of FEATURES) {
              const g = f.category || 'Fitur'
              if (!groups.has(g)) groups.set(g, [])
              groups.get(g).push(f)
            }
            for (const [catName, list] of groups.entries()) {
              btn.makeSection(\`✦ \${catName}\`)
              for (const f of list.slice(0, 20)) {
                btn.makeRow(
                  f.category || 'Fitur',
                  clip(f.label, 24),
                  \`\${p}\${command} \${f.name}\`,
                  \`\${p}\${command} \${f.name}\`
                )
              }
            }
            // Tambah 3 tombol pintasan cepat langsung di luar dropdown
            for (const f of FEATURES.slice(0, 3)) {
              btn.addReply(\`⚡ \${clip(f.label, 20)}\`, \`\${p}\${command} \${f.name}\`)
            }
          }

          await btn.send(from, { quoted: msg })
          return
        } catch (errBtn) {
          console.log(\`[\${SITE_NAME}] Button fallback:\`, errBtn.message)
        }
      }

      // 2. Fallback: Native WA Table (AIRich)
      if (AIRich) {
        try {
          const rich = new AIRich(sock)
            .setTitle(\`🕷️ \${SITE_NAME.toUpperCase()} SCRAPER\`)
            .addText(\`🌐 Sumber: \${SITE_URL}\\n✨ Ditemukan *\${FEATURES.length}* fitur siap pakai langsung dari WhatsApp.\`)
            .addTable([
              ['No', 'Fitur', 'Tipe', 'Perintah'],
              ...FEATURES.slice(0, 18).map((f, i) => [
                String(i + 1),
                clip(f.label, 22),
                f.category,
                \`\${p}\${command} \${f.name}\`
              ])
            ])
            .addTip(\`Akses cepat: \${p}\${command} \${FEATURES[0]?.name || 'terbaru'}\`)
            .setFooter(\`✦ \${brand}\`)
          await rich.send(from, { quoted: msg })
          return
        } catch {}
      }

      // 3. Fallback teks estetik
      const lines = FEATURES.slice(0, 20)
        .map((f, i) => \`> \${i + 1}. *\${f.label}* (\${f.category}) → \\\`\${p}\${command} \${f.name}\\\`\`)
        .join('\\n')
      return reply(
        \`> ✦ 🕷️ *\${SITE_NAME.toUpperCase()} SCRAPER*\\n\\n\` +
        \`> ◇ Website : \${SITE_URL}\\n\` +
        \`> ◇ Total   : *\${FEATURES.length}* fitur\\n\\n\` +
        \`> 「 DAFTAR FITUR 」\\n\${lines}\\n\\n\` +
        \`> ◈ *\${brand}*\`
      )
    }

    // Cari fitur berdasarkan nama persis (tanpa _), nomor urut, atau sebagian nama
    let feat = FEATURES.find((f) => f.name === sub || f.name.replace(/[_-]+/g, '') === sub)
    if (!feat && /^\\d+$/.test(sub)) feat = FEATURES[parseInt(sub, 10) - 1]
    if (!feat) feat = FEATURES.find((f) => f.name.includes(sub) || f.label.toLowerCase().replace(/[^a-z0-9]+/g, '').includes(sub))
    if (!feat) {
      if (Button) {
        try {
          const btn = new Button(sock)
            .setBody(\`❌ Fitur *\${rawSub}* tidak ditemukan di *\${SITE_NAME}*.\`)
            .setFooter(\`✦ \${brand}\`)
            .addReply('📋 Lihat Semua Fitur', \`\${p}\${command}\`)
          await btn.send(from, { quoted: msg })
          return
        } catch {}
      }
      return reply(\`> ✦ ❌ Fitur *\${rawSub}* tidak ada di \${SITE_NAME}.\\n> ◇ Ketik \\\`\${p}\${command}\\\` untuk lihat daftar fitur.\\n> ◈ *\${brand}*\`)
    }

    // Respon ramah + tombol salin format saat tombol search/detail diklik tanpa argumen
    if (feat.kind === 'search' && !restText) {
      const exCmd = \`\${p}\${command} \${feat.name} naruto\`
      if (Button) {
        try {
          const btn = new Button(sock)
            .setTitle(\`🔍 \${SITE_NAME.toUpperCase()} • \${feat.label}\`)
            .setBody(
              \`Masukkan kata kunci setelah perintah fitur ini.\\n\\n\` +
              \`📌 *Format:* \\\`\${p}\${command} \${feat.name} <kata kunci>\\\`\\n\` +
              \`💡 *Contoh:* \\\`\${exCmd}\\\`\`
            )
            .setFooter(\`✦ \${brand}\`)
            .addCopy('📋 Salin Format', \`\${p}\${command} \${feat.name} \`)
            .addReply('⬅️ Menu Fitur', \`\${p}\${command}\`)
          await btn.send(from, { quoted: msg })
          return
        } catch {}
      }
      return reply(\`> ✦ 🔍 *\${feat.label}*\\n> ◇ Ketik : \\\`\${p}\${command} \${feat.name} <kata kunci>\\\`\\n> ◈ *\${brand}*\`)
    }

    if (feat.kind === 'detail' && !restText) {
      if (Button) {
        try {
          const btn = new Button(sock)
            .setTitle(\`📄 \${SITE_NAME.toUpperCase()} • \${feat.label}\`)
            .setBody(
              \`Kirim link halaman dari *\${SITE_HOST}* setelah perintah ini.\\n\\n\` +
              \`📌 *Format:* \\\`\${p}\${command} \${feat.name} <link halaman>\\\`\`
            )
            .setFooter(\`✦ \${brand}\`)
            .addCopy('📋 Salin Format', \`\${p}\${command} \${feat.name} \`)
            .addReply('⬅️ Menu Fitur', \`\${p}\${command}\`)
          await btn.send(from, { quoted: msg })
          return
        } catch {}
      }
      return reply(\`> ✦ 📄 *\${feat.label}*\\n> ◇ Ketik : \\\`\${p}\${command} \${feat.name} <link halaman>\\\`\\n> ◈ *\${brand}*\`)
    }

    if (react) await react('⏳')
    try {
      let input = restText ? { query: restText, url: restText } : {}

      // Jika fitur upload/tool & user reply file/media, otomatis unduh file untuk di-upload
      if (feat.kind === 'upload' || feat.kind === 'tool') {
        const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
        const mediaObj = quoted?.documentMessage || quoted?.imageMessage || quoted?.videoMessage || quoted?.audioMessage
        if (mediaObj) {
          try {
            const { downloadMediaMessage } = require('../../lib/baileys-compat')
            const buf = await downloadMediaMessage({ key: msg.key, message: quoted }, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage })
            if (Buffer.isBuffer(buf) && buf.length > 0) {
              input = {
                ...input,
                fileBuf: buf,
                fileName: mediaObj.fileName || (quoted.imageMessage ? 'image.jpg' : quoted.videoMessage ? 'video.mp4' : 'file.bin')
              }
            }
          } catch {}
        }
      }

      const out = await runFeature(feat.name, input)
      if (react) await react('✅')

      // Render hasil sesuai tipe fitur
      if (out.kind === 'list') {
        const list = out.items || []
        if (!list.length) throw new Error('Tidak ada item yang ditemukan pada halaman ini.')
        const detailFeat = FEATURES.find((f) => f.kind === 'detail')

        if (Button && detailFeat) {
          try {
            const rowsPreview = list.slice(0, 8)
              .map((it, i) => \`\${i + 1}. *\${clip(it.title, 36)}*\${it.info ? \` (\${clip(it.info, 16)})\` : ''}\`)
              .join('\\n')
            const btn = new Button(sock)
              .setTitle(\`🕷️ \${SITE_NAME.toUpperCase()} • \${feat.label}\`)
              .setBody(
                (out.query ? \`🔍 Hasil: *\${out.query}* (\${list.length} item)\\n\\n\` : \`📌 *\${list.length} item* ditemukan:\\n\\n\`) +
                rowsPreview
              )
              .setFooter(\`✦ \${brand} • Pilih item untuk lihat detail\`)
              .addSelection(\`📄 Lihat Detail (\${Math.min(list.length, 15)})\`)
              .makeSection(feat.label)
            for (const it of list.slice(0, 15)) {
              btn.makeRow(
                it.info || feat.category || 'Item',
                clip(it.title, 24),
                clip(it.url, 40),
                \`\${p}\${command} \${detailFeat.name} \${it.url}\`
              )
            }
            btn.addReply('⬅️ Menu Fitur', \`\${p}\${command}\`)
            await btn.send(from, { quoted: msg })
            return
          } catch {}
        }

        if (AIRich) {
          try {
            const rich = new AIRich(sock)
              .setTitle(\`🕷️ \${SITE_NAME.toUpperCase()} • \${feat.label}\`)
              .addText(out.query ? \`🔍 Hasil pencarian: *\${out.query}* (\${list.length} item)\` : \`📌 Menampilkan *\${list.length}* item terbaru\`)
              .addTable([
                ['No', 'Judul', 'Info'],
                ...list.slice(0, 15).map((it, i) => [String(i + 1), clip(it.title, 34), clip(it.info || '-', 18)])
              ])
              .addText(list.slice(0, 8).map((it, i) => \`\${i + 1}. \${it.url}\`).join('\\n'))
              .setFooter(\`✦ \${brand}\`)
            await rich.send(from, { quoted: msg })
            return
          } catch {}
        }
        const txt = list.slice(0, 12).map((it, i) => \`> \${i + 1}. *\${it.title}*\${it.info ? \` (\${it.info})\` : ''}\\n>    \${it.url}\`).join('\\n')
        return reply(\`> ✦ 🕷️ *\${SITE_NAME.toUpperCase()} • \${feat.label}*\\n\\n\${txt}\\n\\n> ◈ *\${brand}*\`)
      }

      if (out.kind === 'schedule') {
        const sched = out.schedule || []
        if (sched.length) {
          if (AIRich) {
            try {
              const rows = [['Hari', 'Daftar Rilis']]
              for (const d of sched.slice(0, 8)) {
                rows.push([d.day, d.items.slice(0, 5).map((x) => x.title).join(' • ')])
              }
              const rich = new AIRich(sock)
                .setTitle(\`📅 JADWAL RILIS • \${SITE_NAME.toUpperCase()}\`)
                .addTable(rows)
                .setFooter(\`✦ \${brand}\`)
              await rich.send(from, { quoted: msg })
              return
            } catch {}
          }
          const txt = sched.map((d) => \`> 📅 *\${d.day}*\\n\${d.items.slice(0, 6).map((x) => \`>  • \${x.title}\`).join('\\n')}\`).join('\\n\\n')
          return reply(\`> ✦ 📅 *JADWAL RILIS \${SITE_NAME.toUpperCase()}*\\n\\n\${txt}\\n\\n> ◈ *\${brand}*\`)
        }
        const fb = out.fallback?.items || []
        return reply(\`> ✦ 📅 *JADWAL \${SITE_NAME.toUpperCase()}*\\n\\n\` + fb.slice(0, 12).map((x, i) => \`> \${i + 1}. \${x.title}\\n>    \${x.url}\`).join('\\n') + \`\\n\\n> ◈ *\${brand}*\`)
      }

      if (out.kind === 'detail') {
        const linkList = (out.links || []).slice(0, 12).map((l, i) => \`> \${i + 1}. \${l.label}\\n>    \${l.url}\`).join('\\n')
        return reply(
          \`> ✦ 📄 *\${out.title || 'DETAIL'}*\\n\\n\` +
          \`> ◇ \${out.description || '-'}\\n\` +
          (linkList ? \`\\n> 「 EPISODE / LINK 」\\n\${linkList}\\n\` : '') +
          \`\\n> ◈ *\${brand}*\`
        )
      }

      if (out.kind === 'tool_info') {
        if (Button) {
          try {
            const btn = new Button(sock)
              .setTitle(\`🛠️ \${SITE_NAME.toUpperCase()} • \${feat.label}\`)
              .setBody(
                \`✨ *\${clip(out.title, 48)}*\\n\` +
                \`\${clip(out.description || '-', 140)}\\n\\n\` +
                \`📎 *Cara Pakai:*\\n\` +
                \`Reply dokumen/gambar/video lalu ketik:\\n\` +
                \`\\\`\${p}\${command} \${feat.name}\\\`\\n\\n\` +
                \`🎯 Field Upload : \\\`\${out.fileFieldName}\\\`\${out.accept ? \` (\${out.accept})\` : ''}\`
              )
              .setFooter(\`✦ \${brand}\`)
              .addCopy('📋 Salin Perintah', \`\${p}\${command} \${feat.name}\`)
              .addUrl('🌐 Buka Web Tool', out.url)
              .addReply('⬅️ Menu Fitur', \`\${p}\${command}\`)
            await btn.send(from, { quoted: msg })
            return
          } catch {}
        }
        if (AIRich) {
          try {
            const rich = new AIRich(sock)
              .setTitle(\`🛠️ \${SITE_NAME.toUpperCase()} • \${feat.label}\`)
              .addTable([
                ['Atribut', 'Detail'],
                ['Tool', clip(out.title, 40)],
                ['URL', clip(out.url, 46)],
                ['Upload Target', clip(out.formAction, 46)],
                ['Field File', \`\${out.fileFieldName}\${out.accept ? \` (\${out.accept})\` : ''}\`]
              ])
              .addTip(\`Reply dokumen/gambar/video lalu ketik \${p}\${command} \${feat.name} untuk langsung upload & proses!\`)
              .setFooter(\`✦ \${brand}\`)
            await rich.send(from, { quoted: msg })
            return
          } catch {}
        }
        return reply(
          \`> ✦ 🛠️ *\${out.title}*\\n\\n\` +
          \`> ◇ \${out.description || '-'}\\n\` +
          \`> ◇ URL    : \${out.url}\\n\` +
          \`> ◇ Upload : Reply file lalu ketik \\\`\${p}\${command} \${feat.name}\\\`\\n\\n\` +
          \`> ◈ *\${brand}*\`
        )
      }

      // API / Upload Result
      const preview = typeof out.data === 'object' ? JSON.stringify(out.data, null, 2).slice(0, 2200) : String(out.data || '').slice(0, 2200)
      if (AIRich) {
        try {
          const rich = new AIRich(sock)
            .setTitle(\`⚡ \${SITE_NAME.toUpperCase()} • \${feat.label}\`)
            .addCode(typeof out.data === 'object' ? 'json' : 'text', preview || '(respons kosong)')
            .setFooter(\`✦ HTTP \${out.status} • \${brand}\`)
          await rich.send(from, { quoted: msg })
          return
        } catch {}
      }
      return reply(\`> ✦ ⚡ *\${feat.label}* (HTTP \${out.status})\\n\\n\\\`\\\`\\\`json\\n\${preview}\\n\\\`\\\`\\\`\\n\\n> ◈ *\${brand}*\`)
    } catch (err) {
      if (react) await react('❌')
      return reply(\`> ✦ ❌ *ERROR \${SITE_NAME.toUpperCase()}*\\n> ◇ \${err.message}\\n> ◈ *\${brand}*\`)
    }
  }
}
`

  const generated = {
    siteName,
    pluginFileName,
    pluginCode,
    featuresMeta
  }
  generated.codePreview = buildCodePreview(data, generated)
  return generated
}

function buildArchiveZip(data, generated) {
  const zip = new AdmZip()
  zip.addFile(generated.pluginFileName, Buffer.from(generated.pluginCode, 'utf8'))
  zip.addFile('page.html', Buffer.from(data.html, 'utf8'))

  const report = {
    siteName: data.siteName,
    command: `.${data.siteName}`,
    targetUrl: data.finalUrl,
    host: data.host,
    title: data.title,
    frameworks: data.frameworks,
    totalFeatures: data.features.length,
    totalScripts: data.inlineScripts.length + data.downloadedScripts.length,
    features: generated.featuresMeta,
    endpoints: data.endpoints,
    forms: data.forms,
    websockets: data.websockets,
    graphqlOps: data.graphqlOps,
    headerHints: data.headerHints,
    failedScripts: data.failedScripts
  }
  zip.addFile('features-report.json', Buffer.from(JSON.stringify(report, null, 2), 'utf8'))

  // Simpan 100% seluruh inline script tanpa terkecuali
  for (const inl of data.inlineScripts) {
    const ext = /json/i.test(inl.type) ? 'json' : 'js'
    const tag = inl.id ? `-${safeFileName(inl.id, '')}` : ''
    zip.addFile(`scripts/inline-${String(inl.index).padStart(2, '0')}${tag}.${ext}`, Buffer.from(inl.content, 'utf8'))
  }

  // Simpan 100% seluruh external script & lazy chunk tanpa terkecuali
  const usedNames = new Set()
  data.downloadedScripts.forEach((sc, idx) => {
    let base = safeFileName(path.basename(sc.url.split('?')[0]) || `ext-${idx + 1}.js`)
    if (!/\.(m?js|cjs|json)$/i.test(base)) base += '.js'
    let fname = `scripts/ext-${String(idx + 1).padStart(2, '0')}-${base}`
    while (usedNames.has(fname)) {
      fname = `scripts/ext-${String(idx + 1).padStart(2, '0')}-${Date.now()}-${base}`
    }
    usedNames.add(fname)
    const header = `// Source URL: ${sc.url}\n// Discovered From: ${sc.discoveredFrom}\n\n`
    zip.addFile(fname, Buffer.from(header + sc.content, 'utf8'))
  })

  return zip.toBuffer()
}

function buildProgressCard(step, targetUrl, detail, brand) {
  const bar = Array.from({ length: 5 }, (_, i) => (i < step ? '▰' : '▱')).join('')
  return [
    `> ✦ 🕷️ *AMOR AUTO SCRAPER*`,
    `> ────────────────────────`,
    `> ◇ Target  : ${clipText(targetUrl, 48)}`,
    `> ◇ Progres : [${bar}] *${step}/5*`,
    `> ◇ Status  : ${detail}`,
    `> ────────────────────────`,
    `> ◈ *${brand}*`
  ].join('\n')
}

async function sendAestheticResultCard({ sock, from, msg, data, generated, installedPath, prefix, brand }) {
  const AIRich = getAIRich()
  const totalScripts = data.inlineScripts.length + data.downloadedScripts.length
  const stackLabel = data.frameworks.length ? data.frameworks.join(', ') : 'HTML / JS Standar'
  const cmdDisplay = `${prefix}${data.siteName}`

  if (AIRich) {
    try {
      const rich = new AIRich(sock)
        .setTitle(`🕷️ SCRAPER ${data.siteName.toUpperCase()} SIAP`)
        .addText(
          `✨ *${clipText(data.title, 58)}*\n` +
          `Ditemukan *${data.features.length} fitur web* & dipindai *${totalScripts} script* (${formatBytes(data.totalScriptBytes)}) tanpa terlewat.\n` +
          `Command bot otomatis: *\`${cmdDisplay}\`*`
        )

      // 1. Tabel Ringkasan Web
      rich.addTable([
        ['Info', 'Hasil Pemindaian'],
        ['Nama Command', `${cmdDisplay} (file: ${generated.pluginFileName})`],
        ['Website', `${data.host} (HTTP ${data.httpStatus})`],
        ['Teknologi', stackLabel],
        ['Total Fitur Web', `${data.features.length} fitur siap pakai`],
        ['Total Script', `${totalScripts} file (${data.inlineScripts.length} inline • ${data.downloadedScripts.length} ext)`],
        ['Status', installedPath ? `✅ Terpasang otomatis (${cmdDisplay})` : '📦 Dikirim ke chat WA']
      ])

      // 2. Tabel Daftar Fitur Asli Website (mis. merge, compress, upload, convert / search, terbaru, jadwal, genre)
      if (data.features.length) {
        rich.addText(`📋 *Fitur yang Ditemukan di ${data.siteName.toUpperCase()}:*`)
        rich.addTable([
          ['No', 'Fitur Web', 'Tipe', 'Perintah'],
          ...data.features.slice(0, 12).map((f, idx) => [
            String(idx + 1),
            clipText(f.label, 22),
            f.category,
            `${cmdDisplay} ${f.name}`
          ])
        ])
      }

      // 3. Sekilas Isi Kode Scraper di Native WhatsApp Code Block (Syntax Highlight + Copy Button)
      rich.addText(`💻 *Sekilas Isi Kode* (\`${generated.pluginFileName}\`):`)
      rich.addCode('javascript', generated.codePreview)

      rich.addTip(
        installedPath
          ? `Ketik ${cmdDisplay} untuk buka menu button interaktif, atau akses cepat: ${cmdDisplay} ${data.features[0]?.name || 'terbaru'}`
          : `Pasang ${generated.pluginFileName} lalu ketik ${cmdDisplay} untuk buka menu button & akses cepat sub-fitur!`
      )
      rich.setFooter(`✦ ${brand} • Auto Web Scraper`)

      await rich.send(from, { quoted: msg, forwarded: true })
      return true
    } catch (err) {
      console.log('[AMOR] AIRich fallback:', err.message)
    }
  }

  // Fallback teks estetik
  const featLines = data.features
    .slice(0, 12)
    .map((f, i) => `> ${i + 1}. *${f.label}* (${f.category}) → \`${cmdDisplay} ${f.name}\``)
    .join('\n')

  const fallbackText = [
    `> ✦ 🕷️ *SCRAPER ${data.siteName.toUpperCase()} SIAP*`,
    `> ────────────────────────`,
    `> ◇ Website : *${data.host}* (HTTP ${data.httpStatus})`,
    `> ◇ Command : \`${cmdDisplay}\` (\`${generated.pluginFileName}\`)`,
    `> ◇ Fitur   : *${data.features.length}* fitur • *${totalScripts}* script dipindai`,
    `\n> 「 FITUR DITEMUKAN 」\n${featLines}`,
    `\n> 「 SEKILAS ISI KODE 」`,
    '```js\n' + generated.codePreview + '\n```',
    `> ────────────────────────`,
    `> ◈ *${brand}*`
  ].join('\n')

  await sock.sendMessage(from, { text: fallbackText }, { quoted: msg })
  return false
}

module.exports = {
  name: 'amor',
  command: ['amor', 'amorscrape', 'autoscraper', 'web2scraper'],
  category: 'tools',
  emoji: '🕷️',
  desc: 'Ambil seluruh fitur & script website lalu jadikan scraper + plugin WA sesuai nama web',
  usage: '.amor ambil scraper dari website ini <linkweb>',
  async run({ sock, msg, from, text, prefix, command, isOwner, reloadPlugins, reply, react }) {
    const brand = global.botname || 'Amor Md'
    const p = prefix || '.'

    const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const qText =
      quoted?.conversation ||
      quoted?.extendedTextMessage?.text ||
      quoted?.imageMessage?.caption ||
      quoted?.videoMessage?.caption ||
      ''

    const fullPrompt = [String(text || '').trim(), String(qText || '').trim()].filter(Boolean).join(' ')
    const urls = (fullPrompt.match(URL_RE) || []).map(cleanUrl).filter(Boolean)

    if (!urls.length) {
      const AIRich = getAIRich()
      if (AIRich) {
        try {
          const helpRich = new AIRich(sock)
            .setTitle('🕷️ AMOR AUTO WEB SCRAPER')
            .addText(
              `Ubah website apapun menjadi *scraper & plugin WA* dengan nama command sesuai nama websitenya (misal: \`ilovepdf.com\` → \`.ilovepdf\`, \`nanime.tv\` → \`.nanime\`).`
            )
            .addTable([
              ['Mode', 'Contoh Perintah'],
              ['Buat & Kirim File', `${p}${command} ambil scraper dari https://www.ilovepdf.com`],
              ['Scraper Web Anime', `${p}${command} ambil scraper dari https://nanime.tv`],
              ['Langsung Pasang (Owner)', `${p}${command} pasang https://www.ilovepdf.com`]
            ])
            .addTip('Hasil: Tabel fitur web + preview kode + file <namaweb>.js + ZIP seluruh script mentah.')
            .setFooter(`✦ ${brand}`)
          await helpRich.send(from, { quoted: msg })
          return
        } catch (errHelp) {
          console.log('[AMOR] helpRich fallback:', errHelp.message)
        }
      }

      return reply(
        `> ✦ 🕷️ *AMOR AUTO WEB SCRAPER*\n` +
        `> ────────────────────────\n` +
        `> ◇ Ambil seluruh fitur & script dari website lalu jadikan scraper + plugin WA sesuai nama webnya.\n\n` +
        `> 「 CONTOH PAKAI 」\n` +
        `> ◇ \`${p}${command} ambil scraper dari website ini https://www.ilovepdf.com\`\n` +
        `> ◇ \`${p}${command} pasang https://nanime.tv\` *(Owner: langsung pasang)*\n` +
        `> ────────────────────────\n` +
        `> ◈ *${brand}*`
      )
    }

    const targetUrl = urls[0]
    const wantAutoInstall = /\b(pasang|install|auto\s*pasang|simpan\s*ke\s*bot)\b/i.test(fullPrompt)
    let statusMsg = null

    const updateStatus = async (statusText) => {
      try {
        if (!statusMsg) {
          statusMsg = await sock.sendMessage(from, { text: statusText }, { quoted: msg })
        } else if (statusMsg?.key) {
          await sock.sendMessage(from, { text: statusText, edit: statusMsg.key })
        }
      } catch {}
    }

    if (react) await react('⏳')

    try {
      await updateStatus(buildProgressCard(1, targetUrl, 'Menghubungkan ke website target...', brand))

      const data = await harvestWebsite(targetUrl, async (step, detail) => {
        await updateStatus(buildProgressCard(step, targetUrl, detail, brand))
      })

      await updateStatus(
        buildProgressCard(
          4,
          data.finalUrl,
          `Menyusun scraper .${data.siteName} (${data.features.length} fitur web) & arsip seluruh script...`,
          brand
        )
      )

      const generated = generateSiteScraperPlugin(data)
      const zipBuffer = buildArchiveZip(data, generated)

      let installedPath = ''
      if (wantAutoInstall && isOwner) {
        try {
          const pluginDest = path.join(__dirname, generated.pluginFileName)
          fs.writeFileSync(pluginDest, generated.pluginCode, 'utf8')
          installedPath = `plugins/tools/${generated.pluginFileName}`
          if (typeof reloadPlugins === 'function') reloadPlugins()
        } catch (e) {
          console.log('[AMOR] gagal auto-install plugin:', e.message)
        }
      }

      await updateStatus(
        buildProgressCard(
          5,
          data.finalUrl,
          `Mengirim tabel fitur, preview kode, file ${generated.pluginFileName} & arsip script...`,
          brand
        )
      )

      // 1. Kartu Estetik (Tabel Ringkasan + Tabel Fitur Web + Preview Kode Native WA)
      await sendAestheticResultCard({
        sock,
        from,
        msg,
        data,
        generated,
        installedPath,
        prefix: p,
        brand
      })

      const pluginBuf = Buffer.from(generated.pluginCode, 'utf8')

      // 2. Kirim file scraper & plugin WA siap pakai (<namaweb>.js)
      await sock.sendMessage(
        from,
        {
          document: pluginBuf,
          mimetype: 'application/javascript',
          fileName: generated.pluginFileName,
          caption:
            `> ✦ 🕷️ *SCRAPER ${data.siteName.toUpperCase()}*\n` +
            `> ◇ File    : \`${generated.pluginFileName}\` (${formatBytes(pluginBuf.length)})\n` +
            `> ◇ Command : \`${p}${data.siteName}\` (*${data.features.length}* fitur web)\n` +
            `> ◇ Fitur   : ${data.features.slice(0, 6).map((f) => f.name).join(', ')}${data.features.length > 6 ? `, +${data.features.length - 6} lainnya` : ''}\n` +
            (installedPath
              ? `> ◇ Status  : ✅ *Terpasang otomatis* di \`${installedPath}\`\n`
              : `> ◇ Pasang  : Taruh di \`AmorSystem/plugins/tools/\` lalu restart bot\n`) +
            `> ◈ *${brand}*`
        },
        { quoted: msg }
      )

      // 3. Kirim arsip ZIP lengkap (100% seluruh script mentah tanpa terlewat)
      await sock.sendMessage(
        from,
        {
          document: zipBuffer,
          mimetype: 'application/zip',
          fileName: `${data.siteName}-full-scripts.zip`,
          caption:
            `> ✦ 📦 *ARSIP LENGKAP SCRIPT ${data.siteName.toUpperCase()}*\n` +
            `> ◇ Ukuran : *${formatBytes(zipBuffer.length)}*\n` +
            `> ◇ Script : *${data.inlineScripts.length + data.downloadedScripts.length}* file di folder \`scripts/\` (tanpa terlewat)\n` +
            `> ◇ Isi    : \`${generated.pluginFileName}\` • \`page.html\` • \`features-report.json\` • \`scripts/\`\n` +
            `> ◈ *${brand}*`
        },
        { quoted: msg }
      )

      await updateStatus(
        [
          `> ✦ ✅ *SCRAPER ${data.siteName.toUpperCase()} SELESAI*`,
          `> ────────────────────────`,
          `> ◇ Command : \`${p}${data.siteName}\` (*${data.features.length}* fitur)`,
          `> ◇ Script  : *${data.inlineScripts.length + data.downloadedScripts.length}* dipanen tanpa terlewat`,
          `> ◇ File    : \`${generated.pluginFileName}\` & \`${data.siteName}-full-scripts.zip\``,
          installedPath ? `> ◇ Aktif   : Langsung ketik \`${p}${data.siteName}\`` : null,
          `> ────────────────────────`,
          `> ◈ *${brand}*`
        ]
          .filter(Boolean)
          .join('\n')
      )
      if (react) await react('✅')
    } catch (err) {
      if (react) await react('❌')
      const errMsg = [
        `> ✦ ❌ *AMOR SCRAPER GAGAL*`,
        `> ────────────────────────`,
        `> ◇ Target : ${clipText(targetUrl, 48)}`,
        `> ◇ Alasan : ${err.message}`,
        `> ────────────────────────`,
        `> ◈ *${brand}*`
      ].join('\n')
      if (statusMsg?.key) {
        await updateStatus(errMsg)
        return
      }
      return reply(errMsg)
    }
  }
}
