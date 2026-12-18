// ephoto/cartoonstyle — satu file: metadata + kode fitur (gabungan dari engine5/plugins/ephoto/cartoonstyle.js)
const __vx = require("../../lib/adapter/e5.js")
const __meta = {
  "name": "cartoonstyle",
  "command": [
    "cartoonstyle"
  ],
  "category": "image",
  "desc": "Fitur cartoonstyle <teks>",
  "usage": ".cartoonstyle <teks>",
  "limit": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/ephoto").split('\\').join('/')
module.exports = __vx.plugin("ephoto/cartoonstyle", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/cartoonstyle.js'
  const __vxExports = {};
  const { ephoto } = require("../../lib/ext/lib/scrape/ephoto.js");
  
  const handler = async (m, { sock, text, command, reply, usedPrefix }) => {
  	if (!text) return reply(`Masukkan teks!\nContoh: *${usedPrefix}${command}* Elysia AI`);
  
  	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });
  
  	try {
  		const { buffer } = await ephoto('https://en.ephoto360.com/create-a-cartoon-style-graffiti-text-effect-online-668.html', text);
  
  		const caption = `✅ *CARTOONSTYLE Text*\n` +
  			`📝 *Teks:* ${text}\n\n` +
  			`© ${global.namaBot}`;
  
  		await sock.sendMessage(m.chat, {
  			image: buffer,
  			caption: caption
  		}, { quoted: m });
  
  		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } });
  
  	} catch (e) {
  		console.error('[EPHOTO:cartoonstyle]', e?.message || e);
  		await sock.sendMessage(m.chat, { react: { text: '⚠️', key: m.key } });
  		reply(`Gagal generate *cartoonstyle*.\nReason: ${e?.message || 'Error occurred'}`);
  	}
  };
  
  handler.help = ['cartoonstyle <teks>'];
  handler.tags = ['maker', 'ephoto'];
  handler.command = ['cartoonstyle'];
  handler.limit = true
  
  const __vxDefault = handler;
  Object.defineProperty(__vxExports, "default", { enumerable: true, get: () => __vxDefault });
  return __vxExports
})
