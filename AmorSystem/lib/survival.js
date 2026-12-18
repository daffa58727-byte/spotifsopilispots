// lib/survival.js — Sistem pingsan & pemblokiran kelaparan/kehausan telah dinonaktifkan.
// Semua export tetap dipertahankan agar plugin RPG terkait tidak error saat dimuat.
'use strict'
const fs = require('fs')
const path = require('path')
const { getUser, save } = require('./db')

const FILE = path.join(__dirname, '..', 'database', 'survival.json')
let conf = { enabled: false }
try { conf = Object.assign(conf, JSON.parse(fs.readFileSync(FILE, 'utf8'))) } catch {}
const saveConf = () => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(conf)) } catch {} }

const enabled = () => false
const setEnabled = (v) => { conf.enabled = !!v; saveConf() }

const COST = {}
const MAX = 100
const clamp = (n, lo = 0, hi = MAX) => Math.max(lo, Math.min(hi, n))
const now = () => Date.now()

const ITEMS = {
  air:     { nama: 'Air Putih',    harga: 500,   haus: 30 },
  teh:     { nama: 'Teh Manis',    harga: 1500,  haus: 25, energi: 5 },
  kopi:    { nama: 'Kopi',         harga: 2500,  haus: 15, energi: 25 },
  roti:    { nama: 'Roti',         harga: 1500,  lapar: 20 },
  nasi:    { nama: 'Nasi Bungkus', harga: 3500,  lapar: 40, haus: -5 },
  mie:     { nama: 'Mie Instan',   harga: 3000,  lapar: 30, haus: -8 },
  ayam:    { nama: 'Ayam Geprek',  harga: 9000,  lapar: 60, haus: -10, energi: 10 },
  vitamin: { nama: 'Vitamin',      harga: 6000,  energi: 30 },
  obat:    { nama: 'Obat',         harga: 8000,  hp: 40 },
  p3k:     { nama: 'Kotak P3K',    harga: 20000, hp: 100 }
}

function body(u) {
  if (!u.vt) u.vt = { hp: 100, energi: 100, lapar: 100, haus: 100, t: now(), down: 0 }
  if (!u.inv) u.inv = {}
  const v = u.vt
  // Pastikan user tidak pernah pingsan / kehabisan HP
  v.down = 0
  if (v.hp < 100) v.hp = 100
  v.t = now()
  return v
}

const bar = (n) => {
  const k = Math.round(clamp(n) / 10)
  return '[' + '#'.repeat(k) + '-'.repeat(10 - k) + '] ' + Math.round(clamp(n)) + '%'
}

// Tidak lagi memblokir perintah apa pun
function charge() {
  return {}
}

function status(jid) {
  const u = getUser(jid)
  const v = body(u)
  save()
  return { u, v }
}

function eat(jid, key, qty = 1) {
  const it = ITEMS[key]
  const u = getUser(jid)
  const v = body(u)
  if (!it || (u.inv[key] || 0) < qty) return { ok: false }
  u.inv[key] -= qty
  if (u.inv[key] <= 0) delete u.inv[key]
  for (let i = 0; i < qty; i++) {
    v.lapar = clamp(v.lapar + (it.lapar || 0))
    v.haus = clamp(v.haus + (it.haus || 0))
    v.energi = clamp(v.energi + (it.energi || 0))
    v.hp = clamp(v.hp + (it.hp || 0))
  }
  v.down = 0
  save()
  return { ok: true, v }
}

function buy(jid, key, qty = 1) {
  const it = ITEMS[key]
  const u = getUser(jid)
  body(u)
  if (!it) return { ok: false, total: 0 }
  const total = it.harga * qty
  if ((u.money || 0) < total) return { ok: false, total }
  u.money -= total
  u.inv[key] = (u.inv[key] || 0) + qty
  save()
  return { ok: true, total }
}

function sleep(jid) {
  const u = getUser(jid)
  const v = body(u)
  u.lastSleep = now()
  const gain = Math.min(60, 100 - v.energi)
  v.energi = clamp(v.energi + 60)
  v.hp = 100
  v.down = 0
  save()
  return { ok: true, gain, v }
}

function hospital(jid) {
  const u = getUser(jid)
  const v = body(u)
  v.down = 0
  v.hp = 100
  v.lapar = 100
  v.haus = 100
  v.energi = 100
  save()
  return { ok: true, v }
}

function freeMeal(jid) {
  const u = getUser(jid)
  const v = body(u)
  u.freeMeal = now()
  v.lapar = clamp(v.lapar + 25)
  v.haus = clamp(v.haus + 25)
  v.down = 0
  save()
  return { ok: true, v }
}

module.exports = { charge, status, eat, buy, sleep, hospital, freeMeal, ITEMS, COST, bar, enabled, setEnabled, body }
