// plugins/tools/rvo.js — Buka pesan sekali-lihat (.rvo / .vv / .vo / .viewonce)
// Fitur: buka via reply, buka otomatis terakhir tanpa reply, .rvo on/off (auto), .rvo dm on/off (kirim ke DM owner), .rvo status (diagnostik)
'use strict'

const {
  lastViewOnce,
  resolveForRvo,
  reveal,
  rvoEnabled,
  setRvo,
  viewOnceStats,
  rvoDm,
  setRvoDm,
  ownerDmJid
} = require('../../lib/viewonce')
const { getContextInfo } = require('../../lib/utils')

function failReply(reply, err, notes = []) {
  const text = [
    '❌ *Gagal mengambil View-Once*',
    '',
    `⚠️ *Alasan* : ${String(err?.message || err).slice(0, 200)}`,
    '',
    '🔎 *Detail debug* :',
    ...(notes.length ? notes.map((n) => `• ${n}`) : ['• (tidak ada)']),
    '',
    '💡 *Tips* : Pastikan bot online saat pesan sekali-lihat dikirim, dan reply sebelum dibuka di HP. Cek juga *.rvo status* (angka "masuk" harus naik).'
  ].join('\n')
  return reply(text)
}

module.exports = {
  name: 'rvo',
  command: ['rvo', 'vv', 'vo', 'viewonce', 'readviewonce', 'bukasekali', 'dwm', 'readvo', 'readview'],
  category: 'tools',
  emoji: '👁️',
  needsInfo: true,
  desc: 'Buka pesan sekali-lihat (reply / terakhir) • .rvo on/off = otomatis • .rvo dm on/off = kirim ke DM owner • .rvo status = diagnosa',
  usage: '.rvo [on|off|dm on|dm off|status]',
  async run(ctx) {
    const { sock, msg, from, args, prefix, isGroup, isAdmin, isOwner, reply, react } = ctx
    const p = prefix || '.'
    const sub = String(args?.[0] || '').toLowerCase()

    // 1. Diagnostik (.rvo status)
    if (sub === 'status' || sub === 'cek' || sub === 'info') {
      const s = viewOnceStats(from)
      const lines = [
        '👁️ *STATUS READ VIEW-ONCE (RVO)*',
        '',
        `• Buka otomatis (chat ini) : *${rvoEnabled(from) ? '✅ AKTIF' : '❌ MATI'}*`,
        `• Kirim ke DM Owner : *${rvoDm() ? '✅ AKTIF' : '❌ MATI'}*`,
        `• Sekali-lihat masuk : *${s.seen}* (di chat ini: *${s.here}*)`,
        `• Berhasil diunduh : *${s.ok}* • Gagal: *${s.fail}*`,
        ...(s.lastError ? [`• Error terakhir : ${s.lastError}`] : []),
        `• Tersimpan di cache : *${s.cached}* (TTL 2 jam)`,
        '',
        `*Perintah:*`,
        `• \`${p}rvo\` — buka view-once (reply atau otomatis ambil yang terakhir di chat)`,
        `• \`${p}rvo on\` / \`${p}rvo off\` — aktif/matikan buka otomatis`,
        `• \`${p}rvo dm on\` / \`${p}rvo dm off\` — kirim hasil ke DM owner`,
        ...(!s.seen
          ? ['', '_Catatan: angka "masuk" akan naik otomatis begitu ada pesan sekali-lihat yang dikirim saat bot online._']
          : [])
      ]
      return reply(lines.join('\n'))
    }

    // 2. Mode DM Owner (.rvo dm on / off)
    if (sub === 'dm') {
      if (!isOwner) return reply('👑 Pengaturan DM hasil RVO khusus *Owner*.')
      const val = String(args?.[1] || '').toLowerCase()
      if (!['on', 'off', 'nyala', 'mati', 'aktif', 'nonaktif'].includes(val)) {
        return reply(
          `📩 *RVO KIRIM KE DM OWNER*\n\n` +
          `• Status : *${rvoDm() ? '✅ AKTIF' : '❌ MATI'}*\n` +
          `• Ubah : \`${p}rvo dm on\` / \`${p}rvo dm off\``
        )
      }
      const on = ['on', 'nyala', 'aktif'].includes(val)
      setRvoDm(on)
      return reply(
        on
          ? '✅ Hasil *.rvo* sekarang akan dikirim secara pribadi ke *DM Owner*.'
          : '✅ Hasil *.rvo* kembali dikirim ke chat tempat perintah dipakai.'
      )
    }

    // 3. Mode Auto-RVO (.rvo on / off)
    if (['on', 'off', 'nyala', 'mati', 'aktif', 'nonaktif'].includes(sub)) {
      if (isGroup && !(isAdmin || isOwner)) {
        return reply('🛡️ Hanya *Admin Grup* atau *Owner* yang bisa mengatur RVO otomatis.')
      }
      const on = ['on', 'nyala', 'aktif'].includes(sub)
      setRvo(from, on)
      return reply(
        on
          ? `✅ *RVO otomatis AKTIF* di chat ini.\nSetiap pesan sekali-lihat yang masuk akan otomatis dibuka${rvoDm() ? ' dan dikirim ke DM Owner' : ''}.`
          : `❌ *RVO otomatis MATI* di chat ini.\nUntuk membuka manual, reply pesannya lalu ketik \`${p}rvo\`.`
      )
    }

    // Di grup, membuka view-once khusus admin atau owner
    if (isGroup && !(isAdmin || isOwner)) {
      return reply('🛡️ Di dalam grup, perintah *.rvo* hanya bisa digunakan oleh *Admin Grup* atau *Owner*.')
    }

    const ci = getContextInfo(msg) || {}
    const stanzaId = ci.stanzaId || ''
    const dmTarget = rvoDm() ? ownerDmJid(sock) : ''

    // 4. Tanpa reply -> otomatis ambil pesan sekali-lihat terakhir yang masuk di chat ini
    if (!stanzaId) {
      const last = lastViewOnce(from)
      if (!last) {
        const s = viewOnceStats(from)
        return reply(
          `👁️ Reply pesan sekali-lihat lalu ketik *${p}rvo*.\n\n` +
          `• \`${p}rvo on\` — buka otomatis saat masuk\n` +
          `• \`${p}rvo status\` — cek status & diagnosa\n` +
          (s.seen
            ? `\n_Bot sudah menangkap ${s.seen} sekali-lihat sejak online, tapi belum ada di chat ini._`
            : `\n_Belum ada pesan sekali-lihat yang masuk ke bot sejak online._`)
        )
      }
      try {
        const res = await reveal(sock, from, last, {
          quoted: msg,
          note: 'memakai sekali-lihat terakhir di chat ini',
          to: dmTarget
        })
        if (res.isDmRoute) {
          if (react) await react('📩')
          await reply('📩 Media sekali-lihat terakhir telah dikirim ke *DM Owner*.')
        }
        return
      } catch (e) {
        return failReply(reply, e, [`Cache sekali-lihat terakhir: ${String(e?.message || e).slice(0, 140)}`])
      }
    }

    // 5. Dengan reply -> cari di cache dulu, lalu unduh langsung dari quotedMessage
    try {
      const { rec } = await resolveForRvo(sock, {
        jid: from,
        msg,
        stanzaId,
        quotedMessage: ci.quotedMessage
      })
      const res = await reveal(sock, from, rec, {
        quoted: msg,
        to: dmTarget
      })
      if (res.isDmRoute) {
        if (react) await react('📩')
        await reply('📩 Media sekali-lihat telah dibuka dan dikirim ke *DM Owner*.')
      }
    } catch (e) {
      return failReply(reply, e, e.notes || [])
    }
  }
}
