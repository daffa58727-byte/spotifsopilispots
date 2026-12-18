'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')

const PLANS = {
  rumahan: ['Senin: Push-up 3×12, Squat 3×15, Plank 3×40d', 'Rabu: Lunges 3×12, Chair Dips 3×10, Sit-up 3×15', 'Jumat: Burpees 3×10, Glute Bridge 3×15, Mountain Climber 3×30d', 'Sabtu: Jalan Cepat / Jogging 25 menit'],
  pemula: ['Senin (Full Body A): Squat, Bench Press, Lat Pulldown, Plank', 'Rabu (Full Body B): Romanian Deadlift, Shoulder Press, Cable Row', 'Jumat (Full Body C): Leg Press, Incline DB Press, Bicep Curl, Tricep Pushdown'],
  ppl: ['Senin (Push): Dada, Bahu Depan, Trisep', 'Selasa (Pull): Punggung, Bahu Belakang, Bisep', 'Rabu (Legs): Paha Depan, Hamstring, Betis & Core', 'Kamis: Istirahat / Kardio Ringan', 'Jumat–Sabtu: Ulangi Push & Pull']
}

module.exports = makeFeature({
  name: 'jadwalgym',
  command: ['jadwalgym'],
  subcat: 'harian',
  emoji: '🏋️',
  desc: 'Generator program olahraga & gym mingguan (rumahan, pemula, ppl)',
  usage: '.jadwalgym [rumahan | pemula | ppl]',
  async handler(ctx, fmt) {
    const k = String(ctx.args[0] || 'rumahan').toLowerCase()
    const plan = PLANS[k] || PLANS.rumahan
    return ctx.reply(fmt.card({ icon: '🏋️', title: `PROGRAM WORKOUT: ${k.toUpperCase()}`, sections: [{ head: 'Jadwal Mingguan', lines: plan.map((x) => `▸ ${x}`) }], tip: 'Pilihan: rumahan, pemula, ppl' }))
  }
})
