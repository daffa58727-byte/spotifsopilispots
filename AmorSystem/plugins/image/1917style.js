// ephoto/1917style — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/1917style.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "1917style",
  "command": [
    "1917style"
  ],
  "category": "image",
  "desc": "Fitur 1917style <teks>",
  "usage": ".1917style <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/1917style", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/1917style.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* Elysia AI`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/1917-style-text-effect-523.html', text);
  
  		const caption = `✅ *1917STYLE Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:1917style]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *1917style*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['1917style <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['1917style'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
