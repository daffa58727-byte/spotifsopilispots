// ephoto/gradienttext — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/gradienttext.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "gradienttext",
  "command": [
    "gradienttext"
  ],
  "category": "image",
  "desc": "Fitur gradienttext <teks>",
  "usage": ".gradienttext <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/gradienttext", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/gradienttext.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* The Daxx Life`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/create-3d-gradient-text-effect-online-600.html', text);
  
  		const caption = `✅ *GRADIENTTEXT Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:gradienttext]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *gradienttext*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['gradienttext <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['gradienttext'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
