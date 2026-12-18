'use strict'
// plugins/downloader/down-yt.js — YouTube Downloader Hub (.yt / .ytdl) — Amor Md Native
const yt = require('../../lib/youtube')
const { getUrl, hostIs } = require('../../lib/downloader')
const { sendRich, richOrText, btn } = require('../../lib/interactive')

module.exports = {
  name: 'down-yt',
  command: ['yt', 'ytdl', 'youtube'],
  category: 'downloader',
  emoji: '📺',
  desc: 'Info & pilih format unduh YouTube (MP3 / MP4)',
  usage: '.yt <link youtube / judul>',
  async run({ sock, msg, from, text, prefix, command, config, react, reply }) {
    const brand = global.botname || 'Amor Md'
    const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const qtext = quoted?.conversation || quoted?.extendedTextMessage?.text || ''
    const input = String(text || qtext || '').trim()

    if (!input) {
      return reply(
        `> ✦ 📖 Panduan\n\n` +
        `> 「 📺 YOUTUBE DOWNLOADER 」\n\n` +
        `> ◇ ${prefix}${command} https://youtu.be/xxxx\n` +
        `> ◇ ${prefix}${command} judul video\n\n` +
        `> ◈ *${brand}*`
      )
    }

    if (react) await react('⏳')
    try {
      let url = getUrl([input])
      let info = null

      if (url && hostIs(url, ['youtube.com', 'youtu.be'])) {
        try {
          const list = await yt.search(url, 1)
          info = list?.[0] || null
        } catch {}
      } else {
        const list = await yt.search(input, 1)
        info = list?.[0] || null
        if (!info?.url) throw new Error('Video tidak ditemukan.')
        url = info.url
      }

      const title = info?.title || 'YouTube Video'
      const duration = info?.duration || '-'
      const views = info?.views || '-'
      const channel = info?.channel || info?.author || '-'

      const body = [
        `> ✦ 📺 *YOUTUBE DOWNLOADER*`,
        ``,
        `> 「 ${title} 」`,
        `> ◇ Durasi : ${duration}`,
        `> ◇ Views : ${views}`,
        `> ◇ Channel : ${channel}`,
        ``,
        `> ◇ Pilih format *MP3* atau *MP4* di bawah ini.`,
        `> ◈ *${brand}*`
      ].join('\n')

      const fallback = [
        body,
        ``,
        `> ◇ Audio : \`${prefix}ytmp3 ${url}\``,
        `> ◇ Video : \`${prefix}ytmp4 ${url}\``
      ].join('\n')

      try {
        await richOrText(
          sock,
          from,
          msg,
          config,
          () =>
            sendRich(sock, from, {
              media: info?.thumb ? { image: { url: info.thumb } } : undefined,
              body,
              footer: `◈ ${brand} • YT Downloader`,
              quoted: msg,
              buttons: [
                btn.reply('🎵 MP3 • AUDIO', `${prefix}ytmp3 ${url}`),
                btn.reply('🎬 MP4 • VIDEO', `${prefix}ytmp4 ${url}`)
              ]
            }),
          fallback
        )
      } catch {
        await reply(fallback)
      }

      if (react) await react('✅')
    } catch (err) {
      if (react) await react('❌')
      return reply(`> ✦ ❌ Gagal memuat info YouTube\n> ◇ ${err.message}\n> ◈ *${brand}*`)
    }
  }
}
