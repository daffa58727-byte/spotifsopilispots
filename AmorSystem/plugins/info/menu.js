// plugins/info/menu.js — Dashboard Menu Estetik "Amor Md" (Tanpa Permata Merah)
'use strict'

const cats = require('../../lib/categories')
const fmt = require('../../lib/fmt')
const { getUser } = require('../../lib/db')
const thumb = require('../../lib/thumb')
const cardreply = require('../../lib/cardreply')

function formatUptime(sec) {
  sec = Math.floor(Number(sec) || 0)
  const d = Math.floor(sec / 86400)
  const h = Math.floor((sec % 86400) / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const p = []
  if (d) p.push(`${d}h`)
  if (h) p.push(`${h}j`)
  if (m) p.push(`${m}m`)
  p.push(`${s}d`)
  return p.join(' ')
}

function wibDateParts() {
  const now = new Date()
  const hari = now.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long' }).toUpperCase()
  const tanggal = now.toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase()
  const jam = now.toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':')
  return { hari, tanggal, jam }
}

function groupPlugins(plugins, isOwner) {
  const map = {}
  let totalCmds = 0
  for (const p of plugins) {
    if (!p || !p.command) continue
    const cat = cats.canon(p.category)
    if (cat === 'owner' && !isOwner) continue
    const list = Array.isArray(p.command) ? p.command : [p.command]
    const primary = String(list[0] || '').toLowerCase()
    if (!primary) continue
    totalCmds += list.length
    ;(map[cat] ||= []).push({ cmd: primary, desc: p.desc || '', subcat: p.subcat || '' })
  }
  for (const k of Object.keys(map)) map[k].sort((a, b) => a.cmd.localeCompare(b.cmd))
  return { map, totalCmds }
}

function buildCategorySections(prefix, sortedCats, map, totalModules) {
  const exclusiveRows = [
    { header: 'EKSKLUSIF USER', title: '🎉 Game Nongkrong & Party (20)', description: 'Spyfall, Bingo, Impostor, Tukar Kado, Bom Waktu', id: `${prefix}eksklusif party` },
    { header: 'EKSKLUSIF USER', title: '🏠 Harian, Kost & Sekolah (20)', description: 'Uang Kas, Jadwal Piket, Mapel, RSVP, Split Ongkir', id: `${prefix}eksklusif harian` },
    { header: 'EKSKLUSIF USER', title: '❤️ Sosial, Curhat & Komunitas (20)', description: 'Kapsul Waktu, Pohon Keluarga, Diary, Surat Kaleng', id: `${prefix}eksklusif sosial` },
    { header: 'EKSKLUSIF USER', title: '🎨 Studio Kartu & Gambar PNG (20)', description: 'Koran Berita, Rapor, Tiket Konser, Boarding Pass', id: `${prefix}eksklusif studio` },
    { header: 'EKSKLUSIF USER', title: '🐠 Dunia Virtual Santai (25)', description: 'Akuarium Ikan, Kafe Kopi, Tamagotchi, Taman Bunga', id: `${prefix}eksklusif virtual` },
    { header: 'EKSKLUSIF USER', title: '🏆 Turnamen, Liga & Lelang (15)', description: 'Bracket 4/8 Tim, Klasemen Liga, Lelang Grup', id: `${prefix}eksklusif kompetisi` }
  ]

  const allCatRows = [
    { header: 'SEMUA FITUR', title: '📜 Tampilkan Semua Menu (All)', description: `Lihat seluruh ${totalModules} modul perintah`, id: `${prefix}allmenu` },
    ...sortedCats
      .filter((c) => c !== 'eksklusif')
      .map((c) => ({
        header: cats.labelOf(c),
        title: `${cats.iconOf(c)} Menu ${cats.labelOf(c)} (${map[c].length})`,
        description: cats.descOf(c),
        id: `${prefix}menu ${c}`
      }))
  ]

  return [
    {
      title: '✨ 120 FITUR EKSKLUSIF USER',
      highlight_label: 'EKSKLUSIF',
      rows: exclusiveRows
    },
    {
      title: `📂 KATEGORI LENGKAP (${allCatRows.length - 1} KATEGORI)`,
      rows: allCatRows
    }
  ]
}

async function buildMenuHeader() {
  const picked = await thumb.pickFakeDocMedia(global.menuThumbPool || 'banners')
  return { image: picked?.buf || (await thumb.image()) }
}

const q = (text) =>
  String(text || '')
    .split('\n')
    .map((line) => (line.startsWith('> ') ? line : (line.trim() === '' || line.trim() === '>') ? '' : `> ${line}`))
    .join('\n')

async function sendInteractive(sock, from, msg, { media, text, footer, buttons }) {
  const r = await sock.sendButtons(
    from,
    {
      ...(media || {}),
      text,
      footer,
      buttons
    },
    { quoted: msg }
  )
  const sentId = typeof r === 'string' ? r : r?.key?.id
  if (sentId) {
    const qrs = buttons
      .filter((b) => b.id && !b.url && !b.sections)
      .map((b) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: b.displayText || b.text || '', id: b.id }) }))
    if (qrs.length) cardreply.register(sentId, qrs)
  }
  return r
}

async function sendFakeDocMessage(sock, from, msg, { fileName, caption, title, mentions }) {
  const doc = await thumb.fakeDoc({ title: title || fileName, fileName, pool: 'fakedocs' })
  return sock.sendMessage(
    from,
    {
      document: doc.document,
      mimetype: doc.mimetype,
      title: doc.title,
      fileName: doc.fileName,
      fileLength: doc.fileLength,
      pageCount: doc.pageCount,
      jpegThumbnail: doc.jpegThumbnail,
      caption,
      ...(mentions?.length ? { mentions } : {})
    },
    { quoted: msg }
  )
}

module.exports = {
  name: 'menu',
  command: ['menu', 'help'],
  category: 'info',
  desc: 'Buka Dashboard Menu Utama Interaktif Amor Md',
  usage: '.menu [kategori] [halaman] | .menu all',
  async run(ctx) {
    const { sock, msg, from, sender, isOwner, prefix, args, text, plugins, config, settings } = ctx
    const rawSub = String(args?.[0] || text || '').trim().toLowerCase()
    const pageArg = Math.max(1, parseInt(args?.[1] || '1', 10) || 1)

    if (require('../../lib/uimode').isRich()) {
      try {
        const rm = require('../../lib/richmenu')
        await rm.sendNativeMenu(ctx, rawSub)
      } catch (err) {
        console.log('[RICHMENU] gagal kirim menu rich:', err.message)
      }
      return
    }

    const { map, totalCmds } = groupPlugins(plugins || [], isOwner)
    const sortedCats = cats.sortCats(Object.keys(map))
    const user = getUser(sender)
    const isPrem = (() => {
      try { return require('../../lib/adapter/owner').isPremium(sender) } catch { return false }
    })()
    const role = isOwner ? 'OWNER' : isPrem ? 'PREMIUM' : 'MEMBER'
    const name = msg.pushName || user.name || 'Sahabat'
    const senderTag = sender ? `@${String(sender).split('@')[0].split(':')[0]}` : name
    const mentions = sender ? [sender] : []
    const brand = config.botName || 'Amor Md'
    const brandUp = brand.toUpperCase()
    const channelUrl = global.saluran || 'https://whatsapp.com/channel/0029Vb8DlrE35fLwAiFSQ52r'
    const footerText = `--- ${brandUp} • YOUR ELEGANT ASSISTANT ♡`
    const sections = buildCategorySections(prefix, sortedCats, map, plugins.length)
    const canButtons = config.richMode !== false && typeof sock.sendButtons === 'function'
    const { hari, tanggal, jam } = wibDateParts()
    const uptimeStr = formatUptime(process.uptime())

    const headerCompact = q([
      `୨୧ *SELAMAT DATANG* ୨୧`,
      '',
      `HALO, ${senderTag} ♡`,
      `AKU *${brandUp}*, ASISTEN GRUPMU.`,
      `SIAP MENEMANI DAN MEMBANTU AKTIVITAS GRUP INI.`,
      '',
      `╭── 「 *INFO* 」 ──────`,
      `✧ USER : ${name.toUpperCase()}`,
      `✧ ROLE : ${role}`,
      `✧ LEVEL : LV.${user.level || 1} (${user.exp || 0} XP)`,
      `────────────────────`,
      `✧ BOT : ${brandUp}`,
      `✧ FITUR : ${plugins.length} MODUL (${totalCmds}+)`,
      `✧ KATEGORI : ${sortedCats.length}`,
      `✧ UPTIME : ${uptimeStr}`,
      `✧ PREFIX : ${prefix}`,
      `────────────────────`,
      `✧ HARI : ${hari}`,
      `✧ TANGGAL : ${tanggal}`,
      `✧ JAM : ${jam} WIB`,
      `╰──────────────────`
    ].join('\n'))

    const catListLines = sortedCats.map((c) => `◇ ➢ ${prefix}menu ${c} (${map[c].length})`)
    const daftarMenuBox = q([
      `╭── 「 *DAFTAR MENU* 」 ──────`,
      ...catListLines,
      `╰──────────────────────────`,
      '',
      `◇ ➢ ${prefix}allmenu • TAMPILKAN SEMUA FITUR`
    ].join('\n'))

    // 1. ALL MENU
    if (rawSub === 'all') {
      const blocks = [headerCompact, '']
      for (const c of sortedCats) {
        const items = map[c] || []
        if (!items.length) continue
        blocks.push(
          q([
            `╭── 「 *${cats.labelOf(c).toUpperCase()} (${items.length})* 」 ──────`,
            ...items.map((it) => `◇ ➢ ${prefix}${it.cmd}`),
            `╰──────────────────────────`
          ].join('\n')),
          ''
        )
      }
      blocks.push(q(footerText))
      const fullText = blocks.join('\n')
      try {
        return await sendFakeDocMessage(sock, from, msg, {
          fileName: `${brand} • ALL MENU`,
          caption: fullText,
          title: `${brandUp} • ALL MENU`,
          mentions
        })
      } catch (err) {
        console.log('[ALLMENU-DOC] fallback teks:', err.message)
        return sock.sendMessage(from, { text: fullText, mentions }, { quoted: msg })
      }
    }

    // 2. SUB-MENU KATEGORI TERTENTU
    if (rawSub) {
      const target = cats.canon(rawSub)
      if (target === 'eksklusif') {
        try { return await require('../eksklusif/eksklusif-menu').run({ ...ctx, args: [] }) } catch {}
      }

      const items = map[target]
      if (items && items.length) {
        const perPage = 30
        const totalPages = Math.max(1, Math.ceil(items.length / perPage))
        const page = Math.min(pageArg, totalPages)
        const slice = items.slice((page - 1) * perPage, page * perPage)

        const head = `${cats.labelOf(target).toUpperCase()} (${items.length})${totalPages > 1 ? ` • ${page}/${totalPages}` : ''}`
        const catBody = q([
          `╭── 「 *${head}* 」 ──────`,
          ...slice.map((it) => `◇ ➢ ${prefix}${it.cmd}`),
          `╰──────────────────────────`,
          '',
          totalPages > 1
            ? `◈ Halaman ${page} dari ${totalPages}`
            : `◈ Pilih kategori lain lewat tombol di bawah.`
        ].join('\n'))

        const media = await buildMenuHeader()

        if (canButtons) {
          try {
            const btns = [
              { title: '🌸 Pilih Menu', sections, icon: 'NONE' }
            ]
            if (page < totalPages) {
              btns.push({ displayText: `➡️ Halaman ${page + 1}`, id: `${prefix}menu ${target} ${page + 1}` })
            }
            if (page > 1) {
              btns.push({ displayText: `⬅️ Halaman ${page - 1}`, id: `${prefix}menu ${target} ${page - 1}` })
            }
            btns.push({ displayText: '🏠 Menu Utama', id: `${prefix}menu` })
            return await sendInteractive(sock, from, msg, { media, text: catBody, footer: footerText, buttons: btns })
          } catch (err) {
            console.log('[MENU-BTN] fallback doc kategori:', err.message)
          }
        }
        try {
          return await sendFakeDocMessage(sock, from, msg, {
            fileName: `${brand} • ${cats.labelOf(target)}`,
            caption: `${catBody}\n\n${footerText}`,
            title: `${brandUp} • ${cats.labelOf(target)}`
          })
        } catch {}
        return sock.sendMessage(from, { text: `${catBody}\n\n${footerText}` }, { quoted: msg })
      }

      const notFoundText = q(`✦ ❌ Kategori *${rawSub}* tidak ditemukan.\nPilih kategori yang tersedia lewat tombol di bawah:`)
      if (canButtons) {
        try {
          const media = await buildMenuHeader()
          return await sendInteractive(sock, from, msg, {
            media,
            text: notFoundText,
            footer: footerText,
            buttons: [
              { title: '🌸 Pilih Menu', sections, icon: 'NONE' },
              { displayText: '🏠 Menu Utama', id: `${prefix}menu` }
            ]
          })
        } catch {}
      }
      const avail = sortedCats.map((c) => `◇ ➢ ${prefix}menu ${c} (${map[c].length})`).join('\n')
      return sock.sendMessage(from, { text: `${notFoundText}\n\n${avail}` }, { quoted: msg })
    }

    // 3. MENU UTAMA
    const mainBody = q([
      headerCompact,
      '',
      `◇ ➢ ${prefix}allmenu • TAMPILKAN SEMUA FITUR`,
      `◈ Tekan tombol *🌸 Pilih Menu* di bawah untuk memilih kategori.`
    ].join('\n'))
    const media = await buildMenuHeader()

    if (canButtons) {
      try {
        const mainButtons = [
          { title: '🌸 Pilih Menu', sections, icon: 'NONE' },
          { displayText: '👑 Owner', id: `${prefix}owner` },
          { displayText: '✨ 120 Fitur Eksklusif', id: `${prefix}eksklusif` },
          ...(channelUrl ? [{ displayText: '📢 Saluran Resmi', url: channelUrl }] : [])
        ]
        return await sendInteractive(sock, from, msg, {
          media,
          text: mainBody,
          footer: footerText,
          buttons: mainButtons,
          mentions
        })
      } catch (err) {
        console.log('[MENU-BTN] gagal kirim menu button, fallback doc:', err.message)
      }
    }

    const fallbackText = `${mainBody}\n\n${footerText}`
    try {
      return await sendFakeDocMessage(sock, from, msg, {
        fileName: brand,
        caption: fallbackText,
        title: brandUp,
        mentions
      })
    } catch {}
    return sock.sendMessage(from, { text: fallbackText, mentions }, { quoted: msg })
  }
}
