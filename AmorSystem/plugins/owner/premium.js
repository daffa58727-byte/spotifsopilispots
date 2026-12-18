// plugins/owner/premium.js — Kelola user premium (support @tag, reply, nomor, @lid & durasi hari)
'use strict'

const ownerDb = require('../../lib/adapter/owner')
const premx = require('../../lib/premx')
const { getContextInfo, userOf } = require('../../lib/utils')

function getExtDb() {
  try {
    const mod = require('../../lib/ext/src/lib/vanxone-database.js')
    return typeof mod.getDatabase === 'function' ? mod.getDatabase() : null
  } catch {
    return null
  }
}

async function resolveTarget(sock, msg, from, args, isGroup) {
  const ci = getContextInfo(msg) || {}
  let raw = ''

  if (ci.mentionedJid && ci.mentionedJid.length) {
    raw = ci.mentionedJid[0]
  } else if (ci.quotedMessage && ci.participant) {
    raw = ci.participant
  } else {
    // Cari argumen yang tampak seperti nomor telepon (>= 8 digit)
    for (const a of args || []) {
      const digits = String(a).replace(/[^0-9]/g, '')
      if (digits.length >= 8) {
        raw = `${digits}@s.whatsapp.net`
        break
      }
    }
  }

  if (!raw) return null
  let num = userOf(raw)
  let jid = String(raw).includes('@') ? raw : `${num}@s.whatsapp.net`

  // Coba konversi @lid -> nomor asli bila tersedia
  if (jid.endsWith('@lid')) {
    try {
      const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(jid)
      if (pn) {
        num = userOf(pn)
        jid = `${num}@s.whatsapp.net`
      } else if (isGroup) {
        const md = await sock.groupMetadata(from).catch(() => null)
        const found = md?.participants?.find((p) => userOf(p.id) === num || userOf(p.lid) === num)
        const resolved = found?.phoneNumber || (found?.jid && !found.jid.endsWith('@lid') ? found.jid : null)
        if (resolved) {
          num = userOf(resolved)
          jid = `${num}@s.whatsapp.net`
        }
      }
    } catch {}
  }

  return { raw, jid, num }
}

function parseDays(args) {
  for (const a of args || []) {
    const s = String(a).trim().toLowerCase()
    if (/^\d{1,4}d?$/.test(s)) {
      const val = parseInt(s, 10)
      if (val > 0 && val <= 3650) return val
    }
  }
  return 0
}

function syncExtPremium(num, add) {
  try {
    const db = getExtDb()
    if (!db || !db.data) return
    if (!Array.isArray(db.data.premium)) db.data.premium = []
    if (add) {
      if (!db.data.premium.includes(num)) db.data.premium.push(num)
      const jid = `${num}@s.whatsapp.net`
      const u = db.getUser?.(jid) || db.setUser?.(jid, {})
      if (u && typeof u === 'object') {
        u.isPremium = true
        db.setUser?.(jid, u)
      }
    } else {
      db.data.premium = db.data.premium.filter((x) => userOf(x) !== num)
      const jid = `${num}@s.whatsapp.net`
      const u = db.getUser?.(jid)
      if (u && typeof u === 'object') {
        u.isPremium = false
        db.setUser?.(jid, u)
      }
    }
    db.save?.()
  } catch {}
}

module.exports = {
  name: 'premium',
  command: ['addprem', 'addpremium', 'delprem', 'delpremium', 'listprem', 'listpremium', 'cekprem'],
  category: 'owner',
  owner: true,
  desc: 'Kelola daftar pengguna premium (.addprem, .delprem, .listprem, .cekprem)',
  usage: '.addprem <@tag|reply|nomor> [hari]',
  async run({ sock, msg, from, args, command, prefix, isGroup, reply }) {
    const cmd = String(command || '').toLowerCase()

    if (cmd === 'listprem' || cmd === 'listpremium') {
      const list = ownerDb.listPrem()
      if (!list.length) return reply('💎 Belum ada pengguna premium terdaftar.')
      const lines = list.map((id, i) => {
        const exp = premx?.st?.data?.exp?.[id]
        const expStr = exp ? ` _(sisa ${Math.max(1, Math.ceil((exp - Date.now()) / 86400000))} hari)_` : ' _(Permanen)_'
        return `${i + 1}. @${id}${expStr}`
      })
      return sock.sendMessage(
        from,
        {
          text: `💎 *DAFTAR PENGGUNA PREMIUM (${list.length})*\n\n${lines.join('\n')}`,
          mentions: list.map((id) => `${id}@s.whatsapp.net`)
        },
        { quoted: msg }
      )
    }

    const target = await resolveTarget(sock, msg, from, args, isGroup)
    if (!target) {
      return reply(
        `💎 *KELOLA PREMIUM*\n\n` +
        `• \`${prefix}addprem @tag [hari]\` — tambah premium\n` +
        `• \`${prefix}addprem 628xxx 30\` — tambah 30 hari\n` +
        `• \`${prefix}delprem @tag\` — hapus premium\n` +
        `• \`${prefix}cekprem @tag\` — cek status premium\n` +
        `• \`${prefix}listprem\` — lihat semua premium`
      )
    }

    const { raw, jid, num } = target
    const rawNum = userOf(raw)

    if (cmd === 'cekprem') {
      const active = ownerDb.isPremium(jid) || ownerDb.isPremium(raw)
      const exp = premx?.st?.data?.exp?.[num] || premx?.st?.data?.exp?.[rawNum]
      const dur = exp ? `Aktif (sisa ${Math.max(1, Math.ceil((exp - Date.now()) / 86400000))} hari)` : 'Aktif (Permanen)'
      return sock.sendMessage(
        from,
        {
          text: `💎 *STATUS PREMIUM*\n\n👤 User: @${num}\n⭐ Status: *${active ? dur : 'Bukan Premium'}*`,
          mentions: [jid]
        },
        { quoted: msg }
      )
    }

    if (cmd === 'addprem' || cmd === 'addpremium') {
      const days = parseDays(args)
      const addedMain = ownerDb.addPrem(jid)
      if (rawNum && rawNum !== num) ownerDb.addPrem(raw)
      if (days > 0 && premx?.st?.data?.exp) {
        const until = Date.now() + days * 86400000
        premx.st.data.exp[num] = until
        if (rawNum && rawNum !== num) premx.st.data.exp[rawNum] = until
        premx.st.save?.()
      } else if (premx?.st?.data?.exp) {
        delete premx.st.data.exp[num]
        if (rawNum && rawNum !== num) delete premx.st.data.exp[rawNum]
        premx.st.save?.()
      }
      syncExtPremium(num, true)

      const statusTxt = days > 0 ? `*${days} hari*` : '*Permanen*'
      return sock.sendMessage(
        from,
        {
          text: `✅ *PREMIUM ${addedMain ? 'DITAMBAHKAN' : 'DIPERBARUI'}*\n\n👤 User: @${num}\n⏳ Durasi: ${statusTxt}`,
          mentions: [jid]
        },
        { quoted: msg }
      )
    }

    if (cmd === 'delprem' || cmd === 'delpremium') {
      const d1 = ownerDb.delPrem(jid)
      const d2 = rawNum && rawNum !== num ? ownerDb.delPrem(raw) : false
      if (premx?.st?.data?.exp) {
        delete premx.st.data.exp[num]
        if (rawNum) delete premx.st.data.exp[rawNum]
        premx.st.save?.()
      }
      syncExtPremium(num, false)

      if (!d1 && !d2) return reply(`❌ Nomor *${num}* tidak ada di daftar premium.`)
      return sock.sendMessage(
        from,
        {
          text: `✅ Berhasil menghapus @${num} dari daftar premium.`,
          mentions: [jid]
        },
        { quoted: msg }
      )
    }
  }
}
