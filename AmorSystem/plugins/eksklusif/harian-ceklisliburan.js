'use strict'
const { makeFeature } = require('../../lib/eksklusif/core')

const LISTS = {
  pantai: ['Sunblock SPF 50+', 'Kacamata hitam & topi', 'Baju ganti & handuk', 'Sandal jepit', 'Dry bag anti air', 'Powerbank & kamera'],
  gunung: ['Jaket windproof / polar', 'Sepatu tracking & kaus kaki tebal', 'Headlamp + baterai cadangan', 'Jas hujan ponco', 'P3K & obat pribadi', 'Air minum & snack berkalori'],
  mudik: ['KTP, SIM, STNK & E-Toll', 'Charger mobil & powerbank', 'Bantal leher & jaket tipis', 'Obat anti mabuk & minyak kayu putih', 'Oleh-oleh & baju lebaran', 'Uang tunai pecahan kecil'],
  kota: ['KTP / identitas & kartu ATM', 'Outfit kasual + sepatu nyaman', 'Powerbank & kabel charger', 'Skincare & perlengkapan mandi travel', 'Payung lipat kecil', 'Earphone / TWS']
}

module.exports = makeFeature({
  name: 'ceklisliburan',
  command: ['ceklisliburan'],
  subcat: 'harian',
  emoji: '🧳',
  desc: 'Checklist barang bawaan liburan otomatis sesuai destinasi (pantai/gunung/mudik/kota)',
  usage: '.ceklisliburan [pantai | gunung | mudik | kota]',
  async handler(ctx, fmt) {
    const k = String(ctx.args[0] || 'kota').toLowerCase()
    const items = LISTS[k] || LISTS.kota
    return ctx.reply(fmt.card({ icon: '🧳', title: `CHECKLIST LIBURAN: ${k.toUpperCase()}`, sections: [{ head: 'Jangan Sampai Ketinggalan!', lines: items.map((x) => `⬜ ${x}`) }], tip: 'Pilihan: pantai, gunung, mudik, kota' }))
  }
})
