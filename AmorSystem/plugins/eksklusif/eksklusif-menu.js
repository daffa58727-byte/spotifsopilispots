'use strict'
const fmt = require('../../lib/fmt')
const thumb = require('../../lib/thumb')
const cardreply = require('../../lib/cardreply')

const SUBS = {
  party: ['🎉', 'GAME NONGKRONG & PARTY', 'Spyfall, Bingo, Impostor, Tukar Kado, Bom Waktu, Detektif & Debat'],
  harian: ['🏠', 'HARIAN, KOST & SEKOLAH', 'Uang Kas Grup, Jadwal Piket, Mapel, RSVP, Split Ongkir, Resep Kost'],
  sosial: ['❤️', 'SOSIAL, CURHAT & KOMUNITAS', 'Kapsul Waktu, Pohon Keluarga, Diary, Curhat, Surat Kaleng, Bestie'],
  studio: ['🎨', 'STUDIO GAMBAR KREATIF (PNG)', 'Koran Berita, Rapor Kocak, IG Post, Tiket Konser, Boarding Pass, Bon Warteg'],
  virtual: ['🐠', 'DUNIA VIRTUAL SANTAI', 'Akuarium Ikan Hias, Kafe Kopi, Tamagotchi Evolusi & Taman Bunga'],
  kompetisi: ['🏆', 'TURNAMEN, LIGA & LELANG', 'Bagan Turnamen 4/8 Tim, Klasemen Liga, Lelang Grup & Poin Apresiasi']
}
const ORDER = Object.keys(SUBS)

function buildExclusiveSections(prefix, grouped) {
  return [
    {
      title: '✨ 6 KATEGORI EKSKLUSIF USER (120 FITUR)',
      highlight_label: 'AMOR MD',
      rows: ORDER.map((k) => {
        const [icon, title, sub] = SUBS[k]
        const cnt = (grouped[k] || []).length
        return {
          header: k.toUpperCase(),
          title: `${icon} ${title} (${cnt})`,
          description: sub,
          id: `${prefix}eksklusif ${k}`
        }
      })
    }
  ]
}

async function buildMenuHeader() {
  // WhatsApp Android tidak merender preview foto pada header dokumen di pesan bertombol (selalu jadi strip "file").
  // Jadi untuk menu bertombol dipakai header image HD random (dari 5 banner + 10 foto), sedangkan .allmenu & command lain tetap Fake Document 999TB.
  const picked = await thumb.pickFakeDocMedia(global.menuThumbPool || 'banners')
  return { image: picked?.buf || (await thumb.image()) }
}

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

module.exports = {
  name: 'eksklusif',
  command: ['eksklusif', 'fiturbaru'],
  category: 'eksklusif',
  subcat: 'hub',
  emoji: '✨',
  desc: 'Menu Interaktif 120 Fitur Eksklusif Khusus User Amor Md',
  usage: '.eksklusif [party|harian|sosial|studio|virtual|kompetisi]',
  async run(ctx) {
    const { sock, msg, from, prefix, plugins, args, config } = ctx
    const list = (plugins || []).filter((p) => p && p.subcat && p.subcat !== 'hub' && ['eksklusif', 'daxx'].includes(String(p.category || '').toLowerCase()))
    const grouped = {}
    for (const p of list) (grouped[p.subcat] ||= []).push(p)

    const brand = config.botName || 'Amor Md'
    const footerText = `✦ ${brand} • 120 Fitur Eksklusif User`
    const channelUrl = global.saluran || 'https://whatsapp.com/channel/0029Vb8DlrE35fLwAiFSQ52r'
    const sections = buildExclusiveSections(prefix, grouped)
    const canButtons = config.richMode !== false && typeof sock.sendButtons === 'function'

    const q = String(args[0] || '').trim().toLowerCase()
    const byNum = /^\d+$/.test(q) ? ORDER[parseInt(q, 10) - 1] : null
    const target = SUBS[q] ? q : byNum

    if (require('../../lib/uimode').isRich()) {
      try {
        const rm = require('../../lib/richmenu')
        await rm.sendNativeMenu(ctx, target ? `eksklusif:${target}` : 'eksklusif')
      } catch (err) {
        console.log('[EKSKLUSIF-RICH] gagal kirim menu rich:', err.message)
      }
      return
    }

    // Sub-kategori spesifik (Fake Document 999TB + tombol pindah kategori!)
    if (target && grouped[target]) {
      const [icon, title, sub] = SUBS[target]
      const items = grouped[target].sort((a, b) => String(a.name).localeCompare(String(b.name)))
      const lines = items.map((p, i) => {
        const c = Array.isArray(p.command) ? p.command[0] : p.command
        return `${String(i + 1).padStart(2, '0')}. ${p.emoji || '✨'} *${prefix}${c}*`
      })
      const text = fmt.card({
        icon,
        status: `Eksklusif User • ${target.toUpperCase()}`,
        title: `${title} (${items.length} FITUR)`,
        text: sub,
        sections: [{ head: 'Daftar Fitur', lines }],
        footer: false
      })

      const media = await buildMenuHeader(`${brand} • ${target.toUpperCase()}`)
      if (canButtons) {
        try {
          return await sendInteractive(sock, from, msg, {
            media,
            text,
            footer: footerText,
            buttons: [
              { title: '✨ Pindah Kategori Eksklusif', sections, icon: 'NONE' },
              { displayText: '🏠 Menu Utama', id: `${prefix}menu` },
              ...(channelUrl ? [{ displayText: '📢 Saluran Resmi', url: channelUrl }] : [])
            ]
          })
        } catch (err) {
          console.log('[EKSKLUSIF-BTN] fallback:', err.message)
        }
      }
      return ctx.reply(`${text}\n\n${fmt.foot()}`)
    }

    // Hub Utama .eksklusif (Fake Document 999TB + List Button 6 Kategori + Quick Reply!)
    const hubText = fmt.card({
      icon: '✨',
      status: '100% Khusus User Biasa',
      title: `${list.length} FITUR EKSKLUSIF ${brand.toUpperCase()}`,
      text: 'Fitur-fitur original & seru yang *TIDAK ADA* di script bot lain! Pilih kategori lewat tombol di bawah ini:',
      rows: ORDER.map((k) => {
        const [icon, title] = SUBS[k]
        return [title, `${(grouped[k] || []).length} fitur`, icon]
      }),
      boxTitle: 'Ringkasan Paket',
      footer: false
    })

    const media = await buildMenuHeader(`${brand} • EKSKLUSIF`)

    if (canButtons) {
      try {
        return await sendInteractive(sock, from, msg, {
          media,
          text: hubText,
          footer: footerText,
          buttons: [
            { title: '✨ Pilih Kategori Eksklusif', sections, icon: 'NONE' },
            { displayText: '🎉 Game Party', id: `${prefix}eksklusif party` },
            { displayText: '🎨 Studio PNG', id: `${prefix}eksklusif studio` },
            { displayText: '🏠 Menu Utama', id: `${prefix}menu` }
          ]
        })
      } catch (err) {
        console.log('[EKSKLUSIF-BTN] gagal kirim button hub, fallback:', err.message)
      }
    }

    return ctx.reply(`${hubText}\n\n${fmt.foot()}`)
  }
}
