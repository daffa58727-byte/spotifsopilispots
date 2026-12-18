'use strict'
const { makeFeature, createStore } = require('../../lib/eksklusif/core')

const store = createStore('eksklusif_liga', { groups: {} })

module.exports = makeFeature({
  name: 'hasilmatch',
  command: ['hasilmatch'],
  subcat: 'kompetisi',
  emoji: '🥅',
  desc: 'Catat skor pertandingan Liga & hitung otomatis Poin + Selisih Gol!',
  usage: '.hasilmatch TimA|SkorA|SkorB|TimB',
  groupOnly: true,
  async handler(ctx) {
    const lg = store.data.groups[ctx.from]
    if (!lg) throw new Error('Buat liga dulu: .liga NamaLiga')
    const [aRaw, saRaw, sbRaw, bRaw] = String(ctx.text || '').split('|').map((s) => (s || '').trim())
    const sa = parseInt(saRaw, 10), sb = parseInt(sbRaw, 10)
    const ta = lg.teams[String(aRaw || '').toLowerCase()]
    const tb = lg.teams[String(bRaw || '').toLowerCase()]
    if (!ta || !tb || isNaN(sa) || isNaN(sb)) throw new Error('Contoh: .hasilmatch Garuda FC|3|1|Elang FC (Pastikan kedua tim sudah .daftarliga)')
    ta.p++; tb.p++; ta.gf += sa; ta.ga += sb; tb.gf += sb; tb.ga += sa
    if (sa > sb) { ta.w++; ta.pts += 3; tb.l++ }
    else if (sb > sa) { tb.w++; tb.pts += 3; ta.l++ }
    else { ta.d++; tb.d++; ta.pts += 1; tb.pts += 1 }
    store.flush()
    return ctx.reply(`🥅 Skor dicatat: *${ta.name} ${sa} – ${sb} ${tb.name}*! Cek tabel terbaru: *.klasemen*`)
  }
})
