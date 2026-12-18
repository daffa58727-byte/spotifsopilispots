'use strict'
/**
 *  LYRICS MOTION (Neon VS Code Cinema Edition) — Amor Md Plugin
 *  Animated code-style synced lyrics video (720x1280, 60 FPS)
 *  Commands: .lyricsmotion | .lirikmotion | .lmotion | .lirikcode
 */

const fs = require('fs')
const path = require('path')
const os = require('os')
const { spawn } = require('child_process')
const crypto = require('crypto')
const { createCanvas } = require('@napi-rs/canvas')

let FFMPEG_BIN = 'ffmpeg'
try {
  FFMPEG_BIN = require('@ffmpeg-installer/ffmpeg').path || 'ffmpeg'
} catch {
  try {
    const stat = require('ffmpeg-static')
    if (typeof stat === 'string' && stat) FFMPEG_BIN = stat
  } catch {}
}

const getTempFile = (name, type, ext) =>
  path.join(os.tmpdir(), `${name}-${type}-${process.pid}-${Date.now()}.${ext}`)
const safeUnlink = (file) => {
  try { fs.unlinkSync(file) } catch {}
}

const WIDTH = 720
const HEIGHT = 1280
const FPS = 60
const MAX_CLIP_SECONDS = 180
const MIN_CLIP_SECONDS = 5
const INTRO_SECONDS = 1.4
const OUTRO_SECONDS = 2.4
const LYRIC_LEAD_SEC = 0.0

const FONT_FAMILY =
  '"JetBrains Mono", "Roboto Mono", "DejaVu Sans Mono", "Liberation Mono", Menlo, Consolas, monospace'
const FONT_SIZE = 76
const LINE_H = 122
const PAD_X = 64
const ROTATION = -0.075
const ANCHOR_Y = 0.48
const CARET_X = 0.54
const BLUR_SHIFT = 1800

// Palet Neon VS Code Cinema (vibrant glow)
const COLORS = {
  fn: '#56e0ff',     // Neon Cyan
  id: '#ffd166',     // Warm Neon Gold
  str: '#ff4d8d',    // Neon Pink / Rose
  p: '#d8e2ff',      // Soft Ice White
  kw: '#c77dff',     // Neon Violet
  type: '#64a6ff',   // Electric Blue
  cm: '#6b7694',     // Muted Slate
  plain: '#eef4ff'   // Crisp White
}

const INLAY_HINTS = ['still vivid', 'in memory', 'never fades', 'unresolved', 'still here']

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const lerp = (a, b, t) => a + (b - a) * t
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3)
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function hashString(text) {
  let h = 5381
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) >>> 0
  return h
}

function formatClock(sec) {
  const total = Math.max(0, Math.round(sec))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

const TIME = '\\d+(?::\\d{1,2}){0,2}(?:\\.\\d+)?'
const RANGE_RE = new RegExp(`(?:^|\\s)(${TIME})(?:\\s*(?:-|–|—|\\bto\\b)\\s*|\\s+)(${TIME})\\s*$`, 'i')

function parseTimeToken(token) {
  const parts = String(token || '').trim().split(':')
  if (!parts.length || parts.length > 3) return NaN
  let total = 0
  for (const part of parts) {
    if (!/^\d+(?:\.\d+)?$/.test(part)) return NaN
    total = total * 60 + Number(part)
  }
  return total
}

function parseClipRange(input) {
  const text = String(input || '').trim()
  const match = text.match(RANGE_RE)
  if (!match) return { query: text, start: null, end: null }
  const start = parseTimeToken(match[1])
  const end = parseTimeToken(match[2])
  if (Number.isNaN(start) || Number.isNaN(end)) return { query: text, start: null, end: null }
  return { query: text.slice(0, match.index).trim(), start, end }
}

function checkClipLength(start, end) {
  if (!(end > start)) return 'Waktu selesai harus lebih besar dari waktu mulai.'
  const length = end - start
  if (length > MAX_CLIP_SECONDS + 1e-6) {
    return `Durasi video maksimal ${MAX_CLIP_SECONDS} detik (kamu meminta ${Math.round(length)} detik).`
  }
  if (length < MIN_CLIP_SECONDS - 1e-6) {
    return `Durasi video minimal ${MIN_CLIP_SECONDS} detik.`
  }
  return ''
}

const slug = (text) =>
  String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

function titleCase(word) {
  const s = String(word || '').trim()
  return s ? s[0].toUpperCase() + s.slice(1) : ''
}

function parseLrc(lrcText) {
  const rows = []
  const re = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g
  for (const rawLine of String(lrcText || '').split(/\r?\n/)) {
    const stamps = []
    let m
    re.lastIndex = 0
    while ((m = re.exec(rawLine)) !== null) {
      const min = parseInt(m[1], 10)
      const sec = parseInt(m[2], 10)
      const ms = m[3] ? parseInt(m[3].padEnd(3, '0').slice(0, 3), 10) : 0
      stamps.push((min * 60 + sec) * 1000 + ms)
    }
    const text = rawLine.replace(re, '').trim()
    if (!text || !stamps.length) continue
    for (const timeStamp of stamps) rows.push({ timeStamp, text })
  }
  rows.sort((a, b) => a.timeStamp - b.timeStamp)
  return rows
}

function selectLyricLines(parsedLrc, startSec, endSec) {
  const duration = endSec - startSec
  const startMs = startSec * 1000
  const endMs = endSec * 1000
  const lines = []
  const fallback = []
  for (let i = 0; i < parsedLrc.length; i += 1) {
    const { text, timeStamp } = parsedLrc[i]
    if (!slug(text)) continue
    const nextStamp = i + 1 < parsedLrc.length ? parsedLrc[i + 1].timeStamp : endMs
    if (nextStamp <= startMs + 300 || timeStamp >= endMs) continue
    const start = Math.max(0, (timeStamp - startMs) / 1000 - LYRIC_LEAD_SEC)
    const end = Math.min(duration, Math.max(nextStamp - startMs, timeStamp - startMs + 600) / 1000 - LYRIC_LEAD_SEC * 0.5)
    if (end - start < 0.25) continue
    const entry = { text: String(text).trim(), start, end }
    if (timeStamp < startMs - 600) fallback.push(entry)
    else lines.push(entry)
  }
  return lines.length ? lines : fallback
}

const T = (text, type) => ({ text, type })

const VOCAL_WORD_RE = /^(o+h*|u+h*|hu+h*|ou+o+h*|wo+a*h*|who+a+|a+h+|e+h+|i+h+|hm+|mm+|la+|na+|da+|ye+a+h*)$/i

function stretchWord(word, gapSec, intensity = 1.0) {
  const s = String(word || '')
  // Cari vokal terakhir pada kata agar pemanjangan huruf terasa natural mengikuti nada penyanyi
  const m = s.match(/^(.*?)([aeiou]+)([^aeiou]*)$/i)
  if (!m) return s
  const [, pre, vow, suf] = m
  const extra = clamp(Math.round((gapSec - 1.5) * 1.9 * intensity), 2, 8)
  const repeatChar = vow[vow.length - 1]
  return `${pre}${vow}${repeatChar.repeat(extra)}${suf}`
}

function lyricToCode(text, gapSec = 2.0) {
  let w = slug(text).split(' ').filter(Boolean).slice(0, 14)
  if (!w.length) return []

  // Jika vokal penyanyi panjang (kata vokal atau nada ditahan di akhir baris yang durasinya panjang),
  // panjangkan huruf vokal pada kata asli liriknya mengikuti nada & lirik penyanyi
  if (gapSec >= 2.0) {
    let stretchedAny = false
    w = w.map((word) => {
      if (VOCAL_WORD_RE.test(word)) {
        stretchedAny = true
        return stretchWord(word, gapSec, 1.15)
      }
      return word
    })
    if (!stretchedAny && gapSec >= 3.2 && w.length > 0) {
      const lastIdx = w.length - 1
      if (w[lastIdx].length >= 2) {
        w[lastIdx] = stretchWord(w[lastIdx], gapSec, 0.85)
      }
    }
  }
  const j = (arr) => arr.join('_')
  const h = hashString(text) % 5
  const hint = INLAY_HINTS[hashString(text) % INLAY_HINTS.length]

  if (w.length === 1) {
    return [{ indent: 1, hint, tokens: [T(w[0], 'fn'), T('()', 'p'), T(';', 'p')] }]
  }
  if (w.length === 2) {
    return [{ indent: 1, hint, tokens: [T(w[0], 'id'), T('.', 'p'), T(w[1], 'fn'), T('()', 'p'), T(';', 'p')] }]
  }
  if (h === 1 && w.length >= 5) {
    return [
      { indent: 1, tokens: [T(w[0], 'id'), T('.', 'p'), T(w[1], 'fn'), T('(', 'p'), T(w[2], 'id'), T(')', 'p')] },
      { indent: 2, hint, tokens: [T('.', 'p'), T(w[3], 'fn'), T('(', 'p'), T(`"${j(w.slice(4))}"`, 'str'), T(')', 'p'), T(';', 'p')] }
    ]
  }
  if (h === 2) {
    return [
      { indent: 1, tokens: [T(w[0], 'id'), T('.', 'p'), T(w[1], 'fn'), T('(', 'p')] },
      { indent: 2, tokens: [T(`"${j(w.slice(2))}"`, 'str'), T(')', 'p'), T(';', 'p')], hint }
    ]
  }
  if (h === 3) {
    return [
      {
        indent: 1,
        hint,
        tokens: [T(w[0], 'id'), T('.', 'p'), T(j(w.slice(1, 3)), 'fn'), T('(', 'p')]
      },
      {
        indent: 2,
        hint,
        tokens: [T(j(w.slice(3)) || w[1], 'id'), T(');', 'p')]
      }
    ]
  }
  if (h === 4 && w.length >= 4) {
    return [
      {
        indent: 1,
        hint,
        tokens: [
          T(w[0], 'id'), T('.', 'p'), T(w[1], 'fn'), T('(', 'p'), T(j(w.slice(2)), 'id'), T(')', 'p'),
          T('.', 'p'), T('await', 'kw'), T(';', 'p')
        ]
      }
    ]
  }

  const methodWords = w.length >= 5 ? 2 : 1
  const method = w.slice(1, 1 + methodWords)
  const rest = w.slice(1 + methodWords)
  return [
    {
      indent: 1,
      hint,
      tokens: [T(w[0], 'id'), T('.', 'p'), T(j(method), 'fn'), T('(', 'p'), T(j(rest), 'id'), T(');', 'p')]
    }
  ]
}

function buildScript({ lyrics, title, artist, durationSec }) {
  const titleWords = slug(title).split(' ').filter(Boolean)
  const fnName = titleWords.slice(0, 5).join('_') || 'lyrics'
  const fileName = `${fnName}.rs`
  const importA = titleCase(titleWords[0] || 'Memory')
  const importB = titleCase(titleWords[1] || 'Heart')

  const lines = [
    {
      header: true,
      indent: 0,
      tokens: [
        T('use', 'kw'), T(' memory::{', 'p'), T(importA, 'type'), T(', ', 'p'), T(importB, 'type'), T('};', 'p')
      ]
    },
    {
      header: true,
      italic: true,
      indent: 0,
      tokens: [T('// status: forgetting -> failed', 'cm')]
    },
    {
      header: true,
      indent: 0,
      tokens: [
        T('async', 'kw'), T(' ', 'plain'), T('fn', 'kw'), T(' ', 'plain'), T(fnName, 'fn'), T('()', 'p'),
        T(' -> ', 'p'), T('Result', 'type'), T('<()> {', 'p')
      ]
    }
  ]

  const entries = []
  for (let idx = 0; idx < lyrics.length; idx += 1) {
    const lyric = lyrics[idx]
    const gap = Math.max(0.4, lyric.end - lyric.start)
    const code = lyricToCode(lyric.text, gap)
    if (!code.length) continue
    const first = lines.length
    for (const line of code) lines.push({ header: false, ...line })
    const total = code.reduce((n, l) => n + l.tokens.reduce((c, t) => c + t.text.length, 0), 0)

    // Kecepatan ketik disesuaikan langsung dengan durasi per baris lirik (~86% dari durasi vokal baris tsb)
    const typeSeconds = clamp(gap * 0.86, Math.min(0.75, gap * 0.92), 7.5)
    entries.push({ first, last: lines.length - 1, total, start: lyric.start, typeSeconds })
  }

  const closeIndex = lines.length
  lines.push({ header: false, indent: 0, tokens: [T('}', 'p')] })

  for (const line of lines) {
    line.text = line.tokens.map((t) => t.text).join('')
    line.length = line.text.length
  }

  const enterTimes = lines.map(() => -Infinity)
  for (const entry of entries) {
    let offset = 0
    for (let L = entry.first; L <= entry.last; L += 1) {
      enterTimes[L] = entry.start + entry.typeSeconds * (offset / entry.total)
      offset += lines[L].length
    }
  }

  // Kurung tutup muncul tepat saat lagu habis, lalu masuk animasi outro zoom-out (tidak langsung cut)
  const totalVideoSec = durationSec + OUTRO_SECONDS
  const closeTime = Math.max(0.5, durationSec - 0.15)
  enterTimes[closeIndex] = closeTime

  return {
    lines,
    entries,
    enterTimes,
    closeIndex,
    closeTime,
    durationSec,
    totalVideoSec,
    outroStart: Math.max(0, durationSec - 0.25),
    outroSeconds: OUTRO_SECONDS + 0.25,
    title,
    artist,
    fnName,
    fileName
  }
}

function revealedAt(script, t) {
  const { lines, entries, closeIndex, closeTime } = script
  const revealed = lines.map((l) => (l.header ? l.length : 0))
  for (const entry of entries) {
    if (t < entry.start) continue
    const rawP = clamp((t - entry.start) / Math.max(0.1, entry.typeSeconds), 0, 1)
    // Linear pacing: setiap huruf muncul stabil mengikuti alunan vokal per baris lirik
    let remaining = Math.min(entry.total, 1 + Math.floor(rawP * entry.total))
    for (let L = entry.first; L <= entry.last && remaining > 0; L += 1) {
      revealed[L] = Math.min(lines[L].length, remaining)
      remaining -= revealed[L]
    }
  }
  revealed[closeIndex] = t >= closeTime ? 1 : 0
  return revealed
}

function activeLineAt(script, t) {
  let active = 0
  for (let L = 0; L < script.lines.length; L += 1) {
    if (script.enterTimes[L] <= t) active = L
  }
  return active
}

function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`
}

function createRenderer(ctx, script, options = {}) {
  const width = options.width || WIDTH
  const height = options.height || HEIGHT
  const blurEnabled = options.blur !== false
  const { lines, totalVideoSec, outroStart, outroSeconds, fnName, fileName } = script

  ctx.font = `bold ${FONT_SIZE}px ${FONT_FAMILY}`
  const charW = ctx.measureText('M').width || FONT_SIZE * 0.6

  const maxChars = Math.max(...lines.map((l) => l.indent * 4 + l.length))
  const docW = PAD_X * 2 + maxChars * charW
  const docH = (lines.length + 3.5) * LINE_H
  const finalZoom = clamp(Math.min((width * 0.86) / docW, (height * 0.72) / docH), 0.38, 0.72)

  // Deep obsidian background
  const bgGradient = ctx.createRadialGradient(width * 0.5, height * 0.48, 40, width * 0.5, height * 0.5, height * 0.75)
  bgGradient.addColorStop(0, '#0b1020')
  bgGradient.addColorStop(0.45, '#05070e')
  bgGradient.addColorStop(1, '#010103')

  // Ambient neon aura behind the active lyric
  const neonAura = ctx.createRadialGradient(width * 0.5, height * ANCHOR_Y, 15, width * 0.5, height * ANCHOR_Y, width * 0.62)
  neonAura.addColorStop(0, 'rgba(86, 224, 255, 0.16)')
  neonAura.addColorStop(0.38, 'rgba(199, 125, 255, 0.09)')
  neonAura.addColorStop(0.72, 'rgba(255, 77, 141, 0.04)')
  neonAura.addColorStop(1, 'rgba(0, 0, 0, 0)')

  let camX = null
  let camLine = null

  const lineY = (L) => L * LINE_H
  const textX = (chars) => PAD_X + chars * charW

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
  }

  function drawText(text, x, y, color, alpha, blur, z, neon = false, italic = false) {
    ctx.font = `${italic ? 'italic ' : 'bold '}${FONT_SIZE}px ${FONT_FAMILY}`
    if (blur > 0.4) {
      ctx.shadowColor = rgba(color, alpha)
      ctx.shadowBlur = blur * z
      ctx.shadowOffsetX = -BLUR_SHIFT * Math.sin(ROTATION)
      ctx.shadowOffsetY = BLUR_SHIFT * Math.cos(ROTATION)
      ctx.fillStyle = color
      ctx.fillText(text, x, y - BLUR_SHIFT / z)
      ctx.shadowColor = 'rgba(0,0,0,0)'
      ctx.shadowBlur = 0
      ctx.shadowOffsetX = 0
      ctx.shadowOffsetY = 0
    } else if (neon) {
      // Multi-pass Neon Bloom: outer wide glow + inner bright glow + crisp core
      ctx.save()
      ctx.globalAlpha = alpha * 0.65
      ctx.fillStyle = color
      ctx.shadowColor = rgba(color, 0.95)
      ctx.shadowBlur = 34
      ctx.fillText(text, x, y)

      ctx.globalAlpha = alpha * 0.9
      ctx.shadowBlur = 14
      ctx.fillText(text, x, y)

      ctx.globalAlpha = alpha
      ctx.shadowBlur = 0
      ctx.fillStyle = color
      ctx.fillText(text, x, y)
      ctx.restore()
    } else {
      ctx.globalAlpha = alpha
      ctx.fillStyle = color
      ctx.fillText(text, x, y)
      ctx.globalAlpha = 1
    }
  }

  function drawInlayHint(hintText, x, baseline, alpha) {
    const hFont = Math.round(FONT_SIZE * 0.40)
    ctx.save()
    ctx.font = `${hFont}px ${FONT_FAMILY}`
    const tw = ctx.measureText(hintText).width
    const padX = 18
    const boxH = Math.round(hFont * 1.55)
    const boxW = tw + padX * 2
    const boxY = baseline - boxH * 0.76

    ctx.globalAlpha = alpha * 0.88
    ctx.fillStyle = '#151a28'
    roundedRect(x, boxY, boxW, boxH, 8)
    ctx.fill()
    ctx.strokeStyle = 'rgba(86, 224, 255, 0.25)'
    ctx.lineWidth = 2
    roundedRect(x, boxY, boxW, boxH, 8)
    ctx.stroke()

    ctx.fillStyle = '#9aa8cc'
    ctx.fillText(hintText, x + padX, baseline - 4)
    ctx.restore()
    ctx.font = `bold ${FONT_SIZE}px ${FONT_FAMILY}`
  }

  function drawLine(L, revealed, blur, alpha, z, withSquiggle, isActive = false, showHint = true) {
    const line = lines[L]
    const baseline = lineY(L) + FONT_SIZE * 0.34
    let x = textX(line.indent * 4)
    let left = revealed
    for (const token of line.tokens) {
      if (left <= 0) break
      const shown = token.text.slice(0, left)
      left -= shown.length
      const col = COLORS[token.type] || COLORS.plain
      drawText(shown, x, baseline, col, alpha, blur, z, isActive || token.type === 'str' || token.type === 'fn', !!line.italic)
      if (token.type === 'str' && withSquiggle && blur < 1.2) {
        const y0 = baseline + 16
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.strokeStyle = '#ff3366'
        ctx.shadowColor = 'rgba(255, 51, 102, 0.95)'
        ctx.shadowBlur = 14
        ctx.lineWidth = 4
        ctx.beginPath()
        const end = x + shown.length * charW
        for (let sx = x, k = 0; sx < end; sx += 10, k += 1) {
          const sy = y0 + (k % 2 ? 7 : 0)
          if (sx === x) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()
        ctx.restore()
      }
      x += shown.length * charW
    }

    if (showHint && line.hint && revealed >= line.length && blur < 2.2) {
      drawInlayHint(line.hint, x + 28, baseline, alpha)
    }
  }

  function drawIdeChrome() {
    const tabY = -LINE_H * 2.15
    const tabH = 74
    const crumbY = tabY + tabH + 46

    ctx.save()
    ctx.fillStyle = '#090c14'
    ctx.fillRect(-1000, tabY, 6000, tabH)

    ctx.font = `600 32px ${FONT_FAMILY}`
    const tab1Text = fileName
    const tab1W = Math.max(320, ctx.measureText(tab1Text).width + 110)
    ctx.fillStyle = '#121726'
    ctx.fillRect(PAD_X - 20, tabY, tab1W, tabH)
    // Garis aksen neon pink-cyan di atas tab aktif
    const tabGrad = ctx.createLinearGradient(PAD_X - 20, tabY, PAD_X - 20 + tab1W, tabY)
    tabGrad.addColorStop(0, '#56e0ff')
    tabGrad.addColorStop(0.5, '#c77dff')
    tabGrad.addColorStop(1, '#ff4d8d')
    ctx.fillStyle = tabGrad
    ctx.fillRect(PAD_X - 20, tabY, tab1W, 5)
    ctx.fillStyle = '#e6edf3'
    ctx.fillText(tab1Text, PAD_X + 16, tabY + 48)
    ctx.fillStyle = '#ffd166'
    ctx.fillRect(PAD_X - 20 + tab1W - 36, tabY + 26, 12, 22)

    const tab2X = PAD_X - 20 + tab1W + 18
    ctx.fillStyle = '#1e2436'
    roundedRect(tab2X, tabY + 20, 46, 34, 6)
    ctx.fill()
    ctx.font = `bold 22px ${FONT_FAMILY}`
    ctx.fillStyle = '#ffd166'
    ctx.fillText('RS', tab2X + 10, tabY + 45)
    ctx.font = `500 30px ${FONT_FAMILY}`
    ctx.fillStyle = '#636d83'
    ctx.fillText('memories.rs', tab2X + 58, tabY + 47)

    ctx.font = `500 28px ${FONT_FAMILY}`
    ctx.fillStyle = '#5a668a'
    ctx.fillText(`src  >  ${fileName}  >  async fn ${fnName}`, PAD_X, crumbY)

    const termY = lineY(lines.length) + LINE_H * 0.9
    ctx.strokeStyle = 'rgba(86, 224, 255, 0.16)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-1000, termY)
    ctx.lineTo(5000, termY)
    ctx.stroke()

    ctx.font = `600 26px ${FONT_FAMILY}`
    ctx.fillStyle = '#5a668a'
    ctx.fillText('TERMINAL    DEBUG CONSOLE', PAD_X, termY + 46)
    ctx.font = `500 30px ${FONT_FAMILY}`
    ctx.fillStyle = '#8b99c2'
    ctx.fillText('$ cargo run --release', PAD_X, termY + 104)
    ctx.restore()
    ctx.font = `bold ${FONT_SIZE}px ${FONT_FAMILY}`
  }

  function drawPopup(line, L, revealed, strength) {
    let pos = 0
    let target = null
    for (const token of line.tokens) {
      if (revealed > pos && revealed < pos + token.text.length && (token.type === 'fn' || token.type === 'id')) {
        target = { token, typed: revealed - pos, start: pos }
      }
      pos += token.text.length
    }
    if (!target || target.typed < 2 || strength <= 0.01) return
    const decoy = 'move_on()'
    const rows = [target.token.text, decoy]
    const popupFont = Math.round(FONT_SIZE * 0.50)
    ctx.save()
    ctx.font = `bold ${popupFont}px ${FONT_FAMILY}`
    const rowH = 66
    const innerW = Math.max(...rows.map((r) => ctx.measureText(r).width))
    const w = Math.max(350, innerW + 130)
    const x = textX(line.indent * 4 + target.start) - 10
    const y = lineY(L) + LINE_H * 0.52 + 12

    ctx.globalAlpha = strength
    ctx.shadowColor = 'rgba(0,0,0,0.85)'
    ctx.shadowBlur = 32
    ctx.shadowOffsetY = 12
    ctx.fillStyle = '#0f1422'
    roundedRect(x, y, w, rowH * 2 + 16, 10)
    ctx.fill()
    ctx.shadowColor = 'rgba(0,0,0,0)'
    ctx.shadowBlur = 0
    ctx.shadowOffsetY = 0
    ctx.strokeStyle = 'rgba(86, 224, 255, 0.28)'
    ctx.lineWidth = 2
    roundedRect(x, y, w, rowH * 2 + 16, 10)
    ctx.stroke()

    ctx.fillStyle = '#1b2640'
    roundedRect(x + 8, y + 8, w - 16, rowH, 7)
    ctx.fill()

    rows.forEach((row, i) => {
      const ry = y + 8 + i * rowH
      ctx.fillStyle = i === 0 ? '#56e0ff' : '#565f89'
      ctx.fillRect(x + 28, ry + rowH / 2 - 8, 16, 16)
      ctx.font = `${i === 0 ? 'bold ' : ''}${popupFont}px ${FONT_FAMILY}`
      ctx.fillStyle = i === 0 ? '#ffffff' : '#9aa5ce'
      ctx.fillText(row, x + 64, ry + rowH / 2 + popupFont * 0.34)
    })
    ctx.restore()
    ctx.font = `bold ${FONT_SIZE}px ${FONT_FAMILY}`
  }

  function drawCircularSpotlight(outroProgress) {
    // Blur hitam melingkar di kiri, kanan, atas, bawah membentuk lingkaran spotlight yang mengekspos lirik aktif
    // Saat outro zoom-out, bukaan lingkaran melebar lembut agar seluruh blok kode terlihat
    const spotCx = width * 0.5
    const spotCy = lerp(height * ANCHOR_Y, height * 0.5, outroProgress)
    const innerR = lerp(width * 0.24, width * 0.44, outroProgress)
    const outerR = lerp(height * 0.50, height * 0.72, outroProgress)

    ctx.save()
    // Layer 1: Circular radial dark iris (kiri, kanan, atas, bawah gelap membentuk lingkaran fokus)
    const iris = ctx.createRadialGradient(spotCx, spotCy, innerR, spotCx, spotCy, outerR)
    iris.addColorStop(0.0, 'rgba(0, 0, 0, 0)')
    iris.addColorStop(0.42, 'rgba(2, 3, 8, 0.26)')
    iris.addColorStop(0.72, 'rgba(1, 2, 6, 0.74)')
    iris.addColorStop(1.0, 'rgba(0, 0, 2, 0.96)')
    ctx.fillStyle = iris
    ctx.fillRect(0, 0, width, height)

    // Layer 2: Soft top & bottom dark feathering so vertical edges blend smoothly
    const vFade = ctx.createLinearGradient(0, 0, 0, height)
    vFade.addColorStop(0.0, 'rgba(0, 0, 2, 0.88)')
    vFade.addColorStop(0.20, 'rgba(0, 0, 2, 0)')
    vFade.addColorStop(0.80, 'rgba(0, 0, 2, 0)')
    vFade.addColorStop(1.0, 'rgba(0, 0, 2, 0.90)')
    ctx.fillStyle = vFade
    ctx.fillRect(0, 0, width, height)
    ctx.restore()
  }

  function drawFrame(t, dt = 1 / FPS) {
    const revealed = revealedAt(script, t)
    const active = activeLineAt(script, t)

    // Pergerakan kamera ekstra smooth saat perpindahan baris & mengikuti ketikan
    camLine = camLine === null ? active : camLine + (active - camLine) * (1 - Math.exp(-dt * 2.9))

    const caretWorldX = textX(lines[active].indent * 4 + revealed[active])
    const targetX = Math.max(0, caretWorldX + 12 - width * CARET_X)
    camX = camX === null ? targetX : camX + (targetX - camX) * (1 - Math.exp(-dt * 3.1))

    // 1. Intro Zoom-Out lembut (tidak terlalu ngezoom ke kata: 1.24x -> 0.96x)
    const introP = clamp(t / INTRO_SECONDS, 0, 1)
    const introEase = easeOutCubic(introP)
    const introZoom = lerp(1.24, 0.96, introEase)

    // 2. Outro Zoom-Out (setelah lagu habis: zoom-out lebar menampilkan seluruh kode, tidak langsung cut)
    const outroP = t <= outroStart ? 0 : easeInOutCubic(clamp((t - outroStart) / Math.max(0.2, outroSeconds), 0, 1))
    const breathZoom = introZoom + 0.015 * Math.sin(t * 0.75) * (1 - outroP)
    const zoom = Math.exp(lerp(Math.log(breathZoom), Math.log(finalZoom), outroP))

    const sx = width / 2
    const sy = lerp(height * ANCHOR_Y, height * 0.5, outroP)
    const midLine = (lines.length - 1) * 0.45
    const midX = docW * 0.46
    const cx = lerp(camX + width / 2, Math.max(width / 2, midX), outroP)
    const cy = lerp(lineY(camLine), lineY(midLine), outroP)
    const focus = 1 - outroP * 0.72

    // Background gelap + neon aura berdenyut lembut
    ctx.fillStyle = bgGradient
    ctx.fillRect(0, 0, width, height)

    ctx.save()
    ctx.globalAlpha = (0.72 + 0.28 * Math.sin(t * 1.6)) * (1 - outroP * 0.35)
    ctx.fillStyle = neonAura
    ctx.fillRect(0, 0, width, height)
    ctx.restore()

    ctx.save()
    ctx.translate(sx, sy)
    // Miring halus dari kiri ke kanan dengan sedikit efek kedalaman (tidak terlalu miring & tidak terlalu dalam)
    const depthFactor = 0.25 + 0.75 * focus
    ctx.transform(1, 0.028 * depthFactor, -0.026 * depthFactor, 1, 0, 0)
    ctx.rotate(ROTATION * depthFactor)
    ctx.scale(zoom, zoom)
    ctx.translate(-cx, -cy)
    ctx.textBaseline = 'alphabetic'
    ctx.font = `bold ${FONT_SIZE}px ${FONT_FAMILY}`

    drawIdeChrome()

    // Sorotan neon halus di baris aktif
    if (focus > 0.05) {
      const bandY = lineY(camLine) - LINE_H * 0.5
      ctx.save()
      ctx.globalAlpha = focus
      ctx.fillStyle = 'rgba(86, 224, 255, 0.085)'
      ctx.fillRect(cx - 4000, bandY, 8000, LINE_H)
      ctx.fillStyle = 'rgba(86, 224, 255, 0.35)'
      ctx.fillRect(cx - 4000, bandY, 8000, 2)
      ctx.fillRect(cx - 4000, bandY + LINE_H - 2, 8000, 2)
      ctx.restore()
    }

    // Render semua baris kode dengan depth-of-field blur agar lirik yang sedang dinyanyikan paling menonjol
    for (let L = 0; L < lines.length; L += 1) {
      if (revealed[L] <= 0) continue
      const d = Math.abs(L - camLine)
      if (focus > 0.55 && d > 6) continue
      const blur = blurEnabled ? clamp((d - 0.2) * 8.5, 0, 20) * focus : 0
      const alpha = lerp(1, clamp(1 - d * 0.20, 0.24, 1), focus)
      drawLine(L, revealed[L], blur, alpha, zoom, true, L === active, true)
    }

    if (focus > 0.05) {
      const activeLine = lines[active]

      // Refleksi cermin neon di bawah baris aktif
      const flipY = lineY(camLine) + LINE_H * 0.52
      ctx.save()
      ctx.beginPath()
      ctx.rect(cx - 3000, flipY, 6000, LINE_H * 0.85)
      ctx.clip()
      ctx.translate(0, flipY)
      ctx.scale(1, -1)
      ctx.translate(0, -flipY)
      drawLine(active, revealed[active], 0, 0.24 * focus, zoom, false, false, false)
      ctx.restore()

      drawPopup(activeLine, active, revealed[active], focus)

      // Kursor neon cyan-putih bercahaya
      const blink = revealed[active] < activeLine.length || Math.floor(t * 2) % 2 === 0
      if (blink) {
        ctx.save()
        ctx.fillStyle = '#ffffff'
        ctx.shadowColor = '#56e0ff'
        ctx.shadowBlur = 22
        ctx.globalAlpha = focus
        ctx.fillRect(caretWorldX + 3, lineY(active) - FONT_SIZE * 0.64, 5, FONT_SIZE * 1.02)
        ctx.restore()
      }
    }

    ctx.restore()

    // Circular dark blur/vignette spotlight mengekspos lirik yang sedang dinyanyikan
    drawCircularSpotlight(outroP)

    // Smooth fade-in saat intro (0.45s) & smooth fade-out saat akhir outro (0.65s)
    let blackOverlay = 0
    if (t < 0.45) {
      blackOverlay = 1 - easeOutCubic(t / 0.45)
    } else if (t > totalVideoSec - 0.65) {
      blackOverlay = easeInOutCubic(clamp((t - (totalVideoSec - 0.65)) / 0.65, 0, 1))
    }
    if (blackOverlay > 0.005) {
      ctx.fillStyle = `rgba(0, 0, 0, ${blackOverlay})`
      ctx.fillRect(0, 0, width, height)
    }
  }

  return { drawFrame }
}

// Filter ketat: tolak cover, DJ, remix, maupun cuplikan film / scene / edit / AMV / trailer / tiktok
const NON_ORIG_RE = /\b(cover|dj|remix|koplo|dangdut|slowed|reverb|sped\s*up|speed\s*up|nightcore|karaoke|instrumental|acoustic|live|mashup|parody|bootleg|jedag\s*jedug|jj|bass\s*boost|8d|lofi|lo-fi|piano\s*version|guitar\s*version|violin|orchestra|tribute|remake|versi\s+cewek|versi\s+cowok|scene|clip|movie|film|trailer|amv|fmv|gmv|edit|edits|editz|tiktok|shorts|reaction|status\s*wa|story\s*wa|quotes|fancam|concert|stage|soundtrack\s*scene|ending\s*scene|opening\s*scene|sad\s*scene|best\s*scene|montage|gameplay|vlog|capcut|velocity|backsound|bgm\s*film|cuplikan|adegan|potongan\s*film|movie\s*clip)\b/i

function parseDurationSec(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (v && typeof v === 'object' && typeof v.seconds === 'number') return v.seconds
  const s = String(v || '').trim()
  if (!s) return 0
  if (/^\d+$/.test(s)) return Number(s)
  const parts = s.split(':').map((x) => Number(x))
  if (parts.some((x) => !Number.isFinite(x))) return 0
  return parts.reduce((acc, n) => acc * 60 + n, 0)
}

const NETEASE_HEADERS = {
  'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'referer': 'https://music.163.com/',
  'origin': 'https://music.163.com'
}

// Hitung kecocokan kata (Jaccard / overlap) agar judul pendek seperti "You" tidak salah cocok dengan "About You"
function tokenOverlapScore(queryStr, titleStr, artistStr = '') {
  const qWords = new Set(slug(queryStr).split(' ').filter(Boolean))
  const tWords = slug(titleStr).split(' ').filter(Boolean)
  const aWords = slug(artistStr).split(' ').filter(Boolean)
  if (!qWords.size || !tWords.length) return -50

  let tHit = 0
  for (const w of tWords) if (qWords.has(w)) tHit += 1
  const tRatio = tHit / tWords.length // seberapa penuh judul lagu cocok dengan query

  let aHit = 0
  for (const w of aWords) if (qWords.has(w)) aHit += 1
  const aRatio = aWords.length ? aHit / aWords.length : 0

  // Seberapa banyak kata dari query yang tercakup di (judul + artis)
  const metaSet = new Set([...tWords, ...aWords])
  let qHit = 0
  for (const w of qWords) if (metaSet.has(w)) qHit += 1
  const qCoverage = qHit / qWords.size

  let score = Math.round(tRatio * 55 + qCoverage * 50 + aRatio * 35)
  if (slug(titleStr) === slug(queryStr)) score += 35
  if (tHit === 0) score -= 80
  return score
}

// Tahap 1: Cari metadata studio resmi di iTunes Search API (gratis, 100% katalog resmi)
async function fetchItunesMeta(query, preferredDuration = 0) {
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=8`
    const res = await fetch(url, { signal: AbortSignal.timeout(10000) })
    if (!res.ok) return null
    const json = await res.json().catch(() => null)
    const items = Array.isArray(json?.results) ? json.results : []
    if (!items.length) return null

    const userWantsVariant = NON_ORIG_RE.test(query)
    const scored = items.map((x, idx) => {
      const title = String(x.trackName || '')
      const artist = String(x.artistName || '')
      const album = String(x.collectionName || '')
      const meta = `${title} ${artist} ${album}`
      let score = tokenOverlapScore(query, title, artist) - idx * 2
      if (!userWantsVariant && NON_ORIG_RE.test(meta)) score -= 160
      const dur = Math.round(Number(x.trackTimeMillis || 0) / 1000)
      if (preferredDuration >= 90 && dur > 0) {
        const diff = Math.abs(dur - preferredDuration)
        if (diff <= 4) score += 50
        else if (diff <= 10) score += 25
        else if (diff > 25) score -= 45
      } else if (dur >= 90 && dur <= 420) {
        score += 8
      }
      return { title, artist, album, duration: dur, score }
    })
    scored.sort((a, b) => b.score - a.score)
    return scored[0] && scored[0].score >= 30 ? scored[0] : null
  } catch {
    return null
  }
}

// Tahap 2: Ambil LRC exact dari lrclib.net/api/get menggunakan metadata resmi iTunes
async function fetchLrclibExact(meta) {
  if (!meta?.title || !meta?.artist) return null
  const params = new URLSearchParams({
    track_name: meta.title,
    artist_name: meta.artist
  })
  if (meta.album) params.set('album_name', meta.album)
  if (meta.duration > 0) params.set('duration', String(meta.duration))

  const res = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
    signal: AbortSignal.timeout(12000),
    headers: { 'user-agent': 'Amor-Md-Bot/1.0' }
  })
  if (!res.ok) return null
  const item = await res.json().catch(() => null)
  if (!item?.syncedLyrics) return null
  const parsed = parseLrc(item.syncedLyrics)
  if (parsed.length < 3) return null
  return {
    title: item.trackName || meta.title,
    artist: item.artistName || meta.artist,
    duration: Number(item.duration || meta.duration || 0),
    parsedLrc: parsed,
    source: 'iTunes + LRCLIB'
  }
}

// Tahap 3: Pencarian LRCLIB dengan scoring ketat (cocokkan judul, artis, & durasi iTunes)
async function fetchLrclibSearch(query, refMeta = null, preferredDuration = 0) {
  const q = refMeta ? `${refMeta.title} ${refMeta.artist}` : query
  const url = `https://lrclib.net/api/search?q=${encodeURIComponent(q)}`
  const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'user-agent': 'Amor-Md-Bot/1.0' } })
  if (!res.ok) throw new Error(`Gagal mengambil lirik (HTTP ${res.status})`)
  const list = await res.json().catch(() => [])
  if (!Array.isArray(list) || !list.length) throw new Error('Lirik tidak ditemukan di LRCLIB.')

  const withLrc = list.filter((x) => x && x.syncedLyrics)
  if (!withLrc.length) throw new Error('Lagu ditemukan, tetapi tidak memiliki lirik tersinkronisasi (LRC).')

  const userWantsVariant = NON_ORIG_RE.test(query)
  const targetQuery = refMeta ? `${refMeta.title} ${refMeta.artist}` : query
  const targetDur = refMeta?.duration || preferredDuration || 0

  const scored = withLrc.map((x) => {
    const title = String(x.trackName || '')
    const artist = String(x.artistName || '')
    const album = String(x.albumName || '')
    const meta = `${title} ${artist} ${album}`
    let score = tokenOverlapScore(targetQuery, title, artist)

    if (!userWantsVariant && NON_ORIG_RE.test(meta)) score -= 180
    if (x.instrumental) score -= 120

    const dur = Number(x.duration || 0)
    if (targetDur > 0 && dur > 0) {
      const diff = Math.abs(dur - targetDur)
      if (diff <= 3) score += 45
      else if (diff <= 8) score += 25
      else if (diff > 20) score -= 50
    } else if (dur >= 90 && dur <= 420) {
      score += 8
    }
    return { item: x, score }
  })

  scored.sort((a, b) => b.score - a.score)
  const picked = scored[0].item
  const parsed = parseLrc(picked.syncedLyrics)
  if (parsed.length < 3) throw new Error('Lirik LRC terlalu pendek.')
  return {
    title: picked.trackName || refMeta?.title || query,
    artist: picked.artistName || refMeta?.artist || '',
    duration: Number(picked.duration || refMeta?.duration || 0),
    parsedLrc: parsed,
    source: 'LRCLIB'
  }
}

// Tahap 4 (Cadangan): NetEase Cloud Music dengan scoring ketat
async function fetchNetEaseLyrics(query, refMeta = null, preferredDuration = 0) {
  const q = refMeta ? `${refMeta.title} ${refMeta.artist}` : query
  const searchUrl = `https://music.163.com/api/search/get/web?s=${encodeURIComponent(q)}&type=1&limit=10&offset=0`
  const sRes = await fetch(searchUrl, {
    signal: AbortSignal.timeout(15000),
    headers: NETEASE_HEADERS
  })
  if (!sRes.ok) throw new Error(`NetEase search HTTP ${sRes.status}`)
  const sJson = await sRes.json().catch(() => null)
  const songs = sJson?.result?.songs
  if (!Array.isArray(songs) || !songs.length) throw new Error('Lagu tidak ditemukan di NetEase.')

  const userWantsVariant = NON_ORIG_RE.test(query)
  const targetDur = refMeta?.duration || preferredDuration || 0

  const scored = songs.map((s, idx) => {
    const title = String(s.name || '')
    const artist = Array.isArray(s.artists) ? s.artists.map((a) => a.name).filter(Boolean).join(', ') : ''
    const album = String(s.album?.name || '')
    const meta = `${title} ${artist} ${album}`
    let score = tokenOverlapScore(q, title, artist) - idx * 2

    if (!userWantsVariant && NON_ORIG_RE.test(meta)) score -= 180
    const durSec = Math.round(Number(s.duration || 0) / 1000)
    if (targetDur > 0 && durSec > 0) {
      const diff = Math.abs(durSec - targetDur)
      if (diff <= 3) score += 45
      else if (diff <= 8) score += 25
      else if (diff > 20) score -= 50
    }
    return { id: s.id, title, artist, duration: durSec, score }
  })

  scored.sort((a, b) => b.score - a.score)

  for (const cand of scored.slice(0, 3)) {
    if (cand.score < 20) continue
    try {
      const lyrUrl = `https://music.163.com/api/song/lyric?id=${cand.id}&lv=1&kv=1&tv=-1`
      const lRes = await fetch(lyrUrl, {
        signal: AbortSignal.timeout(15000),
        headers: NETEASE_HEADERS
      })
      if (!lRes.ok) continue
      const lJson = await lRes.json().catch(() => null)
      const rawLrc = lJson?.lrc?.lyric || ''
      if (!rawLrc) continue

      const parsed = parseLrc(rawLrc).filter(
        (row) => !/^(?:作词|作曲|编曲|制作人|混音|录音|母带|出品|监制|词|曲)\s*[:：]/i.test(row.text)
      )
      if (parsed.length >= 3) {
        return {
          title: cand.title || refMeta?.title || query,
          artist: cand.artist || refMeta?.artist || '',
          duration: cand.duration || refMeta?.duration || 0,
          parsedLrc: parsed,
          source: 'NetEase'
        }
      }
    } catch {}
  }

  throw new Error('Lirik LRC tidak ditemukan di NetEase.')
}

function buildCleanLyricsQueries(rawQuery) {
  const raw = String(rawQuery || '').trim()
  if (!raw) return []

  const stripNoise = (s) =>
    String(s || '')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\b(dj|breakbeat|remix|koplo|dangdut|viral|tiktok|tik\s*tok|full\s*bass|jedag\s*jedug|jj|slowed|reverb|sped\s*up|speed\s*up|nightcore|cover|live|akustik|acoustic|official|music|video|audio|lyric|lyrics|lirik|mv|hd|hq|4k|bass\s*boost|thai\s*style|funkot|version|versi)\b/gi, ' ')
      .replace(/\s*[-–—|]+\s*$/g, '')
      .replace(/\s+/g, ' ')
      .trim()

  const list = []
  const pushUnique = (q) => {
    const clean = String(q || '').trim()
    if (clean.length >= 2 && !list.some((x) => x.toLowerCase() === clean.toLowerCase())) {
      list.push(clean)
    }
  }

  const cleaned = stripNoise(raw)
  if (cleaned) pushUnique(cleaned)

  // Jika ada pemisah "-", "|", "feat", "ft.", "x", ambil bagian judul inti di depannya (mis. "Negoro Angin")
  const beforeDash = raw.split(/\s*[-–—|]\s*/)[0]
  const coreTitle = stripNoise(beforeDash).split(/\s+(?:feat\.?|ft\.?|x)\s+/i)[0].trim()
  if (coreTitle) pushUnique(coreTitle)

  // Tetap simpan query asli sebagai opsi cadangan jika memang bukan remix
  pushUnique(raw)
  return list
}

async function fetchSyncedLyricsSingle(query, preferredDuration = 0) {
  // 1. Kunci metadata resmi (judul, artis, album, durasi exact) lewat iTunes Search API
  const itunesMeta = await fetchItunesMeta(query, preferredDuration)

  // 2. Cari LRC exact di LRCLIB memakai metadata resmi iTunes
  if (itunesMeta) {
    try {
      const exact = await fetchLrclibExact(itunesMeta)
      if (exact) return exact
    } catch (e) {
      console.log('[LMOTION] LRCLIB exact skip:', e.message)
    }
  }

  // 3. Pencarian LRCLIB terfilter dengan referensi durasi & artis dari iTunes / audio reply
  try {
    return await fetchLrclibSearch(query, itunesMeta, preferredDuration)
  } catch (e) {
    console.log('[LMOTION] LRCLIB search fallback ke NetEase:', e.message)
  }

  // 4. Cadangan terakhir: NetEase Cloud Music
  return await fetchNetEaseLyrics(query, itunesMeta, preferredDuration)
}

async function fetchSyncedLyrics(query, preferredDuration = 0) {
  const candidates = buildCleanLyricsQueries(query)
  for (const q of candidates) {
    try {
      return await fetchSyncedLyricsSingle(q, preferredDuration)
    } catch (e) {
      console.log(`[LMOTION] lirik untuk "${q}" tidak ditemukan:`, e.message)
    }
  }
  throw new Error(
    `Lirik tersinkronisasi untuk "${query}" tidak ditemukan di LRCLIB maupun NetEase.\n` +
    `Jika ini lagu DJ/breakbeat/remix, ketik judul lagu aslinya saat reply (contoh: .lmotion Negoro Angin 0:20 0:50).`
  )
}

async function autoFetchSongAudio(title, artist, targetDurationSec = 0, userQuery = '') {
  const userWantsVariant = NON_ORIG_RE.test(userQuery || '')
  const topicQuery = [title, artist, 'Topic'].filter(Boolean).join(' ').trim()
  const officialQuery = [title, artist, userWantsVariant ? 'audio' : 'official audio'].filter(Boolean).join(' ').trim()
  const artistSlug = slug(artist || '')
  const titleSlug = slug(title || '')

  let candidates = []
  try {
    const ytLite = require('../../lib/youtube')
    const [listA, listB] = await Promise.all([
      ytLite.search(officialQuery, 8).catch(() => []),
      !userWantsVariant ? ytLite.search(topicQuery, 5).catch(() => []) : Promise.resolve([])
    ])
    const seen = new Set()
    for (const item of [...(listB || []), ...(listA || [])]) {
      const id = item?.videoId || item?.url
      if (id && !seen.has(id)) {
        seen.add(id)
        candidates.push(item)
      }
    }
  } catch (e) {
    console.log('[LMOTION] ytLite search fallback:', e.message)
  }

  if (!candidates.length) {
    try {
      const ytCore = require('../../lib/adapter/core/yt')
      const one = await ytCore.searchYouTube([title, artist, 'official audio'].filter(Boolean).join(' '))
      if (one) candidates = [one]
    } catch {}
  }

  if (!candidates.length) return null

  const scored = candidates
    .map((v) => {
      const vUrl = v?.url || (v?.videoId ? `https://www.youtube.com/watch?v=${v.videoId}` : '')
      if (!vUrl) return null
      const vTitle = String(v.title || '')
      const vAuthor = String(v.author?.name || v.author || v.channel || '')
      const vDesc = String(v.description || '')
      const combined = `${vTitle} ${vAuthor}`
      let score = 0

      // Tolak keras cover / DJ / remix / cuplikan film / scene / edit / AMV / movie clip
      if (!userWantsVariant && NON_ORIG_RE.test(combined)) score -= 220
      if (!userWantsVariant && /\b(movie\s*clip|film\s*scene|from\s+the\s+movie|adegan\s+film)\b/i.test(vDesc)) score -= 120

      // Prioritas tertinggi: Auto-generated YouTube Music ("- Topic" / "Provided to YouTube") — 100% audio studio asli tanpa intro film!
      if (/-\s*topic$/i.test(vAuthor) || /provided\s+to\s+youtube/i.test(vDesc)) score += 85
      if (/vevo/i.test(vAuthor)) score += 55
      if (artistSlug && slug(vAuthor).includes(artistSlug)) score += 45
      if (artistSlug && slug(vTitle).includes(artistSlug)) score += 18
      if (titleSlug && slug(vTitle).includes(titleSlug)) score += 24

      // Official Audio / Lyric Video jauh lebih sinkron daripada Official Music Video (yang sering ada intro/dialog film)
      if (/official\s*(audio|lyric)/i.test(vTitle)) score += 40
      else if (/official\s*music\s*video|official\s*mv|\bmv\b/i.test(vTitle)) score -= 12

      // Cocokkan durasi video YouTube dengan durasi lagu asli dari lrclib
      const vDur = parseDurationSec(v.seconds || v.duration || v.timestamp)
      if (targetDurationSec > 0 && vDur > 0) {
        const diff = Math.abs(vDur - targetDurationSec)
        if (diff <= 5) score += 60
        else if (diff <= 12) score += 30
        else if (diff <= 22) score += 5
        else if (diff > 30) score -= 90
      }

      return { url: vUrl, score, title: vTitle, author: vAuthor }
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)

  const topCandidates = scored.slice(0, 4)
  for (const cand of topCandidates) {
    const bestUrl = cand?.url
    if (!bestUrl) continue
    let audioUrl = ''

    try {
      const ytCore = require('../../lib/adapter/core/yt')
      const dl = await ytCore.download(bestUrl, 'mp3')
      if (dl?.downloadUrl) audioUrl = dl.downloadUrl
    } catch (e) {
      console.log('[LMOTION] ytCore download fallback:', e.message)
    }

    if (!audioUrl) {
      try {
        const ytultra = require('../../lib/ytultra')
        if (typeof ytultra.download === 'function') {
          const dl = await ytultra.download(bestUrl, 'mp3')
          if (dl?.url || dl?.downloadUrl) audioUrl = dl.url || dl.downloadUrl
        }
      } catch (e) {
        console.log('[LMOTION] ytultra download fallback:', e.message)
      }
    }

    if (!audioUrl) continue

    try {
      const res = await fetch(audioUrl, {
        signal: AbortSignal.timeout(45000),
        headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
      })
      if (!res.ok) continue
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length < 1000) continue

      const tmpAudio = getTempFile('lmotion', 'song', 'mp3')
      fs.writeFileSync(tmpAudio, buf)
      return tmpAudio
    } catch (e) {
      console.log('[LMOTION] fetch audio buffer gagal, coba kandidat berikutnya:', e.message)
    }
  }

  return null
}


// ─── Utilitas Durasi & Native Shazam Acoustic Fingerprinter (Mid-Track + Multi-Window) ───
const SHZ_RATE = 16000
const SHZ_WIN = 12
const SHZ_MIN_WIN = 3
const SHZ_PREFIX = 'data:audio/vnd.shazam.sig;base64,'
const SHZ_HANNING = (() => {
  const h = new Float64Array(2048)
  for (let i = 0; i < 2048; i++) h[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 2047)
  return h
})()

function shzRange(a, b, step = 1) {
  const r = []
  for (let i = a; i < b; i += step) r.push(i)
  return r
}

function shzCrc32(arr) {
  let c = ~0
  for (let i = 0; i < arr.length; i++) {
    c ^= arr[i] & 0xff
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return (~c) >>> 0
}

function shzFftMag(reIn) {
  const n = reIn.length
  const re = Float64Array.from(reIn)
  const im = new Float64Array(n)
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const half = len >> 1
    const ang = (-2 * Math.PI) / len
    const wRe0 = Math.cos(ang)
    const wIm0 = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let uRe = 1, uIm = 0
      for (let j = 0; j < half; j++) {
        const k = i + j
        const tRe = uRe * re[k + half] - uIm * im[k + half]
        const tIm = uRe * im[k + half] + uIm * re[k + half]
        re[k + half] = re[k] - tRe
        im[k + half] = im[k] - tIm
        re[k] += tRe
        im[k] += tIm
        const nRe = uRe * wRe0 - uIm * wIm0
        uIm = uRe * wIm0 + uIm * wRe0
        uRe = nRe
      }
    }
  }
  const mag = new Float64Array((n >> 1) + 1)
  for (let i = 0; i < mag.length; i++) mag[i] = Math.hypot(re[i], im[i])
  return mag
}

class ShazamSigGen {
  constructor() {
    this.ring = new Float64Array(2048)
    this.ringPos = 0
    this.numberSamples = 0
    this.ffts = Array.from({ length: 256 }, () => new Float64Array(1025))
    this.fftPos = 0
    this.spread = Array.from({ length: 256 }, () => new Float64Array(1025))
    this.spreadPos = 0
    this.written = 0
    this.peaks = { 0: [], 1: [], 2: [], 3: [] }
  }
  feed(pcmBuf) {
    // Gunakan readInt16LE agar aman dari byteOffset ganjil Buffer.concat
    const count = Math.floor(pcmBuf.length / 2)
    for (let i = 0; i < count; i++) {
      this.ring[this.ringPos] = pcmBuf.readInt16LE(i * 2) / 32768
      this.ringPos = (this.ringPos + 1) % 2048
      this.numberSamples++
      if (this.numberSamples % 128 === 0) {
        this.doFft()
        this.doSpread()
        this.written++
        if (this.written >= 46) this.doPeaks()
      }
    }
  }
  doFft() {
    const re = new Float64Array(2048)
    for (let i = 0; i < 2048; i++) re[i] = this.ring[(this.ringPos + i) % 2048] * SHZ_HANNING[i]
    this.ffts[this.fftPos] = shzFftMag(re)
    this.fftPos = (this.fftPos + 1) % 256
  }
  doSpread() {
    const last = this.ffts[(this.fftPos - 1 + 256) % 256]
    const s = new Float64Array(1025)
    for (let i = 0; i < 1022; i++) s[i] = Math.max(last[i], last[i + 1], last[i + 2])
    s[1022] = last[1022]; s[1023] = last[1023]; s[1024] = last[1024]
    const p = this.spreadPos
    this.spread[p] = s
    for (const off of [1, 3, 6]) {
      const t = (p - off + 256) % 256
      for (let i = 0; i < 1025; i++) this.spread[t][i] = Math.max(this.spread[t][i], s[i])
    }
    this.spreadPos = (p + 1) % 256
  }
  doPeaks() {
    const fft46 = this.ffts[(this.fftPos - 46 + 256) % 256]
    const s49 = this.spread[(this.spreadPos - 49 + 256) % 256]
    const fftNum = this.written - 46
    const neigh = [-10, -7, -4, -3, 1, 2, 5, 8]
    const otherOffs = [-53, -45, ...shzRange(165, 201, 7), ...shzRange(214, 250, 7)]
    for (let bin = 10; bin < 1015; bin++) {
      const v = fft46[bin]
      if (v < 1 / 64 || v < s49[bin - 1]) continue
      let maxN = 0
      for (const o of neigh) {
        const idx = bin + o
        if (idx >= 0 && idx < 1025) maxN = Math.max(maxN, s49[idx])
      }
      if (v <= maxN) continue
      let other = maxN
      for (const o of otherOffs) {
        other = Math.max(other, this.spread[(this.spreadPos + o + 256) % 256][bin - 1] || 0)
      }
      if (v <= other) continue
      const mag = Math.log(Math.max(1 / 64, v)) * 1477.3 + 6144
      const before = Math.log(Math.max(1 / 64, fft46[bin - 1] || 0)) * 1477.3 + 6144
      const after = Math.log(Math.max(1 / 64, fft46[bin + 1] || 0)) * 1477.3 + 6144
      const var1 = mag * 2 - before - after
      if (var1 <= 0) continue
      const corrected = Math.round(bin * 64 + ((after - before) * 32) / var1) & 0xffff
      const freq = corrected * (SHZ_RATE / 2 / 1024 / 64)
      let band = -1
      if (freq >= 250 && freq < 520) band = 0
      else if (freq < 1450) band = 1
      else if (freq < 3500) band = 2
      else if (freq <= 5500) band = 3
      if (band < 0) continue
      this.peaks[band].push([fftNum, Math.round(mag) & 0xffff, corrected])
    }
  }
  get sampleMs() {
    return Math.round((this.numberSamples / SHZ_RATE) * 1000)
  }
  encodeUri() {
    const wU32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n >>> 0, 0); return [...b] }
    const wI32 = (n) => { const b = Buffer.alloc(4); b.writeInt32LE(n | 0, 0); return [...b] }
    const wI16 = (n) => {
      let v = (n | 0) & 0xffff
      if (v >= 0x8000) v -= 0x10000
      const b = Buffer.alloc(2); b.writeInt16LE(v, 0); return [...b]
    }
    let contents = []
    for (const band of [0, 1, 2, 3]) {
      const peaks = this.peaks[band]
      if (!peaks.length) continue
      let pBuf = []
      let fpPrev = 0
      for (const [fp, mag, bin] of peaks) {
        if (fp < fpPrev) continue
        if (fp - fpPrev >= 0xff) { pBuf.push(0xff, ...wI32(fp)); fpPrev = fp }
        pBuf.push(fp - fpPrev, ...wI16((mag - 1) & 0xffff), ...wI16((bin - 1) & 0xffff))
        fpPrev = fp
      }
      contents.push(...wI32(0x60030040 + band), ...wI32(pBuf.length))
      contents = contents.concat(pBuf)
      const pad = (4 - (pBuf.length % 4)) % 4
      if (pad) contents.push(...Array(pad).fill(0))
    }
    let buf = [
      ...wU32(0xcafe2580), ...wU32(0), ...wU32(contents.length + 8), ...wU32(0x94119c00),
      ...wU32(0), ...wU32(0), ...wU32(0), ...wU32(3 << 27), ...wU32(0), ...wU32(0),
      ...wU32(Math.round(this.numberSamples + SHZ_RATE * 0.24)),
      ...wU32((15 << 19) + 0x40000),
      ...wI32(0x40000000), ...wI32(contents.length + 8),
      ...contents
    ]
    const crcBytes = wU32(shzCrc32(buf.slice(8)))
    buf[4] = crcBytes[0]; buf[5] = crcBytes[1]; buf[6] = crcBytes[2]; buf[7] = crcBytes[3]
    return SHZ_PREFIX + Buffer.from(buf).toString('base64')
  }
}

async function probeAudioDuration(audioPath) {
  if (!audioPath || !fs.existsSync(audioPath)) return 0
  return new Promise((resolve) => {
    const p = spawn(FFMPEG_BIN, ['-hide_banner', '-i', audioPath, '-f', 'null', '-'], {
      stdio: ['ignore', 'ignore', 'pipe']
    })
    let err = ''
    p.stderr.on('data', (c) => { err += c.toString() })
    p.on('close', () => {
      const m = err.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
      resolve(m ? Math.round(+m[1] * 3600 + +m[2] * 60 + +m[3]) : 0)
    })
    p.on('error', () => resolve(0))
  })
}

// Pilih beberapa titik sampling di tengah lagu (hindari intro 0:00–0:15 agar tidak ketipu sample gitar / instrumental!)
function buildSampleStarts(totalSec, win = SHZ_WIN) {
  const total = Number(totalSec || 0)
  if (total > 45) {
    const maxStart = Math.max(0, total - win - 5)
    const raw = [
      Math.round(total * 0.40), // Bagian vokal/reff utama (mis. 4:39 -> 1:52)
      Math.round(total * 0.62), // Reff kedua (mis. 4:39 -> 2:53)
      Math.round(total * 0.24)  // Verse awal setelah intro (mis. 4:39 -> 1:07)
    ]
    const out = []
    for (const s of raw) {
      const clamped = clamp(s, 15, maxStart)
      if (!out.some((x) => Math.abs(x - clamped) < 8)) out.push(clamped)
    }
    return out.length ? out : [Math.max(0, Math.round(total * 0.35))]
  }
  if (total > win + 4) {
    return [Math.round((total - win) * 0.5), 0]
  }
  return [0]
}

async function recognizeShazamWindow(audioPath, offsetSec, winSec = SHZ_WIN) {
  const pcm = await new Promise((resolve, reject) => {
    const p = spawn(FFMPEG_BIN, [
      '-hide_banner', '-loglevel', 'error',
      '-ss', String(offsetSec),
      '-t', String(winSec),
      '-i', audioPath,
      '-f', 's16le', '-ac', '1', '-ar', String(SHZ_RATE),
      '-acodec', 'pcm_s16le', 'pipe:1'
    ], { stdio: ['ignore', 'pipe', 'pipe'] })
    const chunks = []
    let err = ''
    p.stdout.on('data', (d) => chunks.push(d))
    p.stderr.on('data', (d) => { err += d.toString() })
    p.on('close', (code) => {
      if (code !== 0) reject(new Error(`ffmpeg ${code}: ${err.slice(-200)}`))
      else resolve(Buffer.concat(chunks))
    })
    p.on('error', reject)
  })
  if (pcm.length < SHZ_RATE * SHZ_MIN_WIN * 2) return null

  const gen = new ShazamSigGen()
  gen.feed(pcm)
  const u1 = crypto.randomUUID().toUpperCase()
  const u2 = crypto.randomUUID().toUpperCase()
  const url =
    `https://amp.shazam.com/discovery/v5/id/ID/iphone/-/tag/${u1}/${u2}` +
    `?sync=true&webv3=true&sampling=true&connected=&shazamapiversion=v3&sharehub=true&video=v0`

  const res = await fetch(url, {
    method: 'POST',
    signal: AbortSignal.timeout(15000),
    headers: {
      'X-Shazam-Platform': 'IPHONE',
      'X-Shazam-AppVersion': '14.1.0',
      Accept: '*/*',
      'Accept-Language': 'id-ID',
      'Content-Type': 'application/json',
      'User-Agent': 'Shazam/3685 CFNetwork/1197 Darwin/20.0.0'
    },
    body: JSON.stringify({
      timezone: 'Asia/Jakarta',
      signature: { uri: gen.encodeUri(), samplems: gen.sampleMs },
      timestamp: Date.now(),
      context: {},
      geolocation: {}
    })
  })
  if (!res.ok) throw new Error(`Shazam HTTP ${res.status}`)
  const body = await res.json().catch(() => null)
  const t = body?.track
  if (!t?.title) return null
  const title = String(t.title).trim()
  const artist = String(t.subtitle || '').trim()
  return { title, artist, query: artist ? `${title} - ${artist}` : title }
}

async function recognizeAudDWindow(audioPath, offsetSec, winSec = SHZ_WIN) {
  const samplePath = getTempFile('lmotion', 'sample', 'mp3')
  try {
    await new Promise((resolve, reject) => {
      const p = spawn(FFMPEG_BIN, [
        '-y', '-ss', String(offsetSec), '-t', String(winSec), '-i', audioPath,
        '-ac', '1', '-ar', '22050', '-b:a', '64k', samplePath
      ], { stdio: 'ignore' })
      p.on('close', (code) => (code === 0 ? resolve() : reject(new Error('ffmpeg sample failed'))))
      p.on('error', reject)
    })
    if (!fs.existsSync(samplePath)) return null
    const FormData = require('form-data')
    const axios = require('axios')
    const form = new FormData()
    form.append('api_token', process.env.AUDD_TOKEN || 'test')
    form.append('file', fs.createReadStream(samplePath))
    const res = await axios.post('https://api.audd.io/', form, {
      headers: form.getHeaders(),
      timeout: 20000
    })
    const r = res?.data?.result
    if (!r?.title) return null
    const title = String(r.title).trim()
    const artist = String(r.artist || '').trim()
    return { title, artist, query: artist ? `${title} - ${artist}` : title }
  } finally {
    safeUnlink(samplePath)
  }
}

// Deteksi judul & artis lagu dari file audio yang di-reply:
// 1) Metadata WA -> 2) Tag ID3 FFmpeg -> 3) Native Shazam (multi-window tengah lagu + cek durasi) -> 4) AudD (tengah lagu)
async function detectSongFromAudio(audioPath, quotedMsg, audioDur = 0) {
  const junkRe = /^(audio|voice|ptt|vid|video|music|sound|soundhandler|track|recording|wa\d+|aud-\d+|isomedia.*)$/i

  // 1. Cek metadata fileName / title / externalAdReply dari pesan WhatsApp
  try {
    const am = quotedMsg?.audioMessage || quotedMsg?.documentMessage || quotedMsg?.videoMessage || {}
    const candidates = [am.fileName, am.title, am.contextInfo?.externalAdReply?.title].filter(Boolean)
    for (const raw of candidates) {
      const clean = String(raw)
        .replace(/\.(mp3|m4a|ogg|opus|wav|mp4|webm|aac|flac)$/i, '')
        .replace(/[_]+/g, ' ')
        .replace(/\s*\((?:official|lyric|lyrics|audio|video|mv|hd|hq)[^)]*\)/gi, '')
        .replace(/\s*\[(?:official|lyric|lyrics|audio|video|mv|hd|hq)[^\]]*\]/gi, '')
        .replace(/\s+/g, ' ')
        .trim()
      if (clean.length >= 3 && !junkRe.test(clean)) return clean
    }
  } catch {}

  // 2. Cek tag ID3 (title & artist) di dalam file audio lewat FFmpeg
  if (audioPath && fs.existsSync(audioPath)) {
    try {
      const metaOut = await new Promise((resolve) => {
        const p = spawn(FFMPEG_BIN, ['-i', audioPath], { stdio: ['ignore', 'ignore', 'pipe'] })
        let err = ''
        p.stderr.on('data', (c) => { err += c.toString() })
        p.on('close', () => resolve(err))
        p.on('error', () => resolve(''))
      })
      const tMatch = metaOut.match(/^\s*title\s*:\s*(.+)$/im)
      const aMatch = metaOut.match(/^\s*artist\s*:\s*(.+)$/im)
      const t = tMatch ? tMatch[1].trim() : ''
      const a = aMatch ? aMatch[1].trim() : ''
      if (t && t.length >= 2 && !junkRe.test(t) && !/google|lavf|ffmpeg|encoder/i.test(t)) {
        return a ? `${t} - ${a}` : t
      }
    } catch {}
  }

  if (!audioPath || !fs.existsSync(audioPath)) return ''

  const starts = buildSampleStarts(audioDur, SHZ_WIN)

  // Skor kandidat: jumlah vote antar window + kecocokan durasi studio (iTunes) terhadap durasi audio reply
  async function pickBestMatch(hits) {
    const map = new Map()
    for (const h of hits) {
      const key = `${slug(h.title)}|${slug(h.artist)}`
      if (!map.has(key)) map.set(key, { ...h, votes: 0, durScore: 0 })
      map.get(key).votes += 1
    }
    const unique = [...map.values()]
    if (audioDur >= 90) {
      await Promise.all(unique.map(async (u) => {
        const meta = await fetchItunesMeta(u.query, audioDur).catch(() => null)
        if (meta?.duration > 0) {
          const diff = Math.abs(meta.duration - audioDur)
          if (diff <= 4) u.durScore = 90
          else if (diff <= 10) u.durScore = 50
          else if (diff <= 20) u.durScore = 10
          else if (diff > 25) u.durScore = -40
        }
      }))
    }
    unique.sort((a, b) => (b.votes * 100 + b.durScore) - (a.votes * 100 + a.durScore))
    return unique[0] || null
  }

  // 3. Mesin Utama: Native Shazam Fingerprinter (ambil dari tengah lagu, cek durasi, & voting multi-window)
  const shazamHits = []
  for (let i = 0; i < starts.length; i++) {
    try {
      const hit = await recognizeShazamWindow(audioPath, starts[i], SHZ_WIN)
      if (!hit) continue
      shazamHits.push(hit)
      console.log(`[LMOTION] Shazam @${starts[i]}s -> ${hit.query}`)

      // Fast path: jika match pertama punya durasi iTunes yang cocok (≤8s) atau audio pendek, langsung pakai!
      if (i === 0) {
        if (audioDur < 90) return hit.query
        const meta = await fetchItunesMeta(hit.query, audioDur).catch(() => null)
        if (meta?.duration > 0 && Math.abs(meta.duration - audioDur) <= 8) {
          return hit.query
        }
      } else if (shazamHits.length >= 2) {
        const last = shazamHits[shazamHits.length - 1]
        if (slug(last.title) === slug(shazamHits[0].title) && slug(last.artist) === slug(shazamHits[0].artist)) {
          return last.query
        }
      }
    } catch (e) {
      console.log(`[LMOTION] Shazam @${starts[i]}s skip:`, e.message)
    }
  }
  if (shazamHits.length) {
    const best = await pickBestMatch(shazamHits)
    if (best) return best.query
  }

  // 4. Fallback: AudD API dari bagian tengah/vokal lagu (BUKAN 0:00 intro yang rawan ketipu sample!)
  const auddHits = []
  for (const offset of starts.slice(0, 2)) {
    try {
      const hit = await recognizeAudDWindow(audioPath, offset, SHZ_WIN)
      if (!hit) continue
      auddHits.push(hit)
      console.log(`[LMOTION] AudD @${offset}s -> ${hit.query}`)
      if (audioDur < 90) return hit.query
      const meta = await fetchItunesMeta(hit.query, audioDur).catch(() => null)
      if (meta?.duration > 0 && Math.abs(meta.duration - audioDur) <= 10) return hit.query
    } catch (e) {
      console.log(`[LMOTION] AudD @${offset}s fallback:`, e.message)
    }
  }
  if (auddHits.length) {
    const best = await pickBestMatch(auddHits)
    if (best) return best.query
  }

  return ''
}

async function renderLyricsVideo({ script, audioPath, startSec, durationSec, outputPath, onProgress }) {
  const canvas = createCanvas(WIDTH, HEIGHT)
  const ctx = canvas.getContext('2d')
  const renderer = createRenderer(ctx, script, { width: WIDTH, height: HEIGHT, blur: true })
  const totalVideoSec = script.totalVideoSec || (durationSec + OUTRO_SECONDS)
  const totalFrames = Math.max(1, Math.round(totalVideoSec * FPS))

  const args = [
    '-y',
    '-f', 'rawvideo',
    '-vcodec', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${WIDTH}x${HEIGHT}`,
    '-r', String(FPS),
    '-i', 'pipe:0'
  ]

  if (audioPath && fs.existsSync(audioPath)) {
    // Ambil audio sepanjang video (termasuk outro) lalu fade-out lembut saat animasi outro zoom-out
    const fadeStart = Math.max(0.5, durationSec - 0.3).toFixed(2)
    const fadeDur = Math.max(1.2, OUTRO_SECONDS).toFixed(2)
    args.push('-accurate_seek', '-ss', String(startSec), '-t', String(totalVideoSec), '-i', audioPath)
    args.push(
      '-map', '0:v:0',
      '-map', '1:a:0',
      '-af', `asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.35,afade=t=out:st=${fadeStart}:d=${fadeDur}`,
      '-c:a', 'aac',
      '-b:a', '128k',
      '-shortest'
    )
  }

  args.push(
    '-c:v', 'libx264',
    '-preset', 'ultrafast',
    '-crf', '24',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outputPath
  )

  return new Promise((resolve, reject) => {
    const ff = spawn(FFMPEG_BIN, args, { stdio: ['pipe', 'ignore', 'pipe'] })
    let stderr = ''
    ff.stderr.on('data', (chunk) => { stderr += chunk.toString().slice(-400) })
    ff.on('error', reject)
    ff.on('close', (code) => {
      if (code === 0 && fs.existsSync(outputPath)) resolve(outputPath)
      else reject(new Error(`FFmpeg gagal (code ${code}): ${stderr.trim()}`))
    })

    ;(async () => {
      try {
        let nextMilestone = 10
        for (let f = 0; f < totalFrames; f += 1) {
          renderer.drawFrame(f / FPS, 1 / FPS)
          const raw = Buffer.from(ctx.getImageData(0, 0, WIDTH, HEIGHT).data.buffer)
          if (!ff.stdin.write(raw)) {
            await new Promise((r) => ff.stdin.once('drain', r))
          }
          if (typeof onProgress === 'function') {
            const pct = Math.floor(((f + 1) / totalFrames) * 100)
            if (pct >= nextMilestone && nextMilestone <= 100) {
              const target = Math.min(100, Math.floor(pct / 10) * 10)
              nextMilestone = target + 10
              // Await dengan batas 2.5 detik agar event loop sempat mengirim edit pesan WA (tidak stuck di 19%)
              await Promise.race([
                Promise.resolve(onProgress(target)).catch(() => {}),
                new Promise((r) => setTimeout(r, 2500))
              ])
            }
          }
        }
        ff.stdin.end()
      } catch (err) {
        try { ff.kill('SIGKILL') } catch {}
        reject(err)
      }
    })()
  })
}

// Kecualikan command lyricsmotion dari FakeDoc agar pesan status progress bisa di-edit live secara real-time
if (!Array.isArray(global.fakeDocExclude)) global.fakeDocExclude = []
for (const _c of ['lyricsmotion', 'lirikmotion', 'lmotion', 'lirikcode']) {
  if (!global.fakeDocExclude.includes(_c)) global.fakeDocExclude.push(_c)
}

module.exports = {
  name: 'lyricsmotion',
  command: ['lyricsmotion', 'lirikmotion', 'lmotion', 'lirikcode'],
  category: 'maker',
  emoji: '🎬',
  desc: 'Buat video animasi lirik bergaya kode neon (VS Code Cinema 720x1280 60 FPS)',
  usage: '.lyricsmotion <judul lagu> <mulai>-<selesai> (opsional: reply audio)',
  async run({ sock, msg, from, text, prefix, command, reply, react }) {
    const brand = global.botname || 'Amor Md'
    const raw = String(text || '').trim()
    const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const hasQuotedMedia = !!(quoted && (quoted.audioMessage || quoted.videoMessage || (quoted.documentMessage && /^audio\//i.test(quoted.documentMessage.mimetype || ''))))

    if (!raw && !hasQuotedMedia) {
      return reply(
        `> ✦ 🎬 *LYRICS MOTION*\n\n` +
        `> ◇ Buat video lirik animasi bergaya kode neon (720×1280, 60 FPS).\n\n` +
        `> 「 CARA PAKAI 」\n` +
        `> ◇ \`${prefix}${command} About You - The 1975 0:20 0:50\`\n` +
        `> ◇ Reply *audio* + \`${prefix}${command} 0:17 1:22\`\n` +
        `> ◇ Reply *audio* + \`${prefix}${command} Judul Lagu 0:17 1:22\`\n\n` +
        `> ◈ *${brand}*`
      )
    }

    let { query, start, end } = parseClipRange(raw)
    if (!query && !hasQuotedMedia) {
      return reply(`> ✦ ❌ Masukkan judul lagu atau reply pesan audio.\n> ◇ Contoh : \`${prefix}${command} Night Changes 0:30 0:55\`\n> ◈ *${brand}*`)
    }

    const startSec = start !== null ? start : 0
    const endSec = end !== null ? end : 30
    const errLen = checkClipLength(startSec, endSec)
    if (errLen) return reply(`> ✦ ❌ ${errLen}\n> ◈ *${brand}*`)

    const durationSec = endSec - startSec
    const outPath = getTempFile('lmotion', 'out', 'mp4')
    let audioPath = null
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

    try {
      if (react) await react('⏳')

      // Jika user me-reply audio/video, unduh dulu audionya & ukur durasi aslinya
      let audioSource = 'none'
      let audioDur = Number(quoted?.audioMessage?.seconds || quoted?.videoMessage?.seconds || 0) || 0
      if (hasQuotedMedia) {
        await updateStatus(
          `> ✦ 🎧 *LYRICS MOTION*\n` +
          `> ◇ Memproses audio dari pesan yang di-reply...\n` +
          `> ◈ *${brand}*`
        )
        try {
          const { downloadMediaMessage } = require('../../lib/baileys-compat')
          const fakeMsg = { key: msg.key, message: quoted }
          const buf = await downloadMediaMessage(fakeMsg, 'buffer', {}, { reuploadRequest: sock.updateMediaMessage })
          if (Buffer.isBuffer(buf) && buf.length > 500) {
            const ext = quoted.videoMessage ? 'mp4' : quoted.documentMessage ? 'mp3' : 'ogg'
            audioPath = getTempFile('lmotion', 'aud', ext)
            fs.writeFileSync(audioPath, buf)
            audioSource = 'reply'
            const probed = await probeAudioDuration(audioPath)
            if (probed > 0) audioDur = probed
          }
        } catch (e) {
          console.log('[LMOTION] gagal unduh audio reply:', e.message)
        }

        // Jika user tidak mengetik judul (hanya `.lmotion 0:17 1:22`), deteksi judul lagu otomatis dari audio!
        if (!query) {
          await updateStatus(
            `> ✦ 🔎 *LYRICS MOTION*\n` +
            `> ◇ Mendeteksi judul lagu dari audio...\n` +
            `> ◈ *${brand}*`
          )
          query = await detectSongFromAudio(audioPath, quoted, audioDur)
          if (!query) {
            throw new Error(
              `Gagal mendeteksi judul lagu dari audio ini secara otomatis.\nTambahkan judul lagunya saat reply, contoh: \`${prefix}${command} Judul Lagu ${formatClock(startSec)} ${formatClock(endSec)}\``
            )
          }
        }
      }

      // Tahap 1: Mengambil lirik tersinkronisasi (referensi durasi audio reply jika ada)
      await updateStatus(
        `> ✦ 🔍 *LYRICS MOTION*\n` +
        `> ◇ Mengambil lirik tersinkronisasi...\n` +
        `> ◇ Lagu : *${query}*\n` +
        `> ◈ *${brand}*`
      )

      const { title, artist, duration: songDuration, parsedLrc } = await fetchSyncedLyrics(query, audioDur)
      const lyrics = selectLyricLines(parsedLrc, startSec, endSec)
      if (!lyrics.length) {
        throw new Error(`Tidak ada lirik pada rentang ${formatClock(startSec)}-${formatClock(endSec)}. Coba rentang waktu lain.`)
      }

      // Tahap 2: Menyiapkan audio (kalau belum ada dari reply, cari otomatis di YouTube)
      if (!audioPath) {
        await updateStatus(
          `> ✦ 🎵 *LYRICS MOTION*\n` +
          `> ◇ Mencari & menyiapkan audio lagu...\n` +
          `> ◇ Lagu : *${title}${artist ? ` — ${artist}` : ''}*\n` +
          `> ◈ *${brand}*`
        )
      }

      if (!audioPath) {
        try {
          audioPath = await autoFetchSongAudio(title, artist, songDuration, query)
          if (audioPath) audioSource = 'auto'
        } catch (e) {
          console.log('[LMOTION] gagal auto-fetch audio:', e.message)
        }
      }

      const audioLabel = audioSource !== 'none' ? 'dengan audio' : 'tanpa audio'
      const renderStatusText = (pct) =>
        `> ✦ 🎬 *MERENDER VIDEO*\n` +
        `> ◇ Lagu : *${title}${artist ? ` — ${artist}` : ''}*\n` +
        `> ◇ Klip : ${formatClock(startSec)} - ${formatClock(endSec)} | ${lyrics.length} baris | ${FPS}fps\n` +
        `> ◇ Tema : Neon Cinema | *${audioLabel}*\n` +
        `> ◇ Progres : *${pct}%*\n` +
        `> ◈ *${brand}*`

      // Tahap 3: Render video + update progres live
      await updateStatus(renderStatusText(0))
      const script = buildScript({ lyrics, title, artist, durationSec })
      await renderLyricsVideo({
        script,
        audioPath,
        startSec,
        durationSec,
        outputPath: outPath,
        onProgress: (pct) => updateStatus(renderStatusText(pct))
      })

      // Tahap 4: Sedang memproses untuk mengirimkan video
      await updateStatus(
        `> ✦ 📤 *LYRICS MOTION*\n` +
        `> ◇ Sedang memproses untuk mengirimkan video...\n` +
        `> ◇ Lagu : *${title}${artist ? ` — ${artist}` : ''}*\n` +
        `> ◈ *${brand}*`
      )

      const videoBuf = fs.readFileSync(outPath)
      await sock.sendMessage(
        from,
        {
          video: videoBuf,
          mimetype: 'video/mp4',
          caption: `> ✦ 🎬 *LYRICS MOTION*\n> ◇ Lagu : ${title}${artist ? ` — ${artist}` : ''}\n> ◇ Klip : ${formatClock(startSec)} - ${formatClock(endSec)} (${Math.round(durationSec)}s + outro)\n> ◇ Audio : ${audioSource === 'auto' ? 'Dengan audio (studio asli)' : audioSource === 'reply' ? 'Dengan audio (reply)' : 'Tanpa audio'}\n> ◈ *${brand}*`
        },
        { quoted: msg }
      )

      // Tahap 5: Selesai
      await updateStatus(
        `> ✦ ✅ *SELESAI*\n` +
        `> ◇ Video Lyrics Motion berhasil dikirim.\n` +
        `> ◈ *${brand}*`
      )
      if (react) await react('✅')
    } catch (err) {
      if (react) await react('❌')
      if (statusMsg?.key) {
        await updateStatus(
          `> ✦ ❌ *GAGAL*\n` +
          `> ◇ ${err.message}\n` +
          `> ◈ *${brand}*`
        )
        return
      }
      return reply(`> ✦ ❌ *GAGAL*
> ◇ ${err.message}
> ◈ *${brand}*`)
    } finally {
      safeUnlink(outPath)
      if (audioPath) safeUnlink(audioPath)
    }
  }
}
