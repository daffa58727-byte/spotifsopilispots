'use strict'
const { makeFeature, shuffle } = require('../../lib/eksklusif/core')

const games = new Map()

function renderCard(card, called) {
  const rows = []
  for (let r = 0; r < 5; r++) {
    const line = []
    for (let c = 0; c < 5; c++) {
      const val = card[r * 5 + c]
      const hit = val === '★' || called.has(val)
      line.push(hit ? `[${String(val).padStart(2, '0')}]` : ` ${String(val).padStart(2, '0')} `)
    }
    rows.push(line.join(' '))
  }
  return '```\n B    I    N    G    O\n' + rows.join('\n') + '\n```'
}

function hasBingo(card, called) {
  const hit = (i) => card[i] === '★' || called.has(card[i])
  for (let i = 0; i < 5; i++) {
    if ([0,1,2,3,4].every((k) => hit(i * 5 + k))) return true
    if ([0,1,2,3,4].every((k) => hit(k * 5 + i))) return true
  }
  if ([0,6,12,18,24].every(hit) || [4,8,12,16,20].every(hit)) return true
  return false
}

module.exports = makeFeature({
  name: 'bingo',
  command: ['bingo'],
  subcat: 'party',
  emoji: '🎱',
  desc: 'Game Bingo 5×5 klasik bareng grup — ambil kartu, kocok angka, klaim BINGO!',
  usage: '.bingo baru | kartu | panggil | klaim',
  groupOnly: true,
  async handler(ctx, fmt) {
    const act = String(ctx.args[0] || 'kartu').toLowerCase()
    if (act === 'baru' || !games.has(ctx.from)) {
      const pool = shuffle(Array.from({ length: 50 }, (_, i) => i + 1))
      games.set(ctx.from, { pool, called: new Set(), cards: new Map() })
      if (act === 'baru') return ctx.reply('🎱 *SESI BINGO BARU DIBUKA!* Ketik *.bingo kartu* untuk dapat papan 5×5 milikmu, lalu *.bingo panggil* untuk mengocok angka!')
    }
    const g = games.get(ctx.from)
    if (act === 'kartu') {
      if (!g.cards.has(ctx.sender)) {
        const nums = shuffle(Array.from({ length: 50 }, (_, i) => i + 1)).slice(0, 25)
        nums[12] = '★'
        g.cards.set(ctx.sender, nums)
      }
      return ctx.reply(`🎱 *KARTU BINGO KAMU*\n${renderCard(g.cards.get(ctx.sender), g.called)}\n_Tanda [xx] = sudah dipanggil._`)
    }
    if (act === 'panggil') {
      if (!g.pool.length) return ctx.reply('🎱 Semua angka 1–50 sudah dipanggil!')
      const num = g.pool.pop()
      g.called.add(num)
      return ctx.reply(fmt.card({
        icon: '🎱',
        title: `ANGKA BINGO: #${num}`,
        rows: [['Total Dipanggil', `${g.called.size}/50 angka`, '🔢'], ['Terakhir', [...g.called].slice(-8).join(', '), '📋']],
        tip: 'Cek papanmu dengan .bingo kartu • Jika 5 lurus ketik .bingo klaim!'
      }))
    }
    if (act === 'klaim') {
      const card = g.cards.get(ctx.sender)
      if (!card) throw new Error('Kamu belum ambil kartu! Ketik .bingo kartu dulu.')
      if (!hasBingo(card, g.called)) return ctx.reply('❌ Belum BINGO! Pastikan 5 kotak lurus (baris/kolom/diagonal) sudah bertanda [xx].')
      games.delete(ctx.from)
      return ctx.reply(`🎉🏆 *BINGO!!* Selamat *${ctx.msg.pushName || fmt.jidNum(ctx.sender)}* memenangkan ronde Bingo grup!\n${renderCard(card, g.called)}`)
    }
    throw new Error('Gunakan: .bingo baru | kartu | panggil | klaim')
  }
})
