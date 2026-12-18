// ephoto/luxurygold — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/luxurygold.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "luxurygold",
  "command": [
    "luxurygold"
  ],
  "category": "image",
  "desc": "Fitur luxurygold <teks>",
  "usage": ".luxurygold <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/luxurygold", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/luxurygold.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* The Daxx Life`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/create-a-luxury-gold-text-effect-online-594.html', text);
  
  		const caption = `✅ *LUXURYGOLD Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:luxurygold]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *luxurygold*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['luxurygold <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['luxurygold'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
