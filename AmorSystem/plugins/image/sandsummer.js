// ephoto/sandsummer — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/sandsummer.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "sandsummer",
  "command": [
    "sandsummer"
  ],
  "category": "image",
  "desc": "Fitur sandsummer <teks>",
  "usage": ".sandsummer <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/sandsummer", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/sandsummer.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* The Daxx Life`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/write-in-sand-summer-beach-online-576.html', text);
  
  		const caption = `✅ *SANDSUMMER Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:sandsummer]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *sandsummer*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['sandsummer <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['sandsummer'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
