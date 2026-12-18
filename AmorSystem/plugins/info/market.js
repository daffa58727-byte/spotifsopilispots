// info/market — satu file: metadata + kode fitur (gabungan dari engine7/plugins/info/market.js)
const __vx = require("../../lib/adapter/e7.js")
const __meta = {
  "name": "market",
  "command": [
    "market"
  ],
  "category": "info",
  "desc": "Imported from The Daxx Life V4.6",
  "usage": "",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 3,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/info").split('\\').join('/')
module.exports = __vx.plugin("info/market", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/market.js'
  const __vxExports = {};
  const FEATURE_CREDIT = "Fitur By: The Daxx Life\nFitur SC Bot The Daxx Life 👑";
  
  
  /**
   ╔══════════════════════
        ⧉  [market] — [info]
  ╚══════════════════════
  
    ✺ Type     : Plugin ESM
    ✺ Creator  : The Daxx Life
    ✺ API     : https://zelapioffciall.koyeb.app
    ✺ Note    : .market (buat menampilkan top 1-10) .market 11 atau 250 (buat nunjukin posisi market dengan rank 11 itu apa sampe seterusnya)
  */
  
  const pluginConfig = {
    name: "market",
    alias: [],
    category: "info",
    description: "Imported from The Daxx Life V4.6",
    usage: "",
    example: "",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 3,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { sock, text }) {
      const conn = sock;
      try {
          await conn.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
  
          let res = await fetch("https://zelapioffciall.koyeb.app/live/market");
          if (!res.ok) throw new Error("Fetch failed");
  
          let json = await res.json();
          if (!json.status || !Array.isArray(json.data)) throw new Error("Invalid response");
  
          let output = `*📈 MARKET CRYPTO UPDATE*\n`;
          output += `*🌍 Total Market:* ${json.total}\n\n`;
  
          let data;
  
          if (!text) {
              data = json.data.slice(0, 10);
          } else {
              let rank = parseInt(text);
              if (isNaN(rank) || rank < 1)
                  throw new Error("Invalid rank");
  
              data = json.data.filter(v => v.market_cap_rank === rank);
              if (!data.length)
                  return m.reply(`🍂 *Market rank #${rank} tidak ditemukan.*`);
          }
  
          for (let c of data) {
              let trend =
                  c.price_change_percentage_24h > 0 ? "🟢" :
                  c.price_change_percentage_24h < 0 ? "🔴" : "⚪";
  
              output += `*#${c.market_cap_rank} ${c.name} (${c.symbol})*\n`;
              output += `💰 *Harga:* $${c.current_price}\n`;
              output += `${trend} *24 Jam:* ${c.price_change_percentage_24h.toFixed(2)}%\n`;
              output += `🏦 *Market Cap:* $${c.market_cap.toLocaleString()}\n`;
              output += `🔄 *Volume:* $${c.total_volume.toLocaleString()}\n`;
              output += `📦 *Supply:* ${c.circulating_supply.toLocaleString()}\n\n`;
          }
  
          output += `✨ *Update terakhir:* ${new Date(json.data[0].last_updated).toLocaleString()}`;
  
          await conn.sendMessage(
              m.chat,
              {
                  text: output,
                  contextInfo: {
                      externalAdReplyOffOffOff: {
                          title: "Market Crypto Update",
                          body: "Realtime Global Crypto Market",
                          mediaType: 1,
                          thumbnailUrl: "https://files.cloudkuimages.guru/images/9f291dfe14a8.jpg",
                          renderLargerThumbnail: true,
                          sourceUrl: "https://zelapioffciall.koyeb.app/live/market"
                      }
                  }
              },
              { quoted: m }
          );
      } catch (e) {
          await m.reply(`🍂 *Gagal mengambil data market crypto.*`);
      } finally {
          await conn.sendMessage(m.chat, { react: { text: "", key: m.key } });
      }
  };
  
  handler.register = false; // true kan jika ada fitur register atau daftar di bot mu.
  
  
  
  Object.defineProperty(__vxExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
