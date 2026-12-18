// .ytmp4 / .ytv — video YouTube multi-mesin (mediadl -> loaderto -> ytultra)
'use strict'
const fs = require('fs')
const os = require('os')
const path = require('path')
function cleanupTemp() {
  try {
    const dir = os.tmpdir()
    for (const f of fs.readdirSync(dir)) {
      if (/^(lmotion-|audiostc-|yt-|mediadl-)/i.test(f)) {
        fs.rmSync(path.join(dir, f), { recursive: true, force: true })
      }
    }
  } catch {}
}
const yt = require('../../lib/youtube')
const { getUrl, hostIs } = require('../../lib/downloader')
const { fetchAndSend } = require('../../lib/mediadl')

async function fallbackDownloadVideo(url) {
  // Mesin 1: lib/adapter/core/yt.js (loaderto 720 -> 480 -> 360)
  try {
    const ytCore = require('../../lib/adapter/core/yt')
    for (const q of ['720', '480', '360']) {
      try {
        const dl = await ytCore.download(url, q)
        if (dl?.downloadUrl) return { url: dl.downloadUrl, title: dl.title || 'YouTube Video', quality: `${q}p` }
      } catch {}
    }
  } catch (e) {
    console.log('[YTMP4] ytCore fallback:', e.message)
  }

  // Mesin 2: lib/ytultra.js
  try {
    const ytultra = require('../../lib/ytultra')
    if (typeof ytultra.download === 'function') {
      const dl = await ytultra.download(url, 'mp4')
      const u = dl?.url || dl?.downloadUrl
      if (u) return { url: u, title: dl.title || 'YouTube Video', quality: 'HD' }
    }
  } catch (e) {
    console.log('[YTMP4] ytultra fallback:', e.message)
  }

  return null
}

module.exports = {
  name: 'ytmp4',
  command: ['ytmp4', 'ytv', 'ytvideo'],
  category: 'downloader',
  emoji: '🎬',
  desc: 'Unduh video YouTube (link atau judul)',
  usage: '<link youtube / judul>',
  run: async ({ sock, msg, from, text, prefix, command, react, reply }) => {
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const qtext = quoted?.conversation || quoted?.extendedTextMessage?.text || ''
    const input = String(text || qtext || '').trim()
    if (!input) {
      return reply(
        `> ✦ 📖 Panduan\n\n` +
        `> 「 🎬 YOUTUBE VIDEO 」\n\n` +
        `> ◇ ${prefix}${command} https://youtu.be/xxxx\n` +
        `> ◇ ${prefix}${command} judul video\n\n` +
        `> ◈ *${global.botname || 'Amor Md'}*`
      )
    }

    if (react) await react('⏳')
    try {
      let url = getUrl([input])
      let title = ''
      if (!(url && hostIs(url, ['youtube.com', 'youtu.be']))) {
        const list = await yt.search(input, 1)
        const r = list[0]
        if (!r?.url) throw new Error('Video tidak ditemukan.')
        url = r.url
        title = r.title || ''
      }

      try {
        await fetchAndSend(sock, from, msg, url, { audio: false, max: 1 })
        if (react) await react('✅')
        return
      } catch (e1) {
        console.log('[YTMP4] mediadl gagal, pindah ke fallback:', e1.message)
      }

      const fb = await fallbackDownloadVideo(url)
      if (!fb?.url) throw new Error('Semua server downloader video sedang sibuk. Coba lagi sebentar.')

      cleanupTemp()
      const caption = [
        `> ✦ 🎬 *YOUTUBE VIDEO*`,
        `> ◇ Judul : ${title || fb.title || '-'}`,
        `> ◇ Kualitas : ${fb.quality || 'HD'}`,
        `> ◈ *${global.botname || 'Amor Md'}*`
      ].join('\n')

      await sock.sendMessage(
        from,
        {
          video: { url: fb.url },
          mimetype: 'video/mp4',
          caption
        },
        { quoted: msg }
      )
      if (react) await react('✅')
    } catch (err) {
      if (react) await react('❌')
      if (/ENOSPC/i.test(err.message)) cleanupTemp()
      const hint = /ENOSPC/i.test(err.message) ? '\n> ◇ Penyimpanan panel/VPS penuh! Hapus file sampah/cache di panel lalu coba lagi.' : ''
      return reply(`> ✦ ❌ Gagal memproses video YouTube\n> ◇ ${err.message}${hint}\n> ◈ *${global.botname || 'Amor Md'}*`)
    }
  }
}
