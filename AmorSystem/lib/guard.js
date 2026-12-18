// Penjaga pesan: ban, AFK (support nomor bot + media/stiker + .unafk), antibadword, mute bot per grup
'use strict'

const { createStore } = require('./store')
const { getGroup } = require('./groups')
const { getGroupInfo, getContextInfo, userOf, formatUptime } = require('./utils')
const config = require('../config')
const warns = require('./warns')

const bans = createStore('bans', { users: {} })
const afkStore = createStore('afk', { users: {} })
const ignoredAfkMsgIds = new Set()

const SKIP_AFK_TYPES = new Set([
  'protocolMessage',
  'reactionMessage',
  'pollUpdateMessage',
  'senderKeyDistributionMessage',
  'ephemeralMessage'
])

function ignoreAfkMsg(id) {
  if (!id) return
  ignoredAfkMsgIds.add(id)
  if (ignoredAfkMsgIds.size > 300) {
    ignoredAfkMsgIds.delete(ignoredAfkMsgIds.values().next().value)
  }
}

// ---------- Ban ----------
const isBanned = (jid) => !!bans.data.users[userOf(jid)]
function ban(jid, reason) {
  bans.data.users[userOf(jid)] = { reason: reason || '-', time: Date.now() }
  bans.save()
}
function unban(jid) {
  const had = isBanned(jid)
  delete bans.data.users[userOf(jid)]
  bans.save()
  return had
}
const banList = () => Object.entries(bans.data.users).map(([id, v]) => ({ id, ...v }))

// ---------- AFK ----------
function setAfk(jid, reason) {
  const key = userOf(jid)
  if (!key) return
  afkStore.data.users[key] = { reason: reason || '', since: Date.now() }
  afkStore.save()
}

function clearAfk(jid) {
  const key = userOf(jid)
  if (!key || !afkStore.data.users[key]) return null
  const prev = afkStore.data.users[key]
  delete afkStore.data.users[key]
  afkStore.save()
  return prev
}

function getAfk(jid) {
  return afkStore.data.users[userOf(jid)] || null
}

function isAfk(jid) {
  return !!getAfk(jid)
}

function isRealUserMessage(msg) {
  if (!msg?.message) return false
  const keys = Object.keys(msg.message).filter((k) => k !== 'messageContextInfo')
  if (!keys.length) return false
  return keys.some((k) => !SKIP_AFK_TYPES.has(k))
}

async function handleAfk(sock, msg, { from, sender, body, prefix, fromMe = false }) {
  try {
    const users = afkStore.data.users
    if (!Object.keys(users).length) return
    if (msg?.key?.id && ignoredAfkMsgIds.has(msg.key.id)) return
    if (!isRealUserMessage(msg)) return

    const meIds = new Set([userOf(sender)].filter(Boolean))
    if (fromMe) {
      if (sock?.user?.id) meIds.add(userOf(sock.user.id))
      if (sock?.user?.lid) meIds.add(userOf(sock.user.lid))
    }

    const p = String(prefix || '.').toLowerCase()
    const low = String(body || '').trim().toLowerCase()
    const isAfkCmd =
      low === `${p}afk` ||
      low.startsWith(`${p}afk `) ||
      low === `${p}unafk` ||
      low.startsWith(`${p}unafk `) ||
      low === `${p}stopafk` ||
      low === `${p}back`

    // Cek apakah pengirim (termasuk nomor bot sendiri!) sedang AFK -> otomatis keluar dari AFK saat kirim teks/gambar/stiker/media apa pun
    let activeKey = null
    for (const k of meIds) {
      if (users[k]) {
        activeKey = k
        break
      }
    }

    if (activeKey && !isAfkCmd) {
      const entry = users[activeKey]
      const elapsedMs = Date.now() - (entry.since || 0)
      // Grace period 2 detik khusus fromMe agar balasan otomatis bot setelah .afk tidak memicu un-AFK seketika
      if (!fromMe || elapsedMs > 2000) {
        const secs = Math.max(1, elapsedMs / 1000)
        for (const k of meIds) delete users[k]
        afkStore.save()
        const sent = await sock.sendMessage(
          from,
          { text: `👋 @${activeKey} sudah tidak AFK lagi (AFK selama ${formatUptime(secs)}).`, mentions: [sender] },
          { quoted: msg }
        )
        if (sent?.key?.id) ignoreAfkMsg(sent.key.id)
      }
    }

    // Jangan beri tahu "sedang AFK" kepada pesan dari nomor bot sendiri
    if (fromMe) return

    const ci = getContextInfo(msg) || {}
    const ids = new Set(
      [...(ci.mentionedJid || []), ci.quotedMessage ? ci.participant : null].filter(Boolean).map(userOf)
    )
    for (const id of ids) {
      const a = users[id]
      if (!a || meIds.has(id)) continue
      const sent = await sock.sendMessage(
        from,
        {
          text: `💤 @${id} sedang AFK${a.reason ? `: ${a.reason}` : ''}\nSejak ${formatUptime((Date.now() - a.since) / 1000)} lalu.`,
          mentions: [`${id}@s.whatsapp.net`]
        },
        { quoted: msg }
      )
      if (sent?.key?.id) ignoreAfkMsg(sent.key.id)
    }
  } catch (err) {
    console.log('[AFK]', err.message)
  }
}

// ---------- Antibadword ----------
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

async function handleBadWord(sock, msg, { from, sender, body, isOwner }) {
  const g = getGroup(from)
  if (!g.badword || !g.badwords?.length || !body || isOwner) return false

  const hit = g.badwords.find((w) => new RegExp(`(^|[^a-z0-9])${esc(w)}([^a-z0-9]|$)`, 'i').test(body))
  if (!hit) return false

  const info = await getGroupInfo(sock, from, sender)
  if (info.isAdmin || !info.isBotAdmin) return false

  await sock.sendMessage(from, { delete: msg.key })
  const limit = config.warnLimit ?? 3
  const count = warns.add(from, sender, 'kata terlarang')
  const tag = `@${userOf(sender)}`

  if (count >= limit) {
    warns.clear(from, sender)
    await sock.sendMessage(from, { text: `${tag} dikeluarkan karena melanggar aturan kata ${limit}x.`, mentions: [sender] })
    await sock.groupParticipantsUpdate(from, [sender], 'remove')
  } else {
    await sock.sendMessage(from, {
      text: `⚠️ ${tag}, jaga ucapanmu! Peringatan ${count}/${limit}.`,
      mentions: [sender]
    })
  }
  return true
}

// ---------- Mute bot per grup ----------
async function isMutedFor(sock, { from, sender, command }) {
  if (!getGroup(from).muted) return false
  if (['botmute', 'mutebot'].includes(command)) return false
  try {
    return !(await getGroupInfo(sock, from, sender)).isAdmin
  } catch {
    return false
  }
}

module.exports = {
  isBanned,
  ban,
  unban,
  banList,
  setAfk,
  clearAfk,
  getAfk,
  isAfk,
  ignoreAfkMsg,
  handleAfk,
  handleBadWord,
  isMutedFor
}
