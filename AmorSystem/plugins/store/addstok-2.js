// store_autoorder/addstok — satu file: metadata + kode fitur (gabungan dari engine7/plugins/store_autoorder/addstok.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "autoaddstok",
  "command": [
    "autoaddstok",
    "autotambahstok"
  ],
  "category": "store",
  "desc": "📦 Menambah stok digital ke produk",
  "usage": ".autoaddstok <id_produk/nomor> | <data_stok>",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 0,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/store_autoorder").split('\\').join('/')
module.exports = __vx.plugin("store_autoorder/addstok", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/addstok.js'
  const __vxExports = {};
  const { getDatabase } = require("../../lib/ext/src/lib/vanxone-database.e4.js");
  
  const pluginConfig = {
      name: "autoaddstok",
      alias: ["autotambahstok"],
      category: "store_autoorder",
      description: "📦 Menambah stok digital ke produk",
      usage: ".autoaddstok <id_produk/nomor> | <data_stok>",
      example: ".autoaddstok 1 | email:pass:profile",
      isOwner: true,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 0,
      energi: 0,
      isEnabled: true,
  };
  
  async function handler(m, { sock }) {
      const db = getDatabase();
      let target = '';
      let stokRaw = '';
  
      const isTxtDoc = m.quoted?.mtype === 'documentMessage' && (m.quoted.mimetype === 'text/plain' || m.quoted.fileName?.endsWith('.txt'));
  
      if (isTxtDoc) {
          const parts = m.text?.trim().split('|').map(s => s.trim()) || [];
          target = parts[0] || '';
          if (target) {
              try {
                  const buffer = await m.quoted.download();
                  stokRaw = buffer.toString('utf-8');
              } catch (e) {
                  return m.reply("❌ Gagal mengunduh file .txt stok.");
              }
          }
      } else {
          const parts = m.text?.split('|') || [];
          if (parts.length >= 2) {
              target = parts[0].trim();
              stokRaw = parts.slice(1).join('|').trim();
          }
      }
  
      if (!target || !stokRaw) {
          return m.reply(
              `⚠️ *Format Salah*\n\n` +
              `Ada 2 cara menambahkan stok autoorder:\n\n` +
              `1️⃣ *Lewat Teks Pesan (Bisa banyak baris)*\n` +
              `Gunakan: \`${m.prefix}autoaddstok <ID/Nomor> | <Data Stok>\`\n` +
              `_Tiap baris baru (Enter) akan dihitung sebagai 1 stok yang terpisah_\n\n` +
              `Contoh:\n` +
              `> \`${m.prefix}autoaddstok 1 | email1;;pass1\nemail2;;pass2\`\n\n` +
              `2️⃣ *Lewat Reply File .txt*\n` +
              `Kirim file \`.txt\` berisi stok (1 baris = 1 stok), lalu reply file tersebut dengan pesan:\n` +
              `> \`${m.prefix}autoaddstok <ID/Nomor>\``
          );
      }
  
      const stokArray = stokRaw.split(/\r?\n/).map(s => s.trim().replace(/;;/g, '\n')).filter(s => s !== '');
      
      if (stokArray.length === 0) {
          return m.reply(`❌ Tidak ada data stok yang ditemukan (teks kosong).`);
      }
  
      await m.react("🕕");
      
      let products = db.setting('storeAutoProducts') || [];
      let index = -1;
  
      if (target.startsWith("P-")) {
          index = products.findIndex(p => p.id === target);
      } else {
          const num = parseInt(target);
          if (!isNaN(num) && num > 0 && num <= products.length) {
              index = num - 1;
          }
      }
  
      if (index === -1) {
          return m.reply(`❌ *Produk tidak ditemukan.*\nPastikan nomor urut atau ID produk valid.`);
      }
  
      const product = products[index];
      if (!product.stockItems) product.stockItems = [];
      
      product.stockItems.push(...stokArray);
      db.setting('storeAutoProducts', products);
  
      let ditambahkanTxt = stokArray.slice(0, 3).map((s, i) => `*Stok ${i+1}:*\n${s}`).join('\n\n');
      if (stokArray.length > 3) ditambahkanTxt += `\n... dan ${stokArray.length - 3} lainnya`;
  
      await m.reply(
          `✅ *STOK BERHASIL DITAMBAHKAN*\n\n` +
          `📦 Produk: *${product.name}*\n` +
          `➕ Menambah: *${stokArray.length}* stok\n\n` +
          `📝 Data yang masuk:\n${ditambahkanTxt}\n\n` +
          `📊 Total Stok Sekarang: *${product.stockItems.length}*`
      );
      await m.react("✅");
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
