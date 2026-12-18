// Pengaturan per grup (antilink, welcome, leave/left) + handler member masuk/keluar (Support Admin Approval & Stub Events)
'use strict'

const fs = require('fs')
const path = require('path')
const { userOf, isBot, getQuotedText } = require('./utils')

const dir = path.join(__dirname, '..', 'database')
const file = path.join(dir, 'groups.json')

let data = {}
try {
  data = JSON.parse(fs.readFileSync(file, 'utf8'))
} catch {}

function save() {
  try {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(file, JSON.stringify(data, null, 2))
  } catch (err) {
    console.log('[GROUPS] gagal menyimpan:', err.message)
  }
}

function getExtDb() {
  try {
    const mod = require('./ext/src/lib/vanxone-database.js')
    return typeof mod.getDatabase === 'function' ? mod.getDatabase() : null
  } catch {
    return null
  }
}

function syncExtGroup(jid, patch) {
  try {
    const db = getExtDb()
    if (!db || typeof db.setGroup !== 'function') return
    const extPatch = {}
    if (typeof patch.welcome === 'boolean') extPatch.welcome = patch.welcome
    if (typeof patch.leave === 'boolean') {
      extPatch.leave = patch.leave
      extPatch.goodbye = patch.leave
    }
    if (typeof patch.welcomeText === 'string') extPatch.welcomeMsg = patch.welcomeText
    if (typeof patch.leaveText === 'string') extPatch.goodbyeMsg = patch.leaveText
    if (Object.keys(extPatch).length) {
      db.setGroup(jid, extPatch)
      db.save?.()
    }
  } catch {}
}

const DEFAULTS = {
  antilink: 'off', // 'off' | 'wa' (link grup WhatsApp) | 'all' (semua link)
  welcome: false,
  leave: false,
  welcomeText: 'Halo @user, selamat datang di *@group*! 👋\nSemoga betah ya~ (Member ke-@count)',
  leaveText: 'Selamat tinggal @user 👋\nTerima kasih sudah bergabung di *@group*.'
}

const getGroup = (jid) => ({ ...DEFAULTS, ...(data[jid] || {}) })
const listGroups = () => Object.entries(data)

function setGroup(jid, patch) {
  data[jid] = { ...(data[jid] || {}), ...patch }
  save()
  syncExtGroup(jid, patch)
}

function formatTemplate(template, { userNum, subject, count, desc }) {
  return String(template || '')
    .replace(/@user\b|\{user\}/gi, `@${userNum}`)
    .replace(/@number\b|\{number\}/gi, userNum)
    .replace(/@group\b|\{group\}/gi, subject || 'Grup ini')
    .replace(/@count\b|\{count\}/gi, String(count || 0))
    .replace(/@desc\b|\{desc\}/gi, desc || '-')
}

// Parse participant yang bisa berupa string JID, objek Baileys v7, atau JSON-stringified objek di messageStubParameters
function unpackParticipant(p) {
  if (!p) return null
  if (typeof p === 'string') {
    const s = p.trim()
    if (s.startsWith('{') && s.endsWith('}')) {
      try {
        return JSON.parse(s)
      } catch {}
    }
    return s
  }
  return p
}

async function resolveParticipantJid(sock, rawItem, metadata) {
  const p = unpackParticipant(rawItem)
  if (!p) return { mentionJid: '', displayNum: '', dedupeKeys: [] }

  const raw = typeof p === 'string'
    ? p
    : (p?.phoneNumber || p?.phone_number || (p?.jid && !String(p.jid).endsWith('@lid') ? p.jid : null) || p?.id || p?.jid || p?.lid || '')
  if (!raw) return { mentionJid: '', displayNum: '', dedupeKeys: [] }

  let mentionJid = String(raw).trim()
  let displayNum = userOf(mentionJid)
  const dedupeSet = new Set()
  if (displayNum) dedupeSet.add(displayNum)

  if (typeof p === 'object') {
    for (const k of [p.id, p.jid, p.lid, p.phoneNumber, p.phone_number]) {
      const u = userOf(k)
      if (u) dedupeSet.add(u)
    }
  }

  if (mentionJid.endsWith('@lid')) {
    try {
      const pn = await sock.signalRepository?.lidMapping?.getPNForLID?.(mentionJid).catch(() => null)
      if (pn) {
        displayNum = userOf(pn)
        mentionJid = `${displayNum}@s.whatsapp.net`
        dedupeSet.add(displayNum)
      } else if (metadata?.participants) {
        const hit = metadata.participants.find((x) => {
          const ids = [x?.id, x?.jid, x?.lid, x?.phoneNumber, x?.phone_number].filter(Boolean).map(userOf)
          return ids.includes(displayNum)
        })
        const alt = hit?.phoneNumber || hit?.phone_number || (hit?.jid && !String(hit.jid).endsWith('@lid') ? hit.jid : null)
        if (alt) {
          displayNum = userOf(alt)
          mentionJid = `${displayNum}@s.whatsapp.net`
          dedupeSet.add(displayNum)
        }
      }
    } catch {}
  } else if (!mentionJid.includes('@') && /^\d{6,20}$/.test(mentionJid)) {
    mentionJid = `${mentionJid}@s.whatsapp.net`
  }

  return { mentionJid, displayNum, dedupeKeys: [...dedupeSet] }
}

// Deduplikasi lintas-event (group-participants.update + group.join-request + messageStubType) agar tidak pernah kirim double!
const recentEvents = new Map() // `${gid}:${kind}:${num}` -> timestamp
const DEDUPE_TTL = 30 * 1000

function isDuplicateEvent(gid, kind, keys) {
  const now = Date.now()
  if (recentEvents.size > 400) {
    for (const [k, ts] of recentEvents) {
      if (now - ts > DEDUPE_TTL) recentEvents.delete(k)
    }
  }
  for (const num of keys) {
    const k = `${gid}:${kind}:${num}`
    const prev = recentEvents.get(k)
    if (prev && now - prev < DEDUPE_TTL) return true
  }
  for (const num of keys) {
    recentEvents.set(`${gid}:${kind}:${num}`, now)
  }
  return false
}

// ---------- Plugin welcome / left / leave / goodbye ----------
function greetingPlugin(kind, label, desc, aliases = []) {
  const textKey = `${kind}Text`
  const cmds = [...new Set([kind, ...aliases])]
  const setCmds = new Set([`set${kind}`, kind === 'leave' ? 'setleft' : '', kind === 'leave' ? 'setgoodbye' : ''].filter(Boolean))
  const resetCmds = new Set([`reset${kind}`, kind === 'leave' ? 'resetleft' : '', kind === 'leave' ? 'resetgoodbye' : ''].filter(Boolean))

  return {
    name: kind,
    command: cmds,
    category: 'group',
    desc,
    usage: 'on | off | set <teks> | reset | test',
    group: true,
    admin: true,
    run: async ({ sock, msg, from, sender, args, body, text, command, prefix, reply }) => {
      const cmd = String(command || kind).toLowerCase()
      const g = getGroup(from)

      if (setCmds.has(cmd)) {
        const directText = String(text || '').replace(/\r\n/g, '\n').trimEnd()
        const quotedText = !directText ? String(getQuotedText(msg) || '').replace(/\r\n/g, '\n').trimEnd() : ''
        const newText = directText || quotedText
        if (!newText.trim()) {
          return reply(`Isi teks ${label} terlebih dahulu (bisa juga reply pesan yang mau dijadikan teks ${label}).\nContoh: \`${prefix}${cmd} ${DEFAULTS[textKey]}\`\n\nPlaceholder: \`@user\`, \`@group\`, \`@count\`, \`@desc\``)
        }
        setGroup(from, { [textKey]: newText })
        return reply(`✅ Teks *${label}* berhasil diubah:\n\n${newText}`)
      }

      if (resetCmds.has(cmd)) {
        setGroup(from, { [textKey]: DEFAULTS[textKey] })
        return reply(`✅ Teks *${label}* dikembalikan ke bawaan.`)
      }

      const sub = (args[0] || '').toLowerCase()

      if (['on', 'aktif', 'enable', '1'].includes(sub)) {
        setGroup(from, { [kind]: true })
        return reply(`✅ Pesan *${label}* di grup ini *DIAKTIFKAN*.\nKetik \`${prefix}${cmd} test\` untuk mencoba tampilannya.`)
      }

      if (['off', 'mati', 'nonaktif', 'disable', '0'].includes(sub)) {
        setGroup(from, { [kind]: false })
        return reply(`❌ Pesan *${label}* di grup ini *DIMATIKAN*.`)
      }

      if (sub === 'set') {
        const mSet = String(body || '').match(/^\S+\s+set(?:[ \t]*\r?\n|[ \t]+)([\s\S]+)/i)
        const directText = mSet ? mSet[1].replace(/\r\n/g, '\n').trimEnd() : ''
        const quotedText = !directText ? String(getQuotedText(msg) || '').replace(/\r\n/g, '\n').trimEnd() : ''
        const newText = directText || quotedText
        if (!newText.trim()) {
          return reply(`Isi teksnya (atau reply pesan teks).\nContoh: \`${prefix}${cmd} set ${DEFAULTS[textKey]}\``)
        }
        setGroup(from, { [textKey]: newText })
        return reply(`✅ Teks *${label}* berhasil diubah:\n\n${newText}`)
      }

      if (sub === 'reset') {
        setGroup(from, { [textKey]: DEFAULTS[textKey] })
        return reply(`✅ Teks *${label}* dikembalikan ke bawaan.`)
      }

      if (sub === 'test' || sub === 'tes') {
        const md = await sock.groupMetadata(from).catch(() => null)
        const { mentionJid, displayNum } = await resolveParticipantJid(sock, sender, md)
        const preview = formatTemplate(g[textKey], {
          userNum: displayNum || userOf(sender),
          subject: md?.subject || 'Grup Ini',
          count: md?.participants?.length || 1,
          desc: md?.desc || '-'
        })
        let photo = null
        try { photo = await sock.profilePictureUrl(mentionJid || sender, 'image') } catch {}
        if (photo) {
          try {
            return await sock.sendMessage(from, { image: { url: photo }, caption: preview, mentions: [mentionJid || sender] }, { quoted: msg })
          } catch {}
        }
        return sock.sendMessage(from, { text: preview, mentions: [mentionJid || sender] }, { quoted: msg })
      }

      await reply(
        [
          `👋 *PESAN ${label.toUpperCase()} GRUP*`,
          `• Status : *${g[kind] ? '✅ AKTIF (ON)' : '❌ MATI (OFF)'}*`,
          `• Teks   : ${g[textKey]}`,
          '',
          `*Perintah:*`,
          `• \`${prefix}${cmd} on\` / \`${prefix}${cmd} off\``,
          `• \`${prefix}${cmd} set <teks>\``,
          `• \`${prefix}${cmd} reset\``,
          `• \`${prefix}${cmd} test\``,
          '',
          `_Placeholder: @user, @group, @count, @desc_`
        ].join('\n')
      )
    }
  }
}

// ---------- Cek status aktif + template (cek groups.json, ext DB, & kernel DB) ----------
function resolveGroupGreetingConfig(id, kind) {
  const rawStored = data[id] || {}
  const g = getGroup(id)
  let enabled = g[kind]
  let template = g[`${kind}Text`]

  if (typeof rawStored[kind] !== 'boolean') {
    try {
      const extGroup = getExtDb()?.getGroup?.(id)
      if (extGroup) {
        const extOn = kind === 'welcome' ? !!extGroup.welcome : !!(extGroup.leave || extGroup.goodbye)
        if (extOn) {
          enabled = true
          if (kind === 'welcome' && extGroup.welcomeMsg) template = extGroup.welcomeMsg
          if (kind === 'leave' && extGroup.goodbyeMsg) template = extGroup.goodbyeMsg
        }
      }
    } catch {}

    // Cadangan terakhir: jika ada sisa kernel DB (mis. welcome-x.js belum dihapus di server)
    if (!enabled) {
      try {
        const kGrp = global.kdb?.groups?.[id]
        const kCfg = kind === 'welcome' ? kGrp?.welcome : kGrp?.goodbye
        if (kCfg?.on) {
          enabled = true
          if (kCfg.text) template = kCfg.text
        }
      } catch {}
    }
  }

  return { enabled, template }
}

// ---------- Kirim pesan welcome / leave untuk daftar participant ----------
async function dispatchGreeting(sock, id, kind, participants, sourceLabel = 'update') {
  if (!id || !String(id).endsWith('@g.us')) return
  if (!Array.isArray(participants) || !participants.length) return

  const { enabled, template } = resolveGroupGreetingConfig(id, kind)
  if (!enabled) return

  let md = null
  try {
    md = await sock.groupMetadata(id)
  } catch {}
  const subject = md?.subject || ''
  const count = md?.participants?.length || 0
  const desc = md?.desc || ''

  for (const p of participants) {
    const { mentionJid, displayNum, dedupeKeys } = await resolveParticipantJid(sock, p, md)
    if (!mentionJid || !displayNum) continue
    if (isBot(sock, mentionJid)) continue
    if (isDuplicateEvent(id, kind, dedupeKeys.length ? dedupeKeys : [displayNum])) continue

    const text = formatTemplate(template, {
      userNum: displayNum,
      subject,
      count,
      desc
    })

    let photo = null
    try {
      photo = await sock.profilePictureUrl(mentionJid, 'image')
    } catch {}

    try {
      if (photo) {
        await sock.sendMessage(id, { image: { url: photo }, caption: text, mentions: [mentionJid] })
        console.log(`[${kind.toUpperCase()}:${sourceLabel}] terkirim (foto) ke ${subject || id} untuk @${displayNum}`)
        continue
      }
    } catch {}

    await sock.sendMessage(id, { text, mentions: [mentionJid] })
    console.log(`[${kind.toUpperCase()}:${sourceLabel}] terkirim (teks) ke ${subject || id} untuk @${displayNum}`)
  }
}

// ---------- Event 1: group-participants.update ----------
const JOIN_ACTIONS = new Set(['add', 'approve', 'approved', 'join', 'invite'])
const LEAVE_ACTIONS = new Set(['remove', 'leave', 'left'])

async function handleParticipants(sock, ev) {
  // Penjaga grup (anti-kudeta, antifake) — berjalan lebih dulu, tidak mengganggu welcome/leave
  try {
    await require('./groupguard').onParticipants(sock, ev)
  } catch (err) {
    console.log('[GUARD] gagal:', err.message)
  }

  const { id, participants, action } = ev || {}
  const act = String(action || '').toLowerCase()
  if (!id || !Array.isArray(participants) || !participants.length) return

  if (JOIN_ACTIONS.has(act)) {
    return dispatchGreeting(sock, id, 'welcome', participants, `event:${act}`)
  }
  if (LEAVE_ACTIONS.has(act)) {
    return dispatchGreeting(sock, id, 'leave', participants, `event:${act}`)
  }
}

// ---------- Event 2: group.join-request (Admin Approval disetujui!) ----------
async function handleJoinRequest(sock, ev) {
  const { id, participant, participants, action } = ev || {}
  const act = String(action || '').toLowerCase()
  // Hanya picu welcome saat permintaan benar-benar DISETUJUI (bukan saat baru 'created' / 'rejected')
  if (act !== 'approve' && act !== 'approved') return
  const list = Array.isArray(participants) ? participants : (participant ? [participant] : [])
  if (!id || !list.length) return
  return dispatchGreeting(sock, id, 'welcome', list, 'join-request:approve')
}

// ---------- Event 3: messages.upsert stub (WAMessageStubType — fallback paling akurat untuk Admin Approval & Komunitas!) ----------
// 27: GROUP_PARTICIPANT_ADD, 31: GROUP_PARTICIPANT_INVITE, 132: GROUP_PARTICIPANT_LINKED_GROUP_JOIN,
// 145: GROUP_MEMBERSHIP_JOIN_APPROVAL_REQUEST_NON_ADMIN_ADD (approved join)
// 28: GROUP_PARTICIPANT_REMOVE, 32: GROUP_PARTICIPANT_LEAVE
const STUB_JOIN = new Set([27, 31, 132, 145])
const STUB_LEAVE = new Set([28, 32])

async function handleGroupStub(sock, msg, upsertType = 'notify') {
  const stub = Number(msg?.messageStubType || 0)
  if (!STUB_JOIN.has(stub) && !STUB_LEAVE.has(stub)) return

  const gid = msg?.key?.remoteJid
  if (!gid || !gid.endsWith('@g.us')) return

  // Abaikan pesan stub lama dari riwayat sinkronisasi (append > 90 detik)
  const ts = Number(msg?.messageTimestamp || 0)
  if (upsertType === 'append' && ts > 0 && Date.now() / 1000 - ts > 90) return

  const params = Array.isArray(msg?.messageStubParameters) ? msg.messageStubParameters : []
  const list = params.length
    ? params
    : (msg?.key?.participant ? [msg.key.participant] : (msg?.participant ? [msg.participant] : []))
  if (!list.length) return

  const kind = STUB_JOIN.has(stub) ? 'welcome' : 'leave'
  return dispatchGreeting(sock, gid, kind, list, `stub:${stub}`)
}

module.exports = {
  listGroups,
  getGroup,
  setGroup,
  greetingPlugin,
  handleParticipants,
  handleJoinRequest,
  handleGroupStub
}
