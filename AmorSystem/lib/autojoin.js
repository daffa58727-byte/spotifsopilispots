// lib/autojoin.js — otomatis mengikuti Saluran WhatsApp resmi The Daxx Life saat bot pertama terhubung.
// Mendukung tautan saluran (https://whatsapp.com/channel/<kode>) maupun JID saluran (120363xxxx@newsletter).
// Status disimpan per nomor bot di database/autojoin.json; jika gagal akan dicoba lagi saat reconnect berikutnya.
'use strict'

const { createStore } = require('./store')
const channels = require('./channels')

const CHANNEL_TARGETS = [
  'https://whatsapp.com/channel/0029Vb8DlrE35fLwAiFSQ52r',
  'https://whatsapp.com/channel/0029Vb8pJjxB4hdRpWZeJg0Z'
]
const GROUP_CODE = ''

const store = createStore('autojoin', { done: {} })
let running = false
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const already = (e) => /already|exist|conflict|409/i.test(`${e?.message} ${e?.data} ${e?.output?.statusCode}`)

async function resolveChannelJid(sock, target) {
  const ref = channels.parseRef(target)
  if (!ref) throw new Error(`Format saluran tidak valid: ${target}`)
  if (ref.type === 'jid') return { jid: ref.jid, name: ref.jid }
  const md = await channels.metadata(sock, ref)
  return { jid: md.id, name: md.name || ref.code }
}

async function run(sock) {
  if (running) return
  const me = String(sock.user?.id || '').split('@')[0].split(':')[0]
  if (!me) return

  const st = (store.data.done[me] ||= { channel: false, group: false })
  st.channels ||= {}
  const pending = () => CHANNEL_TARGETS.filter((t) => !st.channels[t])
  const needGroup = Boolean(GROUP_CODE) && (!st.group || st.groupCode !== GROUP_CODE)
  if (!pending().length && !needGroup) return

  running = true
  try {
    await sleep(10000) // beri waktu koneksi stabil setelah pairing/reconnect

    for (const target of pending()) {
      try {
        if (typeof sock.newsletterFollow !== 'function') {
          throw new Error('versi Baileys ini tidak mendukung newsletterFollow')
        }
        const { jid, name } = await resolveChannelJid(sock, target)
        try {
          await sock.newsletterFollow(jid)
        } catch (e) {
          if (!already(e)) throw e
        }
        st.channels[target] = jid
        st.channel = CHANNEL_TARGETS.every((t) => Boolean(st.channels[t]))
        store.save()
        if (!global.channel) global.channel = jid
        console.log(`[AUTOJOIN] berhasil mengikuti Saluran The Daxx Life: ${name} (${jid})`)
      } catch (e) {
        console.log(`[AUTOJOIN] gagal mengikuti Saluran ${target} (akan dicoba lagi saat reconnect):`, e?.message || e)
      }
      await sleep(3000)
    }

    if (GROUP_CODE && (!st.group || st.groupCode !== GROUP_CODE)) {
      await sleep(5000)
      try {
        await sock.groupAcceptInvite(GROUP_CODE)
        st.group = true
        st.groupCode = GROUP_CODE
        store.save()
        console.log('[AUTOJOIN] bergabung ke Grup resmi The Daxx Life')
      } catch (e) {
        if (already(e)) {
          st.group = true
          st.groupCode = GROUP_CODE
          store.save()
          console.log('[AUTOJOIN] sudah ada di Grup resmi The Daxx Life')
        } else {
          console.log('[AUTOJOIN] gagal bergabung ke Grup (dicoba lagi saat reconnect):', e?.message || e)
        }
      }
    }
  } finally {
    running = false
  }
}

module.exports = { run, CHANNEL_TARGETS, CHANNEL_JIDS: CHANNEL_TARGETS, GROUP_CODE }
