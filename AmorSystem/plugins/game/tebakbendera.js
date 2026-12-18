// plugins/game/tebakbendera.js — Tebak Bendera dengan gambar PNG tajam (anti link 404!)
'use strict'

const fs = require('fs')
const path = require('path')
const axios = require('axios')
const Q = require('../../lib/adapter/quiz')
const { panel } = require('../../lib/uitext')
const { rp } = require('../../lib/gamesession')

let FLAGS_CACHE = null

function loadFlags() {
  if (FLAGS_CACHE) return FLAGS_CACHE
  const candidates = [
    path.join(__dirname, '..', '..', 'lib', 'ext', 'src', 'data', 'tebakbendera.json'),
    path.join(__dirname, '..', '..', 'lib', 'ext', 'json', 'tebakbendera.json')
  ]
  for (const f of candidates) {
    try {
      if (!fs.existsSync(f)) continue
      const raw = JSON.parse(fs.readFileSync(f, 'utf8'))
      const clean = (Array.isArray(raw) ? raw : []).filter(
        (x) => x && typeof x.flag === 'string' && /^[a-z]{2}$/i.test(x.flag.trim()) && x.name
      )
      if (clean.length) {
        FLAGS_CACHE = clean
        return FLAGS_CACHE
      }
    } catch {}
  }
  FLAGS_CACHE = [
    { flag: 'ID', name: 'Indonesia' },
    { flag: 'JP', name: 'Jepang' },
    { flag: 'KR', name: 'Korea Selatan' },
    { flag: 'MY', name: 'Malaysia' },
    { flag: 'SG', name: 'Singapura' },
    { flag: 'BR', name: 'Brasil' },
    { flag: 'FR', name: 'Prancis' },
    { flag: 'DE', name: 'Jerman' }
  ]
  return FLAGS_CACHE
}

async function downloadFlagPng(code) {
  const c = String(code).toLowerCase()
  const urls = [
    `https://flagcdn.com/w640/${c}.png`,
    `https://flagpedia.net/data/flags/w702/${c}.png`,
    `https://flagcdn.com/w320/${c}.png`
  ]
  for (const url of urls) {
    try {
      const res = await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 12000,
        headers: { 'User-Agent': 'Mozilla/5.0' },
        validateStatus: (s) => s >= 200 && s < 300
      })
      const buf = Buffer.from(res.data)
      if (buf.length > 500 && (buf[0] === 0x89 || buf[0] === 0xff)) {
        return buf
      }
    } catch {}
  }
  return null
}

module.exports = {
  name: 'tebakbendera',
  command: ['tebakbendera', 'bendera'],
  category: 'game',
  desc: 'Tebak nama negara dari gambar bendera asli (ketik jawaban langsung di chat)',
  usage: '.tebakbendera',
  async run({ sock, msg, from, prefix, reply }) {
    if (Q.games.has(from)) {
      const cur = Q.games.get(from)
      return reply(`⏳ Masih ada game berjalan: *${cur.title}*.\nJawab langsung di chat, atau ketik *${prefix}hint* / *${prefix}nyerah*.`)
    }

    const list = loadFlags()
    let chosen = null
    let imgBuf = null

    for (let tries = 0; tries < 4; tries++) {
      const pick = list[Math.floor(Math.random() * list.length)]
      const buf = await downloadFlagPng(pick.flag)
      if (buf) {
        chosen = pick
        imgBuf = buf
        break
      }
    }

    if (!chosen || !imgBuf) {
      return reply('❌ Gagal mengunduh gambar bendera dari server. Coba lagi beberapa saat.')
    }

    const g = {
      title: 'Tebak Bendera',
      answers: [chosen.name],
      display: chosen.name,
      prize: 5000,
      ttl: 60000,
      question: 'Bendera negara apakah ini?',
      kind: 'image'
    }

    const caption = panel('TEBAK BENDERA 🏳️', [
      { head: '❓ *SOAL*', lines: ['Bendera negara apakah ini?'] },
      {
        head: '⏱️ *INFO*',
        lines: [
          `Waktu : 60 detik`,
          `Hadiah : ${rp(g.prize)}`,
          `Jawab langsung ketik nama negara • ${prefix}hint bantuan • ${prefix}nyerah menyerah`
        ]
      }
    ])

    await Q.start(sock, from, msg, g, async () => {
      await sock.sendMessage(from, { image: imgBuf, caption }, { quoted: msg })
    })
  }
}
