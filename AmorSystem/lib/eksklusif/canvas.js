'use strict'

function wrapLines(g, text, maxWidth, maxLines = 4) {
  const words = String(text || '').split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (g.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = w
      if (lines.length >= maxLines - 1) break
    } else {
      line = test
    }
  }
  if (line && lines.length < maxLines) lines.push(line)
  return lines
}

function drawCardImage(spec) {
  const { createCanvas } = require('@napi-rs/canvas')
  const W = spec.w || 900
  const H = spec.h || 540
  const canvas = createCanvas(W, H)
  const g = canvas.getContext('2d')

  // Background gradient
  const bg = g.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, spec.bg1 || '#0b070a')
  bg.addColorStop(1, spec.bg2 || '#1a0c12')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)

  // Soft accent glow
  if (!spec.light) {
    const rad = g.createRadialGradient(W * 0.8, H * 0.2, 20, W * 0.8, H * 0.2, W * 0.45)
    rad.addColorStop(0, spec.glow || 'rgba(220,38,38,0.32)')
    rad.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = rad
    g.fillRect(0, 0, W, H)
  }

  // Outer border & accent strip
  const accent = spec.accent || '#dc2626'
  const ink = spec.light ? '#111827' : '#ffffff'
  const muted = spec.light ? '#4b5563' : '#cbd5e1'

  g.strokeStyle = accent
  g.lineWidth = 6
  g.strokeRect(16, 16, W - 32, H - 32)
  g.strokeStyle = spec.light ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.16)'
  g.lineWidth = 2
  g.strokeRect(26, 26, W - 52, H - 52)

  // Header bar
  g.fillStyle = accent
  g.fillRect(16, 16, W - 32, 76)
  g.fillStyle = '#ffffff'
  g.font = 'bold 28px sans-serif'
  g.fillText(String(spec.header || 'AMOR MD STUDIO').toUpperCase(), 46, 64)

  if (spec.badge) {
    g.font = 'bold 18px sans-serif'
    const bw = g.measureText(spec.badge).width + 28
    g.fillStyle = 'rgba(0,0,0,0.35)'
    g.fillRect(W - bw - 38, 34, bw, 38)
    g.fillStyle = '#ffffff'
    g.fillText(spec.badge, W - bw - 24, 59)
  }

  // Main Headline / Title
  let y = 148
  if (spec.title) {
    g.fillStyle = ink
    g.font = `bold ${spec.titleSize || 42}px sans-serif`
    const tLines = wrapLines(g, spec.title, W - 100, 2)
    for (const tl of tLines) {
      g.fillText(tl, 48, y)
      y += (spec.titleSize || 42) + 10
    }
  }

  if (spec.subtitle) {
    g.fillStyle = spec.light ? '#b91c1c' : '#fca5a5'
    g.font = 'bold 22px sans-serif'
    g.fillText(String(spec.subtitle).slice(0, 62), 48, y + 6)
    y += 40
  }

  // Divider
  g.strokeStyle = spec.light ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.2)'
  g.lineWidth = 2
  g.beginPath()
  g.moveTo(48, y)
  g.lineTo(W - 48, y)
  g.stroke()
  y += 34

  // Body paragraph if present
  if (spec.body) {
    g.fillStyle = ink
    g.font = '24px sans-serif'
    const bLines = wrapLines(g, spec.body, W - 100, 5)
    for (const bl of bLines) {
      g.fillText(bl, 48, y)
      y += 34
    }
    y += 12
  }

  // Key-value rows
  if (Array.isArray(spec.rows) && spec.rows.length) {
    const colW = spec.twoCol ? (W - 110) / 2 : W - 96
    spec.rows.forEach(([k, v], idx) => {
      const col = spec.twoCol ? idx % 2 : 0
      const row = spec.twoCol ? Math.floor(idx / 2) : idx
      const rx = 48 + col * (colW + 14)
      const ry = y + row * (spec.twoCol ? 68 : 42)
      if (ry > H - 65) return
      if (spec.twoCol) {
        g.fillStyle = spec.light ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.06)'
        g.fillRect(rx, ry - 20, colW, 56)
        g.fillStyle = muted
        g.font = 'bold 14px sans-serif'
        g.fillText(String(k).toUpperCase(), rx + 14, ry)
        g.fillStyle = ink
        g.font = 'bold 21px sans-serif'
        g.fillText(String(v).slice(0, 28), rx + 14, ry + 26)
      } else {
        g.fillStyle = muted
        g.font = 'bold 20px sans-serif'
        g.fillText(`${k}:`, rx, ry)
        g.fillStyle = ink
        g.font = 'bold 22px sans-serif'
        g.fillText(String(v).slice(0, 44), rx + 220, ry)
      }
    })
  }

  // Decorative barcode on tickets
  if (spec.barcode) {
    const bx = W - 260, by = H - 88
    g.fillStyle = ink
    for (let i = 0; i < 42; i++) {
      const wBar = (i * 7 + 3) % 4 === 0 ? 4 : 2
      if ((i * 5 + 1) % 3 !== 0) g.fillRect(bx + i * 5, by, wBar, 40)
    }
  }

  // Footer
  g.fillStyle = muted
  g.font = '15px sans-serif'
  g.fillText(spec.footer || 'AMOR MD • STUDIO VISUAL EKSKLUSIF', 48, H - 36)

  return canvas.toBuffer('image/png')
}

async function sendVisualCard(ctx, fmt, spec, captionFallback) {
  try {
    const buf = drawCardImage(spec)
    return await ctx.sock.sendMessage(
      ctx.from,
      { image: buf, caption: captionFallback || `🎨 *${spec.header}* — _Amor Md Studio_` },
      { quoted: ctx.msg }
    )
  } catch {
    return ctx.reply(
      fmt.card({
        icon: '🎨',
        status: spec.badge || 'Studio Card',
        title: spec.title || spec.header,
        text: [spec.subtitle, spec.body].filter(Boolean).join('\n'),
        rows: (spec.rows || []).map(([k, v]) => [k, v, '▸'])
      })
    )
  }
}

module.exports = { drawCardImage, sendVisualCard }
