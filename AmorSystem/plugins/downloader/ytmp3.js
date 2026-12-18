// .ytmp3 / .yta — audio YouTube multi-mesin (mediadl -> loaderto -> ytultra)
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

async function fallbackDownloadAudio(url) {
  // Mesin 1: lib/adapter/core/yt.js (loaderto mp3)
  try {
    const ytCore = require('../../lib/adapter/core/yt')
    const dl = await ytCore.download(url, 'mp3')
    if (dl?.downloadUrl) return { url: dl.downloadUrl, title: dl.title || 'YouTube Audio' }
  } catch (e) {
    console.log('[YTMP3] ytCore fallback:', e.message)
  }

  // Mesin 2: lib/ytultra.js
  try {
    const ytultra = require('../../lib/ytultra')
    if (typeof ytultra.download === 'function') {
      const dl = await ytultra.download(url, 'mp3')
      const u = dl?.url || dl?.downloadUrl
      if (u) return { url: u, title: dl.title || 'YouTube Audio' }
    }
  } catch (e) {
    console.log('[YTMP3] ytultra fallback:', e.message)
  }

  return null
}

module.exports = {
  name: 'ytmp3',
  command: ['ytmp3', 'yta', 'ytaudio'],
  category: 'downloader',
  emoji: '🎵',
  desc: 'Unduh audio YouTube (link atau judul)',
  usage: '<link youtube / judul lagu>',
  run: async ({ sock, msg, from, text, prefix, command, react, reply }) => {
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const qtext = quoted?.conversation || quoted?.extendedTextMessage?.text || ''
    const input = String(text || qtext || '').trim()
    if (!input) {
      return reply(
        `> ✦ 📖 Panduan\n\n` +
        `> 「 🎵 YOUTUBE AUDIO 」\n\n` +
        `> ◇ ${prefix}${command} https://youtu.be/xxxx\n` +
        `> ◇ ${prefix}${command} judul lagu\n\n` +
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
        await fetchAndSend(sock, from, msg, url, { audio: true, max: 1 })
        if (react) await react('✅')
        return
      } catch (e1) {
        console.log('[YTMP3] mediadl gagal, pindah ke fallback:', e1.message)
      }

      const fb = await fallbackDownloadAudio(url)
      if (!fb?.url) throw new Error('Semua server downloader audio sedang sibuk. Coba lagi sebentar.')

      cleanupTemp()
      const safeTitle = String(title || fb.title || 'youtube_audio').replace(/[\\/:*?"<>|\n\r]+/g, ' ').trim().slice(0, 70)
      await sock.sendMessage(
        from,
        {
          audio: { url: fb.url },
          mimetype: 'audio/mpeg',
          fileName: `${safeTitle}.mp3`
        },
        { quoted: msg }
      )
      if (react) await react('✅')
    } catch (err) {
      if (react) await react('❌')
      if (/ENOSPC/i.test(err.message)) cleanupTemp()
      const hint = /ENOSPC/i.test(err.message) ? '\n> ◇ Penyimpanan panel/VPS penuh! Hapus file sampah/cache di panel lalu coba lagi.' : ''
      return reply(`> ✦ ❌ Gagal memproses audio YouTube\n> ◇ ${err.message}${hint}\n> ◈ *${global.botname || 'Amor Md'}*`)
    }
  }
}
