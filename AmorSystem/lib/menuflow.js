// lib/menuflow.js — Animasi loading progress bar "The Daxx Life" (aktif di mode text & rich tanpa double menu)
'use strict'
const fs = require('fs')
const path = require('path')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const ROOT = path.join(__dirname, '..')

function isMenuCommand(command) {
  const list = Array.isArray(global.menuCommands) && global.menuCommands.length
    ? global.menuCommands
    : ['menu', 'help', 'allmenu', 'eksklusif', 'fiturbaru', 'menurich', 'richmenu']
  return list.map((c) => String(c).toLowerCase()).includes(String(command || '').toLowerCase())
}

async function loadingAnimation(sock, from, msg) {
  // Selalu pakai __rawSend supaya teks animasi loading tidak dibungkus jadi kartu rich tambahan
  const sendRaw = typeof sock.__rawSend === 'function' ? sock.__rawSend : sock.sendMessage.bind(sock)
  const delay = Number(global.menuLoadingDelay) > 0 ? Number(global.menuLoadingDelay) : 380
  const brand = String(global.botname || 'Amor Md').toUpperCase()
  const frames = [
    `> ✦ *${brand}*\n> [▰▰▰▱▱] 60% • _Menyiapkan fitur..._`,
    `> ✦ *${brand}*\n> [▰▰▰▰▰] 100% • _Siap ✓_`
  ]
  let sent
  try {
    sent = await sendRaw(from, { text: `> ✦ *${brand}*\n> [▰▱▱▱▱] 20% • _Memuat sistem..._` }, { quoted: msg })
  } catch {
    return
  }
  const key = sent && sent.key
  if (!key) return
  for (const text of frames) {
    await sleep(delay)
    try {
      await sendRaw(from, { text, edit: key })
    } catch {
      return
    }
  }
}

function resolveAudio() {
  const candidates = [global.menuAudio, global.music].filter((x) => typeof x === 'string' && x.trim())
  for (const c of candidates) {
    const src = c.trim()
    if (/^https?:\/\//i.test(src)) return { url: src }
    const p = path.isAbsolute(src) ? src : path.join(ROOT, src)
    if (fs.existsSync(p)) return { url: p, local: p }
  }
  return null
}

async function sendMenuAudio(sock, from, msg) {
  const src = resolveAudio()
  if (!src) return
  const content = {
    audio: src.local ? fs.readFileSync(src.local) : { url: src.url },
    mimetype: 'audio/mpeg',
    ptt: global.menuAudioPtt === true
  }
  try {
    await sock.sendMessage(from, content, { quoted: msg })
  } catch {}
}

async function wrap(ctx, command, run) {
  const { sock, from, msg } = ctx
  const hasArgs = !!String(ctx.text || '').trim()
  const applicable = isMenuCommand(command) && !(global.menuFlowMainOnly !== false && hasArgs)
  if (!applicable) return run()

  if (global.menuLoading !== false) {
    await loadingAnimation(sock, from, msg)
  }
  const out = await run()
  if (global.menuWithAudio === true) {
    await sendMenuAudio(sock, from, msg)
  }
  return out
}

module.exports = { wrap, loadingAnimation, sendMenuAudio, isMenuCommand }
