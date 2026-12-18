// ephoto/freecreate — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/freecreate.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "freecreate",
  "command": [
    "freecreate"
  ],
  "category": "image",
  "desc": "Fitur freecreate <teks>",
  "usage": ".freecreate <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/freecreate", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/freecreate.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* The Daxx Life`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/free-create-a-3d-hologram-text-effect-441.html', text);
  
  		const caption = `✅ *FREECREATE Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:freecreate]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *freecreate*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['freecreate <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['freecreate'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
