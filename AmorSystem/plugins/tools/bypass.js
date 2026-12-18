'use strict'
/**
 * plugins/tools/bypass.js — Bypass Shortlink / Safelink via zapi.ink (Amor Md)
 * Commands: .bypass | .bypassurl | .bypas | .bp
 */

const axios = require('axios')

const ZAPI_KEY = process.env.ZAPI_KEY || 'zpi_tojn3lh05g1yv3nknalt7geoa2'
const URL_RE = /https?:\/\/[^\s<>()]+/i
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function extractResultUrl(data) {
  if (!data) return ''
  if (typeof data === 'string' && /^https?:\/\//i.test(data.trim())) return data.trim()
  if (typeof data !== 'object') return ''

  const direct =
    data.result ||
    data.url ||
    data.destination ||
    data.target ||
    data.bypassed ||
    data.link ||
    data.output

  if (typeof direct === 'string' && /^https?:\/\//i.test(direct.trim())) {
    return direct.trim()
  }
  if (direct && typeof direct === 'object') {
    const nested = extractResultUrl(direct)
    if (nested) return nested
  }
  if (data.data) {
    const nested = extractResultUrl(data.data)
    if (nested) return nested
  }
  return ''
}

async function bypassWithZapi(targetUrl) {
  const headers = {
    'User-Agent': UA,
    'Accept': 'application/json',
    'x-api-key': ZAPI_KEY,
    'Authorization': `Bearer ${ZAPI_KEY}`
  }

  const endpoints = [
    {
      method: 'get',
      url: 'https://zapi.ink/api/bypass',
      params: { url: targetUrl, apikey: ZAPI_KEY }
    },
    {
      method: 'post',
      url: 'https://zapi.ink/api/bypass',
      data: { url: targetUrl, apikey: ZAPI_KEY }
    },
    {
      method: 'get',
      url: 'https://api.zapi.ink/api/bypass',
      params: { url: targetUrl, apikey: ZAPI_KEY }
    },
    {
      method: 'get',
      url: 'https://zapi.ink/bypass',
      params: { url: targetUrl, apikey: ZAPI_KEY }
    }
  ]

  let lastError = null

  for (const ep of endpoints) {
    try {
      const res = await axios({
        method: ep.method,
        url: ep.url,
        params: ep.params,
        data: ep.data,
        headers,
        timeout: 35000,
        validateStatus: () => true
      })

      const body = res.data
      const bypassed = extractResultUrl(body)
      if (bypassed) {
        return {
          url: bypassed,
          time: body?.time || body?.elapsed || body?.data?.time || null,
          service: body?.service || body?.provider || body?.data?.service || null
        }
      }

      const msg = body?.message || body?.error || body?.msg || (res.status >= 400 ? `HTTP ${res.status}` : '')
      if (msg) lastError = new Error(String(msg))
    } catch (err) {
      lastError = err
    }
  }

  throw lastError || new Error('Gagal melakukan bypass URL dari zapi.ink.')
}

module.exports = {
  name: 'bypass',
  command: ['bypass', 'bypassurl', 'bypas', 'bp'],
  category: 'tools',
  emoji: '🔓',
  desc: 'Bypass shortlink / safelink menggunakan zapi.ink',
  usage: '.bypass <url>',
  async run({ msg, text, prefix, command, reply, react }) {
    const brand = global.botname || 'Amor Md'
    const quoted = msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage
    const qtext =
      quoted?.conversation ||
      quoted?.extendedTextMessage?.text ||
      quoted?.imageMessage?.caption ||
      quoted?.videoMessage?.caption ||
      ''

    const raw = String(text || qtext || '').trim()
    const match = raw.match(URL_RE)

    if (!match) {
      return reply(
        `> ✦ 📖 Panduan\n\n` +
        `> 「 🔓 BYPASS URL 」\n\n` +
        `> ◇ Format : \`${prefix}${command} <link>\`\n` +
        `> ◇ Contoh : \`${prefix}${command} https://linkvertise.com/...\`\n` +
        `> ◇ Bisa juga reply pesan yang berisi link.\n\n` +
        `> ◈ *${brand}*`
      )
    }

    const targetUrl = match[0]
    if (react) await react('⏳')

    try {
      const started = Date.now()
      const res = await bypassWithZapi(targetUrl)
      const elapsed = res.time || `${((Date.now() - started) / 1000).toFixed(2)}s`

      if (react) await react('✅')
      return reply(
        `> ✦ 🔓 *BYPASS URL BERHASIL*\n\n` +
        `> ◇ Asal : ${targetUrl}\n` +
        `> ◇ Hasil : ${res.url}\n` +
        (res.service ? `> ◇ Layanan : ${res.service}\n` : '') +
        `> ◇ Waktu : ${elapsed}\n\n` +
        `> ◈ *${brand}*`
      )
    } catch (err) {
      if (react) await react('❌')
      return reply(
        `> ✦ ❌ *BYPASS URL GAGAL*\n\n` +
        `> ◇ Link : ${targetUrl}\n` +
        `> ◇ Alasan : ${err.message}\n\n` +
        `> ◈ *${brand}*`
      )
    }
  }
}
