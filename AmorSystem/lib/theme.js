// =====================================================================
//  lib/theme.js — Tema Eksklusif "The Daxx Life" (Dark-First Crimson Obsidian)
//  Tersimpan di database/uitheme.json • Ganti kapan saja via .tema rich <nama>
// =====================================================================
'use strict'

const { createStore } = require('./store')

const store = createStore('uitheme', { rich: '', unify: null })

const RICH = {
  crimson: {
    name: 'Crimson Obsidian (Default)',
    emoji: '♦️',
    accent: ['#dc2626', '#991b1b'],
    glow: ['#dc2626', '#991b1b', '#f87171'],
    deep: '#0b080a',
    dark: true,
    unify: true,
    banner: 'assets/daxx-banner.jpg'
  },
  scarlet: {
    name: 'Scarlet White (Terang)',
    emoji: '🤍',
    accent: ['#dc2626', '#b91c1c'],
    glow: ['#dc2626', '#ef4444', '#fca5a5'],
    deep: '#ffffff',
    dark: false,
    unify: true,
    css: `
.card{--bg:#ffffff;--surf:#f8fafc;--surf2:#f1f5f9;--ink:#0f172a;--muted:#64748b;--line:#e2e8f0;background:#ffffff;color:#0f172a;border-color:#e2e8f0;box-shadow:0 16px 38px rgba(15,23,42,.18)}
.panel,.tile,.li,.ci,.sec,.meta,.hero,.reel,.callout,.chip,.mi,.pgb{background:#f8fafc;border-color:#e2e8f0;color:#0f172a}
.p,.v,.li,.title-in,.tile .tv,.pf .nm,.mi b,.pb .t b{color:#0f172a}
.code,.cmd{background:#0f172a;color:#f8fafc;border-color:#334155}
.ring::before{background:#ffffff}
.av{background:#dc2626;color:#ffffff;border-color:#fecaca}
`
  },
  bloodmoon: {
    name: 'Blood Moon Noir',
    emoji: '🩸',
    accent: ['#e11d48', '#881337'],
    glow: ['#e11d48', '#881337', '#fb7185'],
    deep: '#0c0609',
    dark: true,
    unify: true
  },
  amber: {
    name: 'Amber Forge',
    emoji: '🔥',
    accent: ['#d97706', '#92400e'],
    glow: ['#d97706', '#92400e', '#fbbf24'],
    deep: '#0c0906',
    dark: true,
    unify: true
  },
  emerald: {
    name: 'Emerald Stealth',
    emoji: '🍀',
    accent: ['#059669', '#065f46'],
    glow: ['#059669', '#065f46', '#34d399'],
    deep: '#060d0a',
    dark: true,
    unify: true
  },
  cobalt: {
    name: 'Cobalt Steel',
    emoji: '🔷',
    accent: ['#2563eb', '#1e40af'],
    glow: ['#2563eb', '#1e40af', '#60a5fa'],
    deep: '#070a12',
    dark: true,
    unify: true
  },
  violet: {
    name: 'Phantom Violet',
    emoji: '🔮',
    accent: ['#7c3aed', '#5b21b6'],
    glow: ['#7c3aed', '#5b21b6', '#a78bfa'],
    deep: '#0b0712',
    dark: true,
    unify: true
  },
  graphite: {
    name: 'Graphite Mono',
    emoji: '🖤',
    accent: ['#475569', '#1e293b'],
    glow: ['#94a3b8', '#475569', '#e2e8f0'],
    deep: '#09090b',
    dark: true,
    unify: true
  }
}

const ALIAS = {
  crimson: 'crimson', daxx: 'crimson', daxxlife: 'crimson', merah: 'crimson', red: 'crimson', gelap: 'crimson', dark: 'crimson', default: 'crimson',
  scarlet: 'scarlet', terang: 'scarlet', light: 'scarlet', putih: 'scarlet', white: 'scarlet',
  bloodmoon: 'bloodmoon', blood: 'bloodmoon', ruby: 'bloodmoon', rose: 'bloodmoon',
  amber: 'amber', gold: 'amber', emas: 'amber', api: 'amber', sunset: 'amber', oranye: 'amber',
  emerald: 'emerald', hijau: 'emerald', green: 'emerald',
  cobalt: 'cobalt', biru: 'cobalt', blue: 'cobalt', ocean: 'cobalt',
  violet: 'violet', ungu: 'violet', purple: 'violet', aurora: 'violet',
  graphite: 'graphite', mono: 'graphite', hitam: 'graphite', abu: 'graphite'
}

const normRich = (v) => ALIAS[String(v || '').trim().toLowerCase()] || ''
const richId = () => normRich(store.data.rich) || normRich(global.uiTheme) || 'crimson'
const rich = () => RICH[richId()] || RICH.crimson
const unify = () => (typeof store.data.unify === 'boolean' ? store.data.unify : rich().unify !== false)

function setRich(v) {
  const id = normRich(v)
  if (!id) return null
  store.data.rich = id
  store.flush()
  return id
}
function setUnify(v) {
  store.data.unify = !!v
  store.flush()
  return !!v
}

module.exports = { RICH, richId, rich, unify, setRich, setUnify, normRich }
