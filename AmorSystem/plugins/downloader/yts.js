'use strict'
const yt = require('../../lib/youtube')
const { sendRich, richOrText, btn } = require('../../lib/interactive')

module.exports = {
  name: 'yts',
  command: ['yts', 'ytsearch'],
  category: 'downloader',
  emoji: '🔎',
  desc: 'Cari video YouTube (daftar pilihan, pilih lalu putar)',
  usage: '<kata kunci>',
  run: async ({ react, sock, msg, from, text, prefix, config, reply }) => {
    const query = String(text || '').trim()
    if (!query) {
      return reply(
        `> ✦ 📖 Panduan\n\n` +
        `> 「 🔎 YOUTUBE SEARCH 」\n\n` +
        `> ◇ Masukkan kata kunci pencarian.\n` +
        `> ◇ Contoh : ${prefix}yts tutorial nodejs\n\n` +
        `> ◈ *${global.botname || 'Amor Md'}*`
      )
    }

    if (react) await react('⏳')

    let results
    try {
      results = await yt.search(query, 10)
    } catch (err) {
      if (react) await react('❌')
      return reply(`> ✦ ❌ Pencarian YouTube gagal\n> ◇ ${err.message}\n> ◈ *${global.botname || 'Amor Md'}*`)
    }

    const body = [
      `> ✦ 🔎 *YOUTUBE SEARCH*`,
      `> ◇ Kata kunci : "${yt.cut(query, 60)}"`,
      `> ◇ Ditemukan : ${results.length} video`
    ].join('\n')

    const fallback = [
      body,
      '',
      ...results.map((r, i) => `> ◇ *${i + 1}. ${r.title}*\n>    ${r.channel} • ${r.duration}\n>    ${r.url}`),
      '',
      `> ◈ *${global.botname || 'Amor Md'}*`
    ].join('\n')

    try {
      await richOrText(
        sock,
        from,
        msg,
        config,
        () =>
          sendRich(sock, from, {
            body,
            footer: config.footer || `◈ ${global.botname || 'Amor Md'}`,
            quoted: msg,
            buttons: [
              btn.list('🔎 PILIH VIDEO', [
                {
                  title: 'HASIL PENCARIAN',
                  rows: results.map((r) => ({
                    header: r.duration || '0:00',
                    title: yt.cut(r.title, 24),
                    description: yt.cut(r.channel || '-', 72),
                    id: `${prefix}play ${r.url}`
                  }))
                }
              ])
            ]
          }),
        fallback
      )
      if (react) await react('✅')
    } catch {
      await reply(fallback)
      if (react) await react('✅')
    }
  }
}
