'use strict'
const crypto = require('crypto')
const fmt = require('../fmt')
const { createStore } = require('../store')

function makeFeature({ name, command, subcat, emoji = '✨', desc = '', usage = '', groupOnly = false, handler }) {
  const cmds = Array.isArray(command) ? command : [command]
  return {
    name,
    command: cmds,
    category: 'eksklusif',
    subcat,
    emoji,
    desc,
    usage: usage || `.${cmds[0]}`,
    ...(groupOnly ? { group: true } : {}),
    async run(ctx) {
      try {
        return await handler(ctx, fmt)
      } catch (err) {
        return ctx.reply(
          fmt.card({
            icon: '💡',
            status: 'Cara Pakai',
            title: cmds[0].toUpperCase(),
            text: err?.message || 'Format perintah kurang lengkap.',
            tip: `Contoh: ${ctx.prefix}${usage.replace(/^\./, '')}`
          })
        )
      }
    }
  }
}

const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID')
const randInt = (min, max) => crypto.randomInt(Math.floor(min), Math.floor(max) + 1)
const pick = (arr) => arr[crypto.randomInt(0, arr.length)]
const shuffle = (arr) => {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const bar = (pct, len = 10) => {
  const f = Math.max(0, Math.min(len, Math.round((pct / 100) * len)))
  return '▰'.repeat(f) + '▱'.repeat(len - f)
}
const getMention = (ctx) => {
  const ci = ctx.msg?.message?.extendedTextMessage?.contextInfo
  return ci?.mentionedJid?.[0] || ci?.participant || null
}
const getText = (ctx) => {
  const t = String(ctx.text || '').trim()
  if (t) return t
  const q = ctx.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
  return String(q?.conversation || q?.extendedTextMessage?.text || '').trim()
}
const senderName = (ctx) => ctx.msg?.pushName || fmt.jidNum(ctx.sender)

module.exports = { makeFeature, rp, randInt, pick, shuffle, bar, getMention, getText, senderName, createStore, fmt }
